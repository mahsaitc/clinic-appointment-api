import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import NavBar from './NavBar.jsx';

// Wraps authenticated pages: redirects to /login when no token is present.
export default function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  return (
    <>
      <NavBar />
      {children}
    </>
  );
}
