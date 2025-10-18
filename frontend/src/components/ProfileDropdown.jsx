import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './ProfileDropdown.css';

const ProfileDropdown = () => {
  const { user, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Show a placeholder circle while user data is loading
  if (user === undefined) {
    return (
      <div className="profile-dropdown">
        <div className="profile-icon-btn placeholder"></div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="profile-dropdown" ref={dropdownRef}>
      <button onClick={() => setIsOpen(!isOpen)} className="profile-icon-btn">
        <svg className="icon" viewBox="0 0 24 24" fill="currentColor">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c0-4 8-4 8-4s8 0 8 4v1H4v-1z" />
        </svg>
      </button>

      {isOpen && (
        <div className="dropdown-menu">
          <div className="dropdown-header">
            Signed in as <strong>{user.username}</strong>
          </div>
          <Link to="/profile" className="dropdown-item" onClick={() => setIsOpen(false)}>
            Edit Profile
          </Link>
          <button onClick={logout} className="dropdown-item">
            Logout
          </button>
        </div>
      )}
    </div>
  );
};

export default ProfileDropdown;
