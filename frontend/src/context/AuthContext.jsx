import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../api/client';
import { programs as fallbackPrograms } from '../data/programsData';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('brainovision_lms_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [programsList, setProgramsList] = useState(fallbackPrograms);
  const [programsLoading, setProgramsLoading] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);

  const saveSession = useCallback((token, userObj) => {
    if (token) {
      localStorage.setItem('brainovision_lms_token', token);
    }
    if (userObj) {
      localStorage.setItem('brainovision_lms_user', JSON.stringify(userObj));
    } else {
      localStorage.removeItem('brainovision_lms_user');
    }
    setUser(userObj || null);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('brainovision_lms_token');
    localStorage.removeItem('brainovision_lms_user');
    setUser(null);
  }, []);

  const reloadPrograms = useCallback(async () => {
    setProgramsLoading(true);
    try {
      const data = await apiRequest('/api/programs');
      if (Array.isArray(data.programs) && data.programs.length > 0) {
        setProgramsList(data.programs);
      }
    } catch {
      // Keep fallback only when backend isn't booted yet
    } finally {
      setProgramsLoading(false);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('brainovision_lms_token');
    if (!token) return null;
    try {
      const data = await apiRequest('/api/auth/me');
      if (data.user) {
        localStorage.setItem('brainovision_lms_user', JSON.stringify(data.user));
        setUser(data.user);
        return data.user;
      }
    } catch (err) {
      if (err.status === 401) {
        logout();
      }
    }
    return null;
  }, [logout]);

  useEffect(() => {
    reloadPrograms();
    refreshUser();
  }, [reloadPrograms, refreshUser]);

  const registerStudent = async (formData) => {
    setAuthLoading(true);
    try {
      const data = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      saveSession(data.token, data.user);
      return data;
    } finally {
      setAuthLoading(false);
    }
  };

  const loginStudent = async (identifier, password) => {
    setAuthLoading(true);
    try {
      const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password })
      });
      saveSession(data.token, data.user);
      return data;
    } finally {
      setAuthLoading(false);
    }
  };

  const sendAdminOtp = async (email) => {
    return apiRequest('/api/auth/admin/send-otp', {
      method: 'POST',
      body: JSON.stringify({ email })
    });
  };

  const verifyAdminOtp = async (email, otp) => {
    setAuthLoading(true);
    try {
      const data = await apiRequest('/api/auth/admin/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email, otp })
      });
      saveSession(data.token, data.user);
      return data;
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        programsList,
        programsLoading,
        reloadPrograms,
        refreshUser,
        registerStudent,
        loginStudent,
        sendAdminOtp,
        verifyAdminOtp,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
