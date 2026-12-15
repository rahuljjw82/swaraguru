export interface OnlineTrackResult {
  trackId: string;
  title: string;
  artist: string;
  album: string;
  artworkUrl: string;
  previewUrl: string;
  durationSec: number;
  genre: string;
}

export interface SyncedLyricLine {
  timeSec: number;
  text: string;
}

export interface FetchedLyrics {
  synced: SyncedLyricLine[];
  plain: string | null;
}

/**
 * Searches millions of real Hindi (Bollywood, Indie, Classical) & English songs
 * using the free, zero-API-key iTunes Search API (official album art + playable audio preview).
 */
export async function searchOnlineSongs(
  query: string,
  country: 'IN' | 'US' = 'IN'
): Promise<OnlineTrackResult[]> {
  const clean = query.trim();
  if (!clean) return [];

  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
    clean
  )}&media=music&entity=song&country=${country}&limit=20`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Online catalog returned ${res.status}`);
  }
  const data = (await res.json()) as {
    results?: Array<{
      trackId?: number;
      trackName?: string;
      artistName?: string;
      collectionName?: string;
      artworkUrl100?: string;
      previewUrl?: string;
      trackTimeMillis?: number;
      primaryGenreName?: string;
    }>;
  };

  return (data.results || [])
    .filter((r) => Boolean(r.previewUrl && r.trackName))
    .map((r) => ({
      trackId: String(r.trackId ?? Math.random()),
      title: r.trackName || 'Untitled',
      artist: r.artistName || 'Unknown Artist',
      album: r.collectionName || '',
      artworkUrl: (r.artworkUrl100 || '').replace('100x100', '200x200'),
      previewUrl: r.previewUrl || '',
      durationSec: Math.round((r.trackTimeMillis || 30000) / 1000),
      genre: r.primaryGenreName || 'Music',
    }));
}

/**
 * Parses standard LRC timestamps like `[00:14.25] Tum hi ho` into sorted timeline cues.
 */
function parseLrc(lrc: string): SyncedLyricLine[] {
  const lines: SyncedLyricLine[] = [];
  const regex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]\s*(.*)/;

  lrc.split(/\r?\n/).forEach((raw) => {
    const m = raw.match(regex);
    if (!m) return;
    const mins = parseInt(m[1], 10);
    const secs = parseInt(m[2], 10);
    const frac = m[3] ? parseInt(m[3].padEnd(3, '0'), 10) / 1000 : 0;
    const text = m[4].trim();
    if (text) {
      lines.push({ timeSec: mins * 60 + secs + frac, text });
    }
  });

  return lines.sort((a, b) => a.timeSec - b.timeSec);
}

/**
 * Fetches free time-synced & plain lyrics for Hindi & English songs from LRCLIB (open, zero-key API).
 */
export async function fetchOnlineLyrics(
  title: string,
  artist: string
): Promise<FetchedLyrics> {
  try {
    // Strip parenthetical remix/movie tags for better lyrics match rate
    const cleanTitle = title.replace(/\(.*?\)|\[.*?\]/g, '').trim();
    const cleanArtist = artist.split(/[,&]/)[0].trim();
    const q = `${cleanTitle} ${cleanArtist}`.trim();

    const res = await fetch(
      `https://lrclib.net/api/search?q=${encodeURIComponent(q)}`
    );
    if (!res.ok) return { synced: [], plain: null };

    const items = (await res.json()) as Array<{
      syncedLyrics?: string | null;
      plainLyrics?: string | null;
    }>;

    if (!Array.isArray(items) || items.length === 0) {
      return { synced: [], plain: null };
    }

    const best = items.find((i) => i.syncedLyrics) || items[0];
    return {
      synced: best.syncedLyrics ? parseLrc(best.syncedLyrics) : [],
      plain: best.plainLyrics || null,
    };
  } catch {
    return { synced: [], plain: null };
  }
}
