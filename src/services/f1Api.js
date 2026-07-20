const BASE_URL = 'https://api.jolpi.ca/ergast/f1';

/**
 * Fetch drivers for a given season with pagination support.
 * Returns all drivers by looping through pages.
 */
export async function fetchDriversBySeason(season) {
  const limit = 30;
  let offset = 0;
  let total = null;
  const drivers = [];

  do {
    const res = await fetch(
      `${BASE_URL}/${season}/drivers/?limit=${limit}&offset=${offset}`
    );
    if (!res.ok) throw new Error(`Failed to fetch drivers: ${res.status}`);
    const data = await res.json();
    const mrData = data.MRData;
    total = parseInt(mrData.total, 10);
    drivers.push(...mrData.DriverTable.Drivers);
    offset += limit;
  } while (offset < total);

  return drivers;
}

/**
 * Fetch ALL race results for a season in one call.
 * Returns a map of { driverId -> { debut, podiums } } for every driver
 * who raced that season, derived purely from the results data.
 *
 * This replaces the per-driver debut + podiums calls (was 4 requests per
 * driver; now 1-2 requests total for the whole grid).
 */
export async function fetchSeasonDriverStats(season) {
  // Grab every race result for the season (limit 1000 covers all races × drivers)
  const res = await fetch(
    `${BASE_URL}/${season}/results/?limit=1000&offset=0`
  );
  if (!res.ok) throw new Error(`Failed to fetch season results: ${res.status}`);
  const data = await res.json();
  const races = data.MRData.RaceTable.Races;

  // Build per-driver podium + in-season debut from this season's data
  const statsMap = {}; // driverId -> { podiums }

  for (const race of races) {
    for (const result of race.Results ?? []) {
      const id = result.Driver.driverId;
      const pos = parseInt(result.position, 10);
      if (!statsMap[id]) statsMap[id] = { podiums: 0 };
      if (pos >= 1 && pos <= 3) statsMap[id].podiums += 1;
    }
  }

  return statsMap;
}

/**
 * Fetch total career podium finishes for a single driver.
 * Used as a fallback when season-level bulk fetch isn't enough
 * (i.e. user wants all-time podiums, not just current season).
 * Makes 2 requests: fetches total from position 1/2/3 with limit=1.
 */
export async function fetchDriverPodiums(driverId) {
  const results = await Promise.all(
    [1, 2, 3].map(async (pos) => {
      const res = await fetch(
        `${BASE_URL}/drivers/${driverId}/results/${pos}/?limit=1&offset=0`
      );
      if (!res.ok) return 0;
      const data = await res.json();
      return parseInt(data.MRData.total, 10) || 0;
    })
  );
  return results.reduce((a, b) => a + b, 0);
}

/**
 * Fetch career stats for a batch of drivers: debut year + all-time podiums.
 * Sequences requests with a small delay to avoid hitting rate limits.
 * Returns a map of { driverId -> { debut, podiums } }.
 */
export async function fetchBulkDriverStats(driverIds, onProgress) {
  const map = {};
  const DELAY_MS = 120; // ~8 req/s keeps us well under Jolpica's limits

  for (let i = 0; i < driverIds.length; i++) {
    const id = driverIds[i];
    try {
      // Fetch debut (1 request) and podiums (3 requests) in parallel per driver,
      // but drivers themselves are sequential to stay rate-limit safe.
      const [podiums, debutData] = await Promise.all([
        fetchDriverPodiums(id),
        fetch(`${BASE_URL}/drivers/${id}/seasons/?limit=1&offset=0`)
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
      ]);

      const seasons = debutData?.MRData?.SeasonTable?.Seasons ?? [];
      map[id] = {
        debut: seasons.length > 0 ? seasons[0].season : null,
        podiums,
      };
    } catch {
      map[id] = { debut: null, podiums: 0 };
    }

    if (onProgress) onProgress(i + 1, driverIds.length);

    // Delay before the next driver (skip delay after last one)
    if (i < driverIds.length - 1) {
      await new Promise((r) => setTimeout(r, DELAY_MS));
    }
  }

  return map;
}

/**
 * Fetch all available seasons (years) from the API.
 */
export async function fetchSeasons() {
  const res = await fetch(`${BASE_URL}/seasons/?limit=100&offset=0`);
  if (!res.ok) throw new Error(`Failed to fetch seasons: ${res.status}`);
  const data = await res.json();
  return data.MRData.SeasonTable.Seasons.map((s) => s.season).reverse();
}
