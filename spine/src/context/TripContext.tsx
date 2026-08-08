import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { Trip } from '../lib/types';
import { clearTrip, loadTrip, saveTrip } from '../lib/storage';

type TripContextValue = {
  trip: Trip | null;
  setTrip: (trip: Trip) => void;
  updateTrip: (updater: (trip: Trip) => Trip) => void;
  clear: () => void;
};

const TripContext = createContext<TripContextValue | null>(null);

export function TripProvider({ children }: { children: ReactNode }) {
  const [trip, setTripState] = useState<Trip | null>(() => loadTrip());

  const setTrip = useCallback((next: Trip) => {
    setTripState(next);
    saveTrip(next);
  }, []);

  const updateTrip = useCallback((updater: (trip: Trip) => Trip) => {
    setTripState((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      saveTrip(next);
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    clearTrip();
    setTripState(null);
  }, []);

  const value = useMemo(
    () => ({ trip, setTrip, updateTrip, clear }),
    [trip, setTrip, updateTrip, clear],
  );

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>;
}

export function useTrip(): TripContextValue {
  const ctx = useContext(TripContext);
  if (!ctx) throw new Error('useTrip must be used within TripProvider');
  return ctx;
}
