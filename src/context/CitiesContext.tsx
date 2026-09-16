import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  fetchPurchasedCities,
  ICities,
  ProfileNotFoundError,
} from '../services/PurchasesService';
import {useAuth} from './AuthContext';

type CitiesContextValue = {
  cities: ICities[];
  isLoading: boolean;
  hasError: boolean;
  needsProfile: boolean;
  reload: () => Promise<void>;
};

const CitiesContext = createContext<CitiesContextValue | null>(null);

export function CitiesProvider({children}: {children: React.ReactNode}) {
  const {user, lang} = useAuth();
  const [cities, setCities] = useState<ICities[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [needsProfile, setNeedsProfile] = useState(false);

  const load = useCallback(async () => {
    if (!user) {
      return;
    }
    setIsLoading(true);
    setHasError(false);
    setNeedsProfile(false);
    try {
      const citiesWithGuides = await fetchPurchasedCities(user.id, lang);
      setCities(citiesWithGuides);
    } catch (error) {
      if (error instanceof ProfileNotFoundError) {
        console.log('[DEBUG] ProfileNotFoundError -> needsProfile=true');
        setNeedsProfile(true);
      } else {
        console.error('[DEBUG] load() generic error:', error);
        setHasError(true);
      }
    } finally {
      setIsLoading(false);
    }
  }, [user, lang]);

  useEffect(() => {
    if (user) {
      load();
    } else {
      // Sesión cerrada: no dejar las guías del usuario anterior visibles.
      setCities([]);
    }
  }, [user, load]);

  return (
    <CitiesContext.Provider
      value={{cities, isLoading, hasError, needsProfile, reload: load}}>
      {children}
    </CitiesContext.Provider>
  );
}

export function useCities(): CitiesContextValue {
  const ctx = useContext(CitiesContext);
  if (!ctx) {
    throw new Error('useCities must be used within a CitiesProvider');
  }
  return ctx;
}
