import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    try {
      const savedToken = localStorage.getItem('token');
      const savedAdmin = localStorage.getItem('admin');

      if (savedToken) {
        setToken(savedToken);
        if (savedAdmin) {
          try {
            setAdmin(JSON.parse(savedAdmin));
          } catch (e) {
            setAdmin({ username: 'Admin' });
          }
        }
      }
    } catch (err) {
      console.error('Error loading auth from localStorage:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const login = async (username, password) => {
    const response = await api.post('/admin/login', { username, password });
    const { token: receivedToken, admin: receivedAdmin } = response.data;

    if (receivedToken) {
      localStorage.setItem('token', receivedToken);
      setToken(receivedToken);
    }

    const adminData = receivedAdmin || { username };
    localStorage.setItem('admin', JSON.stringify(adminData));
    setAdmin(adminData);

    return response.data;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('admin');
    setToken(null);
    setAdmin(null);
    navigate('/admin/login');
  };

  const isAuthenticated = Boolean(token);

  return (
    <AuthContext.Provider
      value={{
        admin,
        token,
        loading,
        isAuthenticated,
        login,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
