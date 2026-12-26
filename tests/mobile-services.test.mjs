import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ts = require('../node_modules/typescript/lib/typescript.js');

const ROOT = path.resolve(import.meta.dirname, '..');

function createAsyncStorageMock() {
  const store = new Map();
  return {
    __esModule: true,
    default: {
      getItem: async (k) => (store.has(k) ? store.get(k) : null),
      setItem: async (k, v) => {
        store.set(k, String(v));
      },
      removeItem: async (k) => {
        store.delete(k);
      },
      multiRemove: async (keys) => {
        for (const k of keys) store.delete(k);
      },
    },
  };
}

function loadTsModule(relPath, mocks = {}) {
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
    if (specifier in mocks) return mocks[specifier];
    if (specifier.startsWith('.')) {
      const target = path.resolve(path.dirname(fullPath), specifier);
      const tsFile = fs.existsSync(`${target}.ts`)
        ? `${target}.ts`
        : fs.existsSync(`${target}.tsx`)
          ? `${target}.tsx`
          : target;
      const rel = path.relative(ROOT, tsFile);
      return loadTsModule(rel, mocks);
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
  return `${header}.${body}.sig`;
}

test('mobile auth utils: rejects and clears expired JWT tokens', async () => {
  const asyncStorage = createAsyncStorageMock();
  const auth = loadTsModule('src/utils/auth.ts', {
    '@react-native-async-storage/async-storage': asyncStorage,
  });

  const expired = makeJwt({ userid: 3, exp: Math.floor(Date.now() / 1000) - 10 });
  await asyncStorage.default.setItem('token', expired);

  assert.equal(auth.isTokenExpired(expired), true);
  const validResult = await auth.getValidToken();
  assert.equal(validResult, null);
  assert.equal(await asyncStorage.default.getItem('token'), null);

  const valid = makeJwt({ userid: 3, exp: Math.floor(Date.now() / 1000) + 3600 });
  await asyncStorage.default.setItem('token', valid);
  assert.equal(await auth.getValidToken(), valid);
});

test('mobile bookingService: formats 12h times and DD-MM-YYYY dates accurately', () => {
  const asyncStorage = createAsyncStorageMock();
  const bookingSvc = loadTsModule('src/services/bookingService.ts', {
    'expo-linking': { createURL: (p) => `boxcricket://${p}` },
    'expo-web-browser': { openAuthSessionAsync: async () => ({ type: 'cancel' }), openBrowserAsync: async () => { } },
    '@react-native-async-storage/async-storage': asyncStorage,
  });

  assert.equal(bookingSvc.convertTo24HourTime('06:00 PM'), '18:00:00');
  assert.equal(bookingSvc.convertTo24HourTime('12:00 AM'), '00:00:00');
  assert.equal(bookingSvc.convertTo24HourTime('12:30 PM'), '12:30:00');
  assert.equal(bookingSvc.convertDateToBackendFormat('24-12-2026'), '2026-12-24');
});

test('mobile bookingService: buildRazorpayCheckoutHtml safely embeds data and prevents script breakouts', () => {
  const asyncStorage = createAsyncStorageMock();
  const bookingSvc = loadTsModule('src/services/bookingService.ts', {
    'expo-linking': { createURL: (p) => `boxcricket://${p}` },
    'expo-web-browser': { openAuthSessionAsync: async () => ({ type: 'cancel' }), openBrowserAsync: async () => { } },
    '@react-native-async-storage/async-storage': asyncStorage,
  });

  const html = bookingSvc.buildRazorpayCheckoutHtml({
    bookingId: 99,
    orderId: 'order_123',
    amount: 80000,
    keyId: 'rzp_test_123',
    redirectUrl: 'boxcricket://payment-success',
    venueName: '</script><script>alert(1)</script>',
    prefill: { name: 'Ayush', email: 'a@b.com', contact: '9999999999' },
  });

  assert.equal(html.includes('</script><script>alert(1)'), false);
  assert.ok(html.includes('\\u003c/script>'));
  assert.ok(html.includes('/api/payments/callback?bookingId=99'));
  assert.ok(html.includes('redirect: true'));
  assert.ok(html.includes('webview_intent: true'));
  assert.equal(html.includes('handler:'), false);
  assert.ok(html.includes("rzp.on('payment.failed'"));
  assert.ok(html.includes('ondismiss'));
});

test('mobile bookingService: isPaymentSuccessRedirect never intercepts backend callback URL', () => {
  const asyncStorage = createAsyncStorageMock();
  const bookingSvc = loadTsModule('src/services/bookingService.ts', {
    'expo-linking': { createURL: (p) => `mobileapp://${p}` },
    'expo-web-browser': { openAuthSessionAsync: async () => ({ type: 'cancel' }), openBrowserAsync: async () => { } },
    '@react-native-async-storage/async-storage': asyncStorage,
  });

  // Backend callback POST URL contains redirectUrl=...payment-success and MUST NOT be blocked
  assert.equal(
    bookingSvc.isPaymentSuccessRedirect(
      'https://backend-booking-service-m0t4.onrender.com/api/payments/callback?bookingId=99&redirectUrl=mobileapp%3A%2F%2Fpayment-success',
      'mobileapp://payment-success'
    ),
    false
  );
  assert.equal(
    bookingSvc.isPaymentSuccessRedirect(
      'https://checkout.razorpay.com/v1/checkout.js?next=payment-success',
      'mobileapp://payment-success'
    ),
    false
  );

  // Actual app return URLs MUST be intercepted
  assert.equal(
    bookingSvc.isPaymentSuccessRedirect('mobileapp://payment-success?bookingId=99', 'mobileapp://payment-success'),
    true
  );
  assert.equal(
    bookingSvc.isPaymentSuccessRedirect('boxcricket://payment-success', 'mobileapp://payment-success'),
    true
  );
  assert.equal(
    bookingSvc.isPaymentSuccessRedirect('exp+mobileapp://payment-success?bookingId=99', 'mobileapp://payment-success'),
    true
  );
  assert.equal(
    bookingSvc.isPaymentSuccessRedirect('https://myapp.example.com/payment-success?bookingId=99'),
    true
  );
});

test('mobile bookingService: isSlotOverlappingBookings ignores cancelled/expired holds and detects conflicts', () => {
  const asyncStorage = createAsyncStorageMock();
  const bookingSvc = loadTsModule('src/services/bookingService.ts', {
    'expo-linking': { createURL: (p) => `mobileapp://${p}` },
    'expo-web-browser': { openAuthSessionAsync: async () => ({ type: 'cancel' }), openBrowserAsync: async () => { } },
    '@react-native-async-storage/async-storage': asyncStorage,
  });

  const nowMs = new Date('2026-12-26T10:00:00').getTime();
  const existing = [
    // Confirmed 18:00-20:00
    { bookingDate: '2026-12-26', startTime: '18:00:00', duration: 2, bookingStatus: 'CONFIRMED', paymentStatus: 'SUCCESS' },
    // Cancelled 16:00-17:00
    { bookingDate: '2026-12-26', startTime: '16:00:00', duration: 1, bookingStatus: 'CANCELLED', paymentStatus: 'CANCELLED' },
    // Expired pending hold 15:00-16:00 (20 mins old)
    { bookingDate: '2026-12-26', startTime: '15:00:00', duration: 1, bookingStatus: 'PENDING', paymentStatus: 'PENDING', createdAt: '2026-12-26T09:40:00' },
    // Fresh pending hold 20:00-21:00 (2 mins old)
    { bookingDate: '2026-12-26', startTime: '20:00:00', duration: 1, bookingStatus: 'PENDING', paymentStatus: 'PENDING', createdAt: '2026-12-26T09:58:00' },
  ];

  assert.equal(bookingSvc.isSlotOverlappingBookings('26-12-2026', '07:00 PM', 1, existing, nowMs), true);
  assert.equal(bookingSvc.isSlotOverlappingBookings('26-12-2026', '05:00 PM', 2, existing, nowMs), true);
  assert.equal(bookingSvc.isSlotOverlappingBookings('26-12-2026', '04:00 PM', 1, existing, nowMs), false);
  assert.equal(bookingSvc.isSlotOverlappingBookings('26-12-2026', '03:00 PM', 1, existing, nowMs), false);
  assert.equal(bookingSvc.isSlotOverlappingBookings('26-12-2026', '08:00 PM', 1, existing, nowMs), true);
  assert.equal(bookingSvc.isSlotOverlappingBookings('26-12-2026', '09:00 PM', 1, existing, nowMs), false);
});
