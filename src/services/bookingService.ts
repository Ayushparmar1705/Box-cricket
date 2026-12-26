import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import LIVE_URL from '../../Api';
import { getValidToken } from '../utils/auth';

// -------------------------------------------------------------
// 1. DATA TYPES (Simple definitions of what our data looks like)
// -------------------------------------------------------------
export interface BookingItem {
  id?: number;
  bookingid?: number;
  userId: number;
  userName?: string;
  venueId: number;
  ownerId?: number;
  courtId: number;
  bookingDate: string; // "YYYY-MM-DD" e.g., "2026-11-17"
  startTime: string;   // "HH:mm:ss" e.g., "18:00:00"
  duration: number;    // hours, e.g., 1 or 2
  total: number;       // total price, e.g., 1200
  bookingStatus?: string; // "PENDING", "CONFIRMED", "CANCELLED"
  venueName?: string;
  courtName?: string;
}

// -------------------------------------------------------------
// Helper: Get Base URL for Booking Service
// -------------------------------------------------------------
const BASE_URL = LIVE_URL.booking_service || 'https://backend-booking-service-m0t4.onrender.com';
const DEFAULT_REQUEST_TIMEOUT_MS = 75000;

export interface RazorpayPrefill {
  name?: string;
  email?: string;
  contact?: string;
}

export interface CheckoutOrderSession {
  bookingId: number;
  orderId: string;
  amount: number;
  keyId: string;
  redirectUrl: string;
  checkoutUrl: string;
  checkoutHtml: string;
  baseUrl: string;
}

const parseResponsePayload = async (response: Response): Promise<any> => {
  const rawText = await response.text();
  if (!rawText) return null;
  try {
    return JSON.parse(rawText);
  } catch {
    return { message: rawText };
  }
};

const fetchWithTimeout = async (
  url: string,
  options: RequestInit = {},
  timeoutMs: number = DEFAULT_REQUEST_TIMEOUT_MS
): Promise<Response> => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } catch (error: any) {
    if (error?.name === 'AbortError') {
      throw new Error(
        'Booking server took too long to respond. Please wait a moment and try again.'
      );
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
};

/**
 * Sends a lightweight background ping to wake the Render booking service
 * before the user taps Confirm Booking.
 */
export const warmBookingService = () => {
  fetchWithTimeout(`${BASE_URL}/api/bookings/0`, { method: 'GET' }, 75000).catch(() => { });
};

const safeJsonEmbed = (value: unknown): string =>
  JSON.stringify(value ?? '')
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

/**
 * Checks whether a WebView navigation URL is the actual app return deep-link
 * (e.g. mobileapp://payment-success) rather than a backend callback URL whose
 * query string happens to include redirectUrl=...payment-success.
 */
export const isPaymentSuccessRedirect = (
  rawUrl: string,
  redirectUrl?: string
): boolean => {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();
  const lower = trimmed.toLowerCase();

  // Never intercept Razorpay hosts or backend payment callback/checkout endpoints
  if (
    lower.includes('/api/payments/callback') ||
    lower.includes('/api/payments/checkout') ||
    lower.includes('checkout.razorpay.com') ||
    lower.includes('api.razorpay.com')
  ) {
    return false;
  }

  if (redirectUrl) {
    const normalizedRedirect = redirectUrl.split('#')[0].split('?')[0].toLowerCase();
    if (normalizedRedirect && lower.startsWith(normalizedRedirect)) {
      return true;
    }
  }

  const appSchemes = [
    'mobileapp://payment-success',
    'boxcricket://payment-success',
    'exp+mobileapp://payment-success',
  ];
  if (appSchemes.some((prefix) => lower.startsWith(prefix))) {
    return true;
  }

  try {
    const parsed = new URL(trimmed);
    const pathname = parsed.pathname.toLowerCase();
    if (
      (parsed.protocol === 'exp:' || parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      (pathname === '/payment-success' || pathname.endsWith('/payment-success'))
    ) {
      return true;
    }
  } catch {
    // ignore malformed URL
  }

  return false;
};

/**
 * Builds self-contained Razorpay Checkout HTML for native WebView so payment
 * opens immediately without a second Render cold-start round-trip.
 * Uses callback_url + redirect: true + webview_intent: true (without handler,
 * since Razorpay treats callback_url and handler as mutually exclusive).
 */
export const buildRazorpayCheckoutHtml = (params: {
  bookingId: number;
  orderId: string;
  amount: number;
  keyId: string;
  redirectUrl: string;
  venueName?: string;
  prefill?: RazorpayPrefill;
}): string => {
  const amountInPaise = Math.round(Number(params.amount) || 0);
  const amountInRupees = Math.round(amountInPaise / 100);
  const queryParts = [`bookingId=${encodeURIComponent(String(params.bookingId))}`];
  if (params.redirectUrl) {
    queryParts.push(`redirectUrl=${encodeURIComponent(params.redirectUrl)}`);
  }
  const callbackEndpoint = `${BASE_URL}/api/payments/callback?${queryParts.join('&')}`;
  const merchantName = params.venueName || 'Box Cricket Turf';
  const cleanDigits = (params.prefill?.contact || '').replace(/\D/g, '');
  const cleanContact =
    cleanDigits.length > 10 && cleanDigits.startsWith('91')
      ? cleanDigits.slice(-10)
      : cleanDigits;

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Razorpay Checkout</title>
  <script src="https://checkout.razorpay.com/v1/checkout.js" onerror="window.__rzpLoadFailed=true;"></script>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      margin: 0;
      background: #F3F4F6;
      padding: 16px;
      box-sizing: border-box;
    }
    .box {
      background: #FFFFFF;
      border-radius: 16px;
      padding: 28px 24px;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.08);
      text-align: center;
      max-width: 340px;
      width: 100%;
    }
    .title { font-size: 20px; font-weight: 700; color: #183D30; margin-bottom: 6px; }
    .sub { color: #6B7280; font-size: 14px; margin: 0 0 16px; line-height: 1.4; }
    .amount { font-size: 30px; font-weight: 800; color: #10B981; margin: 12px 0 22px; }
    .pay-btn {
      background: #183D30;
      color: #FFFFFF;
      border: none;
      padding: 14px 20px;
      border-radius: 10px;
      font-size: 16px;
      font-weight: 700;
      width: 100%;
      cursor: pointer;
    }
    .pay-btn:disabled { opacity: 0.6; }
  </style>
</head>
<body>
  <div class="box" id="content">
    <div class="title">Box Cricket Booking</div>
    <p class="sub">Booking #BC-${Number(params.bookingId)}</p>
    <div class="amount">&#8377;${amountInRupees}</div>
    <button class="pay-btn" id="pay-btn" type="button">Pay with Razorpay</button>
  </div>
  <script>
    (function () {
      var callbackUrl = ${safeJsonEmbed(callbackEndpoint)};
      var keyId = ${safeJsonEmbed(params.keyId)};
      var orderId = ${safeJsonEmbed(params.orderId)};
      var bookingId = ${Number(params.bookingId)};
      var amount = ${amountInPaise};
      var merchantName = ${safeJsonEmbed(merchantName)};
      var prefill = ${safeJsonEmbed({
    name: params.prefill?.name?.trim() || '',
    email: params.prefill?.email?.trim() || '',
    contact: cleanContact,
  })};
      var isOpening = false;

      function postToApp(payload) {
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(JSON.stringify(payload));
        }
      }

      function showError(msg) {
        isOpening = false;
        var el = document.getElementById('content');
        el.innerHTML =
          '<div class="title" style="color:#DC2626;">Payment Error</div>' +
          '<p class="sub"></p>' +
          '<button class="pay-btn" type="button" id="retry-btn">Retry Payment</button>';
        el.querySelector('p').textContent = msg;
        document.getElementById('retry-btn').addEventListener('click', launchRazorpay);
        postToApp({ type: 'PAYMENT_FAILED', bookingId: bookingId, message: msg });
      }

      function launchRazorpay() {
        if (isOpening) return;
        if (window.__rzpLoadFailed || typeof Razorpay === 'undefined') {
          showError('Unable to load Razorpay Checkout. Check your internet connection and tap Retry.');
          return;
        }
        try {
          isOpening = true;
          var options = {
            key: keyId,
            amount: amount,
            currency: 'INR',
            name: merchantName,
            description: 'Court Booking #BC-' + bookingId,
            order_id: orderId,
            prefill: prefill,
            callback_url: callbackUrl,
            redirect: true,
            webview_intent: true,
            retry: { enabled: true, max_count: 3 },
            modal: {
              ondismiss: function () {
                isOpening = false;
                postToApp({ type: 'PAYMENT_DISMISSED', bookingId: bookingId });
              }
            },
            theme: { color: '#183D30' }
          };
          var rzp = new Razorpay(options);
          rzp.on('payment.failed', function (resp) {
            var reason = (resp && resp.error && (resp.error.description || resp.error.reason)) || 'Payment failed.';
            showError(reason);
          });
          rzp.open();
        } catch (err) {
          showError((err && err.message) || 'Could not initialize Razorpay checkout.');
        }
      }

      window.__retryRazorpay = launchRazorpay;
      document.getElementById('pay-btn').addEventListener('click', launchRazorpay);
      window.addEventListener('pageshow', function () { isOpening = false; });
      if (document.readyState === 'complete') {
        setTimeout(launchRazorpay, 120);
      } else {
        window.addEventListener('load', function () {
          setTimeout(launchRazorpay, 120);
        });
      }
    })();
  </script>
</body>
</html>`;
};

// -------------------------------------------------------------
// 2. HELPER: Format 12-hour time ("06:00 PM") to 24-hour ("18:00:00")
// -------------------------------------------------------------
export const convertTo24HourTime = (time12h: string): string => {
  if (!time12h) return '18:00:00';
  const parts = time12h.trim().split(' ');
  if (parts.length < 2) return time12h; // already 24h

  const [time, period] = parts;
  let [hours, minutes] = time.split(':');
  let h = parseInt(hours, 10);

  if (period.toUpperCase() === 'PM' && h < 12) h += 12;
  if (period.toUpperCase() === 'AM' && h === 12) h = 0;

  const hh = String(h).padStart(2, '0');
  const mm = minutes ? minutes.padStart(2, '0') : '00';
  return `${hh}:${mm}:00`;
};

// -------------------------------------------------------------
// 3. HELPER: Format "DD-MM-YYYY" to backend "YYYY-MM-DD"
// -------------------------------------------------------------
export const convertDateToBackendFormat = (dateStr: string): string => {
  if (!dateStr) return new Date().toISOString().split('T')[0];
  const parts = dateStr.split('-');
  // If DD-MM-YYYY, reverse to YYYY-MM-DD
  if (parts.length === 3 && parts[0].length === 2 && parts[2].length === 4) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  return dateStr;
};

// -------------------------------------------------------------
// 4. API CALL: Create a new booking
// -------------------------------------------------------------
export const createBooking = async (bookingData: {
  userId: number;
  userName?: string;
  venueId: number;
  ownerId?: number;
  courtId: number;
  venueName?: string;
  courtName?: string;
  bookingDate: string; // "YYYY-MM-DD"
  startTime: string;   // "HH:mm:ss"
  duration: number;
  total: number;
}) => {
  try {
    const token = await getValidToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetchWithTimeout(`${BASE_URL}/api/bookings`, {
      method: 'POST',
      headers,
      body: JSON.stringify(bookingData),
    });

    const data = await parseResponsePayload(response);

    if (!response.ok) {
      // Backend returned error message (e.g., "Slot already booked")
      const errMsg =
        data?.message || data?.error || (typeof data === 'string' ? data : 'Failed to create booking');
      throw new Error(errMsg);
    }

    return data;
  } catch (error: any) {
    console.error('Error in createBooking:', error.message);
    throw error;
  }
};

// -------------------------------------------------------------
// 5. API CALL: Fetch all bookings for a user
// -------------------------------------------------------------
export const getUserBookings = async (userId: number) => {
  try {
    const token = await getValidToken();
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetchWithTimeout(
      `${BASE_URL}/api/bookings/user/${userId}`,
      {
        method: 'GET',
        headers,
      }
    );

    if (!response.ok) {
      throw new Error('Failed to load bookings');
    }

    const data = await parseResponsePayload(response);
    return Array.isArray(data) ? data : [];
  } catch (error: any) {
    console.error('Error in getUserBookings:', error.message);
    return [];
  }
};

const PENDING_HOLD_MINUTES = 15;

const parseLocalDateTime = (dateStr: string, timeStr: string): Date | null => {
  const isoDate = convertDateToBackendFormat(dateStr);
  const dParts = isoDate.split('-').map(Number);
  const tParts = convertTo24HourTime(timeStr).split(':').map(Number);
  if (dParts.length !== 3 || dParts.some((n) => !Number.isFinite(n))) return null;
  const hh = Number.isFinite(tParts[0]) ? tParts[0] : 0;
  const mm = Number.isFinite(tParts[1]) ? tParts[1] : 0;
  return new Date(dParts[0], dParts[1] - 1, dParts[2], hh, mm, 0, 0);
};

/**
 * Checks whether a candidate slot overlaps any active (non-cancelled, non-failed,
 * non-expired pending hold) booking returned by the backend.
 */
export const isSlotOverlappingBookings = (
  dateStr: string,
  startTime12h: string,
  durationHours: number,
  bookings: any[],
  nowMs: number = Date.now()
): boolean => {
  if (!Array.isArray(bookings) || bookings.length === 0) return false;
  const newStart = parseLocalDateTime(dateStr, startTime12h);
  if (!newStart) return false;
  const safeDuration = durationHours > 0 ? durationHours : 1;
  const newEndMs = newStart.getTime() + safeDuration * 60 * 60 * 1000;
  const newStartMs = newStart.getTime();

  return bookings.some((b) => {
    const bStatus = String(b?.bookingStatus || b?.booking_status || '').toUpperCase();
    const pStatus = String(b?.paymentStatus || b?.payment_status || 'PENDING').toUpperCase();
    if (bStatus === 'CANCELLED' || bStatus === 'FAILED') return false;

    if (bStatus === 'PENDING' && pStatus === 'PENDING' && b?.createdAt) {
      const createdMs = new Date(b.createdAt).getTime();
      if (Number.isFinite(createdMs) && nowMs - createdMs >= PENDING_HOLD_MINUTES * 60 * 1000) {
        return false;
      }
    }

    const existingDate = b?.bookingDate || b?.booking_date || dateStr;
    const existingTime = b?.startTime || b?.start_time;
    if (!existingTime) return false;

    const existingStart = parseLocalDateTime(existingDate, existingTime);
    if (!existingStart) return false;
    const existingDuration = Number(b?.duration || 1) > 0 ? Number(b.duration) : 1;
    const existingStartMs = existingStart.getTime();
    const existingEndMs = existingStartMs + existingDuration * 60 * 60 * 1000;

    return newStartMs < existingEndMs && newEndMs > existingStartMs;
  });
};

// -------------------------------------------------------------
// 6. API CALL: Fetch existing court bookings for a specific date
// -------------------------------------------------------------
export const getCourtBookings = async (courtId: number, date?: string) => {
  try {
    const queryDate = date ? `?date=${encodeURIComponent(date)}` : '';
    const response = await fetchWithTimeout(
      `${BASE_URL}/api/bookings/court/${courtId}${queryDate}`,
      { method: 'GET', headers: { Accept: 'application/json' } },
      25000
    );
    if (!response.ok) return [];
    const data = await parseResponsePayload(response);
    return Array.isArray(data) ? data : [];
  } catch (error: any) {
    console.error('Error in getCourtBookings:', error.message);
    return [];
  }
};

// -------------------------------------------------------------
// 7. API CALL: Cancel a booking
// -------------------------------------------------------------
export const cancelBooking = async (
  bookingId: number,
  cancelledBy: number = 1,
  reason: string = 'User cancelled booking'
) => {
  try {
    const token = await getValidToken();
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetchWithTimeout(
      `${BASE_URL}/api/bookings/${bookingId}/cancel?cancelledBy=${cancelledBy}&reason=${encodeURIComponent(
        reason
      )}`,
      { method: 'PUT', headers }
    );
    const data = await parseResponsePayload(response);
    if (!response.ok) {
      throw new Error(data?.message || data?.error || 'Failed to cancel booking');
    }
    return data;
  } catch (error: any) {
    console.error('Error in cancelBooking:', error.message);
    throw error;
  }
};

// -------------------------------------------------------------
// 8. PAYMENT: Create Razorpay Order
// -------------------------------------------------------------
export const createPaymentOrder = async (bookingId: number, amount: number) => {
  try {
    const response = await fetchWithTimeout(`${BASE_URL}/api/payments/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ bookingId, amount }),
    });

    const data = await parseResponsePayload(response);
    if (!response.ok || !data?.orderId || !data?.keyId) {
      throw new Error(data?.error || data?.message || 'Failed to initialize Razorpay order');
    }
    return data;
  } catch (error: any) {
    console.error('Error in createPaymentOrder:', error.message);
    throw error;
  }
};

export const getBookingById = async (bookingId: number) => {
  const res = await fetchWithTimeout(`${BASE_URL}/api/bookings/${bookingId}`, {}, 25000);
  if (!res.ok) return null;
  return await parseResponsePayload(res);
};

/**
 * Polls booking status briefly to confirm backend payment verification succeeded
 * before displaying a confirmed receipt to the user.
 */
export const confirmPaymentStatus = async (
  bookingId: number,
  attempts: number = 3,
  delayMs: number = 800
): Promise<{ confirmed: boolean; booking: any | null }> => {
  let latest: any | null = null;
  for (let i = 0; i < attempts; i++) {
    try {
      latest = await getBookingById(bookingId);
      const st = String(latest?.bookingStatus || '').toUpperCase();
      const pay = String(latest?.paymentStatus || '').toUpperCase();
      if (st === 'CONFIRMED' || st === 'CHECKED_IN' || pay === 'SUCCESS') {
        return { confirmed: true, booking: latest };
      }
      if (st === 'CANCELLED' || pay === 'FAILED') {
        return { confirmed: false, booking: latest };
      }
    } catch {
      // retry transient network errors
    }
    if (i < attempts - 1) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  return { confirmed: false, booking: latest };
};

const buildCheckoutSessionPayload = (params: {
  bookingId: number;
  orderData: { orderId: string; amount: number; keyId: string };
  venueName?: string;
  prefill?: RazorpayPrefill;
}): CheckoutOrderSession => {
  const redirectUrl = Linking.createURL('payment-success');
  const query = new URLSearchParams({
    bookingId: String(params.bookingId),
    orderId: params.orderData.orderId,
    amount: String(params.orderData.amount),
    keyId: params.orderData.keyId,
    redirectUrl,
  });
  if (params.venueName) query.set('venueName', params.venueName);
  if (params.prefill?.name) query.set('name', params.prefill.name);
  if (params.prefill?.email) query.set('email', params.prefill.email);
  if (params.prefill?.contact) query.set('contact', params.prefill.contact);

  return {
    bookingId: params.bookingId,
    orderId: params.orderData.orderId,
    amount: params.orderData.amount,
    keyId: params.orderData.keyId,
    redirectUrl,
    checkoutUrl: `${BASE_URL}/api/payments/checkout?${query.toString()}`,
    checkoutHtml: buildRazorpayCheckoutHtml({
      bookingId: params.bookingId,
      orderId: params.orderData.orderId,
      amount: params.orderData.amount,
      keyId: params.orderData.keyId,
      redirectUrl,
      venueName: params.venueName,
      prefill: params.prefill,
    }),
    baseUrl: BASE_URL,
  };
};

// -------------------------------------------------------------
// 8. PAYMENT: Create Booking (PENDING) + Razorpay Order Session
// -------------------------------------------------------------
export const initiateBookingOrder = async (params: {
  userId: number;
  userName?: string;
  venueId: number;
  ownerId?: number;
  courtId: number;
  venueName?: string;
  courtName?: string;
  bookingDate: string;
  startTime: string;
  duration: number;
  total: number;
  prefill?: RazorpayPrefill;
}): Promise<CheckoutOrderSession> => {
  const savedBooking = await createBooking({
    userId: params.userId,
    userName: params.userName || params.prefill?.name,
    venueId: params.venueId,
    ownerId: params.ownerId,
    courtId: params.courtId,
    venueName: params.venueName,
    courtName: params.courtName,
    bookingDate: params.bookingDate,
    startTime: params.startTime,
    duration: params.duration,
    total: params.total,
  });

  const bookingId = savedBooking.id;
  try {
    const orderData = await createPaymentOrder(bookingId, params.total);
    return buildCheckoutSessionPayload({
      bookingId,
      orderData,
      venueName: params.venueName,
      prefill: params.prefill,
    });
  } catch (err) {
    // Release the slot immediately if Razorpay order initialization fails
    await cancelBooking(bookingId, params.userId, 'Payment initialization failed').catch(() => { });
    throw err;
  }
};

/**
 * Re-creates a Razorpay checkout session for an existing PENDING booking.
 */
export const retryBookingPayment = async (params: {
  bookingId: number;
  amount: number;
  venueName?: string;
  prefill?: RazorpayPrefill;
}): Promise<CheckoutOrderSession> => {
  const orderData = await createPaymentOrder(params.bookingId, params.amount);
  return buildCheckoutSessionPayload({
    bookingId: params.bookingId,
    orderData,
    venueName: params.venueName,
    prefill: params.prefill,
  });
};

// -------------------------------------------------------------
// 9. PAYMENT: Verify Payment Signature
// -------------------------------------------------------------
export const verifyPayment = async (verificationData: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}) => {
  try {
    const response = await fetchWithTimeout(`${BASE_URL}/api/payments/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(verificationData),
    });

    return await parseResponsePayload(response);
  } catch (error: any) {
    console.error('Error in verifyPayment:', error.message);
    throw error;
  }
};

// -------------------------------------------------------------
// 10. COMPLETE FLOW: Book Court + Process Payment (Web AuthSession)
// -------------------------------------------------------------
export const processBookingWithPayment = async (params: {
  userId: number;
  userName?: string;
  venueId: number;
  ownerId?: number;
  courtId: number;
  venueName?: string;
  courtName?: string;
  bookingDate: string; // "YYYY-MM-DD"
  startTime: string;   // "HH:mm:ss"
  duration: number;
  total: number;
  prefill?: RazorpayPrefill;
}) => {
  const session = await initiateBookingOrder(params);
  return await launchWebPaymentSession(session, params.userId);
};

export const launchWebPaymentSession = async (
  session: CheckoutOrderSession,
  userId: number = 1,
  cancelOnIncomplete: boolean = true
) => {
  let paymentCompleted = false;
  try {
    const authResult = await WebBrowser.openAuthSessionAsync(
      session.checkoutUrl,
      session.redirectUrl
    );
    if (authResult.type === 'success') {
      paymentCompleted = true;
    }
  } catch {
    await WebBrowser.openBrowserAsync(session.checkoutUrl);
  }

  const verification = await confirmPaymentStatus(
    session.bookingId,
    paymentCompleted ? 4 : 1,
    800
  );
  if (verification.confirmed) {
    return {
      ...(verification.booking || {}),
      id: session.bookingId,
      bookingStatus: 'CONFIRMED',
      paymentStatus: 'SUCCESS',
      orderId: session.orderId,
    };
  }

  if (!paymentCompleted && cancelOnIncomplete) {
    await cancelBooking(
      session.bookingId,
      userId,
      'Payment cancelled or incomplete'
    ).catch(() => { });
  }
  throw new Error(
    paymentCompleted
      ? 'Payment is still being verified. Please check My Bookings in a moment.'
      : 'Payment was not completed. Please try again.'
  );
};

