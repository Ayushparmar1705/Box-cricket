import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  CheckCircle2,
  Clock,
  Zap,
  CalendarCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { createAccount, loginUser } from '../services/authService';
import { OwnerrequestApi, type Ownerrequest } from '../services/ProfileService';
import { PublicNavbar, PublicFooter } from '../../Components/Layout/PublicNavbar';

interface DocumentState {
  file: File | null;
  fileName: string;
  fileSize: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;
const NAME_REGEX = /^[a-zA-Z\s.'-]+$/;
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

const OwnerRegister: React.FC = () => {
  const navigate = useNavigate();

  // Step 1: Account info | Step 2: Business & KYC | Step 3: Submitted Success
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const clearError = (field: string) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const getInputBorderClass = (field: string) =>
    errors[field]
      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
      : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/20';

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
    const nextErrors: Record<string, string> = {};
    const trimmedName = accountForm.name.trim();
    const trimmedEmail = accountForm.email.trim();
    const normalizedPhone = accountForm.phone.replace(/\D/g, '');

    if (!trimmedName) {
      nextErrors.name = 'Please enter your full name';
    } else if (trimmedName.length < 3) {
      nextErrors.name = 'Full name must be at least 3 characters';
    } else if (!NAME_REGEX.test(trimmedName)) {
      nextErrors.name = 'Full name can only contain letters and spaces';
    }

    if (!trimmedEmail) {
      nextErrors.email = 'Please enter your email address';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address';
    }

    if (!normalizedPhone) {
      nextErrors.phone = 'Please enter your phone number';
    } else if (!INDIAN_PHONE_REGEX.test(normalizedPhone)) {
      nextErrors.phone = 'Enter a valid 10-digit Indian mobile number';
    }

    if (!accountForm.password.trim()) {
      nextErrors.password = 'Please enter a password';
    } else if (accountForm.password.trim().length < 6) {
      nextErrors.password = 'Password must be at least 6 characters';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setBusinessForm((prev) => ({
      ...prev,
      contact_email: prev.contact_email || trimmedEmail,
      contact_number: prev.contact_number || normalizedPhone,
    }));
    setStep(2);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, docType: 'adhar' | 'pan') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const errorKey = docType === 'adhar' ? 'adharDoc' : 'panDoc';

    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, [errorKey]: 'File size must be less than 5 MB' }));
      e.target.value = '';
      return;
    }

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
    if (!allowedTypes.includes(file.type)) {
      setErrors((prev) => ({ ...prev, [errorKey]: 'Only PDF, JPG, and PNG files are allowed' }));
      e.target.value = '';
      return;
    }

    const docData: DocumentState = {
      file,
      fileName: file.name,
      fileSize: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
    };

    if (docType === 'adhar') {
      setAdharDoc(docData);
      clearError('adharDoc');
    } else {
      setPanDoc(docData);
      clearError('panDoc');
    }

    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    const trimmedBusinessName = businessForm.business_name.trim();
    const normalizedGstin = businessForm.gstn_number.trim().toUpperCase();
    const trimmedContactEmail = businessForm.contact_email.trim();
    const normalizedContactPhone = businessForm.contact_number.replace(/\D/g, '');

    if (!trimmedBusinessName) {
      nextErrors.business_name = 'Please enter your turf / business name';
    } else if (trimmedBusinessName.length < 3) {
      nextErrors.business_name = 'Business name must be at least 3 characters';
    }

    if (!['SOLO', 'PARTNERSHIP'].includes(businessForm.business_type)) {
      nextErrors.business_type = 'Please select a valid business type';
    }

    if (!normalizedGstin) {
      nextErrors.gstn_number = 'Please enter your 15-character GSTIN number';
    } else if (!GSTIN_REGEX.test(normalizedGstin)) {
      nextErrors.gstn_number = 'Enter a valid 15-character GSTIN (e.g. 24ABCDE1234F1Z5)';
    }

    if (!trimmedContactEmail) {
      nextErrors.contact_email = 'Please enter your business contact email';
    } else if (!EMAIL_REGEX.test(trimmedContactEmail)) {
      nextErrors.contact_email = 'Please enter a valid contact email address';
    }

    if (!normalizedContactPhone) {
      nextErrors.contact_number = 'Please enter your business contact phone';
    } else if (!INDIAN_PHONE_REGEX.test(normalizedContactPhone)) {
      nextErrors.contact_number = 'Enter a valid 10-digit Indian mobile number';
    }

    if (!adharDoc.file) {
      nextErrors.adharDoc = 'Please upload your Aadhaar Card document';
    }
    if (!panDoc.file) {
      nextErrors.panDoc = 'Please upload your PAN Card document';
    }
    if (!termsAccepted) {
      nextErrors.terms = 'Please accept the Partner Terms & Conditions';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});

    const adharFile = adharDoc.file;
    const panFile = panDoc.file;
    if (!adharFile || !panFile) return;

    setIsSubmitting(true);
    try {
      await createAccount({
        name: accountForm.name.trim(),
        fullName: accountForm.name.trim(),
        email: accountForm.email.trim(),
        phone: accountForm.phone.trim(),
        password: accountForm.password,
      });

      const loginRes = await loginUser(accountForm.email.trim(), accountForm.password);
      if (loginRes?.token) {
        localStorage.setItem('token', loginRes.token);
      }
      const userId = loginRes?.userId || loginRes?.user?.id || loginRes?.id;
      if (userId) {
        localStorage.setItem('userId', String(userId));
      }

      const payload: Ownerrequest = {
        business_name: businessForm.business_name.trim(),
        business_type: businessForm.business_type || 'SOLO',
        gstn_number: businessForm.gstn_number.trim().toUpperCase(),
        contact_email: businessForm.contact_email.trim(),
        contact_number: businessForm.contact_number.trim(),
        pan_card: panFile,
        adhar_card: adharFile,
        userId: userId ? Number(userId) : undefined,
      };

      const reqRes = await OwnerrequestApi(payload);
      if (reqRes && reqRes.success) {
        toast.success('Partner registration submitted! Pending admin approval.');
        setStep(3);
      } else {
        toast.error(reqRes?.message || 'Account created, but verification submission failed.');
      }
    } catch (err: unknown) {
      console.error('Owner registration error:', err);
      const message =
        err instanceof Error ? err.message : 'Registration failed. Please check your details.';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans selection:bg-emerald-600 selection:text-white">
      <PublicNavbar />

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        {/* Left Showcase Panel (matches PlayerLogin 1:1) */}
        <section className="hidden lg:flex lg:col-span-6 relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 text-white p-12 flex-col justify-between">
          <div className="absolute -top-24 -left-24 w-96 h-96 bg-white/10 rounded-full blur-[120px] pointer-events-none" />
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-emerald-500/20 rounded-full blur-[120px] pointer-events-none" />

          <div className="relative space-y-6 max-w-lg">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 border border-white/25 text-white text-[11px] font-bold">
              <Zap className="w-3.5 h-3.5" />
              <span>TURF OWNER ONBOARDING</span>
            </div>

            <h1 className="text-4xl xl:text-5xl font-extrabold tracking-tight leading-[1.1]">
              List Your Turf. Grow Your Business.
            </h1>

            <p className="text-sm text-emerald-100 leading-relaxed">
              Onboard your box cricket arena in two quick steps, submit KYC documents, and start accepting instant Razorpay bookings across India.
            </p>

            <div className="rounded-2xl overflow-hidden border border-white/20 shadow-xl">
              <img
                src="/images/turf-complex.jpg"
                alt="Multi-court Indian Box Cricket Turf Complex"
                className="w-full h-56 object-cover"
              />
            </div>
          </div>

          <div className="relative grid grid-cols-2 gap-4 max-w-lg pt-6">
            <div className="p-4 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-sm space-y-1.5">
              <CalendarCheck className="w-5 h-5 text-emerald-100" />
              <h3 className="text-xs font-bold">Auto-Confirmed Slots</h3>
              <p className="text-[11px] text-emerald-100/90">
                Zero manual calls or double bookings.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-sm space-y-1.5">
              <ShieldCheck className="w-5 h-5 text-emerald-100" />
              <h3 className="text-xs font-bold">Direct Payouts</h3>
              <p className="text-[11px] text-emerald-100/90">
                Dynamic pricing, staff &amp; analytics suite.
              </p>
            </div>
          </div>
        </section>

        {/* Right Form Panel (matches PlayerLogin 1:1) */}
        <section className="lg:col-span-6 flex items-center justify-center p-6 sm:p-10 lg:p-12 bg-slate-50">
          <div className="w-full max-w-lg space-y-5">
            {/* Segmented Mode Switch */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-white border border-slate-200 shadow-xs">
              <button
                type="button"
                onClick={() => navigate('/owner-login')}
                className="flex-1 py-2 rounded-lg text-slate-600 hover:text-emerald-700 font-semibold text-xs transition-colors cursor-pointer"
              >
                Sign In
              </button>
              <button
                type="button"
                className="flex-1 py-2 rounded-lg bg-emerald-600 text-white font-bold text-xs shadow-xs cursor-default"
              >
                Create Account
              </button>
            </div>

            <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
              {step === 1 && (
                <form onSubmit={handleAccountNext} noValidate className="space-y-4">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                        Register as Owner
                      </h2>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                        Step 1 of 2
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Create your credentials to manage turfs, courts, and payouts once approved.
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
                        value={accountForm.name}
                        onChange={(e) => {
                          setAccountForm({ ...accountForm, name: e.target.value });
                          clearError('name');
                        }}
                        placeholder="e.g. Rajesh Patel"
                        className={`w-full bg-slate-50 focus:bg-white border rounded-xl py-3 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 transition-all ${getInputBorderClass('name')}`}
                      />
                    </div>
                    {errors.name && <p className="text-[11px] font-medium text-rose-600">{errors.name}</p>}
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
                          value={accountForm.email}
                          onChange={(e) => {
                            setAccountForm({ ...accountForm, email: e.target.value });
                            clearError('email');
                          }}
                          placeholder="owner@turf.in"
                          className={`w-full bg-slate-50 focus:bg-white border rounded-xl py-3 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 transition-all ${getInputBorderClass('email')}`}
                        />
                      </div>
                      {errors.email && <p className="text-[11px] font-medium text-rose-600">{errors.email}</p>}
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">Phone Number</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                          <Phone className="w-4 h-4" />
                        </div>
                        <input
                          type="tel"
                          maxLength={10}
                          value={accountForm.phone}
                          onChange={(e) => {
                            const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                            setAccountForm({ ...accountForm, phone: digits });
                            clearError('phone');
                          }}
                          placeholder="9876543210"
                          className={`w-full bg-slate-50 focus:bg-white border rounded-xl py-3 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 transition-all ${getInputBorderClass('phone')}`}
                        />
                      </div>
                      {errors.phone && <p className="text-[11px] font-medium text-rose-600">{errors.phone}</p>}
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
                        value={accountForm.password}
                        onChange={(e) => {
                          setAccountForm({ ...accountForm, password: e.target.value });
                          clearError('password');
                        }}
                        placeholder="Minimum 6 characters"
                        className={`w-full bg-slate-50 focus:bg-white border rounded-xl py-3 pl-10 pr-11 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 transition-all ${getInputBorderClass('password')}`}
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
                    {errors.password && <p className="text-[11px] font-medium text-rose-600">{errors.password}</p>}
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 px-4 rounded-xl font-bold text-sm text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] transition-all shadow-sm shadow-emerald-600/20 flex items-center justify-center gap-2 cursor-pointer mt-2"
                  >
                    <span>Continue to Business &amp; KYC</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}

              {step === 2 && (
                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
                        Business &amp; KYC Details
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Step 2 of 2 • Required for Super Admin verification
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">Business / Turf Name *</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                          <Building2 className="w-4 h-4" />
                        </div>
                        <input
                          type="text"
                          value={businessForm.business_name}
                          onChange={(e) => {
                            setBusinessForm({ ...businessForm, business_name: e.target.value });
                            clearError('business_name');
                          }}
                          placeholder="e.g. Apex Box Cricket"
                          className={`w-full bg-slate-50 focus:bg-white border rounded-xl py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 transition-all ${getInputBorderClass('business_name')}`}
                        />
                      </div>
                      {errors.business_name && (
                        <p className="text-[11px] font-medium text-rose-600">{errors.business_name}</p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">Business Type *</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                          <Building className="w-4 h-4" />
                        </div>
                        <select
                          value={businessForm.business_type}
                          onChange={(e) => {
                            setBusinessForm({ ...businessForm, business_type: e.target.value });
                            clearError('business_type');
                          }}
                          className={`w-full bg-slate-50 focus:bg-white border rounded-xl py-2.5 pl-10 pr-3 text-sm text-slate-900 focus:outline-none focus:ring-2 transition-all ${getInputBorderClass('business_type')}`}
                        >
                          <option value="SOLO">Solo Proprietorship</option>
                          <option value="PARTNERSHIP">Partnership</option>
                        </select>
                      </div>
                      {errors.business_type && (
                        <p className="text-[11px] font-medium text-rose-600">{errors.business_type}</p>
                      )}
                    </div>

                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700">GSTIN Number *</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                          <ShieldCheck className="w-4 h-4" />
                        </div>
                        <input
                          type="text"
                          maxLength={15}
                          value={businessForm.gstn_number}
                          onChange={(e) => {
                            setBusinessForm({
                              ...businessForm,
                              gstn_number: e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 15),
                            });
                            clearError('gstn_number');
                          }}
                          placeholder="e.g. 24ABCDE1234F1Z5"
                          className={`w-full bg-slate-50 focus:bg-white border rounded-xl py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder-slate-400 uppercase focus:outline-none focus:ring-2 transition-all ${getInputBorderClass('gstn_number')}`}
                        />
                      </div>
                      {errors.gstn_number && (
                        <p className="text-[11px] font-medium text-rose-600">{errors.gstn_number}</p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">Contact Email *</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                          <Mail className="w-4 h-4" />
                        </div>
                        <input
                          type="email"
                          value={businessForm.contact_email}
                          onChange={(e) => {
                            setBusinessForm({ ...businessForm, contact_email: e.target.value });
                            clearError('contact_email');
                          }}
                          placeholder="billing@turf.in"
                          className={`w-full bg-slate-50 focus:bg-white border rounded-xl py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 transition-all ${getInputBorderClass('contact_email')}`}
                        />
                      </div>
                      {errors.contact_email && (
                        <p className="text-[11px] font-medium text-rose-600">{errors.contact_email}</p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">Contact Phone *</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                          <Phone className="w-4 h-4" />
                        </div>
                        <input
                          type="tel"
                          maxLength={10}
                          value={businessForm.contact_number}
                          onChange={(e) => {
                            const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                            setBusinessForm({ ...businessForm, contact_number: digits });
                            clearError('contact_number');
                          }}
                          placeholder="9876543210"
                          className={`w-full bg-slate-50 focus:bg-white border rounded-xl py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 transition-all ${getInputBorderClass('contact_number')}`}
                        />
                      </div>
                      {errors.contact_number && (
                        <p className="text-[11px] font-medium text-rose-600">{errors.contact_number}</p>
                      )}
                    </div>
                  </div>

                  {/* Document Uploads */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                    <div
                      className={`p-3.5 rounded-2xl bg-slate-50 border space-y-2 ${
                        errors.adharDoc ? 'border-rose-400' : 'border-slate-200'
                      }`}
                    >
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
                      {errors.adharDoc && <p className="text-[11px] font-medium text-rose-600">{errors.adharDoc}</p>}
                    </div>

                    <div
                      className={`p-3.5 rounded-2xl bg-slate-50 border space-y-2 ${
                        errors.panDoc ? 'border-rose-400' : 'border-slate-200'
                      }`}
                    >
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
                      {errors.panDoc && <p className="text-[11px] font-medium text-rose-600">{errors.panDoc}</p>}
                    </div>
                  </div>

                  <div className="space-y-1 pt-1">
                    <label className="flex items-start gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={termsAccepted}
                        onChange={(e) => {
                          setTermsAccepted(e.target.checked);
                          if (e.target.checked) clearError('terms');
                        }}
                        className="w-4 h-4 mt-0.5 rounded border-slate-300 text-emerald-600 accent-emerald-600 cursor-pointer"
                      />
                      <span className="text-xs text-slate-600 leading-relaxed">
                        I confirm I am the authorized owner of this turf business and the uploaded Aadhaar &amp; PAN documents are authentic.
                      </span>
                    </label>
                    {errors.terms && <p className="text-[11px] font-medium text-rose-600">{errors.terms}</p>}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3.5 px-4 rounded-xl font-bold text-sm text-white bg-emerald-600 hover:bg-emerald-700 transition-all shadow-sm shadow-emerald-600/20 flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Creating Account &amp; Uploading KYC...</span>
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
                <div className="py-6 text-center space-y-4">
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

                  <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => navigate('/owner-login')}
                      className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all cursor-pointer"
                    >
                      Go to Owner Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/')}
                      className="px-6 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-all cursor-pointer"
                    >
                      Back to Home
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
};

export default OwnerRegister;
