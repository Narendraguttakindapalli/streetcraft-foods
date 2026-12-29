import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('smart_stall_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);
  const [ownerExists, setOwnerExists] = useState(true);
  const [requireInviteKey, setRequireInviteKey] = useState(false);

  const checkAuthAndSetup = useCallback(async () => {
    try {
      const setupRes = await api.get('/auth/setup-status');
      setOwnerExists(setupRes.data.ownerExists);
      setRequireInviteKey(Boolean(setupRes.data.requireInviteKey));

      const token = localStorage.getItem('smart_stall_token');
      if (token) {
        const meRes = await api.get('/auth/me');
        setUser(meRes.data.user);
        localStorage.setItem('smart_stall_user', JSON.stringify(meRes.data.user));
      } else {
        setUser(null);
      }
    } catch {
      localStorage.removeItem('smart_stall_token');
      localStorage.removeItem('smart_stall_user');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuthAndSetup();
  }, [checkAuthAndSetup]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('smart_stall_token', res.data.token);
    localStorage.setItem('smart_stall_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data.user;
  };

  const setupOwner = async (payload) => {
    const res = await api.post('/auth/setup-owner', payload);
    localStorage.setItem('smart_stall_token', res.data.token);
    localStorage.setItem('smart_stall_user', JSON.stringify(res.data.user));
    setOwnerExists(true);
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem('smart_stall_token');
    localStorage.removeItem('smart_stall_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        ownerExists,
        requireInviteKey,
        login,
        setupOwner,
        logout,
        refreshAuth: checkAuthAndSetup,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
};