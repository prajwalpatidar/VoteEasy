import React from 'react';
import { FaShieldAlt } from 'react-icons/fa';

const Footer = () => {
  return (
    <footer className="app-footer">
      <div className="footer-container">
        <div className="footer-brand">
          <FaShieldAlt className="footer-icon" />
          <span>VoteEasy</span>
        </div>
        <p className="footer-text">
          &copy; 2024 VoteEasy. Secure Digital Voting.
        </p>
        <p className="footer-subtext">
          Tamper-evident, transparent, and verified balloting system.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
