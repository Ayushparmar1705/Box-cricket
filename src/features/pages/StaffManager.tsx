// ============================================================================
// File: StaffManager.tsx
// Description: Owner Staff Management & Turf Gate Check-In Page
// ============================================================================

import React, { useEffect, useState } from 'react';
import {
  Users,
  Plus,
  RefreshCw,
  CheckCircle2,
  XCircle,
  UserCheck,
  Building2,
  ShieldCheck,
  Calendar
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  fetchStaffByOwnerApi,
  createStaffApi,
  toggleStaffStatusApi,
  type StaffMember,
  type StaffDesignation
} from '../services/staffService';
import { fetchMyVenuesApi, type VenueItem } from '../services/venueService';
import { fetchAllBookingsApi, checkInBookingApi, type BackendBookingItem } from '../services/bookingService';
import { getCurrentUserId, fetchUserNamesMapApi } from '../services/authService';
import CommonModal from '../../Components/Common/CommonModal';
import CommonLoadingBar from '../../Components/Common/CommonLoadingBar';

export default function StaffManager() {
  const [isLoading, setIsLoading] = useState(true);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [venues, setVenues] = useState<VenueItem[]>([]);
  const [checkInBookings, setCheckInBookings] = useState<BackendBookingItem[]>([]);
  const [venueNameMap, setVenueNameMap] = useState<Map<number, string>>(new Map());

  // Add Staff Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkingInId, setCheckingInId] = useState<number | null>(null);
  const [form, setForm] = useState({
    userId: '',
    venueId: '',
    designation: 'GROUND_STAFF' as StaffDesignation,
  });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const ownerId = getCurrentUserId() || 1;
      const [staffRes, venuesRes, bookingsRes] = await Promise.all([
        fetchStaffByOwnerApi(ownerId).catch(() => []),
        fetchMyVenuesApi(true, ownerId).catch(() => ({ data: [] })),
        fetchAllBookingsApi().catch(() => []),
      ]);

      setStaffList(Array.isArray(staffRes) ? staffRes : []);
      const venueList = Array.isArray(venuesRes) ? venuesRes : venuesRes?.data || [];
      setVenues(venueList);

      const map = new Map<number, string>();
      const ownerVenueIds = new Set<number>();
      venueList.forEach((v: VenueItem) => {
        const vid = Number(v.id);
        map.set(vid, v.venue_name || v.name || `Venue #${vid}`);
        ownerVenueIds.add(vid);
      });
      setVenueNameMap(map);

      if (venueList.length > 0 && !form.venueId) {
        setForm((prev) => ({ ...prev, venueId: String(venueList[0].id) }));
      }

      const relevantBookings = (Array.isArray(bookingsRes) ? bookingsRes : []).filter((b) => {
        const st = (b.bookingStatus || '').toUpperCase();
        const belongs = ownerVenueIds.size === 0 || ownerVenueIds.has(Number(b.venueId));
        return belongs && (st === 'CONFIRMED' || st === 'CHECKED_IN' || st === 'PENDING');
      });
      const missingIds = relevantBookings
        .filter((b) => !b.userName?.trim())
        .map((b) => Number(b.userId));
      const userNameMap = missingIds.length > 0
        ? await fetchUserNamesMapApi(missingIds)
        : new Map<number, string>();
      setCheckInBookings(
        relevantBookings.map((b) => ({
          ...b,
          userName: b.userName?.trim() || userNameMap.get(Number(b.userId)) || undefined,
        }))
      );
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load staff & gate data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const [staffErrors, setStaffErrors] = useState<Record<string, string>>({});

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    const trimmedUserId = form.userId.trim();
    if (!trimmedUserId) {
      nextErrors.userId = 'Please enter the Staff User ID';
    } else if (!/^\d+$/.test(trimmedUserId) || Number(trimmedUserId) <= 0) {
      nextErrors.userId = 'Staff User ID must be a positive number';
    }

    if (Object.keys(nextErrors).length > 0) {
      setStaffErrors(nextErrors);
      return;
    }
    setStaffErrors({});

    const ownerId = getCurrentUserId() || 1;
    setIsSubmitting(true);
    try {
      await createStaffApi({
        userId: Number(form.userId.trim()),
        ownerId,
        venueId: form.venueId ? Number(form.venueId) : null,
        designation: form.designation,
      });
      toast.success('Staff member added and assigned!');
      setShowAddModal(false);
      setForm((prev) => ({ ...prev, userId: '' }));
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Could not add staff member');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStaffStatus = async (staff: StaffMember) => {
    const currentActive = staff.isActive !== undefined ? staff.isActive : Boolean(staff.active);
    try {
      await toggleStaffStatusApi(staff.id, !currentActive);
      toast.success(`Staff member ${!currentActive ? 'activated' : 'deactivated'}`);
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update staff status');
    }
  };

  const handleGateCheckIn = async (bookingId: number) => {
    setCheckingInId(bookingId);
    try {
      await checkInBookingApi(bookingId);
      toast.success(`Booking #${bookingId} marked as Checked In!`);
      setCheckInBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, bookingStatus: 'CHECKED_IN' } : b))
      );
    } catch (err: any) {
      toast.error(err?.message || 'Check-in failed');
    } finally {
      setCheckingInId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="py-20">
        <CommonLoadingBar />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-600" />
            <span>Staff Management & Gate Check-In</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Assign turf managers & ground staff to your venues and check in players at the gate.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            className="p-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer shadow-xs"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4 text-emerald-600" />
          </button>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Staff Member</span>
          </button>
        </div>
      </div>

      {/* Staff Table */}
      <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Assigned Ground Staff ({staffList.length})</span>
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase font-bold text-slate-500">
                <th className="py-3.5 px-6">User ID</th>
                <th className="py-3.5 px-6">Designation</th>
                <th className="py-3.5 px-6">Assigned Venue</th>
                <th className="py-3.5 px-6">Status</th>
                <th className="py-3.5 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {staffList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    No staff members added yet. Click "Add Staff Member" to assign ground staff.
                  </td>
                </tr>
              ) : (
                staffList.map((s) => {
                  const active = s.isActive !== undefined ? s.isActive : Boolean(s.active);
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-6 font-bold text-slate-900 font-mono">User #{s.userId}</td>
                      <td className="py-3.5 px-6">
                        <span className="px-2.5 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-700">
                          {s.designation}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 font-semibold text-slate-700 flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>
                          {s.venueId ? venueNameMap.get(Number(s.venueId)) || `Venue #${s.venueId}` : 'All Venues'}
                        </span>
                      </td>
                      <td className="py-3.5 px-6">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                            active
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {active ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => handleToggleStaffStatus(s)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition-all inline-flex items-center gap-1 ${
                            active
                              ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'
                              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          {active ? <XCircle className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                          <span>{active ? 'Deactivate' : 'Activate'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Turf Gate Check-In Table */}
      <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-emerald-600" />
              <span>Turf Gate Player Check-In</span>
            </h3>
            <p className="text-[11px] text-slate-500">
              Mark arriving players as Checked In when they enter the court.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase font-bold text-slate-500">
                <th className="py-3.5 px-6">Booking</th>
                <th className="py-3.5 px-6">Venue & Court</th>
                <th className="py-3.5 px-6">Date & Time</th>
                <th className="py-3.5 px-6">Status</th>
                <th className="py-3.5 px-6 text-right">Gate Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {checkInBookings.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    No active bookings available for check-in.
                  </td>
                </tr>
              ) : (
                checkInBookings.map((b) => {
                  const st = (b.bookingStatus || '').toUpperCase();
                  const isCheckedIn = st === 'CHECKED_IN';
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-6 font-bold text-slate-900 font-mono">
                        #{b.id} · {b.userName || `Player #${b.userId}`}
                      </td>
                      <td className="py-3.5 px-6 font-semibold text-slate-700">
                        {venueNameMap.get(Number(b.venueId)) || `Venue #${b.venueId}`} (Court #{b.courtId})
                      </td>
                      <td className="py-3.5 px-6 text-slate-600 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                        <span>
                          {b.bookingDate} · {b.startTime}
                        </span>
                      </td>
                      <td className="py-3.5 px-6">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                            isCheckedIn
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : st === 'CONFIRMED'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {st}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        {isCheckedIn ? (
                          <span className="text-[11px] font-bold text-emerald-700 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Checked In
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={checkingInId === b.id}
                            onClick={() => handleGateCheckIn(b.id)}
                            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer disabled:opacity-50 inline-flex items-center gap-1"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>{checkingInId === b.id ? 'Checking In...' : 'Mark Checked In'}</span>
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

      {/* Add Staff Modal */}
      <CommonModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add Ground Staff Member"
        subtitle="Assign a registered user as Manager, Receptionist, or Ground Staff for your venue."
        icon={<Users className="w-5 h-5 text-emerald-600" />}
        maxWidth="md"
        theme="light"
      >
        <form onSubmit={handleAddStaff} noValidate className="space-y-4">
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700">Staff User ID *</label>
            <input
              type="number"
              placeholder="Enter registered user ID (e.g. 12)"
              value={form.userId}
              onChange={(e) => {
                setForm((p) => ({ ...p, userId: e.target.value }));
                if (staffErrors.userId) setStaffErrors({});
              }}
              className={`w-full px-3.5 py-2.5 rounded-xl border bg-slate-50 text-xs font-medium text-slate-900 focus:outline-none ${
                staffErrors.userId ? 'border-rose-400 focus:border-rose-500' : 'border-slate-200 focus:border-emerald-500'
              }`}
            />
            {staffErrors.userId && <p className="text-[11px] font-medium text-rose-600">{staffErrors.userId}</p>}
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700">Assign Venue</label>
            <select
              value={form.venueId}
              onChange={(e) => setForm((p) => ({ ...p, venueId: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-500"
            >
              <option value="">All My Venues</option>
              {venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.venue_name || v.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700">Designation *</label>
            <select
              value={form.designation}
              onChange={(e) => setForm((p) => ({ ...p, designation: e.target.value as StaffDesignation }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-500"
            >
              <option value="GROUND_STAFF">Ground Staff</option>
              <option value="RECEPTIONIST">Receptionist</option>
              <option value="MANAGER">Turf Manager</option>
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? 'Adding...' : 'Assign Staff'}
            </button>
          </div>
        </form>
      </CommonModal>
    </div>
  );
}
