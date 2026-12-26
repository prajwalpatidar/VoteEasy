import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  FaHome,
  FaVoteYea,
  FaChartBar,
  FaHistory,
  FaUserShield,
  FaSignOutAlt,
  FaBars,
  FaTimes,
  FaCheckCircle
} from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

const Navbar = () => {
  const { isAuthenticated, admin, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const toggleMobileMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen);
  };

  const closeMenu = () => {
    setMobileMenuOpen(false);
  };

  return (
    <header className="navbar-wrapper">
      <nav className="navbar">
        <div className="navbar-container">
          <Link to="/" className="navbar-logo" onClick={closeMenu}>
            <div className="logo-icon-wrap">
              <FaCheckCircle className="logo-icon" />
            </div>
            <span className="logo-text">
              Vote<span className="logo-highlight">Easy</span>
            </span>
          </Link>

          {/* Desktop Nav Items */}
          <ul className={`nav-menu ${mobileMenuOpen ? 'active' : ''}`}>
            <li className="nav-item">
              <NavLink
                to="/"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={closeMenu}
                end
              >
                <FaHome className="nav-item-icon" />
                <span>Home</span>
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink
                to="/vote"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={closeMenu}
              >
                <FaVoteYea className="nav-item-icon" />
                <span>Vote</span>
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink
                to="/results"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={closeMenu}
              >
                <FaChartBar className="nav-item-icon" />
                <span>Results</span>
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink
                to="/previous-results"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={closeMenu}
              >
                <FaHistory className="nav-item-icon" />
                <span>Past Results</span>
              </NavLink>
            </li>

            {isAuthenticated ? (
              <>
                <li className="nav-item">
                  <NavLink
                    to="/admin/dashboard"
                    className={({ isActive }) => `nav-link admin-nav-link ${isActive ? 'active' : ''}`}
                    onClick={closeMenu}
                  >
                    <FaUserShield className="nav-item-icon" />
                    <span>Dashboard</span>
                  </NavLink>
                </li>
                <li className="nav-item nav-user-info">
                  <span className="admin-badge">Admin</span>
                </li>
                <li className="nav-item">
                  <button
                    className="logout-btn"
                    onClick={() => {
                      closeMenu();
                      logout();
                    }}
                    title="Logout"
                  >
                    <FaSignOutAlt className="nav-item-icon" />
                    <span>Logout</span>
                  </button>
                </li>
              </>
            ) : (
              <li className="nav-item">
                <NavLink
                  to="/admin/login"
                  className={({ isActive }) => `nav-link admin-login-link ${isActive ? 'active' : ''}`}
                  onClick={closeMenu}
                >
                  <FaUserShield className="nav-item-icon" />
                  <span>Admin Login</span>
                </NavLink>
              </li>
            )}
          </ul>

          {/* Mobile menu toggle button */}
          <div className="mobile-toggle" onClick={toggleMobileMenu} aria-label="Toggle menu">
            {mobileMenuOpen ? <FaTimes /> : <FaBars />}
          </div>
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
