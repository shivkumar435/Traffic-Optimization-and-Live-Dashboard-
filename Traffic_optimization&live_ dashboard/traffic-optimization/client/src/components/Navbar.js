import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

/**
 * Navbar — top navigation bar with links to all pages.
 * Shows login/logout based on auth state.
 * Features a hamburger menu on mobile.
 */
const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const isLoggedIn = !!localStorage.getItem('token');

  // Close menu on route change
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // Close menu on resize past mobile breakpoint
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 768) setMenuOpen(false);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const linkClass = (path) =>
    location.pathname === path ? 'active' : '';

  const handleLogout = () => {
    localStorage.removeItem('token');
    setMenuOpen(false);
    navigate('/login');
  };

  return (
    <div className="navbar">
      <h1>🚦 Traffic Optimizer</h1>

      {/* Hamburger toggle button — visible only on mobile */}
      <button
        className={`hamburger ${menuOpen ? 'open' : ''}`}
        onClick={() => setMenuOpen((prev) => !prev)}
        aria-label="Toggle navigation menu"
        aria-expanded={menuOpen}
      >
        <span className="hamburger-line" />
        <span className="hamburger-line" />
        <span className="hamburger-line" />
      </button>

      <nav className={menuOpen ? 'nav-open' : ''}>
        <Link to="/" className={linkClass('/')}>
          Map
        </Link>
        <Link to="/route" className={linkClass('/route')}>
          Route Finder
        </Link>
        <Link to="/dashboard" className={linkClass('/dashboard')}>
          Dashboard
        </Link>
        {isLoggedIn ? (
          <>
            <Link to="/admin" className={linkClass('/admin')}>
              🔐 Admin
            </Link>
            <a
              href="#logout"
              onClick={(e) => {
                e.preventDefault();
                handleLogout();
              }}
              style={{ cursor: 'pointer' }}
            >
              Logout
            </a>
          </>
        ) : (
          <Link to="/login" className={linkClass('/login')}>
            Login
          </Link>
        )}
      </nav>

      {/* Overlay backdrop when mobile menu is open */}
      {menuOpen && (
        <div className="nav-overlay" onClick={() => setMenuOpen(false)} />
      )}
    </div>
  );
};

export default Navbar;
