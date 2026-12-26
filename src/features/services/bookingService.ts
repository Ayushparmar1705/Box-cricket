import baseUrl from '../../api/Api';

export interface BackendBookingItem {
  id: number;
  userId: number;
  userName?: string;
  venueId: number;
  courtId: number;
  venueName?: string;
  courtName?: string;
  bookingDate: string;
  startTime: string;
  duration: number;
  total: number;
  bookingStatus: string;
  paymentStatus: string;
  cancelledBy?: number | null;
  cancellationReason?: string | null;
  createdAt?: string;
}

const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
};

export const fetchAllBookingsApi = async (): Promise<BackendBookingItem[]> => {
  const response = await fetch(`${baseUrl.booking}/api/bookings`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    throw new Error('Failed to fetch bookings');
  }
  const data = await response.json();
  return Array.isArray(data) ? data : data?.data || [];
};

export const cancelBookingApi = async (
  bookingId: number | string,
  cancelledBy: number = 1,
  reason: string = 'Cancelled by owner'
) => {
  const qp = new URLSearchParams({
    cancelledBy: String(cancelledBy),
    reason,
  });
  const response = await fetch(`${baseUrl.booking}/api/bookings/${bookingId}/cancel?${qp.toString()}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(errText || 'Failed to cancel booking');
  }
  return await response.json();
};

export interface OwnerSlotBlockPayload {
  userId: number;
  userName?: string;
  venueId: number;
  courtId: number;
  bookingDate: string; // YYYY-MM-DD
  startTime: string;   // HH:mm:ss
  duration: number;
  total: number;
  cancellationReason?: string;
}

export const createOwnerSlotBlockApi = async (
  payload: OwnerSlotBlockPayload,
  type: 'WALK_IN' | 'MAINTENANCE'
) => {
  const response = await fetch(`${baseUrl.booking}/api/bookings/owner-block?type=${type}`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(errText || 'Failed to create slot block');
  }
  return await response.json();
};

export interface OwnerNotificationItem {
  bookingId: number;
  venueId: number;
  courtId: number;
  userId?: number;
  userName?: string;
  status: string;
  amount: number;
  bookingDate: string;
  startTime: string;
  createdAt?: string;
  message: string;
}

export interface VenuePayoutItem {
  venueId: number;
  totalBookings: number;
  grossAmount: number;
  platformFee: number;
  netPayout: number;
  lastBookingDate?: string;
  settlementStatus: string;
}

export interface OwnerSummaryResponse {
  notifications: OwnerNotificationItem[];
  upcomingToday: BackendBookingItem[];
  payoutSummary: {
    totalGrossRevenue: number;
    totalPlatformFee: number;
    totalNetPayout: number;
    venuePayouts: VenuePayoutItem[];
  };
}

export const fetchOwnerSummaryApi = async (venueIds: number[]): Promise<OwnerSummaryResponse> => {
  const qp = venueIds.length > 0 ? `?venueIds=${venueIds.join(',')}` : '';
  const response = await fetch(`${baseUrl.booking}/api/bookings/owner-summary${qp}`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    throw new Error('Failed to fetch owner notifications & payouts');
  }
  return await response.json();
};

export const checkInBookingApi = async (bookingId: number | string) => {
  const response = await fetch(`${baseUrl.booking}/api/bookings/${bookingId}/checkin`, {
    method: 'PUT',
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(errText || 'Failed to check in booking');
  }
  return await response.json();
};
