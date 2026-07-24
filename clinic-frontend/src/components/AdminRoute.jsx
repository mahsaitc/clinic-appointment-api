import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import NavBar from './NavBar.jsx';

// Guards admin-only pages: unauthenticated -> login; non-admin -> access denied.
export default function AdminRoute({ children }) {
  const { isAuthenticated, role } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  if (role !== 'Admin') {
    return (
      <>
        <NavBar />
        <div className="page page-narrow fade-in">
          <div className="card empty">
            <h3 style={{ marginBottom: '0.4rem' }}>Access denied</h3>
            <p className="muted" style={{ margin: 0 }}>
              This area is for administrators only.
            </p>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <NavBar />
      {children}
    </>
  );
}
