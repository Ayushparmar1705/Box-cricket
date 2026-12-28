// ============================================================================
// File: SlotManager.tsx
// Description: Slot Bookings & Match Schedule Management Page
// Paid player bookings auto-confirm automatically after Razorpay verification;
// owners/admins only manage walk-ins, maintenance blocks, gate check-ins, and cancellations.
// ============================================================================

import { useState, useMemo, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Calendar,
  Search,
  X,
  Phone,
  RefreshCw,
  Plus,
  Ban,
  UserCheck,
  CheckCircle2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  fetchAllBookingsApi,
  cancelBookingApi,
  checkInBookingApi,
  createOwnerSlotBlockApi,
} from '../services/bookingService';
import { fetchMyVenuesApi, type VenueItem } from '../services/venueService';
import { fetchCourtsApi, type CourtItem } from '../services/courtService';
import { getCurrentUserId, fetchUserNamesMapApi } from '../services/authService';
import CommonModal from '../../Components/Common/CommonModal';
import CommonLoadingBar from '../../Components/Common/CommonLoadingBar';

export interface Booking {
  id: string;
  playerName: string;
  playerPhone: string;
  turfName: string;
  date: string;
  timeSlot: string;
  amount: number;
  paymentStatus: 'PAID' | 'PENDING' | 'REFUNDED' | 'EXPIRED' | 'N/A';
  bookingStatus: 'CONFIRMED' | 'CHECKED_IN' | 'PENDING' | 'CANCELLED' | 'BLOCKED';
}

type BookingFilterKey = 'ALL' | 'CONFIRMED' | 'CHECKED_IN' | 'PENDING' | 'BLOCKED' | 'CANCELLED';

const FILTER_LABELS: Record<BookingFilterKey, string> = {
  ALL: 'ALL',
  CONFIRMED: 'CONFIRMED',
  CHECKED_IN: 'CHECKED IN',
  PENDING: 'AWAITING PAYMENT',
  BLOCKED: 'BLOCKED',
  CANCELLED: 'CANCELLED',
};

const getTodayLocalIso = (): string => {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

export default function SlotManager() {
  const location = useLocation();
  const isOwnerPanel = location.pathname.startsWith('/owner-');
  const scopedOwnerId = isOwnerPanel ? getCurrentUserId() : null;

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingFilter, setBookingFilter] = useState<BookingFilterKey>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [actionBookingId, setActionBookingId] = useState<string | null>(null);

  // Venues & Courts for Walk-In / Block Slot Modal
  const [venues, setVenues] = useState<VenueItem[]>([]);
  const [courts, setCourts] = useState<CourtItem[]>([]);
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [isSubmittingBlock, setIsSubmittingBlock] = useState(false);
  const [blockForm, setBlockForm] = useState({
    type: 'WALK_IN' as 'WALK_IN' | 'MAINTENANCE',
    venueId: '',
    courtId: '',
    bookingDate: getTodayLocalIso(),
    startTime: '18:00',
    duration: '1',
    amount: '1000',
    playerName: '',
    reason: '',
  });

  const loadBookingsFromBackend = useCallback(async (showSpinner: boolean = true) => {
    if (showSpinner) {
      setIsLoading(true);
    }
    try {
      const [allBookings, venuesRes, courtsRes] = await Promise.all([
        fetchAllBookingsApi().catch(() => []),
        fetchMyVenuesApi(true, scopedOwnerId).catch(() => ({ data: [] })),
        fetchCourtsApi(scopedOwnerId ? { ownerId: scopedOwnerId } : undefined).catch(() => []),
      ]);

      const venueList: VenueItem[] = Array.isArray(venuesRes) ? venuesRes : venuesRes?.data || [];
      const courtList: CourtItem[] = Array.isArray(courtsRes) ? courtsRes : [];
      setVenues(venueList);
      setCourts(courtList);

      if (venueList.length > 0) {
        setBlockForm((prev) => {
          if (prev.venueId) return prev;
          const firstVenueId = String(venueList[0].id);
          const matchingCourt = courtList.find((c) => String(c.venue_id) === firstVenueId);
          return {
            ...prev,
            venueId: firstVenueId,
            courtId: matchingCourt ? String(matchingCourt.id) : '',
          };
        });
      }

      const venueMap = new Map<number, string>();
      venueList.forEach((v) => venueMap.set(Number(v.id), v.venue_name || v.name || `Venue #${v.id}`));

      const ownerVenueIds = new Set(venueList.map((v) => Number(v.id)));
      const filtered = scopedOwnerId
        ? allBookings.filter((b) => ownerVenueIds.has(Number(b.venueId)))
        : allBookings;

      const sorted = [...filtered].sort((a, b) => {
        const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        if (tB !== tA) return tB - tA;
        return Number(b.id || 0) - Number(a.id || 0);
      });

      const missingNameIds = sorted
        .filter((b) => (b.bookingStatus || '').toUpperCase() !== 'BLOCKED' && !b.userName?.trim())
        .map((b) => Number(b.userId));
      const userNameMap = missingNameIds.length > 0
        ? await fetchUserNamesMapApi(missingNameIds)
        : new Map<number, string>();

      const mapped: Booking[] = sorted.map((b) => {
        const bStatus = (b.bookingStatus || '').toUpperCase();
        const pStatus = (b.paymentStatus || '').toUpperCase();
        const venueLabel = b.venueName || venueMap.get(Number(b.venueId)) || `Venue #${b.venueId}`;
        const courtLabel = b.courtName || `Court #${b.courtId}`;
        const resolvedPlayerName =
          b.userName?.trim() ||
          userNameMap.get(Number(b.userId)) ||
          (b.cancellationReason && (bStatus === 'CONFIRMED' || bStatus === 'CHECKED_IN')
            ? b.cancellationReason
            : `Player #${b.userId}`);

        return {
          id: String(b.id),
          playerName: bStatus === 'BLOCKED' ? 'Maintenance Block' : resolvedPlayerName,
          playerPhone:
            bStatus === 'BLOCKED'
              ? b.cancellationReason || 'Turf Unavailable'
              : `User ID: ${b.userId}`,
          turfName: `${venueLabel} (${courtLabel})`,
          date: b.bookingDate || '—',
          timeSlot: `${(b.startTime || '').slice(0, 5)} (${b.duration || 1} hr)`,
          amount: Number(b.total || 0),
          paymentStatus:
            pStatus === 'SUCCESS' || pStatus === 'PAID'
              ? 'PAID'
              : pStatus === 'REFUND_INITIATED' || pStatus === 'REFUNDED'
              ? 'REFUNDED'
              : pStatus === 'EXPIRED'
              ? 'EXPIRED'
              : pStatus === 'N/A'
              ? 'N/A'
              : 'PENDING',
          bookingStatus:
            bStatus === 'CONFIRMED'
              ? 'CONFIRMED'
              : bStatus === 'CHECKED_IN'
              ? 'CHECKED_IN'
              : bStatus === 'BLOCKED'
              ? 'BLOCKED'
              : bStatus === 'CANCELLED'
              ? 'CANCELLED'
              : 'PENDING',
        };
      });
      setBookings(mapped);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to load bookings from database');
      setBookings([]);
    } finally {
      setIsLoading(false);
    }
  }, [scopedOwnerId]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadBookingsFromBackend(false);
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadBookingsFromBackend]);

  const handleCancelBooking = async (id: string) => {
    if (!/^\d+$/.test(id)) return;
    setActionBookingId(id);
    try {
      const uid = getCurrentUserId() || 1;
      await cancelBookingApi(id, uid, isOwnerPanel ? 'Cancelled by owner' : 'Cancelled by admin');
      toast.success(`Booking #${id} cancelled`);
      await loadBookingsFromBackend(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : `Failed to cancel booking #${id}`);
    } finally {
      setActionBookingId(null);
    }
  };

  const handleCheckInBooking = async (id: string) => {
    if (!/^\d+$/.test(id)) return;
    setActionBookingId(id);
    try {
      await checkInBookingApi(id);
      toast.success(`Booking #${id} checked in`);
      await loadBookingsFromBackend(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : `Failed to check in booking #${id}`);
    } finally {
      setActionBookingId(null);
    }
  };

  const [blockErrors, setBlockErrors] = useState<Record<string, string>>({});

  const clearBlockError = (field: string) => {
    setBlockErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleCreateSlotBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!blockForm.venueId) nextErrors.venueId = 'Please select a venue';
    if (!blockForm.courtId) nextErrors.courtId = 'Please select a court';
    if (!blockForm.bookingDate) nextErrors.bookingDate = 'Please select a date';
    if (!blockForm.startTime) nextErrors.startTime = 'Please select a start time';
    if (blockForm.type === 'WALK_IN') {
      if (blockForm.amount === '' || Number(blockForm.amount) < 0) {
        nextErrors.amount = 'Enter a valid walk-in fee (0 or more)';
      }
    } else if (!blockForm.reason.trim()) {
      nextErrors.reason = 'Please enter a maintenance reason';
    }

    if (Object.keys(nextErrors).length > 0) {
      setBlockErrors(nextErrors);
      return;
    }
    setBlockErrors({});

    setIsSubmittingBlock(true);
    const uid = getCurrentUserId() || 1;
    const startTimeFormatted =
      blockForm.startTime.length === 5 ? `${blockForm.startTime}:00` : blockForm.startTime;
    const isMaintenance = blockForm.type === 'MAINTENANCE';
    const amount = isMaintenance ? 0 : Number(blockForm.amount || 0);
    const note = isMaintenance
      ? blockForm.reason.trim() || 'Turf Maintenance'
      : blockForm.playerName.trim() || 'Walk-In Player';

    try {
      await createOwnerSlotBlockApi(
        {
          userId: uid,
          userName: isMaintenance ? 'Maintenance Block' : note,
          venueId: Number(blockForm.venueId),
          courtId: Number(blockForm.courtId),
          bookingDate: blockForm.bookingDate,
          startTime: startTimeFormatted,
          duration: Number(blockForm.duration || 1),
          total: amount,
          cancellationReason: isMaintenance ? note : undefined,
        },
        blockForm.type
      );

      toast.success(
        isMaintenance
          ? 'Slot blocked for maintenance!'
          : 'Walk-in booking added & slot locked!'
      );
      setShowBlockModal(false);
      await loadBookingsFromBackend(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Could not save slot block');
    } finally {
      setIsSubmittingBlock(false);
    }
  };

  const availableCourtsForSelectedVenue = useMemo(() => {
    if (!blockForm.venueId) return courts;
    return courts.filter((c) => String(c.venue_id) === String(blockForm.venueId));
  }, [courts, blockForm.venueId]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      const matchesFilter = bookingFilter === 'ALL' || b.bookingStatus === bookingFilter;
      const matchesSearch =
        b.playerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.turfName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.playerPhone.includes(searchTerm);
      return matchesFilter && matchesSearch;
    });
  }, [bookings, bookingFilter, searchTerm]);

  const confirmedCount = bookings.filter(
    (b) => b.bookingStatus === 'CONFIRMED' || b.bookingStatus === 'CHECKED_IN'
  ).length;
  const awaitingPaymentCount = bookings.filter((b) => b.bookingStatus === 'PENDING').length;
  const settledRevenue = bookings.reduce(
    (sum, b) =>
      b.bookingStatus === 'CONFIRMED' || b.bookingStatus === 'CHECKED_IN' ? sum + b.amount : sum,
    0
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* ── Toolbar Header ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-emerald-600" />
            <span>Slot Bookings & Match Schedule</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Paid player bookings auto-confirm instantly after Razorpay payment — no manual confirmation needed.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => setShowBlockModal(true)}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Walk-In / Block Slot</span>
          </button>

          <button
            type="button"
            onClick={() => void loadBookingsFromBackend(true)}
            disabled={isLoading}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer disabled:opacity-50 shadow-xs"
            title="Refresh bookings"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-emerald-600' : ''}`} />
          </button>

          {/* Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search player, venue, or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-white border border-slate-200 rounded-xl py-2 pl-9 pr-4 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 w-48 sm:w-64 shadow-xs"
            />
          </div>

          {/* Filter Pills */}
          <div className="flex items-center bg-white p-1 rounded-xl border border-slate-200 text-xs font-semibold shadow-xs flex-wrap">
            {(['ALL', 'CONFIRMED', 'CHECKED_IN', 'PENDING', 'BLOCKED', 'CANCELLED'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setBookingFilter(st)}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  bookingFilter === st
                    ? 'bg-emerald-600 text-white font-bold shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {FILTER_LABELS[st]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Metric Strip ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          <div className="text-[11px] font-bold text-slate-400 uppercase">Total Bookings</div>
          <div className="text-xl font-extrabold text-slate-900 mt-1">{bookings.length}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          <div className="text-[11px] font-bold text-emerald-600 uppercase">Confirmed (Paid)</div>
          <div className="text-xl font-extrabold text-emerald-700 mt-1">{confirmedCount}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          <div className="text-[11px] font-bold text-amber-600 uppercase">Awaiting Payment</div>
          <div className="text-xl font-extrabold text-amber-700 mt-1">{awaitingPaymentCount}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          <div className="text-[11px] font-bold text-slate-400 uppercase">Settled Revenue</div>
          <div className="text-xl font-extrabold text-slate-900 mt-1">
            ₹{settledRevenue.toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      {/* ── Bookings Table ── */}
      <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] uppercase font-bold text-slate-500 tracking-wider">
                <th className="py-4 px-6">Booking ID</th>
                <th className="py-4 px-6">Player Details</th>
                <th className="py-4 px-6">Venue Ground</th>
                <th className="py-4 px-6">Date & Slot</th>
                <th className="py-4 px-6">Amount</th>
                <th className="py-4 px-6">Status</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="text-center py-12">
                    <CommonLoadingBar />
                  </td>
                </tr>
              ) : filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-400">
                    No slot bookings found matching filter criteria.
                  </td>
                </tr>
              ) : (
                filteredBookings.map((b) => {
                  const isBusy = actionBookingId === b.id;
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-6 font-bold text-emerald-700 font-mono">#{b.id}</td>
                      <td className="py-4 px-6">
                        <div className="font-bold text-slate-900">{b.playerName}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1">
                          <Phone className="w-3 h-3 text-slate-400" />
                          {b.playerPhone}
                        </div>
                      </td>
                      <td className="py-4 px-6 text-slate-700 font-semibold">{b.turfName}</td>
                      <td className="py-4 px-6">
                        <div className="font-bold text-slate-800">{b.date}</div>
                        <div className="text-[11px] text-emerald-700 font-medium">{b.timeSlot}</div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="font-extrabold text-slate-900">₹{b.amount.toLocaleString('en-IN')}</div>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            b.paymentStatus === 'PAID'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                              : b.paymentStatus === 'REFUNDED'
                              ? 'bg-blue-50 text-blue-700 border border-blue-100'
                              : b.paymentStatus === 'EXPIRED'
                              ? 'bg-slate-100 text-slate-600 border border-slate-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-100'
                          }`}
                        >
                          {b.paymentStatus}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${
                            b.bookingStatus === 'CONFIRMED'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : b.bookingStatus === 'CHECKED_IN'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : b.bookingStatus === 'PENDING'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : b.bookingStatus === 'BLOCKED'
                              ? 'bg-slate-100 text-slate-700 border-slate-300'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {FILTER_LABELS[b.bookingStatus]}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right space-x-2 whitespace-nowrap">
                        {b.bookingStatus === 'PENDING' && (
                          <span className="text-[11px] font-medium text-amber-700 mr-1">
                            Auto-confirms on payment
                          </span>
                        )}
                        {b.bookingStatus === 'CONFIRMED' && (
                          <button
                            disabled={isBusy}
                            onClick={() => void handleCheckInBooking(b.id)}
                            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs transition-all shadow-xs cursor-pointer inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Check In</span>
                          </button>
                        )}
                        {b.bookingStatus !== 'CANCELLED' && b.bookingStatus !== 'CHECKED_IN' && (
                          <button
                            disabled={isBusy}
                            onClick={() => void handleCancelBooking(b.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-rose-50 disabled:opacity-50 text-slate-600 hover:text-rose-600 border border-slate-200 hover:border-rose-200 font-semibold text-xs transition-all cursor-pointer inline-flex items-center gap-1 shadow-xs"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Cancel</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── MODAL: Walk-In Booking / Maintenance Slot Block ── */}
      <CommonModal
        isOpen={showBlockModal}
        onClose={() => setShowBlockModal(false)}
        title="Walk-In Booking or Block Slot"
        subtitle="Reserve a slot for an offline walk-in player or block it for turf maintenance."
        icon={blockForm.type === 'MAINTENANCE' ? <Ban className="w-5 h-5 text-rose-600" /> : <UserCheck className="w-5 h-5 text-emerald-600" />}
        maxWidth="lg"
        theme="light"
      >
        <form onSubmit={handleCreateSlotBlock} noValidate className="space-y-4">
          {/* Type Switcher */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setBlockForm((p) => ({ ...p, type: 'WALK_IN' }));
                clearBlockError('reason');
              }}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                blockForm.type === 'WALK_IN'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Walk-In Booking</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setBlockForm((p) => ({ ...p, type: 'MAINTENANCE', amount: '0' }));
                clearBlockError('amount');
              }}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                blockForm.type === 'MAINTENANCE'
                  ? 'bg-slate-800 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Ban className="w-3.5 h-3.5" />
              <span>Maintenance Block</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700">Select Venue *</label>
              <select
                value={blockForm.venueId}
                onChange={(e) => {
                  const newVid = e.target.value;
                  const firstCourt = courts.find((c) => String(c.venue_id) === newVid);
                  setBlockForm((p) => ({
                    ...p,
                    venueId: newVid,
                    courtId: firstCourt ? String(firstCourt.id) : '',
                  }));
                  clearBlockError('venueId');
                  clearBlockError('courtId');
                }}
                className={`w-full px-3 py-2.5 rounded-xl border bg-slate-50 text-xs font-medium text-slate-900 focus:outline-none ${
                  blockErrors.venueId ? 'border-rose-400 focus:border-rose-500' : 'border-slate-200 focus:border-emerald-500'
                }`}
              >
                <option value="">-- Choose Venue --</option>
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.venue_name || v.name}
                  </option>
                ))}
              </select>
              {blockErrors.venueId && <p className="text-[11px] font-medium text-rose-600">{blockErrors.venueId}</p>}
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700">Select Court *</label>
              <select
                value={blockForm.courtId}
                onChange={(e) => {
                  setBlockForm((p) => ({ ...p, courtId: e.target.value }));
                  clearBlockError('courtId');
                }}
                className={`w-full px-3 py-2.5 rounded-xl border bg-slate-50 text-xs font-medium text-slate-900 focus:outline-none ${
                  blockErrors.courtId ? 'border-rose-400 focus:border-rose-500' : 'border-slate-200 focus:border-emerald-500'
                }`}
              >
                <option value="">-- Choose Court --</option>
                {availableCourtsForSelectedVenue.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.court_name}
                  </option>
                ))}
              </select>
              {blockErrors.courtId && <p className="text-[11px] font-medium text-rose-600">{blockErrors.courtId}</p>}
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700">Date *</label>
              <input
                type="date"
                value={blockForm.bookingDate}
                onChange={(e) => {
                  setBlockForm((p) => ({ ...p, bookingDate: e.target.value }));
                  clearBlockError('bookingDate');
                }}
                className={`w-full px-3 py-2.5 rounded-xl border bg-slate-50 text-xs font-medium text-slate-900 focus:outline-none ${
                  blockErrors.bookingDate ? 'border-rose-400 focus:border-rose-500' : 'border-slate-200 focus:border-emerald-500'
                }`}
              />
              {blockErrors.bookingDate && <p className="text-[11px] font-medium text-rose-600">{blockErrors.bookingDate}</p>}
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700">Start Time *</label>
              <input
                type="time"
                value={blockForm.startTime}
                onChange={(e) => {
                  setBlockForm((p) => ({ ...p, startTime: e.target.value }));
                  clearBlockError('startTime');
                }}
                className={`w-full px-3 py-2.5 rounded-xl border bg-slate-50 text-xs font-medium text-slate-900 focus:outline-none ${
                  blockErrors.startTime ? 'border-rose-400 focus:border-rose-500' : 'border-slate-200 focus:border-emerald-500'
                }`}
              />
              {blockErrors.startTime && <p className="text-[11px] font-medium text-rose-600">{blockErrors.startTime}</p>}
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700">Duration (Hours) *</label>
              <select
                value={blockForm.duration}
                onChange={(e) => setBlockForm((p) => ({ ...p, duration: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-500"
              >
                {[1, 2, 3, 4, 5].map((h) => (
                  <option key={h} value={h}>
                    {h} {h === 1 ? 'Hour' : 'Hours'}
                  </option>
                ))}
              </select>
            </div>

            {blockForm.type === 'WALK_IN' ? (
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">Walk-In Fee (₹) *</label>
                <input
                  type="number"
                  min={0}
                  value={blockForm.amount}
                  onChange={(e) => {
                    setBlockForm((p) => ({ ...p, amount: e.target.value }));
                    clearBlockError('amount');
                  }}
                  className={`w-full px-3 py-2.5 rounded-xl border bg-slate-50 text-xs font-medium text-slate-900 focus:outline-none ${
                    blockErrors.amount ? 'border-rose-400 focus:border-rose-500' : 'border-slate-200 focus:border-emerald-500'
                  }`}
                />
                {blockErrors.amount && <p className="text-[11px] font-medium text-rose-600">{blockErrors.amount}</p>}
              </div>
            ) : (
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">Maintenance Reason *</label>
                <input
                  type="text"
                  placeholder="e.g. Turf cleaning / Floodlight repair"
                  value={blockForm.reason}
                  onChange={(e) => {
                    setBlockForm((p) => ({ ...p, reason: e.target.value }));
                    clearBlockError('reason');
                  }}
                  className={`w-full px-3 py-2.5 rounded-xl border bg-slate-50 text-xs font-medium text-slate-900 focus:outline-none ${
                    blockErrors.reason ? 'border-rose-400 focus:border-rose-500' : 'border-slate-200 focus:border-emerald-500'
                  }`}
                />
                {blockErrors.reason && <p className="text-[11px] font-medium text-rose-600">{blockErrors.reason}</p>}
              </div>
            )}
          </div>

          {blockForm.type === 'WALK_IN' && (
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700">Player Name / Note</label>
              <input
                type="text"
                placeholder="e.g. Rahul Shah (Cash Paid)"
                value={blockForm.playerName}
                onChange={(e) => setBlockForm((p) => ({ ...p, playerName: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-500"
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowBlockModal(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmittingBlock}
              className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
            >
              {isSubmittingBlock
                ? 'Saving...'
                : blockForm.type === 'MAINTENANCE'
                ? 'Block Slot'
                : 'Save Walk-In Booking'}
            </button>
          </div>
        </form>
      </CommonModal>
    </div>
  );
}
