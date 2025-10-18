// frontend/src/pages/ProfilePage.jsx

import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import './AuthForms.css'; // We can reuse the auth form styles

const ProfilePage = () => {
  const { token, user, logout } = useAuth();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Effect to fetch the user's current data when the page loads
  useEffect(() => {
    const fetchUserData = async () => {
      if (!token) return;
      try {
        const response = await axios.get('http://127.0.0.1:8000/users/me', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setFirstName(response.data.first_name || '');
        setLastName(response.data.last_name || '');
      } catch (err) {
        console.error("Failed to fetch user data:", err);
        if (err.response && err.response.status === 401) logout();
      }
    };
    fetchUserData();
  }, [token, logout]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!token) return;

    try {
      await axios.put('http://127.0.0.1:8000/users/me', {
        first_name: firstName,
        last_name: lastName,
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSuccess('Profile updated successfully!');
    } catch (err) {
      console.error("Failed to update profile:", err);
      setError(err.response?.data?.detail || "Failed to update profile.");
    }
  };

  if (!user) {
    return <div className="auth-container"><p>Loading...</p></div>;
  }

  return (
    <div className="auth-container">
      <div className="auth-form">
        <h2>Edit Profile</h2>
        <form onSubmit={handleSubmit}>
          {/* Username and Email are read-only for security */}
          <div className="form-group">
            <label htmlFor="username">Username</label>
            <input id="username" type="text" value={user.username} readOnly disabled />
          </div>
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" value={user.email} readOnly disabled />
          </div>

          <div className="form-row">
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="First Name"
            />
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Last Name"
            />
          </div>
          <button type="submit">Save Changes</button>
        </form>
        {error && <p className="error-message">{error}</p>}
        {success && <p className="success-message">{success}</p>}
      </div>
    </div>
  );
};

export default ProfilePage;