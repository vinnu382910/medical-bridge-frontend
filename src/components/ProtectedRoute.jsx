import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const resolveHomeByRole = (role) => {
  if (role === 'doctor') return '/doctor';
  if (role === 'admin') return '/admin';
  return '/user';
};

const ProtectedRoute = ({ allowedRoles }) => {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to={resolveHomeByRole(user?.role)} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
