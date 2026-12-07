// ============================================================================
// File: OwnerProfile.tsx
// Description: Turf Owner Profile & Business Verification Details Page
// Fetches real profile from auth-service and verification details from owner-verification
// Renders inside OwnerLayout.tsx
// ============================================================================

import React, { useState, useEffect } from 'react';
import {
  User,
  Mail,
  Phone,
  Building2,
  Building,
  ShieldCheck,
  BadgeCheck,
  CheckCircle2,
  FileText,
  CreditCard,
  Lock,
  Save,
  Clock,
  Layers,
  Sparkles,
  RefreshCw,
  ExternalLink,
  AlertCircle,
  XCircle,
  Calendar
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

// Services
import {
  viewProfile,
  updateProfileApi,
  changePasswordApi,
  getCurrentUserId,
  type UserProfile
} from '../services/authService';
import { getMyOwnerRequestApi } from '../services/ProfileService';
import { fetchMyVenuesApi, type VenueItem } from '../services/venueService';
import { fetchCourtsApi, type CourtItem } from '../services/courtService';

interface OwnerDocumentItem {
  id: number;
  user_id?: number;
  owner_request_id?: number;
  document_type: string;
  document_url: string;
  uploaded_at?: string;
}

interface OwnerVerificationData {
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

export default function OwnerProfile() {
  const navigate = useNavigate();

  // Active Tab state
  const [activeTab, setActiveTab] = useState<'personal' | 'business' | 'documents' | 'payout' | 'security'>('personal');

  // Loading & action states
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [savingPersonal, setSavingPersonal] = useState(false);
  const [savingPayout, setSavingPayout] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);

  // Stats state
  const [venues, setVenues] = useState<VenueItem[]>([]);
  const [courts, setCourts] = useState<CourtItem[]>([]);

  // Backend User Profile Info
  const [accountMeta, setAccountMeta] = useState<{
    id?: number | string;
    primaryRole: string;
    active: boolean;
    createdAt?: string;
  }>({
    primaryRole: 'OWNER',
    active: true,
  });

  // Profile Form state (populated from auth-service /api/users/profile)
  const [personalForm, setPersonalForm] = useState({
    name: '',
    email: '',
    phone: '',
  });

  // Business & Verification Details state (populated from owner-verification /api/owner-request/my-request)
  const [verificationData, setVerificationData] = useState<OwnerVerificationData | null>(null);

  // Payout / Bank Settings state (stored locally)
  const [payoutForm, setPayoutForm] = useState({
    accountHolder: '',
    bankName: 'HDFC Bank',
    accountNumber: '',
    ifscCode: '',
    upiId: '',
  });

  // Password Change state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return '—';
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  // Load all data from backend APIs
  const loadProfileData = async () => {
    try {
      setIsLoading(true);
      const uid = getCurrentUserId();

      const [profileRes, ownerReqRes, venuesRes, courtsRes] = await Promise.all([
        viewProfile().catch(() => null),
        uid ? getMyOwnerRequestApi(uid).catch(() => null) : Promise.resolve(null),
        fetchMyVenuesApi(true, uid).catch(() => ({ data: [] })),
        fetchCourtsApi().catch(() => []),
      ]);

      // 1. Populate personal profile from auth-service
      let resolvedName = '';
      if (profileRes) {
        resolvedName = profileRes.name || profileRes.fullName || profileRes.username || '';
        setPersonalForm({
          name: resolvedName,
          email: profileRes.email || '',
          phone: profileRes.phone || '',
        });
        setAccountMeta({
          id: profileRes.id ?? uid ?? undefined,
          primaryRole:
            profileRes.primaryRole ||
            (Array.isArray(profileRes.roles) && profileRes.roles.length > 0
              ? profileRes.roles[0]
              : 'OWNER'),
          active: profileRes.active !== undefined ? Boolean(profileRes.active) : true,
          createdAt: profileRes.createdAt,
        });
      } else {
        const cached = localStorage.getItem('user_profile') || localStorage.getItem('user');
        if (cached) {
          try {
            const parsed: UserProfile = JSON.parse(cached);
            resolvedName = parsed.fullName || parsed.username || '';
            setPersonalForm({
              name: resolvedName,
              email: parsed.email || '',
              phone: parsed.phone || '',
            });
          } catch {
            // ignore
          }
        }
      }

      // 2. Populate owner verification details from owner-verification service
      if (ownerReqRes && ownerReqRes.success && ownerReqRes.data) {
        setVerificationData(ownerReqRes.data as OwnerVerificationData);
      } else {
        setVerificationData(null);
      }

      // 3. Populate venues & courts
      const venueList = Array.isArray(venuesRes) ? venuesRes : venuesRes?.data || [];
      setVenues(venueList);
      const ownerVenueIds = new Set(venueList.map((v: any) => String(v.id)));
      const ownerCourts = (courtsRes || []).filter((c: CourtItem) =>
        ownerVenueIds.has(String(c.venue_id))
      );
      setCourts(ownerCourts);

      // 4. Load saved payout data from localStorage if exists
      const savedPayout = localStorage.getItem('owner_payout_settings');
      if (savedPayout) {
        try {
          setPayoutForm(JSON.parse(savedPayout));
        } catch {
          // ignore
        }
      } else if (resolvedName) {
        setPayoutForm((prev) => ({
          ...prev,
          accountHolder: resolvedName,
        }));
      }
    } catch (err) {
      console.error('Error loading owner profile:', err);
      toast.error('Failed to load some profile details');
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadProfileData();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadProfileData();
    toast.success('Profile details refreshed from server');
  };

  // Handle Personal Details Form Submit
  const handleSavePersonal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPersonal(true);
    try {
      const updated = await updateProfileApi({
        name: personalForm.name,
        phone: personalForm.phone,
      });

      setPersonalForm((prev) => ({
        ...prev,
        name: updated.name || prev.name,
        phone: updated.phone || prev.phone,
      }));

      // Sync cached user in localStorage
      try {
        const raw = localStorage.getItem('user_profile') || localStorage.getItem('user');
        if (raw) {
          const user = JSON.parse(raw);
          user.fullName = updated.name || personalForm.name;
          user.username = updated.name || personalForm.name;
          user.phone = updated.phone || personalForm.phone;
          localStorage.setItem('user_profile', JSON.stringify(user));
        }
      } catch {
        // ignore
      }

      toast.success(updated.message || 'Personal profile updated successfully!');
    } catch (err: any) {
      toast.error(err.message || 'Could not update profile');
    } finally {
      setSavingPersonal(false);
    }
  };

  // Handle Payout Settings Form Submit
  const handleSavePayout = (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPayout(true);
    localStorage.setItem('owner_payout_settings', JSON.stringify(payoutForm));
    setSavingPayout(false);
    toast.success('Settlement bank details saved!');
  };

  // Handle Password Update Form Submit
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordForm.currentPassword) {
      toast.error('Please enter your current password');
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }

    setUpdatingPassword(true);
    try {
      const res = await changePasswordApi({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success(res.message || 'Password updated successfully!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to update password');
    } finally {
      setUpdatingPassword(false);
    }
  };

  const displayName = personalForm.name || 'Turf Owner';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase() || 'TO';

  const verificationStatus = (verificationData?.status || '').toUpperCase();
  const isVerified = verificationStatus === 'APPROVED' || verificationStatus === 'ACCEPT';
  const isPending = verificationStatus === 'PENDING';
  const isRejected = verificationStatus === 'REJECTED' || verificationStatus === 'REJECT';

  const getDocumentLabel = (docType: string) => {
    switch ((docType || '').toUpperCase()) {
      case 'ADHAR_CARD':
        return { title: 'Aadhaar Card (Identity Proof)', subtitle: 'Government of India National ID' };
      case 'PAN_CARD':
        return { title: 'Permanent Account Number (PAN)', subtitle: 'Income Tax Department TDS compliance' };
      case 'GST_NUMBER':
        return { title: 'GST Registration Certificate', subtitle: 'Goods & Services Tax verification' };
      default:
        return { title: docType || 'Verification Document', subtitle: 'Uploaded partner document' };
    }
  };

  return (
    <div className="space-y-8 pb-12 antialiased">
      {/* ── TOP HERO PROFILE CARD ── */}
      <div className="relative overflow-hidden rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-8 shadow-xs">
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 bg-gradient-to-br from-emerald-100/60 to-amber-100/40 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          {/* Avatar and Basic Details */}
          <div className="flex items-center gap-5 sm:gap-6">
            <div className="relative shrink-0">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-tr from-emerald-600 via-emerald-500 to-amber-500 p-1 shadow-lg shadow-emerald-500/20">
                <div className="w-full h-full bg-white rounded-[22px] flex items-center justify-center text-2xl sm:text-3xl font-black text-emerald-700 select-none">
                  {initials}
                </div>
              </div>
              <div
                title={isVerified ? 'Verified Turf Partner' : 'Partner Account'}
                className={`absolute -bottom-1 -right-1 p-1 rounded-full border-2 border-white text-white shadow-xs ${
                  isVerified ? 'bg-emerald-600' : 'bg-amber-500'
                }`}
              >
                <BadgeCheck className="w-4 h-4" />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  {isLoading ? 'Loading profile...' : displayName}
                </h1>
                {isVerified && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    VERIFIED PARTNER
                  </span>
                )}
                {isPending && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-50 text-amber-700 border border-amber-200">
                    <Clock className="w-3 h-3 text-amber-600" />
                    VERIFICATION PENDING
                  </span>
                )}
                {isRejected && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-rose-50 text-rose-700 border border-rose-200">
                    <XCircle className="w-3 h-3 text-rose-600" />
                    VERIFICATION REJECTED
                  </span>
                )}
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                  <Sparkles className="w-3 h-3 text-amber-500" />
                  {accountMeta.primaryRole}
                </span>
              </div>

              <p className="text-xs font-medium text-slate-500 flex items-center gap-4 flex-wrap">
                <span className="flex items-center gap-1.5 text-slate-600">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  {personalForm.email || '—'}
                </span>
                <span className="flex items-center gap-1.5 text-slate-600">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  {personalForm.phone || '—'}
                </span>
                {accountMeta.createdAt && (
                  <span className="flex items-center gap-1.5 text-slate-600">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    Joined {formatDate(accountMeta.createdAt)}
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Action buttons on the right */}
          <div className="flex items-center gap-2.5 w-full md:w-auto self-stretch md:self-auto justify-end">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition-all cursor-pointer shadow-xs disabled:opacity-50"
              title="Refresh profile details"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-emerald-600' : ''}`} />
            </button>
            <button
              onClick={() => navigate('/owner-venues')}
              className="flex-1 md:flex-initial px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Building2 className="w-4 h-4" />
              <span>Manage Venues</span>
            </button>
          </div>
        </div>

        {/* ── METRIC STAT COUNTERS ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mt-6 pt-6 border-t border-slate-100">
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/60">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Venues</span>
            </div>
            <div className="text-xl font-extrabold text-slate-900 mt-1">{venues.length} Listed</div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/60">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-amber-500" />
              <span>Courts</span>
            </div>
            <div className="text-xl font-extrabold text-slate-900 mt-1">{courts.length} Arenas</div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/60">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>KYC Status</span>
            </div>
            <div
              className={`text-xl font-extrabold mt-1 ${
                isVerified ? 'text-emerald-600' : isPending ? 'text-amber-600' : isRejected ? 'text-rose-600' : 'text-slate-700'
              }`}
            >
              {verificationData ? verificationStatus : 'Not Submitted'}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/60">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5 text-sky-500" />
              <span>Business Type</span>
            </div>
            <div className="text-xl font-extrabold text-slate-900 mt-1">
              {verificationData?.business_type || '—'}
            </div>
          </div>
        </div>
      </div>

      {/* ── NAVIGATION TABS ── */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-slate-200/90 pb-2 scrollbar-none">
        <button
          onClick={() => setActiveTab('personal')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
            activeTab === 'personal'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <User className="w-4 h-4" />
          <span>Personal Account</span>
        </button>

        <button
          onClick={() => setActiveTab('business')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
            activeTab === 'business'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Building className="w-4 h-4" />
          <span>Turf & Business</span>
        </button>

        <button
          onClick={() => setActiveTab('documents')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
            activeTab === 'documents'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>KYC & Documents</span>
        </button>

        <button
          onClick={() => setActiveTab('payout')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
            activeTab === 'payout'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>Settlement & Bank</span>
        </button>

        <button
          onClick={() => setActiveTab('security')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
            activeTab === 'security'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Lock className="w-4 h-4" />
          <span>Security & Password</span>
        </button>
      </div>

      {/* ── TAB CONTENT ── */}
      <div className="space-y-6">
        {/* ================================================================ */}
        {/* 1. PERSONAL INFORMATION TAB                                      */}
        {/* ================================================================ */}
        {activeTab === 'personal' && (
          <form onSubmit={handleSavePersonal} className="space-y-6">
            <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <User className="w-4 h-4 text-emerald-600" />
                    <span>Owner Contact & Account Information</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Fetched directly from your auth-service account profile.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {accountMeta.id && (
                    <span className="text-[11px] font-bold text-slate-500 bg-slate-50 px-2.5 py-1 rounded-full border border-slate-200">
                      ID: #{accountMeta.id}
                    </span>
                  )}
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                    Role: {accountMeta.primaryRole}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Full Name */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Full Name</label>
                  <input
                    type="text"
                    required
                    value={personalForm.name}
                    onChange={(e) => setPersonalForm({ ...personalForm, name: e.target.value })}
                    placeholder="Enter your full name"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/10 transition-all"
                  />
                </div>

                {/* Primary Phone */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Primary Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={personalForm.phone}
                    onChange={(e) => setPersonalForm({ ...personalForm, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/10 transition-all"
                  />
                </div>

                {/* Email Address (read-only primary login) */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                    <span>Email Address</span>
                    <span className="text-[10px] text-emerald-600 font-semibold">Primary Login</span>
                  </label>
                  <input
                    type="email"
                    readOnly
                    value={personalForm.email}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-600 cursor-not-allowed"
                  />
                </div>

                {/* Account Status & Created At */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Account Status</label>
                  <div className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold flex items-center justify-between">
                    <span className={accountMeta.active ? 'text-emerald-600' : 'text-rose-600'}>
                      {accountMeta.active ? 'Active' : 'Inactive'}
                    </span>
                    <span className="text-[11px] font-medium text-slate-400">
                      Since {formatDate(accountMeta.createdAt)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="submit"
                  disabled={savingPersonal}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all shadow-md shadow-emerald-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingPersonal ? 'Saving...' : 'Save Profile Changes'}</span>
                </button>
              </div>
            </div>
          </form>
        )}

        {/* ================================================================ */}
        {/* 2. TURF BUSINESS DETAILS TAB                                     */}
        {/* ================================================================ */}
        {activeTab === 'business' && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-amber-500" />
                    <span>Registered Business & Owner Verification Details</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Fetched from the owner-verification service for your registered turf business.
                  </p>
                </div>
                {verificationData ? (
                  <span
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-extrabold border ${
                      isVerified
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : isPending
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}
                  >
                    <BadgeCheck className="w-3.5 h-3.5" />
                    {verificationStatus}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
                    No Verification Record
                  </span>
                )}
              </div>

              {!verificationData ? (
                <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
                  <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
                  <h3 className="text-sm font-bold text-slate-900">No Owner Verification Record Found</h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Your account does not have an owner verification application on file yet.
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    {/* Business Name */}
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1">
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Business Name</div>
                      <div className="text-sm font-bold text-slate-900">{verificationData.business_name}</div>
                      <div className="text-[11px] text-slate-500">Official registered commercial name</div>
                    </div>

                    {/* Business Type */}
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1">
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Business Type</div>
                      <div className="text-sm font-bold text-slate-900">
                        {verificationData.business_type === 'SOLO'
                          ? 'Solo Proprietorship'
                          : verificationData.business_type === 'PATNERSHIP' ||
                            verificationData.business_type === 'PARTNERSHIP'
                          ? 'Partnership Entity'
                          : verificationData.business_type}
                      </div>
                      <div className="text-[11px] text-slate-500">Registered entity structure</div>
                    </div>

                    {/* GSTN Number */}
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1">
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">GSTIN Number</div>
                      <div className="text-sm font-mono font-bold text-emerald-700 tracking-wider">
                        {verificationData.gstn_number || '—'}
                      </div>
                      <div className="text-[11px] text-slate-500">Tax registration number</div>
                    </div>

                    {/* Verification Status */}
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1">
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Approval Status</div>
                      <div
                        className={`text-sm font-bold flex items-center gap-1.5 ${
                          isVerified ? 'text-emerald-600' : isPending ? 'text-amber-600' : 'text-rose-600'
                        }`}
                      >
                        {isVerified ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        ) : isPending ? (
                          <Clock className="w-4 h-4 text-amber-600" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-600" />
                        )}
                        <span>{verificationStatus}</span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Submitted: {formatDate(verificationData.created_at || verificationData.createdAt)}
                        {(verificationData.approved_at || verificationData.approvedAt) &&
                          ` • Updated: ${formatDate(verificationData.approved_at || verificationData.approvedAt)}`}
                      </div>
                    </div>

                    {/* Support Email */}
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1">
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Business Contact Email</div>
                      <div className="text-sm font-bold text-slate-900">{verificationData.contact_email || '—'}</div>
                      <div className="text-[11px] text-slate-500">Official correspondence & booking notifications</div>
                    </div>

                    {/* Support Contact */}
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1">
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Business Contact Number</div>
                      <div className="text-sm font-bold text-slate-900">{verificationData.contact_number || '—'}</div>
                      <div className="text-[11px] text-slate-500">Verified owner hotline</div>
                    </div>
                  </div>

                  {verificationData.admin_remark && (
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                      <span className="font-bold text-slate-900">Admin Remark: </span>
                      {verificationData.admin_remark}
                    </div>
                  )}
                </>
              )}

              {/* Business Entity Notice */}
              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 text-xs text-amber-900 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold">Need to update your GSTN or Business Legal Name?</div>
                  <p className="text-[11px] text-amber-800 leading-relaxed">
                    Business name and tax ID modifications require re-verification by the BoxCricket compliance desk.
                    Please contact partner support at{' '}
                    <span className="font-bold underline">partner@boxcricket.com</span> with your updated certificate.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* 3. KYC DOCUMENTS & COMPLIANCE TAB                               */}
        {/* ================================================================ */}
        {activeTab === 'documents' && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
              <div className="border-b border-slate-100 pb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>KYC & Identity Verification Vault</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Documents submitted and stored in the owner-verification service.
                  </p>
                </div>
                {verificationData && (
                  <span
                    className={`text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 border ${
                      isVerified
                        ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                        : 'text-amber-700 bg-amber-50 border-amber-200'
                    }`}
                  >
                    <BadgeCheck className="w-3.5 h-3.5" />
                    {isVerified ? 'KYC Verified' : verificationStatus}
                  </span>
                )}
              </div>

              {verificationData?.documents && verificationData.documents.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {verificationData.documents.map((doc) => {
                    const meta = getDocumentLabel(doc.document_type);
                    return (
                      <div
                        key={doc.id}
                        className="p-5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col justify-between space-y-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1">
                            <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              <span>{meta.title}</span>
                            </div>
                            <p className="text-[11px] text-slate-500">{meta.subtitle}</p>
                          </div>
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/60 px-2.5 py-0.5 rounded-full uppercase shrink-0">
                            {isVerified ? 'Verified' : 'Uploaded'}
                          </span>
                        </div>

                        <div className="p-3 bg-white rounded-xl border border-slate-200/80 flex items-center justify-between text-xs gap-2">
                          <span className="text-slate-500 text-[11px] truncate">
                            Uploaded: {formatDate(doc.uploaded_at)}
                          </span>
                          {doc.document_url && (
                            <a
                              href={doc.document_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-emerald-600 hover:text-emerald-700 font-bold text-xs shrink-0"
                            >
                              <span>View Document</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
                  <FileText className="w-8 h-8 text-slate-400 mx-auto" />
                  <h3 className="text-sm font-bold text-slate-800">No Uploaded Documents Returned</h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    No KYC document files were found for this owner request yet.
                  </p>
                </div>
              )}

              {/* Compliance Box */}
              <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 text-xs text-emerald-900 space-y-2">
                <div className="font-bold flex items-center gap-1.5 text-emerald-950">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Platform Partner Agreement</span>
                </div>
                <p className="text-[11px] text-emerald-800 leading-relaxed">
                  Verified BoxCricket Turf Facility Providers can list venues, configure courts and pricing rules, and receive automated player booking settlements.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* 4. SETTLEMENT & BANK ACCOUNT TAB                                */}
        {/* ================================================================ */}
        {activeTab === 'payout' && (
          <form onSubmit={handleSavePayout} className="space-y-6">
            <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
              <div className="border-b border-slate-100 pb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-sky-600" />
                    <span>Direct Bank Settlement & Disbursement Details</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Player booking payments collected via Razorpay are settled directly into this bank account.
                  </p>
                </div>
                <span className="text-xs font-bold text-sky-700 bg-sky-50 border border-sky-200 px-3 py-1 rounded-full">
                  Razorpay Route Active
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Account Holder Name */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Beneficiary Account Holder Name</label>
                  <input
                    type="text"
                    required
                    value={payoutForm.accountHolder}
                    onChange={(e) => setPayoutForm({ ...payoutForm, accountHolder: e.target.value })}
                    placeholder="Exact name as in bank account"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/10 transition-all"
                  />
                </div>

                {/* Bank Name */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Bank Name</label>
                  <select
                    value={payoutForm.bankName}
                    onChange={(e) => setPayoutForm({ ...payoutForm, bankName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/10 transition-all"
                  >
                    <option value="HDFC Bank">HDFC Bank</option>
                    <option value="ICICI Bank">ICICI Bank</option>
                    <option value="State Bank of India">State Bank of India (SBI)</option>
                    <option value="Axis Bank">Axis Bank</option>
                    <option value="Kotak Mahindra Bank">Kotak Mahindra Bank</option>
                    <option value="Bank of Baroda">Bank of Baroda</option>
                    <option value="Other">Other Scheduled Bank</option>
                  </select>
                </div>

                {/* Account Number */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Bank Account Number</label>
                  <input
                    type="password"
                    required
                    value={payoutForm.accountNumber}
                    onChange={(e) => setPayoutForm({ ...payoutForm, accountNumber: e.target.value })}
                    placeholder="Enter bank account number"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/10 transition-all font-mono"
                  />
                </div>

                {/* IFSC Code */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">IFSC Code</label>
                  <input
                    type="text"
                    required
                    value={payoutForm.ifscCode}
                    onChange={(e) => setPayoutForm({ ...payoutForm, ifscCode: e.target.value.toUpperCase() })}
                    placeholder="e.g. HDFC0001234"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/10 transition-all uppercase font-mono"
                  />
                </div>

                {/* UPI ID */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Instant UPI VPA (Optional)</label>
                  <input
                    type="text"
                    value={payoutForm.upiId}
                    onChange={(e) => setPayoutForm({ ...payoutForm, upiId: e.target.value })}
                    placeholder="e.g. yourturf@okaxis"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/10 transition-all"
                  />
                </div>

                {/* Settlement Frequency */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Settlement Frequency</label>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 font-bold flex items-center justify-between">
                    <span>Weekly on Monday (Standard T+2)</span>
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="submit"
                  disabled={savingPayout}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all shadow-md shadow-emerald-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingPayout ? 'Saving...' : 'Save Bank Details'}</span>
                </button>
              </div>
            </div>
          </form>
        )}

        {/* ================================================================ */}
        {/* 5. SECURITY & PASSWORD TAB                                       */}
        {/* ================================================================ */}
        {activeTab === 'security' && (
          <form onSubmit={handleUpdatePassword} className="space-y-6">
            <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-rose-500" />
                  <span>Account Security & Password Settings</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Manage your login credentials to protect your turf management portal.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Current Password</label>
                  <input
                    type="password"
                    required
                    value={passwordForm.currentPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                    placeholder="Enter current password"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/10 transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">New Password</label>
                  <input
                    type="password"
                    required
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                    placeholder="Minimum 6 characters"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/10 transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Confirm New Password</label>
                  <input
                    type="password"
                    required
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                    placeholder="Repeat new password"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/10 transition-all"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="submit"
                  disabled={updatingPassword}
                  className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-all shadow-md shadow-slate-900/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Lock className="w-4 h-4" />
                  <span>{updatingPassword ? 'Updating...' : 'Update Password'}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
