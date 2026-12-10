import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Logo, Spinner } from './components/ui';
import DashboardLayout from './layouts/DashboardLayout';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import GoogleReturn from './pages/GoogleReturn';
import Overview from './pages/Overview';
import Profile from './pages/Profile';
import Security from './pages/Security';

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
  if (!account) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}

function GuestOnly({ children }) {
  const { account, loading } = useAuth();
  if (loading) return <Splash />;
  if (account) return <Navigate to="/" replace />;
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
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
