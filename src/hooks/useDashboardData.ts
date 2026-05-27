import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Filialen, Mitarbeiter, Oeffnungszeiten } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [filialen, setFilialen] = useState<Filialen[]>([]);
  const [mitarbeiter, setMitarbeiter] = useState<Mitarbeiter[]>([]);
  const [oeffnungszeiten, setOeffnungszeiten] = useState<Oeffnungszeiten[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [filialenData, mitarbeiterData, oeffnungszeitenData] = await Promise.all([
        LivingAppsService.getFilialen(),
        LivingAppsService.getMitarbeiter(),
        LivingAppsService.getOeffnungszeiten(),
      ]);
      setFilialen(filialenData);
      setMitarbeiter(mitarbeiterData);
      setOeffnungszeiten(oeffnungszeitenData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Silent background refresh (no loading state change → no flicker)
  useEffect(() => {
    async function silentRefresh() {
      try {
        const [filialenData, mitarbeiterData, oeffnungszeitenData] = await Promise.all([
          LivingAppsService.getFilialen(),
          LivingAppsService.getMitarbeiter(),
          LivingAppsService.getOeffnungszeiten(),
        ]);
        setFilialen(filialenData);
        setMitarbeiter(mitarbeiterData);
        setOeffnungszeiten(oeffnungszeitenData);
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    function handleRefresh() { void silentRefresh(); }
    window.addEventListener('dashboard-refresh', handleRefresh);
    return () => window.removeEventListener('dashboard-refresh', handleRefresh);
  }, []);

  const filialenMap = useMemo(() => {
    const m = new Map<string, Filialen>();
    filialen.forEach(r => m.set(r.record_id, r));
    return m;
  }, [filialen]);

  return { filialen, setFilialen, mitarbeiter, setMitarbeiter, oeffnungszeiten, setOeffnungszeiten, loading, error, fetchAll, filialenMap };
}