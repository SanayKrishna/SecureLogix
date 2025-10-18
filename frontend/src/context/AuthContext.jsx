import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

const parseJwt = (token) => {
  if (!token) return null;
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(localStorage.getItem('authToken'));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchUser = async (storedToken) => {
    try {
      const response = await axios.get('http://127.0.0.1:8000/users/me', {
        headers: { Authorization: `Bearer ${storedToken}` }
      });
      setUser(response.data);
    } catch (error) {
      console.error("Failed to fetch user:", error);
      setUser(null);
      localStorage.removeItem('authToken');
      setToken(null);
    }
  };

  useEffect(() => {
    const init = async () => {
      const storedToken = localStorage.getItem('authToken');
      if (storedToken) {
        const decoded = parseJwt(storedToken);
        if (decoded && decoded.exp * 1000 > Date.now()) {
          await fetchUser(storedToken);
          setToken(storedToken);
        } else {
          localStorage.removeItem('authToken');
          setToken(null);
        }
      }
      setLoading(false);
    };
    init();
  }, []);

  const login = async (username, password) => {
    try {
      const params = new URLSearchParams();
      params.append('username', username);
      params.append('password', password);
      const response = await axios.post('http://127.0.0.1:8000/token', params);
      const newToken = response.data.access_token;
      localStorage.setItem('authToken', newToken);
      setToken(newToken);
      await fetchUser(newToken); // <-- Fetch user immediately after login
      return { success: true };
    } catch (error) {
      return { success: false, message: error.response?.data?.detail || "Login failed" };
    }
  };

  const loginWithToken = async (newToken) => {
    localStorage.setItem('authToken', newToken);
    setToken(newToken);
    await fetchUser(newToken);
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('authToken');
  };

  return (
    <AuthContext.Provider value={{ token, user, loading, login, logout, loginWithToken }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
