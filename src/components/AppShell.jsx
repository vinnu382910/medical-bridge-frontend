import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import FloatingChatWidget from './FloatingChatWidget';

const getHomeByRole = (role) => {
  if (role === 'doctor') return '/doctor';
  if (role === 'admin') return '/admin';
  return '/user';
};

const AppShell = ({ title, children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const onLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell position-relative">
      <nav className="navbar navbar-expand-lg navbar-dark bg-primary shadow-sm app-navbar">
        <div className="container">
          <Link className="navbar-brand fw-semibold" to={getHomeByRole(user?.role)}>
            Medi Bridge
          </Link>
          <div className="d-flex align-items-center gap-2 text-white flex-wrap justify-content-end app-nav-actions">
            <span className="small text-white-50 me-2 app-user-label">{user?.name}</span>
            {user?.role === 'patient' && (
              <Link className="btn btn-sm btn-light app-nav-btn" to="/book">
                Book
              </Link>
            )}
            {user?.role === 'admin' && (
              <Link className="btn btn-sm btn-light app-nav-btn" to="/admin">
                Admin
              </Link>
            )}
            {['doctor', 'patient'].includes(user?.role) && (
              <Link className="btn btn-sm btn-outline-light app-nav-btn" to="/chat">
                Chats
              </Link>
            )}
            <button className="btn btn-sm btn-outline-light app-nav-btn" onClick={onLogout}>
              Logout
            </button>
          </div>
        </div>
      </nav>
      <main className="container py-4">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h2 className="h4 m-0">{title}</h2>
        </div>
        {children}
      </main>
      <FloatingChatWidget />
    </div>
  );
};

export default AppShell;
