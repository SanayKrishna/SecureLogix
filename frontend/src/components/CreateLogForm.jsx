// frontend/src/components/CreateLogForm.jsx

import React, { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const CreateLogForm = ({ onLogCreated }) => {
  const [eventType, setEventType] = useState('');
  const [description, setDescription] = useState('');
  const [ipAddress, setIpAddress] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { token } = useAuth();

  const handleDescriptionChange = (event) => {
    // --- DEBUGGING STEP ---
    // This will print the new value to the browser's console every time you type.
    console.log("Description new value:", event.target.value); 
    
    // Update the state
    setDescription(event.target.value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!token) {
        setError("You must be logged in to create a log.");
        return;
    }

    try {
      const apiKey = import.meta.env.VITE_LOG_API_KEY; // set in frontend/.env, same value as LOG_API_KEY
      await axios.post('http://127.0.0.1:8000/logs/', {
        event_type: eventType,
        description: description,
        ip_address: ipAddress,
      }, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'x-api-key': apiKey
        }
      });
      setSuccess('Log created successfully!');
      setEventType('');
      setDescription('');
      setIpAddress('');
      onLogCreated();
    } catch (err) {
      console.error("Error creating log:", err);
      setError(err.response?.data?.detail || 'Failed to create log. Check console for details.');
    }
  };

  return (
    <div className="form-container">
      <h2>Create a New Log Entry (Manual Simulation)</h2>
      <form onSubmit={handleSubmit}>
        <input
          type="text" value={eventType}
          onChange={(e) => setEventType(e.target.value)}
          placeholder="Event Type (e.g., User Login)" required
        />
        <input
          type="text" value={description}
          // --- THIS IS THE DEFINITIVELY CORRECTED LINE ---
          // It now calls our new handler function.
          onChange={handleDescriptionChange}
          placeholder="Description (e.g., User 'admin' logged in)" required
        />
        <input
          type="text" value={ipAddress}
          onChange={(e) => setIpAddress(e.target.value)}
          placeholder="IP Address (e.g., 192.168.1.1)" required
        />
        <button type="submit">Create Log</button>
      </form>
      {error && <p className="error-message">{error}</p>}
      {success && <p className="success-message">{success}</p>}
    </div>
  );
};

export default CreateLogForm;