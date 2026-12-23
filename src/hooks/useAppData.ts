import { useState, useEffect } from 'react';
import { AppData } from '../types';
import { StorageService } from '../lib/storage/storage';

export function useAppData(): {
  data: AppData;
  storage: typeof StorageService;
} {
  const [data, setData] = useState<AppData>(() => StorageService.load());

  useEffect(() => {
    // Sync on initial mount in case of any pending changes
    setData(StorageService.load());
    const unsubscribe = StorageService.subscribe((updatedData) => {
      setData(updatedData);
    });

    // Automated device Screen Time telemetry background sync (every 60s)
    const interval = setInterval(() => {
      StorageService.syncCurrentScreenTime();
    }, 60000);

    // Auto-sync on window focus when user returns to app
    const handleFocus = () => {
      StorageService.syncCurrentScreenTime();
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      unsubscribe();
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  return { data, storage: StorageService };
}
