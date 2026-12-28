import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import { useAuth } from './AuthContext';

const StallContext = createContext(null);

export const StallProvider = ({ children }) => {
  const { user } = useAuth();
  const [stalls, setStalls] = useState([]);
  const [selectedStallId, setSelectedStallId] = useState('all');
  const [stallsLoading, setStallsLoading] = useState(false);

  const fetchStalls = useCallback(async () => {
    if (!user) {
      setStalls([]);
      return;
    }
    setStallsLoading(true);
    try {
      const res = await api.get('/stalls');
      const fetched = res.data.stalls || [];
      setStalls(fetched);

      // If worker, lock selectedStallId to their assigned stall
      if (user.role === 'worker' && user.stall?._id) {
        setSelectedStallId(user.stall._id);
      }
    } catch (error) {
      console.error('Failed to load stalls:', error);
    } finally {
      setStallsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchStalls();
  }, [fetchStalls]);

  const selectedStall =
    selectedStallId === 'all'
      ? null
      : stalls.find((s) => s._id === selectedStallId) || null;

  return (
    <StallContext.Provider
      value={{
        stalls,
        stallsLoading,
        selectedStallId,
        setSelectedStallId,
        selectedStall,
        refreshStalls: fetchStalls,
      }}
    >
      {children}
    </StallContext.Provider>
  );
};

export const useStall = () => {
  const ctx = useContext(StallContext);
  if (!ctx) {
    throw new Error('useStall must be used inside StallProvider');
  }
  return ctx;
};