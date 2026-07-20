import { useState, useEffect, useMemo } from 'react';
import { fetchDriversBySeason, fetchSeasons, fetchBulkDriverStats } from './services/f1Api';
import { fetchDriverPhoto } from './services/wikipediaApi';
import DriverList from './components/DriverList';
import SearchFilter from './components/SearchFilter';
import SeasonSelector from './components/SeasonSelector';
import './App.css';

// Stagger photo fetches: fetch N at a time, then wait before the next batch
const PHOTO_BATCH_SIZE = 5;
const PHOTO_BATCH_DELAY = 300; // ms between batches

async function fetchPhotosInBatches(drivers, onPhoto) {
  for (let i = 0; i < drivers.length; i += PHOTO_BATCH_SIZE) {
    const batch = drivers.slice(i, i + PHOTO_BATCH_SIZE);
    await Promise.all(
      batch.map(async (d) => {
        const photo = await fetchDriverPhoto(d.url);
        onPhoto(d.driverId, photo);
      })
    );
    if (i + PHOTO_BATCH_SIZE < drivers.length) {
      await new Promise((r) => setTimeout(r, PHOTO_BATCH_DELAY));
    }
  }
}

export default function App() {
  const [seasons, setSeasons] = useState([]);
  const [selectedSeason, setSelectedSeason] = useState('');
  const [drivers, setDrivers] = useState([]);
  const [statsMap, setStatsMap] = useState({}); // driverId -> { debut, podiums }
  const [photosMap, setPhotosMap] = useState({}); // driverId -> url | null
  const [search, setSearch] = useState('');

  const [seasonsLoading, setSeasonsLoading] = useState(true);
  const [driversLoading, setDriversLoading] = useState(false);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsProgress, setStatsProgress] = useState({ done: 0, total: 0 });
  const [driversError, setDriversError] = useState(null);

  // Load available seasons on mount
  useEffect(() => {
    setSeasonsLoading(true);
    fetchSeasons()
      .then((data) => {
        setSeasons(data);
        if (data.length > 0) setSelectedSeason(data[0]);
      })
      .catch((err) => console.error('Failed to load seasons:', err))
      .finally(() => setSeasonsLoading(false));
  }, []);

  // When season changes: load drivers, then bulk-fetch stats + photos
  useEffect(() => {
    if (!selectedSeason) return;

    // Reset everything
    setDriversLoading(true);
    setDriversError(null);
    setDrivers([]);
    setStatsMap({});
    setPhotosMap({});
    setSearch('');
    setStatsLoading(false);
    setStatsProgress({ done: 0, total: 0 });

    let cancelled = false;

    fetchDriversBySeason(selectedSeason)
      .then(async (driverList) => {
        if (cancelled) return;
        setDrivers(driverList);
        setDriversLoading(false);

        // ── Phase 2: fetch career stats sequentially (rate-limit safe) ──
        setStatsLoading(true);
        setStatsProgress({ done: 0, total: driverList.length });

        const ids = driverList.map((d) => d.driverId);
        fetchBulkDriverStats(ids, (done, total) => {
          if (!cancelled) setStatsProgress({ done, total });
        }).then((map) => {
          if (!cancelled) {
            setStatsMap(map);
            setStatsLoading(false);
          }
        });

        // ── Phase 3: fetch photos in small batches (independent of stats) ──
        fetchPhotosInBatches(driverList, (driverId, photo) => {
          if (!cancelled) {
            setPhotosMap((prev) => ({ ...prev, [driverId]: photo }));
          }
        });
      })
      .catch((err) => {
        if (!cancelled) {
          setDriversError(err.message);
          setDriversLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedSeason]);

  const filteredDrivers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return drivers;
    return drivers.filter((d) => {
      const fullName = `${d.givenName} ${d.familyName}`.toLowerCase();
      return (
        fullName.includes(q) ||
        (d.code && d.code.toLowerCase().includes(q)) ||
        (d.nationality && d.nationality.toLowerCase().includes(q))
      );
    });
  }, [drivers, search]);

  return (
    <div className="app">
      <header className="app__header">
        <div className="app__header-inner">
          <div className="app__title-group">
            <span className="app__logo" aria-hidden="true">🏎️</span>
            <div>
              <h1 className="app__title">F1 Driver Stats</h1>
              <p className="app__subtitle">Formula 1 driver statistics powered by Jolpica F1 API</p>
            </div>
          </div>
          <SeasonSelector
            seasons={seasons}
            selected={selectedSeason}
            onChange={setSelectedSeason}
            loading={seasonsLoading}
          />
        </div>
      </header>

      <main className="app__main">
        <div className="app__controls">
          <SearchFilter
            value={search}
            onChange={setSearch}
            placeholder="Search by name, code, or nationality…"
          />
          <div className="app__status">
            {!driversLoading && drivers.length > 0 && (
              <p className="app__count" role="status" aria-live="polite">
                {filteredDrivers.length} of {drivers.length} driver{drivers.length !== 1 ? 's' : ''}
              </p>
            )}
            {statsLoading && statsProgress.total > 0 && (
              <p className="app__progress" role="status" aria-live="polite">
                Loading stats… {statsProgress.done}/{statsProgress.total}
              </p>
            )}
          </div>
        </div>

        <DriverList
          drivers={filteredDrivers}
          statsMap={statsMap}
          photosMap={photosMap}
          loading={driversLoading}
          error={driversError}
        />
      </main>

      <footer className="app__footer">
        <p>
          Data provided by{' '}
          <a href="https://github.com/jolpica/jolpica-f1" target="_blank" rel="noopener noreferrer">
            Jolpica F1 API
          </a>{' '}
          · Driver photos via{' '}
          <a href="https://www.wikipedia.org" target="_blank" rel="noopener noreferrer">
            Wikipedia
          </a>
        </p>
      </footer>
    </div>
  );
}
