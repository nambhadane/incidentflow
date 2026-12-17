import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

export default function ProtectedRoute() {
  return useAuth().isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />;
}
