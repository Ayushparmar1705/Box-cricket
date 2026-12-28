import { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

const AdminLayout = lazy(() => import('./Components/Layout/AdminLayout'));
const OwnerLayout = lazy(() => import('./Components/Layout/OwnerLayout'));

const HomePage = lazy(() => import('./features/pages/HomePage'));
const AboutUsPage = lazy(() => import('./features/pages/AboutUsPage'));
const ContactUsPage = lazy(() => import('./features/pages/ContactUsPage'));
const AdminLogin = lazy(() => import('./features/pages/AdminLogin'));
const PlayerLogin = lazy(() => import('./features/pages/PlayerLogin'));
const OwnerRegister = lazy(() => import('./features/pages/OwnerRegister'));
const TermsOfService = lazy(() => import('./features/pages/TermsOfService'));
const SupportPage = lazy(() => import('./features/pages/SupportPage'));

const OwnerDashboard = lazy(() => import('./features/pages/OwnerDashboard'));
const VenueManager = lazy(() => import('./features/pages/VenueManager'));
const CourtManager = lazy(() => import('./features/pages/CourtManager'));
const SlotManager = lazy(() => import('./features/pages/SlotManager'));
const PricingManager = lazy(() => import('./features/pages/PricingManager'));
const StaffManager = lazy(() => import('./features/pages/StaffManager'));
const OwnerReviews = lazy(() => import('./features/pages/OwnerReviews'));
const OwnerPayouts = lazy(() => import('./features/pages/OwnerPayouts'));
const OwnerProfile = lazy(() => import('./features/pages/OwnerProfile'));

const SuperAdminDashboard = lazy(() => import('./features/pages/SuperAdminDashboard'));
const OwnerRequestManager = lazy(() => import('./features/pages/OwnerRequestManager'));
const CountryView = lazy(() => import('./features/pages/CountryView'));
const StateManager = lazy(() => import('./features/pages/StateManager'));
const CityManager = lazy(() => import('./features/pages/CityManager'));
const RoleManager = lazy(() => import('./features/pages/RoleManager'));

function TopProgressBar() {
  return (
    <div className="fixed top-0 left-0 right-0 z-50 h-0.5 bg-emerald-100 overflow-hidden pointer-events-none">
      <div className="h-full w-1/3 bg-emerald-600 animate-pulse rounded-r-full" />
    </div>
  );
}

function App() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location.pathname]);

  return (
    <div className="app-container">
      <Toaster position="top-right" />
      <div key={location.pathname} className="page-transition">
        <Suspense fallback={<TopProgressBar />}>
          <Routes location={location}>
        {/* Public & Player Authentication Routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/home" element={<HomePage />} />
        <Route path="/about" element={<AboutUsPage />} />
        <Route path="/about-us" element={<AboutUsPage />} />
        <Route path="/contact" element={<ContactUsPage />} />
        <Route path="/contact-us" element={<ContactUsPage />} />
        <Route path="/admin-login" element={<AdminLogin />} />
        <Route path="/owner-login" element={<PlayerLogin />} />
        <Route path="/player-login" element={<Navigate to="/owner-login" replace />} />
        <Route path="/player-register" element={<Navigate to="/owner-register" replace />} />
        <Route path="/owner-register" element={<OwnerRegister />} />
        <Route path="/login" element={<Navigate to="/owner-login" replace />} />
        <Route path="/register" element={<Navigate to="/owner-register" replace />} />
        <Route path="/terms-service" element={<TermsOfService />} />
        <Route path="/support" element={<SupportPage />} />

        {/* Owner Portal Routes - All share OwnerLayout (sidebar + header) */}
        <Route element={<OwnerLayout />}>
          <Route path="/owner-dashboard" element={<OwnerDashboard />} />
          <Route path="/owner-venues" element={<VenueManager />} />
          <Route path="/owner-courts" element={<CourtManager />} />
          <Route path="/owner-slots" element={<SlotManager />} />
          <Route path="/owner-pricing" element={<PricingManager />} />
          <Route path="/owner-staff" element={<StaffManager />} />
          <Route path="/owner-reviews" element={<OwnerReviews />} />
          <Route path="/owner-payouts" element={<OwnerPayouts />} />
          <Route path="/owner-profile" element={<OwnerProfile />} />
        </Route>

        {/* Super Admin Panel Routes - All share AdminLayout */}
        <Route element={<AdminLayout />}>
          <Route path="/admindashboard" element={<SuperAdminDashboard />} />
          <Route path="/owner-requests" element={<OwnerRequestManager />} />
          <Route path="/countries" element={<CountryView />} />
          <Route path="/states" element={<StateManager />} />
          <Route path="/cities" element={<CityManager />} />
          <Route path="/venues" element={<VenueManager />} />
          <Route path="/courts" element={<CourtManager />} />
          <Route path="/roles" element={<RoleManager />} />
        </Route>

        {/* Fallback for unmatched routes */}
        <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </div>
    </div>
  );
}

export default App;
