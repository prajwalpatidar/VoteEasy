import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FaVoteYea,
  FaChartBar,
  FaShieldAlt,
  FaBolt,
  FaUserCheck,
  FaLock,
  FaArrowRight,
  FaCircle
} from 'react-icons/fa';
import api from '../api/axios';
import './Home.css';

const Home = () => {
  const [electionStatus, setElectionStatus] = useState(null);

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await api.get('/election/status');
        const sData = res.data?.data || res.data || {};
        setElectionStatus(sData.status || res.data?.status || 'NOT_STARTED');
      } catch (err) {
        // Fallback gracefully if backend not running yet
        setElectionStatus('NOT_STARTED');
      }
    };
    fetchStatus();
  }, []);

  const getStatusBadge = () => {
    switch (electionStatus) {
      case 'ACTIVE':
        return (
          <div className="status-pill status-pill-active">
            <span className="pulse-dot"></span>
            <span>Election is Currently Active</span>
          </div>
        );
      case 'ENDED':
        return (
          <div className="status-pill status-pill-ended">
            <FaCircle className="status-dot" />
            <span>Election has Ended</span>
          </div>
        );
      case 'NOT_STARTED':
      default:
        return (
          <div className="status-pill status-pill-not-started">
            <FaCircle className="status-dot" />
            <span>Election Not Started</span>
          </div>
        );
    }
  };

  return (
    <div className="home-container">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-content">
          {getStatusBadge()}
          <h1 className="hero-title">
            Welcome to <span className="text-gradient">VoteEasy</span>
          </h1>
          <p className="hero-subtitle">
            A secure, transparent digital voting platform engineered for integrity, speed, and trusted democratic participation.
          </p>

          <div className="hero-actions">
            <Link to="/vote" className="btn btn-primary hero-btn">
              <FaVoteYea className="btn-icon" />
              <span>Cast Your Vote</span>
              <FaArrowRight className="arrow-icon" />
            </Link>
            <Link to="/results" className="btn btn-outline hero-btn hero-btn-secondary">
              <FaChartBar className="btn-icon" />
              <span>View Results</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features-section">
        <div className="section-header">
          <h2 className="section-title">Built for Trust & Transparency</h2>
          <p className="section-desc">
            VoteEasy guarantees verifiable election processes with state-of-the-art protections.
          </p>
        </div>

        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon-wrapper feature-icon-secure">
              <FaShieldAlt className="feature-icon" />
            </div>
            <h3 className="feature-title">Secure Voting</h3>
            <p className="feature-text">
              Cryptographically protected ballot casting ensures each verified voter gets exactly one non-tamperable vote.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon-wrapper feature-icon-speed">
              <FaBolt className="feature-icon" />
            </div>
            <h3 className="feature-title">Real-time Results</h3>
            <p className="feature-text">
              Live automated ballot tallying with instant percentage calculations and clear visual metrics updated in real-time.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon-wrapper feature-icon-easy">
              <FaUserCheck className="feature-icon" />
            </div>
            <h3 className="feature-title">Easy to Use</h3>
            <p className="feature-text">
              Frictionless 2-step verification and voting flow accessible from any smartphone, tablet, or desktop computer.
            </p>
          </div>
        </div>
      </section>

      {/* Security & Highlights Banner */}
      <section className="security-banner">
        <div className="security-banner-content">
          <div className="security-text">
            <div className="security-tag">
              <FaLock /> Zero Ballot Tampering
            </div>
            <h3>Independent & Verifiable Elections</h3>
            <p>
              Administrators manage candidates and voters transparently, while election controls ensure strictly timed start and close windows.
            </p>
          </div>
          <div className="security-actions">
            <Link to="/vote" className="btn btn-primary">
              Get Started Now
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
