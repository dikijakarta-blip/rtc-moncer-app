import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
// Add page imports here
import { Navigate } from 'react-router-dom';
import ProtectedRoute from '@/components/ProtectedRoute';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import Layout from '@/components/Layout';
import Home from '@/pages/Home';
import PublicDirectorDashboard from '@/pages/PublicDirectorDashboard';
import DailyStaffActivity from '@/pages/DailyStaffActivity';
import OperationalDashboard from '@/pages/OperationalDashboard';
import Accounts from '@/pages/Accounts';
import FundraisingExpenseRequests from '@/pages/FundraisingExpenseRequests';
import ProgramExpenseRequests from '@/pages/ProgramExpenseRequests';
import HouseholdExpenseRequests from '@/pages/HouseholdExpenseRequests';
import DigitalManualInput from '@/pages/DigitalManualInput';
import CollectionInput from '@/pages/CollectionInput';
import Program from '@/pages/Program';
import WorkPlans from '@/pages/WorkPlans';
import KPIs from '@/pages/KPIs';
import Budget from '@/pages/Budget';
import FinanceGeneralAffairs from '@/pages/FinanceGeneralAffairs';
import Staff from '@/pages/Staff';
import AssetInventory from '@/pages/AssetInventory';
import RTCSuperTeam from '@/pages/RTCSuperTeam';
import StaffRequests from '@/pages/StaffRequests';
import Progress from '@/pages/Progress';
import FundraisingActivity from '@/pages/FundraisingActivity';
import CRMReport from '@/pages/CRMReport';
import CrowdfundingDigitalPlatform from '@/pages/CrowdfundingDigitalPlatform';
import SocialMediaContent from '@/pages/SocialMediaContent';
import DigitalAdsCampaign from '@/pages/DigitalAdsCampaign';
import DigitalFundraising from '@/pages/DigitalFundraising';
import ConventionalFundraising from '@/pages/ConventionalFundraising';
import PartnershipCorporateFundraising from '@/pages/PartnershipCorporateFundraising';
import CanvassingDirectFundraising from '@/pages/CanvassingDirectFundraising';
import EventCommunityFundraising from '@/pages/EventCommunityFundraising';
import DirectDonor from '@/pages/DirectDonor';
import Gallery from '@/pages/Gallery';
import Insights from '@/pages/Insights';
import Notifications from '@/pages/Notifications';
import InstallApp from '@/pages/InstallApp';
import RumahTahfizhPortal from '@/pages/RumahTahfizhPortal';
import RumahTahfizhAccounts from '@/pages/RumahTahfizhAccounts';
import RumahTahfizhRegistrationPage from '@/pages/RumahTahfizhRegistrationPage';

const AuthenticatedApp = () => {
  const location = useLocation();
  const { user, isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  // Tautan dashboard direktur publik berdiri sendiri dan tidak melewati login/layout internal.
  if (location.pathname.startsWith('/share-director/')) {
    return <Routes><Route path="/share-director/:token" element={<PublicDirectorDashboard />} /><Route path="*" element={<PageNotFound />} /></Routes>;
  }

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // Dedicated, isolated portal for Rumah Tahfizh accounts.
  if (user?.account_type === 'rumah_tahfizh') {
    return <Routes><Route path="*" element={<RumahTahfizhPortal />} /></Routes>;
  }

  // Render the main app
  return (
    <Routes>
      <Route path="/daftar-rumah-tahfizh" element={<RumahTahfizhRegistrationPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/daily-staff-activity" element={<DailyStaffActivity />} />
          <Route path="/operational-dashboard" element={<OperationalDashboard />} />
          <Route path="/accounts" element={<Accounts />} />
          <Route path="/fundraising-expense-requests" element={<FundraisingExpenseRequests />} />
          <Route path="/program-expense-requests" element={<ProgramExpenseRequests />} />
          <Route path="/household-expense-requests" element={<HouseholdExpenseRequests />} />
          <Route path="/digital-manual-input" element={<DigitalManualInput />} />
          <Route path="/collection-input" element={<CollectionInput />} />
          <Route path="/program" element={<Program />} />
          <Route path="/work-plans" element={<WorkPlans />} />
          <Route path="/kpis" element={<KPIs />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/fundraising-activity" element={<Navigate to="/crm-report" replace />} />
          <Route path="/digital-fundraising" element={<DigitalFundraising />} />
          <Route path="/crm-report" element={<CRMReport />} />
          <Route path="/crowdfunding-digital" element={<CrowdfundingDigitalPlatform />} />
          <Route path="/social-media-content" element={<SocialMediaContent />} />
          <Route path="/digital-ads-campaign" element={<DigitalAdsCampaign />} />
          <Route path="/conventional-fundraising" element={<ConventionalFundraising />} />
          <Route path="/partnership-corporate-fundraising" element={<PartnershipCorporateFundraising />} />
          <Route path="/canvassing-direct-fundraising" element={<CanvassingDirectFundraising />} />
          <Route path="/event-community-fundraising" element={<EventCommunityFundraising />} />
          <Route path="/direct-donor" element={<DirectDonor />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/insights" element={<Insights />} />
          <Route path="/budget" element={<Budget />} />
          <Route path="/finance-general-affairs" element={<FinanceGeneralAffairs />} />
          <Route path="/asset-inventory" element={<AssetInventory />} />
          <Route path="/staff" element={<Staff />} />
          <Route path="/rtc-super-team" element={<RTCSuperTeam />} />
          <Route path="/staff-requests" element={<StaffRequests />} />
          <Route path="/promotions" element={<Navigate to="/fundraising-activity" replace />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/install" element={<InstallApp />} />
          <Route path="/rumah-tahfizh-accounts" element={user?.role === 'admin' ? <RumahTahfizhAccounts /> : <Navigate to="/" replace />} />
        </Route>
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App