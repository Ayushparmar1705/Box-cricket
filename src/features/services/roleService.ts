import baseUrl from '../../api/Api';

export interface RoleModel {
  id: string | number;
  name: string;
  description?: string;
  isSystem?: boolean;
  createdAt?: string;
}

export interface UserRoleMapping {
  id: {
    userId: number;
    roleId: string | number;
  };
  role: {
    name: string;
    description?: string;
  };
  userId?: number;
  roleId?: string | number;
  roleName?: string;
}

const getAuthHeaders = (withJson = false): Record<string, string> => {
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (withJson) headers['Content-Type'] = 'application/json';
  return headers;
};

const parseJsonSafe = async (res: Response): Promise<Record<string, unknown>> => {
  try {
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
};

export const fetchAllRolesApi = async (): Promise<RoleModel[]> => {
  const res = await fetch(`${baseUrl.auth}/api/roles`, {
    headers: getAuthHeaders(),
  });
  const data = await res.json().catch(() => []);
  if (!res.ok) {
    throw new Error((data as { message?: string })?.message || 'Failed to load roles');
  }
  return Array.isArray(data) ? data : (data as { data?: RoleModel[] }).data || [];
};

export const createRoleApi = async (name: string, description?: string): Promise<RoleModel> => {
  const res = await fetch(`${baseUrl.auth}/api/roles`, {
    method: 'POST',
    headers: getAuthHeaders(true),
    body: JSON.stringify({ name, description }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error((data.message as string) || 'Failed to create role');
  }
  return data as unknown as RoleModel;
};

export const deleteRoleApi = async (id: number | string): Promise<Record<string, unknown>> => {
  const res = await fetch(`${baseUrl.auth}/api/roles/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(
      (data.message as string) ||
        (res.status === 404 || res.status === 405
          ? 'Master role deletion is not supported by the backend API.'
          : 'Failed to delete role')
    );
  }
  return data;
};

export const assignRoleToUserApi = async (
  userId: number | string,
  roleName: string
): Promise<Record<string, unknown>> => {
  const res = await fetch(
    `${baseUrl.auth}/api/users/${userId}/roles/add?role=${encodeURIComponent(roleName.toUpperCase())}`,
    {
      method: 'POST',
      headers: getAuthHeaders(true),
    }
  );
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error((data.message as string) || 'Failed to assign role to user');
  }
  return data;
};

export const removeRoleFromUserApi = async (
  userId: number | string,
  roleName: string
): Promise<Record<string, unknown>> => {
  const res = await fetch(
    `${baseUrl.auth}/api/users/${userId}/roles/${encodeURIComponent(roleName.toUpperCase())}`,
    {
      method: 'DELETE',
      headers: getAuthHeaders(),
    }
  );
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error((data.message as string) || 'Failed to remove role from user');
  }
  return data;
};

export const fetchUserRolesApi = async (userId: number | string): Promise<UserRoleMapping[]> => {
  const res = await fetch(`${baseUrl.auth}/api/users/${userId}/roles`, {
    headers: getAuthHeaders(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { message?: string })?.message || 'Failed to fetch user roles');
  }

  const rawRoles = Array.isArray(data)
    ? data
    : ((data as { roles?: unknown[] }).roles || []);

  return rawRoles.map((entry, idx) => {
    if (typeof entry === 'string') {
      return {
        id: { userId: Number(userId), roleId: entry || idx },
        role: { name: entry },
      };
    }
    const obj = entry as { id?: number | string; name?: string; description?: string; role?: { name?: string; description?: string } };
    const roleName = obj.role?.name || obj.name || 'UNKNOWN';
    return {
      id: { userId: Number(userId), roleId: obj.id ?? roleName },
      role: {
        name: roleName,
        description: obj.role?.description || obj.description,
      },
    };
  });
};
