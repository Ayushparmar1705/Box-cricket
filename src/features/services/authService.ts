import Api from '../../api/Api';

// ============================================================================
// 1. DATA TYPES (Simple interfaces for students)
// ============================================================================

export interface User {
  id?: number | string;
  username: string;
  fullName?: string;
  email: string;
  phone?: string;
  roles?: string[];
}

export type UserProfile = User;

export interface RegisterData {
  username?: string;
  name?: string;
  fullName?: string;
  email: string;
  phone: string;
  password: string;
}

export type PlayerRegisterData = RegisterData;

// ============================================================================
// 2. AUTHENTICATION APIS (Login & Create Account)
// ============================================================================

/**
 * 1. Login Function
 * Sends email and password to the backend server.
 */
export const loginUser = async (email: string, password: string) => {
  const response = await fetch(`${Api.auth}/api/users/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Login failed');
  }

  return data;
};

// Aliases for compatibility with other files
export const loginAdmin = loginUser;
export const loginPlayer = loginUser;

/**
 * 2. Create Account (Sign Up) Function
 * Sends user registration details to the backend server.
 */
export const createAccount = async (form: RegisterData) => {
  const userName = form.username || form.name || '';
  const response = await fetch(`${Api.auth}/api/users/create`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: userName,
      fullName: form.fullName || userName,
      email: form.email,
      phone: form.phone,
      password: form.password,
      roles: ['PLAYER'],
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Registration failed');
  }

  return data;
};

// Aliases for compatibility
export const registerPlayer = createAccount;
export const createProfile = createAccount;

// ============================================================================
// 3. ROLE REDIRECTION FUNCTION
// Only one single function for redirecting based on roles!
// ============================================================================

/**
 * Checks the roles array from DB/login response and returns the dashboard URL.
 * - If contains OWNER -> '/owner-dashboard'
 * - If contains ADMIN -> '/admindashboard'
 * - Default -> '/player-dashboard'
 */
export const redirectByRole = (roles: string[] | string): string => {
  const roleArray = Array.isArray(roles) ? roles : [roles];
  const cleanRoles = roleArray.map((r) => {
    const roleStr = typeof r === 'string' ? r : (r as any)?.name || '';
    return roleStr.toUpperCase().replace(/^ROLE_/, '');
  });

  if (cleanRoles.includes('ADMIN') || cleanRoles.includes('SUPERADMIN') || cleanRoles.includes('SUPER_ADMIN')) {
    return '/admindashboard';
  }

  if (cleanRoles.includes('OWNER') || cleanRoles.includes('TURF_OWNER')) {
    return '/owner-dashboard';
  }

  return '/player-dashboard';
};

// ============================================================================
// 4. PROFILE & LOGOUT HELPERS
// ============================================================================

/**
 * Fetch profile of currently logged-in user using the token header.
 */
export const viewProfile = async (options?: { signal?: AbortSignal }) => {
  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error('Please login first');
  }

  const response = await fetch(`${Api.auth}/api/users/profile`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    signal: options?.signal,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Could not load profile');
  }

  return data;
};

/**
 * Update logged-in user's profile (name, phone)
 */
export const updateProfileApi = async (payload: { name?: string; phone?: string }) => {
  const token = localStorage.getItem('token');
  if (!token) {
    throw new Error('Please login first');
  }

  const response = await fetch(`${Api.auth}/api/users/profile`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'Could not update profile');
  }
  return data;
};

/**
 * Change logged-in user's password
 */
export const changePasswordApi = async (payload: { currentPassword: string; newPassword: string }) => {
  const token = localStorage.getItem('token');
  if (!token) {
    throw new Error('Please login first');
  }

  const response = await fetch(`${Api.auth}/api/users/change-password`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'Could not change password');
  }
  return data;
};

/**
 * Logout: Simply clear all stored session data from localStorage.
 */
export const logoutUser = (): void => {
  localStorage.clear();
};

// ============================================================================
// 5. CURRENT USER & SESSION HELPERS
// ============================================================================

/**
 * Safely decodes JWT token payload from Base64
 */
export const decodeToken = (token?: string | null): any => {
  const t = token || localStorage.getItem('token');
  if (!t) return null;
  try {
    const parts = t.split('.');
    if (parts.length !== 3) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    try {
      return JSON.parse(atob(t.split('.')[1]));
    } catch {
      return null;
    }
  }
};

/**
 * Returns true if the JWT token is missing, malformed, or expired.
 */
export const isTokenExpired = (token?: string | null): boolean => {
  const t = token ?? localStorage.getItem('token');
  if (!t) return true;
  const decoded = decodeToken(t);
  if (!decoded) return true;
  if (typeof decoded.exp === 'number') {
    return decoded.exp * 1000 <= Date.now();
  }
  return false;
};

/**
 * Returns the stored JWT if present and not expired, otherwise clears auth storage and returns null.
 */
export const getValidToken = (): string | null => {
  const token = localStorage.getItem('token');
  if (!token) return null;
  if (isTokenExpired(token)) {
    localStorage.removeItem('token');
    localStorage.removeItem('roles');
    localStorage.removeItem('userId');
    localStorage.removeItem('boxcricket_user');
    return null;
  }
  return token;
};

/**
 * Returns current logged-in user ID as number, or null
 */
export const getCurrentUserId = (): number | null => {
  // 1. From JWT token claims (userid or userId or sub)
  const token = getValidToken();
  const decoded = token ? decodeToken(token) : null;
  if (decoded) {
    const rawId = decoded.userid ?? decoded.userId ?? decoded.id;
    if (rawId !== undefined && rawId !== null && !isNaN(Number(rawId))) {
      return Number(rawId);
    }
  }

  // 2. From stored user JSON in localStorage
  const userStr =
    localStorage.getItem('boxcricket_user') ||
    localStorage.getItem('user_profile') ||
    localStorage.getItem('user');

  if (userStr) {
    try {
      const u = JSON.parse(userStr);
      const rawId = u.id ?? u.userId ?? u.userid;
      if (rawId !== undefined && rawId !== null && !isNaN(Number(rawId))) {
        return Number(rawId);
      }
    } catch {
      // ignore
    }
  }

  return null;
};

const pickCanonicalSingleRole = (rawRoles: string[]): string[] => {
  const normalized = rawRoles
    .map((x) => (typeof x === 'string' ? x : '').toUpperCase().replace(/^ROLE_/, '').trim())
    .filter(Boolean);
  if (normalized.length === 0) return [];
  const priority = ['SUPER_ADMIN', 'SUPERADMIN', 'ADMIN', 'OWNER', 'TURF_OWNER', 'STAFF', 'PLAYER'];
  const picked = priority.find((p) => normalized.includes(p)) || normalized[0];
  return [picked];
};

/**
 * Returns the single canonical uppercase role wrapped in an array for compatibility.
 */
export const getCurrentUserRoles = (): string[] => {
  const token = getValidToken();
  const decoded = token ? decodeToken(token) : null;
  if (decoded) {
    const r = decoded.role || decoded.roles;
    if (r) {
      const rArr = Array.isArray(r) ? r : [r];
      return pickCanonicalSingleRole(rArr.map((x: any) => (typeof x === 'string' ? x : x?.name || '')));
    }
  }

  const rolesStr = localStorage.getItem('roles');
  if (rolesStr) {
    try {
      const roles = JSON.parse(rolesStr);
      const rArr = Array.isArray(roles) ? roles : [roles];
      return pickCanonicalSingleRole(rArr.map((x: any) => (typeof x === 'string' ? x : x?.name || '')));
    } catch {
      // ignore
    }
  }

  return [];
};

/**
 * Checks if current logged in user has OWNER role
 */
export const isOwner = (): boolean => {
  const roles = getCurrentUserRoles();
  return roles.some((r) => r.includes('OWNER'));
};

/**
 * Checks if current logged in user has ADMIN / SUPER_ADMIN role
 */
export const isAdmin = (): boolean => {
  const roles = getCurrentUserRoles();
  return roles.some((r) => r.includes('ADMIN'));
};

const userNameCache = new Map<number, string>();

/**
 * Fetches and caches display names for a set of user IDs via auth-service.
 * Used as a fallback for legacy bookings created before userName was persisted.
 */
export const fetchUserNamesMapApi = async (userIds: number[]): Promise<Map<number, string>> => {
  const result = new Map<number, string>();
  const uniqueIds = Array.from(new Set(userIds.filter((id) => Number.isFinite(id) && id > 0)));
  const missingIds: number[] = [];

  uniqueIds.forEach((id) => {
    const cached = userNameCache.get(id);
    if (cached) {
      result.set(id, cached);
    } else {
      missingIds.push(id);
    }
  });

  const token = getValidToken();
  if (!token || missingIds.length === 0) {
    return result;
  }

  await Promise.all(
    missingIds.map(async (id) => {
      try {
        const res = await fetch(`${Api.auth}/api/users/${id}`, {
          method: 'GET',
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
        });
        if (!res.ok) return;
        const data = await res.json().catch(() => null);
        const resolvedName = String(data?.name || data?.fullName || '').trim();
        if (resolvedName) {
          userNameCache.set(id, resolvedName);
          result.set(id, resolvedName);
        }
      } catch {
        // Non-blocking fallback
      }
    })
  );

  return result;
};

