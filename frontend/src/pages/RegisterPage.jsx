// frontend/src/pages/RegisterPage.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import zxcvbn from 'zxcvbn';
import './AuthForms.css';

const RegisterPage = () => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [passwordScore, setPasswordScore] = useState(0);
  const [usernameCheckStatus, setUsernameCheckStatus] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    setError('');
    if (!username) {
      setUsernameCheckStatus('');
      return;
    }
    setUsernameCheckStatus('Checking...');
    const delayDebounceFn = setTimeout(async () => {
      try {
        const response = await axios.get(`http://127.0.0.1:8000/users/check-username/${username}`);
        if (response.data.is_available) {
          setUsernameCheckStatus('Available');
        } else {
          setUsernameCheckStatus('Taken');
        }
      } catch (err) {
        setUsernameCheckStatus('Error');
      }
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [username]);

  useEffect(() => {
    if (password) {
      const result = zxcvbn(password);
      setPasswordScore(result.score);
    } else {
      setPasswordScore(0);
    }
  }, [password]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (usernameCheckStatus !== 'Available') {
      setError("Please choose an available username.");
      return;
    }
    if (passwordScore < 2) {
      setError("Password is too weak. Please choose a stronger one.");
      return;
    }
    try {
      await axios.post('http://127.0.0.1:8000/users/register', {
        first_name: firstName, last_name: lastName,
        email, username, password,
      });
      navigate('/login', { state: { message: "Registration successful! Please log in." } });
    } catch (err) {
      setError(err.response?.data?.detail || "Registration failed.");
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-form">
        <h2>Create Account</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="First Name" />
            <input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Last Name" />
          </div>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address" required />
          <div className="input-with-status">
            <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Username" required />
            <span className={`status-text status-${usernameCheckStatus.toLowerCase()}`}>{usernameCheckStatus}</span>
          </div>
          <div className="password-container">
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" required />
            <div className="password-strength-meter">
              <div className={`strength-bar score-${passwordScore}`}></div>
            </div>
          </div>
          <button type="submit">Register</button>
        </form>
        {error && <p className="error-message">{error}</p>}
        <p className="auth-switch">
          Already have an account? <Link to="/login">Login here</Link>
        </p>
      </div>
    </div>
  );
};
export default RegisterPage;