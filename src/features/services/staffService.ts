import baseUrl from '../../api/Api';

export type StaffDesignation = 'MANAGER' | 'RECEPTIONIST' | 'GROUND_STAFF';

export interface StaffMember {
  id: string;
  userId: number;
  ownerId: number;
  venueId?: number | null;
  designation: StaffDesignation;
  isActive?: boolean;
  active?: boolean;
  createdAt?: string;
}

export interface CreateStaffPayload {
  userId: number;
  ownerId: number;
  venueId?: number | null;
  designation: StaffDesignation;
}

const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

export const fetchStaffByOwnerApi = async (
  ownerId: number,
  isActive?: boolean
): Promise<StaffMember[]> => {
  const qp = isActive !== undefined ? `?isActive=${isActive}` : '';
  const response = await fetch(`${baseUrl.staff}/api/staff/owner/${ownerId}${qp}`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.message || 'Failed to fetch staff members');
  }
  return Array.isArray(result) ? result : result.data || [];
};

export const createStaffApi = async (payload: CreateStaffPayload): Promise<StaffMember> => {
  const response = await fetch(`${baseUrl.staff}/api/staff/create`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({
      userId: Number(payload.userId),
      ownerId: Number(payload.ownerId),
      venueId: payload.venueId ? Number(payload.venueId) : null,
      designation: payload.designation,
      isActive: true,
    }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.message || 'Failed to create staff member');
  }
  return result.data || result;
};

export const toggleStaffStatusApi = async (staffId: string, status: boolean) => {
  const response = await fetch(`${baseUrl.staff}/api/staff/status/${staffId}/${status}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.message || 'Failed to update staff status');
  }
  return result.data || result;
};
