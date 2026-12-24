import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ts = require('../node_modules/typescript/lib/typescript.js');

const ROOT = path.resolve(import.meta.dirname, '..');

function createStorageMock() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

function loadTsModule(relPath, extraMocks = {}) {
  const fullPath = path.resolve(ROOT, relPath);
  const src = fs.readFileSync(fullPath, 'utf8');
  const transpiled = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });

  const mod = { exports: {} };
  const localRequire = (specifier) => {
    if (specifier in extraMocks) return extraMocks[specifier];
    if (specifier.startsWith('.')) {
      const target = path.resolve(path.dirname(fullPath), specifier);
      const tsFile = fs.existsSync(`${target}.ts`) ? `${target}.ts` : target;
      const rel = path.relative(ROOT, tsFile);
      return loadTsModule(rel, extraMocks);
    }
    return require(specifier);
  };

  const fn = new vm.Script(
    `(function(exports, require, module, __filename, __dirname) {\n${transpiled.outputText}\n})`,
    { filename: fullPath }
  ).runInThisContext();
  fn(mod.exports, localRequire, mod, fullPath, path.dirname(fullPath));
  return mod.exports;
}

function makeJwt(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${header}.${body}.signature`;
}

test('authService: token expiry clears session and rejects expired JWT', () => {
  globalThis.localStorage = createStorageMock();
  const auth = loadTsModule('src/features/services/authService.ts');

  const expiredToken = makeJwt({ userid: 42, role: ['OWNER'], exp: Math.floor(Date.now() / 1000) - 60 });
  localStorage.setItem('token', expiredToken);
  localStorage.setItem('roles', JSON.stringify(['OWNER']));
  localStorage.setItem('boxcricket_user', JSON.stringify({ id: 42 }));

  assert.equal(auth.isTokenExpired(expiredToken), true);
  assert.equal(auth.getValidToken(), null);
  assert.equal(localStorage.getItem('token'), null);
  assert.equal(auth.getCurrentUserId(), null);
  assert.equal(auth.isOwner(), false);
});

test('authService: valid JWT decodes userId and roles accurately', () => {
  globalThis.localStorage = createStorageMock();
  const auth = loadTsModule('src/features/services/authService.ts');

  const validToken = makeJwt({ userid: 9, role: ['ROLE_SUPER_ADMIN'], exp: Math.floor(Date.now() / 1000) + 3600 });
  localStorage.setItem('token', validToken);

  assert.equal(auth.isTokenExpired(validToken), false);
  assert.equal(auth.getValidToken(), validToken);
  assert.equal(auth.getCurrentUserId(), 9);
  assert.equal(auth.isAdmin(), true);
  assert.equal(auth.redirectByRole(['SUPER_ADMIN']), '/admindashboard');
  assert.equal(auth.redirectByRole(['OWNER']), '/owner-dashboard');
  assert.equal(auth.redirectByRole(['PLAYER']), '/player-dashboard');
});

test('roleService: maps user roles to auth-service endpoints and rejects HTTP errors', async () => {
  globalThis.localStorage = createStorageMock();
  localStorage.setItem('token', 'admin-jwt');

  const calls = [];
  globalThis.fetch = async (url, opts = {}) => {
    calls.push({ url, method: opts.method || 'GET' });
    if (url.includes('/api/users/5/roles/add?role=OWNER')) {
      return { ok: true, status: 200, json: async () => ({ status: '200' }) };
    }
    if (url.includes('/api/users/5/roles')) {
      return { ok: true, status: 200, json: async () => ({ userId: 5, roles: ['PLAYER', 'OWNER'] }) };
    }
    return { ok: false, status: 403, json: async () => ({ message: 'Access denied' }) };
  };

  const roleSvc = loadTsModule('src/features/services/roleService.ts');

  const assigned = await roleSvc.assignRoleToUserApi(5, 'OWNER');
  assert.equal(assigned.status, '200');
  assert.equal(calls[0].method, 'POST');
  assert.ok(calls[0].url.endsWith('/api/users/5/roles/add?role=OWNER'));

  const mapped = await roleSvc.fetchUserRolesApi(5);
  assert.equal(mapped.length, 2);
  assert.equal(mapped[1].role.name, 'OWNER');

  await assert.rejects(() => roleSvc.createRoleApi('HACKER'), /Access denied/);
});

test('courtService: deleteCourtApi falls back to INACTIVE status when DELETE returns 405', async () => {
  globalThis.localStorage = createStorageMock();
  localStorage.setItem('token', 'owner-jwt');

  const calls = [];
  globalThis.fetch = async (url, opts = {}) => {
    calls.push({ url, method: opts.method || 'GET' });
    if (opts.method === 'DELETE') {
      return { ok: false, status: 405, json: async () => ({}) };
    }
    return { ok: true, status: 200, json: async () => ({ status: 200, data: { id: 12, is_active: false } }) };
  };

  const courtSvc = loadTsModule('src/features/services/courtService.ts');
  await courtSvc.deleteCourtApi(12);

  assert.equal(calls.length, 2);
  assert.equal(calls[0].method, 'DELETE');
  assert.equal(calls[1].method, 'PUT');
  assert.ok(calls[1].url.includes('/api/court/12/status?status=false&statusStr=INACTIVE'));
});

test('courtService: fetchCourtsApi sends categoryId, venueId, isActive, and search to backend', async () => {
  globalThis.localStorage = createStorageMock();
  localStorage.setItem('token', 'admin-jwt');

  const requestedUrls = [];
  globalThis.fetch = async (url) => {
    requestedUrls.push(url);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        status: 200,
        data: [{ id: 1, venue_id: 2, category_id: 7, court_name: 'Box Pitch 1', surface_type: 'TURF', max_players: 14, is_active: true }],
      }),
    };
  };

  const courtSvc = loadTsModule('src/features/services/courtService.ts');
  const courts = await courtSvc.fetchCourtsApi({
    venueId: 2,
    categoryId: 7,
    isActive: true,
    search: 'Box',
  });

  assert.equal(courts.length, 1);
  assert.equal(courts[0].category_id, 7);
  assert.ok(requestedUrls[0].includes('venueId=2'));
  assert.ok(requestedUrls[0].includes('categoryId=7'));
  assert.ok(requestedUrls[0].includes('isActive=true'));
  assert.ok(requestedUrls[0].includes('search=Box'));
});
