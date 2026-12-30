import React, { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function InteractiveEffects({ theme, toggleTheme }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const root = document.documentElement;

    const handleMouseMove = (e) => {
      root.style.setProperty('--cursor-x', `${e.clientX}px`);
      root.style.setProperty('--cursor-y', `${e.clientY}px`);

      const card = e.target.closest('.stat-card, .course-card, .certificate-frame, .hero-banner');
      if (card) {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        card.style.setProperty('--mx', `${x}px`);
        card.style.setProperty('--my', `${y}px`);
        const rotY = ((x / rect.width) - 0.5) * 7;
        const rotX = -((y / rect.height) - 0.5) * 7;
        card.style.transform = `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-5px)`;
      }
    };

    const handleMouseOut = (e) => {
      const card = e.target.closest('.stat-card, .course-card, .certificate-frame, .hero-banner');
      if (card && !card.contains(e.relatedTarget)) {
        card.style.transform = '';
      }
    };

    const handleClick = (e) => {
      const btn = e.target.closest(
        '.btn, .nav-links a, .theme-toggle-btn, .btn-nav-logout, .tab-btn, .floating-dock-btn, .float-chip'
      );
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const ripple = document.createElement('span');
      ripple.className = 'click-ripple';
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
      ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
      btn.appendChild(ripple);
      setTimeout(() => ripple.remove(), 600);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseout', handleMouseOut);
    document.addEventListener('click', handleClick);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseout', handleMouseOut);
      document.removeEventListener('click', handleClick);
    };
  }, []);

  const isActive = (path) => (location.pathname.startsWith(path) ? 'active' : '');

  return (
    <>
      <div className="cursor-spotlight" aria-hidden="true" />
      {isAuthenticated && (
        <div className="floating-dock" role="navigation" aria-label="Quick Actions">
          <button
            className={`floating-dock-btn ${isActive('/dashboard')}`}
            onClick={() => navigate('/dashboard')}
          >
            Dashboard
          </button>
          <button
            className={`floating-dock-btn ${isActive('/courses')}`}
            onClick={() => navigate('/courses')}
          >
            Courses
          </button>
          <button
            className={`floating-dock-btn ${isActive('/certificates')}`}
            onClick={() => navigate('/certificates')}
          >
            Certificates
          </button>
          {(user?.role === 'ADMIN' || user?.role === 'INSTRUCTOR') && (
            <button
              className={`floating-dock-btn ${isActive('/users')}`}
              onClick={() => navigate('/users')}
            >
              Users
            </button>
          )}
          <span className="floating-dock-divider" />
          <button className="floating-dock-btn" onClick={toggleTheme}>
            {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          </button>
          <button
            className="floating-dock-btn"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            Top ↑
          </button>
        </div>
      )}
    </>
  );
}
