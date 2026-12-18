import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext.jsx';
import { useAuth } from './hooks/useAuth.js';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import PublicRoute from './components/PublicRoute.jsx';
import LoadingSpinner from './components/LoadingSpinner.jsx';
import ConnectionStatus from './components/ConnectionStatus.jsx';
import AuthLayout from './layouts/AuthLayout.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Analytics from './pages/Analytics.jsx';
import Profile from './pages/Profile.jsx';
import Services from './pages/Services.jsx';
import Incidents from './pages/Incidents.jsx';
import IncidentForm from './pages/IncidentForm.jsx';
import IncidentDetails from './pages/IncidentDetails.jsx';

function AppRoutes() {
  const { isAuthenticated, loading, unavailable, refreshUser } = useAuth();

  if (loading) return (
    <main role="status" className="flex min-h-dvh items-center justify-center gap-3">
      <LoadingSpinner /> Checking your session…
    </main>
  );

  if (unavailable) return (
    <main className="mx-auto max-w-lg px-6 py-20">
      <h1 className="text-3xl font-bold">We couldn’t check your session</h1>
      <p role="alert" className="my-4 text-slate-600">Check your connection and try again.</p>
      <button className="primary" onClick={() => refreshUser()}>Retry session</button>
      <ConnectionStatus />
    </main>
  );

  return (
    <Routes>
      <Route path="/" element={<Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />} />
      <Route element={<PublicRoute />}>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/incidents" element={<Incidents />} />
          <Route path="/my-incidents" element={<Incidents mine />} />
          <Route path="/incidents/new" element={<IncidentForm />} />
          <Route path="/incidents/:id" element={<IncidentDetails />} />
          <Route path="/incidents/:id/edit" element={<IncidentForm />} />
          <Route path="/services" element={<Services />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
      </Route>
      <Route path="*" element={
        <main className="mx-auto max-w-lg px-6 py-24 text-center">
          <p className="font-bold text-indigo-600">404</p>
          <h1 className="my-5 text-3xl font-bold">We couldn’t find that page</h1>
          <p className="mb-6 text-slate-600">Check the address or return to your workspace.</p>
          <Link className="btn accent" to="/">Return to IncidentFlow</Link>
        </main>
      } />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider><AppRoutes /></AuthProvider>
      <Toaster position="top-center" />
    </BrowserRouter>
  );
}
