import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Logo, Spinner } from './components/ui';
import DashboardLayout from './layouts/DashboardLayout';
import Login, { safeNext } from './pages/Login';
import { siteReturn } from './lib/returnTo';
import Register from './pages/Register';
import AddPhone from './pages/AddPhone';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import GoogleReturn from './pages/GoogleReturn';
import Overview from './pages/Overview';
import Profile from './pages/Profile';
import Security from './pages/Security';
import Verification from './pages/Verification';
import Notifications from './pages/Notifications';
import Analytics from './pages/Analytics';
import PropertiesList from './pages/properties/PropertiesList';
import PropertyWizard from './pages/properties/PropertyWizard';
import LeadsList from './pages/leads/LeadsList';
import LeadDetail from './pages/leads/LeadDetail';
import Visits from './pages/leads/Visits';
import FollowUps from './pages/leads/FollowUps';
import Saved from './pages/buyer/Saved';
import Enquiries from './pages/buyer/Enquiries';
import Team from './pages/business/Team';
import Invite from './pages/business/Invite';
import Projects from './pages/business/Projects';
import ProjectDetail from './pages/business/ProjectDetail';
import Partners from './pages/business/Partners';
import PartnerHome from './pages/partner/PartnerHome';
import PartnerLeads from './pages/partner/PartnerLeads';
import PartnerCommissions from './pages/partner/PartnerCommissions';
import Messages from './pages/chat/Messages';
import MyVisits from './pages/buyer/MyVisits';
import Searches from './pages/buyer/Searches';
import Packages from './pages/Packages';
import ListingTools from './pages/properties/ListingTools';
import Checkout from './pages/billing/Checkout';
import Orders from './pages/billing/Orders';
import OrderDetail from './pages/billing/OrderDetail';
import Programme from './pages/partner/Programme';
import { sectionsFor } from './lib/roles';

function Splash() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4">
      <Logo className="h-10" />
      <Spinner className="h-5 w-5 text-primary" />
    </div>
  );
}

// The API decides who is signed in (session cookie); this only routes the UI.
function RequireAccount({ children }) {
  const { account, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Splash />;
  // First visit from "Post property": create an account, then the form.
  if (!account && location.pathname === '/properties/new' && !/hq_known=1/.test(document.cookie)) return <Navigate to="/register?type=owner&next=/properties/new" replace />;
  // Kept in the address, so "Create account" on the login page keeps it too.
  if (!account) return <Navigate to={location.pathname === '/' ? '/login' : `/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  // A mobile number is required on every account (Google sign-ups and older accounts may lack one).
  if (!account.phone) return <AddPhone />;
  return children;
}

// Hides sections the active role does not use. The API still checks every request.
function Section({ name, children }) {
  const { account } = useAuth();
  if (!sectionsFor(account).has(name)) return <Navigate to="/" replace />;
  return children;
}

function GuestOnly({ children }) {
  const { account, loading } = useAuth();
  if (loading) return <Splash />;
  if (account) {
    const next = new URLSearchParams(window.location.search).get('next');
    if (!account.phone) return <AddPhone next={next || ''} />;
    const site = siteReturn(next);
    if (site) {
      window.location.replace(site);
      return <Splash />;
    }
    return <Navigate to={safeNext(next) || '/'} replace />;
  }
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
          <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
          <Route path="/forgot-password" element={<GuestOnly><ForgotPassword /></GuestOnly>} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/auth/google" element={<GoogleReturn />} />
          <Route element={<RequireAccount><DashboardLayout /></RequireAccount>}>
            <Route index element={<Overview />} />
            <Route path="settings/profile" element={<Profile />} />
            <Route path="settings/security" element={<Security />} />
            <Route path="settings/verification" element={<Verification />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="invite/:token" element={<Invite />} />
            <Route path="saved" element={<Section name="saved"><Saved /></Section>} />
            <Route path="enquiries" element={<Section name="enquiries"><Enquiries /></Section>} />
            <Route path="properties" element={<Section name="properties"><PropertiesList /></Section>} />
            <Route path="properties/new" element={<Section name="properties"><PropertyWizard /></Section>} />
            <Route path="properties/:id" element={<Section name="properties"><PropertyWizard /></Section>} />
            <Route path="properties/:id/tools" element={<Section name="properties"><ListingTools /></Section>} />
            <Route path="messages" element={<Messages />} />
            <Route path="messages/:id" element={<Messages />} />
            <Route path="my-visits" element={<MyVisits />} />
            <Route path="searches" element={<Searches />} />
            <Route path="packages" element={<Section name="packages"><Packages /></Section>} />
            <Route path="checkout" element={<Checkout />} />
            <Route path="orders" element={<Orders />} />
            <Route path="orders/:id" element={<OrderDetail />} />
            <Route path="partner-programme" element={<Programme />} />
            <Route path="leads" element={<Section name="leads"><LeadsList /></Section>} />
            <Route path="leads/:id" element={<LeadDetail />} />
            <Route path="visits" element={<Section name="visits"><Visits /></Section>} />
            <Route path="follow-ups" element={<Section name="followups"><FollowUps /></Section>} />
            <Route path="analytics" element={<Section name="analytics"><Analytics /></Section>} />
            <Route path="team" element={<Team />} />
            <Route path="projects" element={<Section name="projects"><Projects /></Section>} />
            <Route path="projects/:projectId" element={<Section name="projects"><ProjectDetail /></Section>} />
            <Route path="partners" element={<Section name="partners"><Partners /></Section>} />
            <Route path="partner" element={<Section name="partnerProjects"><PartnerHome /></Section>} />
            <Route path="partner/leads" element={<Section name="partnerLeads"><PartnerLeads /></Section>} />
            <Route path="partner/commissions" element={<Section name="partnerCommissions"><PartnerCommissions /></Section>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
