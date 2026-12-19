import { useState, useEffect, useCallback } from 'react';
import { Destination, TripPlan } from '../types/travel';
import { OfflineTripPackage } from '../types/offlineTrip';
import {
  getOfflineTrips,
  buildAndSaveOfflineTripPackage,
  deleteOfflineTrip,
  getOfflineTripByDestination,
} from '../utils/offlineTripStorage';
import { safeStorage } from '../utils/safeStorage';

export function useOfflineTripMode() {
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    if (typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean') {
      return navigator.onLine;
    }
    return true;
  });

  const [isSimulatedOffline, setIsSimulatedOffline] = useState<boolean>(() => {
    return safeStorage.getItem('mg_simulated_offline') === 'true';
  });

  const [offlineTrips, setOfflineTrips] = useState<OfflineTripPackage[]>([]);
  const [activeTrip, setActiveTrip] = useState<OfflineTripPackage | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveProgress, setSaveProgress] = useState<{ step: string; percent: number } | null>(null);

  // Synchronize browser online / offline network events
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Reload saved trips on mount
  const refreshTrips = useCallback(async () => {
    setIsLoading(true);
    try {
      const trips = await getOfflineTrips();
      setOfflineTrips(trips);
      if (trips.length > 0) {
        setActiveTrip((prev) => (prev ? trips.find((t) => t.id === prev.id) || trips[0] : trips[0]));
      }
    } catch (err) {
      console.error('Failed to load offline trips:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshTrips();
  }, [refreshTrips]);

  // Toggle simulated offline mode
  const toggleSimulatedOffline = useCallback((val?: boolean) => {
    setIsSimulatedOffline((prev) => {
      const next = typeof val === 'boolean' ? val : !prev;
      safeStorage.setItem('mg_simulated_offline', next ? 'true' : 'false');
      return next;
    });
  }, []);

  // Save a destination or trip for offline access
  const saveTrip = useCallback(
    async (destination: Destination, tripPlan?: TripPlan | null, originCity?: string): Promise<OfflineTripPackage> => {
      setIsSaving(true);
      setSaveProgress({ step: 'Initializing offline storage...', percent: 5 });
      try {
        const pkg = await buildAndSaveOfflineTripPackage(
          destination,
          tripPlan,
          originCity,
          (step, percent) => {
            setSaveProgress({ step, percent });
          }
        );
        await refreshTrips();
        setActiveTrip(pkg);
        return pkg;
      } finally {
        setIsSaving(false);
        setSaveProgress(null);
      }
    },
    [refreshTrips]
  );

  // Delete an offline trip
  const removeTrip = useCallback(
    async (id: string) => {
      await deleteOfflineTrip(id);
      await refreshTrips();
      setActiveTrip((prev) => (prev?.id === id ? null : prev));
    },
    [refreshTrips]
  );

  // Check if a destination is cached
  const isDestinationCached = useCallback(
    (destNameOrId: string): boolean => {
      const norm = (destNameOrId || '').toLowerCase().trim();
      return offlineTrips.some(
        (t) =>
          t.destinationId.toLowerCase() === norm ||
          t.destinationName.toLowerCase().includes(norm) ||
          norm.includes(t.destinationName.toLowerCase())
      );
    },
    [offlineTrips]
  );

  const isEffectiveOffline = !isOnline || isSimulatedOffline;

  return {
    isOnline,
    isSimulatedOffline,
    isEffectiveOffline,
    offlineTrips,
    activeTrip,
    setActiveTrip,
    isLoading,
    isSaving,
    saveProgress,
    toggleSimulatedOffline,
    saveTrip,
    removeTrip,
    refreshTrips,
    isDestinationCached,
  };
}
