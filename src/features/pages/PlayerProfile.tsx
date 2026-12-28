import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Phone,
  ArrowLeft,
  ArrowRight,
  Save,
  Clock,
  Trophy,
  BadgeCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getMyOwnerRequestApi } from '../services/ProfileService';
import {
  viewProfile,
  getCurrentUserId,
  getValidToken,
  updateProfileApi,
} from '../services/authService';

const hasOwnerRoleValue = (rawRoles: unknown): boolean => {
  const rolesArray = Array.isArray(rawRoles) ? rawRoles : [rawRoles];
  return rolesArray.some((r) => {
    const str =
      typeof r === 'object' && r !== null
        ? (r as { name?: string; role?: string }).name ||
          (r as { name?: string; role?: string }).role ||
          ''
        : String(r ?? '');
    return str.toUpperCase().includes('OWNER');
  });
};

const readStoredIsOwner = (): boolean => {
  try {
    const stored = localStorage.getItem('roles');
    if (!stored) return false;
    const parsed = JSON.parse(stored) as unknown;
    return Array.isArray(parsed) && hasOwnerRoleValue(parsed);
  } catch {
    return false;
  }
};

const PlayerProfile: React.FC = () => {
  const navigate = useNavigate();

  const [profileForm, setProfileForm] = useState({
    username: '',
    email: '',
    phone: '',
    city: '',
  });
  const [isOwner, setIsOwner] = useState<boolean>(() => readStoredIsOwner());
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [ownerApplicationStatus, setOwnerApplicationStatus] = useState<
    'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED'
  >('NONE');

  useEffect(() => {
    if (!getValidToken()) {
      toast.error('Please login to view your profile', { id: 'player-profile-guard' });
      navigate('/player-login', { replace: true });
      return;
    }

    let cancelled = false;

    const loadProfileAndStatus = async () => {
      try {
        const result = await viewProfile();
        if (!cancelled && result) {
          setProfileForm({
            username: result.name || result.username || '',
            email: result.email || '',
            phone: result.phone || '',
            city: result.city || '',
          });

          const rawRoles = result.roles || result.role || [];
          if (hasOwnerRoleValue(rawRoles)) {
            setIsOwner(true);
          }
        }
      } catch {
        // ignore fetch error
      }

      const uid = getCurrentUserId();
      if (!uid || cancelled) return;

      try {
        const reqResult = await getMyOwnerRequestApi(uid);
        if (!cancelled && reqResult && reqResult.success && reqResult.data) {
          const status = (reqResult.data.status || '').toUpperCase();
          if (status === 'PENDING') {
            setOwnerApplicationStatus('PENDING');
          } else if (status === 'APPROVED' || status === 'ACCEPT') {
            setOwnerApplicationStatus('APPROVED');
            setIsOwner(true);
          } else if (status === 'REJECTED' || status === 'REJECT') {
            setOwnerApplicationStatus('REJECTED');
          }
        }
      } catch {
        // ignore missing request
      }
    };

    void loadProfileAndStatus();

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const handleSaveProfile = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedName = profileForm.username.trim();
    const trimmedPhone = profileForm.phone.trim();
    if (!trimmedName) {
      toast.error('Full name is required');
      return;
    }

    try {
      setIsSavingProfile(true);
      await updateProfileApi({
        name: trimmedName,
        phone: trimmedPhone || undefined,
      });
      const existingRaw = localStorage.getItem('boxcricket_user');
      if (existingRaw) {
        try {
          const parsed = JSON.parse(existingRaw) as Record<string, unknown>;
          localStorage.setItem(
            'boxcricket_user',
            JSON.stringify({
              ...parsed,
              name: trimmedName,
              username: trimmedName,
              phone: trimmedPhone,
            })
          );
        } catch {
          // ignore
        }
      }
      toast.success('Profile saved successfully');
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Failed to save profile';
      toast.error(message);
    } finally {
      setIsSavingProfile(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950 relative overflow-x-hidden">
      {/* ── Background Glow Effects ── */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] right-[-5%] w-[600px] h-[600px] bg-amber-500/10 rounded-full blur-[150px]" />
        <div className="absolute top-[35%] left-[-10%] w-[500px] h-[500px] bg-emerald-500/10 rounded-full blur-[140px]" />
        <div className="absolute bottom-[-10%] right-[30%] w-[500px] h-[500px] bg-cyan-500/10 rounded-full blur-[140px]" />
      </div>

      {/* ── Header Bar ── */}
      <header className="relative z-20 w-full border-b border-slate-800/80 bg-slate-950/70 backdrop-blur-xl px-4 sm:px-8 py-3.5 sticky top-0">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/player-dashboard"
              className="p-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition-all flex items-center gap-1.5 text-xs font-semibold"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Dashboard</span>
            </Link>

            <span className="text-slate-600 hidden sm:inline">•</span>

            <span className="font-extrabold text-sm sm:text-base tracking-tight text-white flex items-center gap-2">
              <User className="w-4 h-4 text-emerald-400" />
              <span>Player Profile &amp; Settings</span>
            </span>
          </div>

          <Link
            to="/player-dashboard"
            className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/25 text-xs font-bold transition-all flex items-center gap-1.5"
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Arena Center</span>
          </Link>
        </div>
      </header>

      {/* ── Main Container ── */}
      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* ── Hero Profile Identity Banner ── */}
        <div className="relative overflow-hidden rounded-3xl bg-slate-900/80 border border-slate-800 p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="relative shrink-0">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-tr from-amber-400 via-emerald-400 to-cyan-400 p-1 shadow-xl shadow-emerald-500/20">
                  <div className="w-full h-full bg-slate-950 rounded-[22px] flex items-center justify-center text-2xl sm:text-3xl font-extrabold text-white">
                    {(profileForm.username || 'P').slice(0, 2).toUpperCase()}
                  </div>
                </div>
                <div className="absolute -bottom-1 -right-1 p-1 rounded-full bg-emerald-500 border-2 border-slate-900 text-slate-950">
                  <BadgeCheck className="w-4 h-4" />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                    {profileForm.username || 'Player Account'}
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 uppercase tracking-wider">
                    {isOwner ? 'Turf Owner' : 'Player'}
                  </span>
                  {!isOwner && ownerApplicationStatus === 'PENDING' && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/20 text-amber-400 border border-amber-500/30 uppercase tracking-wider flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Owner Request Pending
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 flex items-center gap-3 flex-wrap">
                  {profileForm.email && (
                    <span className="flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-slate-500" />
                      {profileForm.email}
                    </span>
                  )}
                  {profileForm.phone && (
                    <span className="flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-slate-500" />
                      {profileForm.phone}
                    </span>
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ── Read-Only Owner Verification Status Banner (if applicable) ── */}
        {isOwner && (
          <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-500/15 via-slate-900 to-slate-900 border border-emerald-500/40 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                <BadgeCheck className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <span>Owner Account Approved</span>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 text-[10px] font-extrabold uppercase tracking-wider">
                    OWNER Role Active
                  </span>
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed max-w-2xl">
                  Your account uses the single Turf Owner role. If you were just approved, sign out and log back in to refresh your session token before opening the Owner Dashboard.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/owner-dashboard')}
              className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs hover:bg-emerald-400 transition-all shadow-md shadow-emerald-500/20 flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <span>Go to Owner Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {!isOwner && ownerApplicationStatus === 'PENDING' && (
          <div className="p-6 rounded-3xl bg-gradient-to-r from-amber-500/15 via-slate-900 to-slate-900 border border-amber-500/40 shadow-xl">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <span>Pending Admin Approval</span>
                  <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-400 text-[10px] font-extrabold uppercase">
                    Under Review
                  </span>
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed max-w-3xl">
                  Your Turf Owner KYC application has been submitted and is currently under review by the admin team. Once approved, your account role will be updated to OWNER.
                </p>
              </div>
            </div>
          </div>
        )}

        {!isOwner && ownerApplicationStatus === 'REJECTED' && (
          <div className="p-6 rounded-3xl bg-gradient-to-r from-rose-500/15 via-slate-900 to-slate-900 border border-rose-500/40 shadow-xl">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-white">
                Owner Application Not Approved
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed max-w-3xl">
                Your previous Turf Owner verification request was rejected. Please review your details or contact support for more information.
              </p>
            </div>
          </div>
        )}

        {/* ── Edit Personal Player Details ── */}
        <div className="p-6 sm:p-8 rounded-3xl bg-slate-900/80 border border-slate-800/90 shadow-xl space-y-6">
          <div className="border-b border-slate-800/80 pb-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <User className="w-4 h-4 text-emerald-400" />
              <span>Personal Player Details</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Update your contact details visible on bookings and match records.
            </p>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Player Full Name
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.username}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, username: e.target.value })
                  }
                  placeholder="Rohit Sharma"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 px-3.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Registered Email
                </label>
                <input
                  type="email"
                  required
                  readOnly
                  value={profileForm.email}
                  placeholder="rohit@boxcricket.com"
                  className="w-full bg-slate-950/60 border border-slate-800 rounded-xl py-2.5 px-3.5 text-xs text-slate-400 placeholder-slate-500 cursor-not-allowed focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Phone Number
                </label>
                <input
                  type="tel"
                  required
                  value={profileForm.phone}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, phone: e.target.value })
                  }
                  placeholder="+91 98765 43210"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 px-3.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Home City
                </label>
                <input
                  type="text"
                  value={profileForm.city}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, city: e.target.value })
                  }
                  placeholder="Mumbai"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 px-3.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800 flex justify-end">
              <button
                type="submit"
                disabled={isSavingProfile}
                className="px-6 py-2.5 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center gap-1.5 transition-all shadow-md shadow-emerald-500/20 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>
                  {isSavingProfile ? 'Saving...' : 'Save Profile Changes'}
                </span>
              </button>
            </div>
          </form>
        </div>
      </main>

      {/* ── Footer ── */}
      <footer className="relative z-10 w-full border-t border-slate-900 bg-slate-950/70 py-5 px-6 text-center text-xs text-slate-500 mt-12">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>© 2026 BoxCricket Network • Player Profile</span>
          <div className="flex items-center gap-4 text-[11px]">
            <Link
              to="/player-dashboard"
              className="hover:text-slate-300 transition-colors"
            >
              Player Dashboard
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PlayerProfile;
