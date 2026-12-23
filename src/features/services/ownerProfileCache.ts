// ============================================================================
// File: ownerProfileCache.ts
// Description: Stale-while-revalidate cache, request deduplication, and
//              progressive non-blocking loader for the Owner Panel profile.
// ============================================================================

import { decodeToken, getCurrentUserId, viewProfile } from './authService';
import { getMyOwnerRequestApi } from './ProfileService';
import { fetchMyVenuesApi, type VenueItem } from './venueService';
import { fetchCourtsApi, type CourtItem } from './courtService';

export interface OwnerDocumentItem {
  id: number;
  user_id?: number;
  owner_request_id?: number;
  document_type: string;
  document_url: string;
  uploaded_at?: string;
}

export interface OwnerVerificationData {
  id?: number;
  user_id?: number;
  business_name: string;
  business_type: string;
  gstn_number: string;
  contact_email: string;
  contact_number: string;
  status: string;
  admin_remark?: string | null;
  approved_at?: string | null;
  approvedAt?: string | null;
  created_at?: string | null;
  createdAt?: string | null;
  documents?: OwnerDocumentItem[];
}

export interface OwnerPersonalData {
  name: string;
  email: string;
  phone: string;
}

export interface OwnerAccountMeta {
  id?: number | string;
  primaryRole: string;
  active: boolean;
  createdAt?: string;
}

export interface OwnerProfileSnapshot {
  personal?: OwnerPersonalData;
  accountMeta?: OwnerAccountMeta;
  verification?: OwnerVerificationData | null;
  venues?: VenueItem[];
  courts?: CourtItem[];
  updatedAt?: number;
  profileUpdatedAt?: number;
  verificationUpdatedAt?: number;
  inventoryUpdatedAt?: number;
}

export interface OwnerProgressiveCallbacks {
  onPersonal?: (personal: OwnerPersonalData, meta: OwnerAccountMeta) => void;
  onVerification?: (verification: OwnerVerificationData | null) => void;
  onInventory?: (venues: VenueItem[], courts: CourtItem[]) => void;
}

const CACHE_PREFIX = 'owner_profile_cache_v1_';
const DEFAULT_TTL_MS = 2 * 60 * 1000; // 2 minutes fresh window for background warmup
const REQUEST_TIMEOUT_MS = 15000;

const inFlightPrefetch = new Map<string, Promise<void>>();
const activeListeners = new Map<string, Set<OwnerProgressiveCallbacks>>();

const getCacheKey = (uid?: number | string | null): string => {
  const resolved = uid ?? getCurrentUserId() ?? 'anon';
  return `${CACHE_PREFIX}${resolved}`;
};

const safeParseJson = <T>(raw: string | null): T | null => {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
};

/**
 * Synchronously builds instant initial state from localStorage + JWT claims
 * so OwnerProfile renders immediately on mount without waiting for Render cold starts.
 */
export const readOwnerProfileCache = (uid?: number | string | null): OwnerProfileSnapshot => {
  const snapshot: OwnerProfileSnapshot = safeParseJson<OwnerProfileSnapshot>(
    localStorage.getItem(getCacheKey(uid))
  ) || {};

  if (!snapshot.personal || !snapshot.personal.name || !snapshot.personal.email) {
    const rawCachedUser =
      safeParseJson<Record<string, unknown>>(localStorage.getItem('user_profile')) ||
      safeParseJson<Record<string, unknown>>(localStorage.getItem('boxcricket_user')) ||
      safeParseJson<Record<string, unknown>>(localStorage.getItem('user'));
    const decoded = decodeToken();

    const fallbackName = String(
      rawCachedUser?.name ||
        rawCachedUser?.fullName ||
        rawCachedUser?.username ||
        decoded?.name ||
        decoded?.fullName ||
        ''
    );
    const fallbackEmail = String(
      rawCachedUser?.email ||
        decoded?.email ||
        (typeof decoded?.sub === 'string' && decoded.sub.includes('@') ? decoded.sub : '') ||
        ''
    );
    const fallbackPhone = String(rawCachedUser?.phone || decoded?.phone || '');

    if (fallbackName || fallbackEmail || fallbackPhone) {
      snapshot.personal = {
        name: snapshot.personal?.name || fallbackName,
        email: snapshot.personal?.email || fallbackEmail,
        phone: snapshot.personal?.phone || fallbackPhone,
      };
    }

    if (!snapshot.accountMeta) {
      const roles = Array.isArray(rawCachedUser?.roles)
        ? (rawCachedUser.roles as string[])
        : [];
      snapshot.accountMeta = {
        id:
          (rawCachedUser?.id as number | string | undefined) ??
          uid ??
          decoded?.userid ??
          decoded?.userId ??
          undefined,
        primaryRole: String(rawCachedUser?.primaryRole || roles[0] || 'OWNER'),
        active:
          rawCachedUser?.active !== undefined ? Boolean(rawCachedUser.active) : true,
        createdAt: rawCachedUser?.createdAt as string | undefined,
      };
    }
  }

  return snapshot;
};

/**
 * Merges a partial slice into the owner profile cache in localStorage.
 */
export const updateOwnerProfileCache = (
  uid: number | string | null | undefined,
  patch: Partial<OwnerProfileSnapshot>
): void => {
  try {
    const key = getCacheKey(uid);
    const existing = safeParseJson<OwnerProfileSnapshot>(localStorage.getItem(key)) || {};
    const next: OwnerProfileSnapshot = {
      ...existing,
      ...patch,
      updatedAt: Date.now(),
    };
    localStorage.setItem(key, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
};

export const isOwnerProfileCacheFresh = (
  uid?: number | string | null,
  ttlMs: number = DEFAULT_TTL_MS
): boolean => {
  const snapshot = safeParseJson<OwnerProfileSnapshot>(
    localStorage.getItem(getCacheKey(uid))
  );
  if (!snapshot?.updatedAt) return false;
  return Date.now() - snapshot.updatedAt < ttlMs;
};

/**
 * Runs a promise with an AbortController timeout so slow/cold services do not hang forever.
 */
const runWithTimeout = async <T>(
  task: (signal: AbortSignal) => Promise<T>,
  timeoutMs: number = REQUEST_TIMEOUT_MS,
  parentSignal?: AbortSignal
): Promise<T> => {
  const controller = new AbortController();
  const onParentAbort = () => controller.abort();
  if (parentSignal) {
    if (parentSignal.aborted) {
      controller.abort();
    } else {
      parentSignal.addEventListener('abort', onParentAbort, { once: true });
    }
  }

  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await task(controller.signal);
  } finally {
    window.clearTimeout(timer);
    if (parentSignal) {
      parentSignal.removeEventListener('abort', onParentAbort);
    }
  }
};

const syncPersonalToUserStorage = (personal: OwnerPersonalData, meta: OwnerAccountMeta) => {
  try {
    const raw =
      safeParseJson<Record<string, unknown>>(localStorage.getItem('user_profile')) ||
      safeParseJson<Record<string, unknown>>(localStorage.getItem('boxcricket_user')) ||
      {};
    const merged = {
      ...raw,
      id: meta.id ?? raw.id,
      name: personal.name || raw.name,
      fullName: personal.name || raw.fullName,
      username: personal.name || raw.username,
      email: personal.email || raw.email,
      phone: personal.phone || raw.phone,
      primaryRole: meta.primaryRole,
      active: meta.active,
      createdAt: meta.createdAt ?? raw.createdAt,
    };
    localStorage.setItem('user_profile', JSON.stringify(merged));
  } catch {
    // ignore
  }
};

/**
 * Fires profile, owner-verification, venues, and courts requests independently
 * (never waiting for the slowest service before updating UI) and deduplicates
 * concurrent loads for the same user ID.
 */
export const loadOwnerProfileProgressive = (options: {
  uid?: number | string | null;
  force?: boolean;
  callbacks?: OwnerProgressiveCallbacks;
}): Promise<void> => {
  const uid = options.uid ?? getCurrentUserId();
  const key = String(uid ?? 'anon');

  if (options.callbacks) {
    let listeners = activeListeners.get(key);
    if (!listeners) {
      listeners = new Set();
      activeListeners.set(key, listeners);
    }
    listeners.add(options.callbacks);
  }

  const existingLoad = inFlightPrefetch.get(key);
  if (existingLoad && !options.force) {
    return existingLoad;
  }

  const notify = (fn: (cb: OwnerProgressiveCallbacks) => void) => {
    const listeners = activeListeners.get(key);
    if (!listeners) return;
    listeners.forEach((cb) => {
      try {
        fn(cb);
      } catch {
        // ignore subscriber errors
      }
    });
  };

  const run = (async () => {
    const profilePromise = runWithTimeout((signal) => viewProfile({ signal }))
      .then((profileRes) => {
        if (!profileRes) return;
        const resolvedName =
          profileRes.name || profileRes.fullName || profileRes.username || '';
        const personal: OwnerPersonalData = {
          name: resolvedName,
          email: profileRes.email || '',
          phone: profileRes.phone || '',
        };
        const meta: OwnerAccountMeta = {
          id: profileRes.id ?? uid ?? undefined,
          primaryRole:
            profileRes.primaryRole ||
            (Array.isArray(profileRes.roles) && profileRes.roles.length > 0
              ? profileRes.roles[0]
              : 'OWNER'),
          active: profileRes.active !== undefined ? Boolean(profileRes.active) : true,
          createdAt: profileRes.createdAt,
        };
        syncPersonalToUserStorage(personal, meta);
        updateOwnerProfileCache(uid, {
          personal,
          accountMeta: meta,
          profileUpdatedAt: Date.now(),
        });
        notify((cb) => cb.onPersonal?.(personal, meta));
      })
      .catch(() => {});

    const verificationPromise = uid
      ? runWithTimeout((signal) => getMyOwnerRequestApi(uid, { signal }))
          .then((ownerReqRes) => {
            if (!ownerReqRes) return;
            const verification =
              ownerReqRes.success && ownerReqRes.data
                ? (ownerReqRes.data as OwnerVerificationData)
                : null;
            updateOwnerProfileCache(uid, {
              verification,
              verificationUpdatedAt: Date.now(),
            });
            notify((cb) => cb.onVerification?.(verification));
          })
          .catch(() => {})
      : Promise.resolve();

    const inventoryPromise = Promise.all([
      runWithTimeout((signal) => fetchMyVenuesApi(true, uid ? Number(uid) : null, { signal })).catch(
        () => null
      ),
      runWithTimeout((signal) =>
        fetchCourtsApi(uid ? { ownerId: uid } : undefined, { signal })
      ).catch(() => null),
    ])
      .then(([venuesRes, courtsRes]) => {
        if (!venuesRes && !courtsRes) return;
        const current = readOwnerProfileCache(uid);
        const venueList = venuesRes
          ? Array.isArray(venuesRes)
            ? venuesRes
            : venuesRes?.data || []
          : current.venues || [];
        const ownerVenueIds = new Set(venueList.map((v: VenueItem) => String(v.id)));
        const ownerCourts = courtsRes
          ? venueList.length > 0
            ? courtsRes.filter((c: CourtItem) => ownerVenueIds.has(String(c.venue_id)))
            : courtsRes
          : current.courts || [];

        updateOwnerProfileCache(uid, {
          venues: venueList,
          courts: ownerCourts,
          inventoryUpdatedAt: Date.now(),
        });
        notify((cb) => cb.onInventory?.(venueList, ownerCourts));
      })
      .catch(() => {});

    await Promise.allSettled([profilePromise, verificationPromise, inventoryPromise]);
  })().finally(() => {
    inFlightPrefetch.delete(key);
    activeListeners.delete(key);
  });

  inFlightPrefetch.set(key, run);
  return run;
};

/**
 * Silent background warm-up called from OwnerLayout when entering the Owner Suite.
 */
export const warmOwnerProfileCache = (
  uid?: number | string | null,
  callbacks?: OwnerProgressiveCallbacks
): void => {
  const resolvedUid = uid ?? getCurrentUserId();
  if (!resolvedUid && !localStorage.getItem('token')) return;
  if (isOwnerProfileCacheFresh(resolvedUid)) return;
  void loadOwnerProfileProgressive({ uid: resolvedUid, callbacks });
};
