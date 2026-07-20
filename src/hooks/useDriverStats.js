import { useState, useEffect } from 'react';
import { fetchDriverDebut, fetchDriverPodiums } from '../services/f1Api';
import { fetchDriverPhoto } from '../services/wikipediaApi';

/**
 * Fetches extended stats (photo, debut, podiums) for a single driver.
 * Returns { photo, debut, podiums, loading, error }.
 */
export function useDriverStats(driver) {
  const [photo, setPhoto] = useState(null);
  const [debut, setDebut] = useState(null);
  const [podiums, setPodiums] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!driver) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([
      fetchDriverPhoto(driver.url),
      fetchDriverDebut(driver.driverId),
      fetchDriverPodiums(driver.driverId),
    ])
      .then(([photoUrl, debutYear, podiumCount]) => {
        if (cancelled) return;
        setPhoto(photoUrl);
        setDebut(debutYear);
        setPodiums(podiumCount);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [driver?.driverId]);

  return { photo, debut, podiums, loading, error };
}
