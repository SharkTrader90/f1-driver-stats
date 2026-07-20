/**
 * Fetch a driver portrait from Wikipedia.
 * Strategy 1: Wikimedia REST summary API (fast, returns lead image).
 * Strategy 2: MediaWiki pageimages API with larger thumbnail (fallback).
 * Returns a URL string, or null if nothing found.
 */
export async function fetchDriverPhoto(wikiUrl) {
  if (!wikiUrl) return null;

  try {
    const parts = wikiUrl.split('/wiki/');
    if (parts.length < 2) return null;
    const rawTitle = parts[1]; // keep percent-encoding for REST path
    const decodedTitle = decodeURIComponent(rawTitle);

    // ── Strategy 1: REST summary (lead image, fast) ──────────────
    try {
      const res = await fetch(
        `https://en.wikipedia.org/api/rest_v1/page/summary/${rawTitle}`,
        { headers: { Accept: 'application/json' } }
      );
      if (res.ok) {
        const data = await res.json();
        const src =
          data.originalimage?.source ??
          data.thumbnail?.source ??
          null;
        if (src) return src;
      }
    } catch {
      // fall through to strategy 2
    }

    // ── Strategy 2: MediaWiki pageimages API (larger set) ────────
    const params = new URLSearchParams({
      action: 'query',
      titles: decodedTitle,
      prop: 'pageimages',
      format: 'json',
      pithumbsize: '500',
      piprop: 'thumbnail|original',
      origin: '*',
    });

    const res2 = await fetch(`https://en.wikipedia.org/w/api.php?${params}`);
    if (!res2.ok) return null;

    const data2 = await res2.json();
    const pages = data2.query?.pages;
    if (!pages) return null;

    const page = Object.values(pages)[0];
    return (
      page?.original?.source ??
      page?.thumbnail?.source ??
      null
    );
  } catch {
    return null;
  }
}
