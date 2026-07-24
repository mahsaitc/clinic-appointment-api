import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

export default function NavBar() {
  const { username, role, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = () => {
    signOut();
    navigate('/login');
  };

  return (
    <nav className="nav">
      <div className="nav-brand">
        <span className="nav-mark">Rx</span>
        Clinic
      </div>

      <div className="nav-links">
        <NavLink to="/appointments">Appointments</NavLink>
        <NavLink to="/doctors">Doctors</NavLink>
        {role === 'Admin' && <NavLink to="/admin">Admin</NavLink>}
      </div>

      <div className="nav-user">
        <span>
          {username}
          {role ? ` · ${role}` : ''}
        </span>
        <button className="btn btn-ghost" onClick={handleSignOut}>
          Sign out
        </button>
      </div>
    </nav>
  );
}
