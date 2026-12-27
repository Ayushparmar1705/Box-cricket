import { useState, useEffect, useCallback } from 'react';
import { logoutUser, type UserProfile } from '../features/services/authService';

const readStoredAuth = (): { roles: string[]; user: UserProfile | null } => {
  let currentRoles: string[] = [];
  let currentUser: UserProfile | null = null;

  try {
    const userStr = localStorage.getItem('boxcricket_user');
    if (userStr) {
      currentUser = JSON.parse(userStr) as UserProfile;
      if (Array.isArray(currentUser?.roles)) {
        currentRoles = currentUser.roles.map((r: unknown) =>
          typeof r === 'string' ? r : (r as { name?: string })?.name || ''
        ).filter(Boolean);
      }
    }

    if (currentRoles.length === 0) {
      const rolesStr = localStorage.getItem('roles');
      if (rolesStr) {
        const parsed = JSON.parse(rolesStr);
        if (Array.isArray(parsed)) currentRoles = parsed.filter(Boolean);
      }
    }

    if (currentRoles.length > 1) {
      const priority = ['SUPER_ADMIN', 'SUPERADMIN', 'ADMIN', 'OWNER', 'TURF_OWNER', 'STAFF', 'PLAYER'];
      const upper = currentRoles.map((r) => String(r).toUpperCase().replace(/^ROLE_/, ''));
      const chosen = priority.find((p) => upper.includes(p)) || upper[0];
      currentRoles = [chosen];
    }
  } catch {
    // ignore JSON errors
  }

  return { roles: currentRoles, user: currentUser };
};

export const useAuthRoles = () => {
  const [roles, setRoles] = useState<string[]>(() => readStoredAuth().roles);
  const [user, setUser] = useState<UserProfile | null>(() => readStoredAuth().user);

  const refreshAuth = useCallback(() => {
    const next = readStoredAuth();
    setRoles(next.roles);
    setUser(next.user);
  }, []);

  useEffect(() => {
    window.addEventListener('storage', refreshAuth);
    return () => window.removeEventListener('storage', refreshAuth);
  }, [refreshAuth]);

  const hasRole = useCallback((role: string) => {
    return roles.map((r) => r.toUpperCase()).includes(role.toUpperCase());
  }, [roles]);

  const hasAnyRole = useCallback((requiredRoles: string[]) => {
    const uppercaseRoles = roles.map((r) => r.toUpperCase());
    return requiredRoles.some((r) => uppercaseRoles.includes(r.toUpperCase()));
  }, [roles]);

  const logout = useCallback(() => {
    logoutUser();
    setRoles([]);
    setUser(null);
  }, []);

  return {
    roles,
    primaryRole: roles[0] || 'GUEST',
    user,
    hasRole,
    hasAnyRole,
    refreshAuth,
    logout,
  };
};

export default useAuthRoles;
