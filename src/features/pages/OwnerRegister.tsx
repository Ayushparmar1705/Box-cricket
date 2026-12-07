import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  Building2,
  Building,
  ShieldCheck,
  UploadCloud,
  FileCheck,
  Trash2,
  ArrowRight,
  ArrowLeft,
  Loader2,
  ChevronRight,
  CheckCircle2,
  Clock,
  Sparkles
} from 'lucide-react';
import toast from 'react-hot-toast';
import { createAccount, loginUser } from '../services/authService';
import { OwnerrequestApi, type Ownerrequest } from '../services/ProfileService';

interface DocumentState {
  file: File | null;
  fileName: string;
  fileSize: string;
}

const OwnerRegister: React.FC = () => {
  const navigate = useNavigate();

  // Step 1: Account info | Step 2: Business & KYC | Step 3: Submitted Success
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [accountForm, setAccountForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  });

  const [businessForm, setBusinessForm] = useState({
    business_name: '',
    business_type: 'SOLO',
    gstn_number: '',
    contact_email: '',
    contact_number: '',
  });

  const [adharDoc, setAdharDoc] = useState<DocumentState>({ file: null, fileName: '', fileSize: '' });
  const [panDoc, setPanDoc] = useState<DocumentState>({ file: null, fileName: '', fileSize: '' });

  const handleAccountNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountForm.name.trim()) {
      toast.error('Please enter your full name');
      return;
    }
    if (!accountForm.email.trim()) {
      toast.error('Please enter your email address');
      return;
    }
    if (!accountForm.phone.trim()) {
      toast.error('Please enter your phone number');
      return;
    }
    if (accountForm.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    // Pre-fill business contact details from account details if empty
    setBusinessForm((prev) => ({
      ...prev,
      contact_email: prev.contact_email || accountForm.email,
      contact_number: prev.contact_number || accountForm.phone,
    }));
    setStep(2);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, docType: 'adhar' | 'pan') => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be less than 5 MB');
      e.target.value = '';
      return;
    }

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Only PDF, JPG, and PNG files are allowed');
      e.target.value = '';
      return;
    }

    const docData: DocumentState = {
      file,
      fileName: file.name,
      fileSize: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
    };

    if (docType === 'adhar') setAdharDoc(docData);
    else setPanDoc(docData);

    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!businessForm.business_name.trim()) {
      toast.error('Please enter your turf / business name');
      return;
    }
    if (!businessForm.gstn_number.trim()) {
      toast.error('Please enter your GSTN number');
      return;
    }
    if (!adharDoc.file) {
      toast.error('Please upload your Aadhaar Card document');
      return;
    }
    if (!panDoc.file) {
      toast.error('Please upload your PAN Card document');
      return;
    }
    if (!termsAccepted) {
      toast.error('Please accept the Partner Terms & Conditions');
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Create account in auth-service
      await createAccount({
        name: accountForm.name.trim(),
        fullName: accountForm.name.trim(),
        email: accountForm.email.trim(),
        phone: accountForm.phone.trim(),
        password: accountForm.password,
      });

      // 2. Authenticate to get JWT token & userId
      const loginRes = await loginUser(accountForm.email.trim(), accountForm.password);
      if (loginRes?.token) {
        localStorage.setItem('token', loginRes.token);
      }
      const userId = loginRes?.userId || loginRes?.user?.id || loginRes?.id;
      if (userId) {
        localStorage.setItem('userId', String(userId));
      }

      // 3. Submit owner verification request with KYC documents
      const payload: Ownerrequest = {
        business_name: businessForm.business_name.trim(),
        business_type: businessForm.business_type || 'SOLO',
        gstn_number: businessForm.gstn_number.trim().toUpperCase(),
        contact_email: businessForm.contact_email.trim(),
        contact_number: businessForm.contact_number.trim(),
        pan_card: panDoc.file,
        adhar_card: adharDoc.file,
        userId: userId ? Number(userId) : undefined,
      };

      const reqRes = await OwnerrequestApi(payload);
      if (reqRes && reqRes.success) {
        toast.success('Partner registration submitted! Pending admin approval.');
        setStep(3);
      } else {
        toast.error(reqRes?.message || 'Account created, but verification submission failed.');
      }
    } catch (err: any) {
      console.error('Owner registration error:', err);
      toast.error(err.message || 'Registration failed. Please check your details.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col justify-between font-sans selection:bg-emerald-500 selection:text-white">
      {/* ── Top Header ── */}
      <header className="w-full border-b border-slate-200 bg-white/95 backdrop-blur-md px-4 sm:px-6 py-3.5 sticky top-0 z-20 shadow-xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link to="/player-login" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-amber-500 flex items-center justify-center shadow-sm text-white">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight text-slate-900">BoxCricket</span>
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200 rounded-md">
                  Partner Portal
                </span>
              </div>
              <span className="text-[11px] text-slate-500 block">Turf Owner Onboarding & KYC</span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 hidden sm:inline">Already a partner?</span>
            <Link
              to="/player-login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 transition-all shadow-xs"
            >
              <span>Sign In</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* ── Main Content ── */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* LEFT COLUMN */}
          <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>PARTNER REGISTRATION</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 leading-tight">
                List Your Turf.{' '}
                <span className="text-emerald-600">Grow Your Business.</span>
              </h1>
              <p className="text-slate-600 text-sm leading-relaxed">
                Dedicated onboarding for box cricket & sports turf owners. Register your account, upload KYC documents, and start receiving online bookings once verified.
              </p>
            </div>

            {/* Step Indicator */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Onboarding Steps
              </div>
              <div className="space-y-2.5">
                <div className={`flex items-center gap-3 text-xs font-bold ${step >= 1 ? 'text-emerald-700' : 'text-slate-400'}`}>
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] ${step > 1 ? 'bg-emerald-600 text-white' : step === 1 ? 'bg-emerald-100 text-emerald-700 border border-emerald-300' : 'bg-slate-100 text-slate-400'}`}>
                    {step > 1 ? '✓' : '1'}
                  </span>
                  <span>Owner Account Credentials</span>
                </div>
                <div className={`flex items-center gap-3 text-xs font-bold ${step >= 2 ? 'text-emerald-700' : 'text-slate-400'}`}>
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] ${step > 2 ? 'bg-emerald-600 text-white' : step === 2 ? 'bg-emerald-100 text-emerald-700 border border-emerald-300' : 'bg-slate-100 text-slate-400'}`}>
                    {step > 2 ? '✓' : '2'}
                  </span>
                  <span>Business & KYC Verification</span>
                </div>
                <div className={`flex items-center gap-3 text-xs font-bold ${step === 3 ? 'text-emerald-700' : 'text-slate-400'}`}>
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] ${step === 3 ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                    3
                  </span>
                  <span>Admin Approval & Dashboard Access</span>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: FORM CARD */}
          <div className="lg:col-span-7">
            <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
              {step === 1 && (
                <form onSubmit={handleAccountNext} className="space-y-4">
                  <div className="border-b border-slate-100 pb-4">
                    <h2 className="text-lg font-extrabold text-slate-900">Step 1: Owner Account Details</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Create your login credentials to access the Owner Suite once approved.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">Full Name</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <User className="w-4 h-4" />
                      </div>
                      <input
                        type="text"
                        required
                        value={accountForm.name}
                        onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
                        placeholder="e.g. Rajesh Patel"
                        className="w-full bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all font-medium"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">Email Address</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                          <Mail className="w-4 h-4" />
                        </div>
                        <input
                          type="email"
                          required
                          value={accountForm.email}
                          onChange={(e) => setAccountForm({ ...accountForm, email: e.target.value })}
                          placeholder="owner@turf.com"
                          className="w-full bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all font-medium"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">Phone Number</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                          <Phone className="w-4 h-4" />
                        </div>
                        <input
                          type="tel"
                          required
                          value={accountForm.phone}
                          onChange={(e) => setAccountForm({ ...accountForm, phone: e.target.value })}
                          placeholder="9876543210"
                          className="w-full bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all font-medium"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">Password</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <Lock className="w-4 h-4" />
                      </div>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={accountForm.password}
                        onChange={(e) => setAccountForm({ ...accountForm, password: e.target.value })}
                        placeholder="Minimum 6 characters"
                        className="w-full bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-xl py-2.5 pl-10 pr-11 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all font-medium"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 px-4 rounded-xl font-bold text-sm text-white bg-emerald-600 hover:bg-emerald-700 transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer mt-2"
                  >
                    <span>Continue to Business Verification</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}

              {step === 2 && (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-lg font-extrabold text-slate-900">Step 2: Business & KYC Details</h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Required for Super Admin verification before listing venues.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="text-xs font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">Business / Turf Name *</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                          <Building2 className="w-4 h-4" />
                        </div>
                        <input
                          type="text"
                          required
                          value={businessForm.business_name}
                          onChange={(e) => setBusinessForm({ ...businessForm, business_name: e.target.value })}
                          placeholder="e.g. Apex Box Cricket"
                          className="w-full bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all font-medium"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">Business Type *</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                          <Building className="w-4 h-4" />
                        </div>
                        <select
                          value={businessForm.business_type}
                          onChange={(e) => setBusinessForm({ ...businessForm, business_type: e.target.value })}
                          className="w-full bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all font-medium"
                        >
                          <option value="SOLO">Solo Proprietorship</option>
                          <option value="PARTNERSHIP">Partnership</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700">GSTIN Number *</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                          <ShieldCheck className="w-4 h-4" />
                        </div>
                        <input
                          type="text"
                          required
                          value={businessForm.gstn_number}
                          onChange={(e) => setBusinessForm({ ...businessForm, gstn_number: e.target.value.toUpperCase() })}
                          placeholder="e.g. 24ABCDE1234F1Z5"
                          className="w-full bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 uppercase focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all font-medium"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">Business Contact Email *</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                          <Mail className="w-4 h-4" />
                        </div>
                        <input
                          type="email"
                          required
                          value={businessForm.contact_email}
                          onChange={(e) => setBusinessForm({ ...businessForm, contact_email: e.target.value })}
                          placeholder="billing@turf.com"
                          className="w-full bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all font-medium"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">Business Contact Phone *</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                          <Phone className="w-4 h-4" />
                        </div>
                        <input
                          type="tel"
                          required
                          value={businessForm.contact_number}
                          onChange={(e) => setBusinessForm({ ...businessForm, contact_number: e.target.value })}
                          placeholder="9876543210"
                          className="w-full bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all font-medium"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Document Uploads */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    {/* Aadhaar */}
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                        <span>Aadhaar Card *</span>
                        <span className="text-[10px] text-rose-500">Required</span>
                      </div>
                      {adharDoc.fileName ? (
                        <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2">
                          <div className="truncate">
                            <div className="text-xs font-bold text-emerald-800 truncate">{adharDoc.fileName}</div>
                            <div className="text-[10px] text-emerald-600">{adharDoc.fileSize}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setAdharDoc({ file: null, fileName: '', fileSize: '' })}
                            className="text-slate-400 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <label className="border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-xl p-3 text-center block cursor-pointer transition-colors">
                          <UploadCloud className="w-5 h-5 text-slate-400 mx-auto mb-1" />
                          <span className="text-[11px] font-semibold text-slate-700 block">Upload Aadhaar</span>
                          <span className="text-[10px] text-slate-400">PDF, JPG, PNG (Max 5MB)</span>
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            className="hidden"
                            onChange={(e) => handleFileChange(e, 'adhar')}
                          />
                        </label>
                      )}
                    </div>

                    {/* PAN */}
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                        <span className="flex items-center gap-1">
                          <FileCheck className="w-3.5 h-3.5 text-emerald-600" />
                          <span>PAN Card *</span>
                        </span>
                        <span className="text-[10px] text-rose-500">Required</span>
                      </div>
                      {panDoc.fileName ? (
                        <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2">
                          <div className="truncate">
                            <div className="text-xs font-bold text-emerald-800 truncate">{panDoc.fileName}</div>
                            <div className="text-[10px] text-emerald-600">{panDoc.fileSize}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setPanDoc({ file: null, fileName: '', fileSize: '' })}
                            className="text-slate-400 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <label className="border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-xl p-3 text-center block cursor-pointer transition-colors">
                          <UploadCloud className="w-5 h-5 text-slate-400 mx-auto mb-1" />
                          <span className="text-[11px] font-semibold text-slate-700 block">Upload PAN Card</span>
                          <span className="text-[10px] text-slate-400">PDF, JPG, PNG (Max 5MB)</span>
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            className="hidden"
                            onChange={(e) => handleFileChange(e, 'pan')}
                          />
                        </label>
                      )}
                    </div>
                  </div>

                  {/* Terms */}
                  <label className="flex items-start gap-2.5 cursor-pointer select-none pt-1">
                    <input
                      type="checkbox"
                      checked={termsAccepted}
                      onChange={(e) => setTermsAccepted(e.target.checked)}
                      className="w-4 h-4 mt-0.5 rounded border-slate-300 text-emerald-600 accent-emerald-600 cursor-pointer"
                    />
                    <span className="text-xs text-slate-600 leading-relaxed">
                      I confirm I am the authorized owner of this turf business and the uploaded Aadhaar & PAN documents are authentic.
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 px-4 rounded-xl font-bold text-sm text-white bg-emerald-600 hover:bg-emerald-700 transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Creating Account & Uploading KYC...</span>
                      </>
                    ) : (
                      <>
                        <span>Submit Partner Registration</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              )}

              {step === 3 && (
                <div className="py-8 text-center space-y-4">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold">
                      <Clock className="w-3.5 h-3.5" />
                      <span>PENDING ADMIN APPROVAL</span>
                    </div>
                    <h2 className="text-xl font-extrabold text-slate-900">
                      Partner Application Submitted!
                    </h2>
                    <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                      Your owner account and KYC documents for <strong>{businessForm.business_name}</strong> have been submitted.
                      Once Super Admin approves your verification, signing in will take you straight to the Owner Dashboard.
                    </p>
                  </div>

                  <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => navigate('/player-login')}
                      className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all cursor-pointer"
                    >
                      Go to Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/player-profile')}
                      className="px-6 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-all cursor-pointer"
                    >
                      Check Application Status
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default OwnerRegister;
