import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ theme, toggleTheme }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => (location.pathname.startsWith(path) ? 'active' : '');
  const initials = (user?.fullName || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2);

  return (
    <nav className="navbar">
      <Link to="/dashboard" className="nav-brand">
        <span className="nav-brand-icon">LMS</span>
        <span>LMS Portal</span>
      </Link>
      <div className="nav-links">
        <Link to="/dashboard" className={isActive('/dashboard')}>Dashboard</Link>
        <Link to="/courses" className={isActive('/courses')}>Courses</Link>
        <Link to="/certificates" className={isActive('/certificates')}>Certificates & Kafka</Link>
        {(user?.role === 'ADMIN' || user?.role === 'INSTRUCTOR') && (
          <Link to="/users" className={isActive('/users')}>Users</Link>
        )}
      </div>
      <div className="nav-user">
        <button className="theme-toggle-btn" onClick={toggleTheme} title="Switch Theme">
          {theme === 'dark' ? '☀ Light' : '☾ Dark'}
        </button>
        <span className="avatar-circle">{initials}</span>
        <span>{user?.fullName}</span>
        <span className={`role-badge ${user?.role}`}>{user?.role}</span>
        <button className="btn-nav-logout" onClick={handleLogout}>Logout</button>
      </div>
    </nav>
  );
}
