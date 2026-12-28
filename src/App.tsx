import { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import AdminLogin from './features/pages/AdminLogin';
import SuperAdminDashboard from './features/pages/SuperAdminDashboard';
import CountryView from './features/pages/CountryView';
import StateManager from './features/pages/StateManager';
import CityManager from './features/pages/CityManager';
import OwnerRequestManager from './features/pages/OwnerRequestManager';
import AdminLayout from './Components/Layout/AdminLayout';
import OwnerLayout from './Components/Layout/OwnerLayout';
import PlayerLogin from './features/pages/PlayerLogin';
import PlayerDashboard from './features/pages/PlayerDashboard';
import PlayerProfile from './features/pages/PlayerProfile';
import OwnerDashboard from './features/pages/OwnerDashboard';
import VenueManager from './features/pages/VenueManager';
import CourtManager from './features/pages/CourtManager';
import RoleManager from './features/pages/RoleManager';
import SlotManager from './features/pages/SlotManager';
import PricingManager from './features/pages/PricingManager';
import OwnerProfile from './features/pages/OwnerProfile';
import OwnerRegister from './features/pages/OwnerRegister';
import OwnerPayouts from './features/pages/OwnerPayouts';
import StaffManager from './features/pages/StaffManager';
import OwnerReviews from './features/pages/OwnerReviews';
import TermsOfService from './features/pages/TermsOfService';
import SupportPage from './features/pages/SupportPage';
import HomePage from './features/pages/HomePage';
import AboutUsPage from './features/pages/AboutUsPage';
import ContactUsPage from './features/pages/ContactUsPage';

function App() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location.pathname]);

  return (
    <div className="app-container">
      <Toaster position="top-right" />
      <div key={location.pathname} className="page-transition">
        <Routes location={location}>
        {/* Public & Player Authentication Routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/home" element={<HomePage />} />
        <Route path="/about" element={<AboutUsPage />} />
        <Route path="/about-us" element={<AboutUsPage />} />
        <Route path="/contact" element={<ContactUsPage />} />
        <Route path="/contact-us" element={<ContactUsPage />} />
        <Route path="/admin-login" element={<AdminLogin />} />
        <Route path="/player-login" element={<PlayerLogin />} />
        <Route path="/player-register" element={<Navigate to="/owner-register" replace />} />
        <Route path="/owner-register" element={<OwnerRegister />} />
        <Route path="/login" element={<Navigate to="/player-login" replace />} />
        <Route path="/register" element={<Navigate to="/owner-register" replace />} />
        <Route path="/terms-service" element={<TermsOfService />} />
        <Route path="/support" element={<SupportPage />} />

        {/* Player App Routes */}
        <Route path="/player-dashboard" element={<PlayerDashboard />} />
        <Route path="/player-profile" element={<PlayerProfile />} />
        <Route path="/profile" element={<PlayerProfile />} />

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
      </div>
    </div>
  );
}

export default App;
