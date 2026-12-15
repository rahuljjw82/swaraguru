import { searchOnlineSongs, type OnlineTrackResult } from './onlineMusicApi';

export interface SongIdentity {
  title: string;
  artist: string;
}

export function youtubeId(value: string) {
  const text = value.trim();
  const valid = /^[\w-]{11}$/;
  if (valid.test(text)) return text;
  try {
    const url = new URL(/^https?:\/\//i.test(text) ? text : 'https://' + text);
    const host = url.hostname.replace(/^(www|m|music)\./, '');
    const [, route, code] = url.pathname.split('/');
    let id = '';
    if (host === 'youtu.be') id = route;
    if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      if (route === 'watch') id = url.searchParams.get('v') || '';
      if (['shorts', 'live', 'embed'].includes(route)) id = code || '';
    }
    return valid.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function splitSongName(value: string, author = ''): SongIdentity {
  const clean = value.replace(/_/g, ' ')
    .replace(/\s*[(\[][^)\]]*(?:official|lyric|music video|audio only|visuali[sz]er|4k|1080p)[^)\]]*[)\]]/gi, '')
    .replace(/\s*[|•].*$/, '').replace(/^\d{1,2}[. -]+\s*/, '').trim();
  const parts = clean.split(/\s+[-–—]\s+/);
  if (parts.length > 1) return { title: parts[1].trim(), artist: parts[0].trim() };
  return { title: clean || value, artist: author.replace(/\s*(- Topic|VEVO)$/i, '').trim() };
}

export async function getVideoSong(id: string, signal: AbortSignal) {
  const url = new URL('https://www.youtube.com/oembed');
  url.searchParams.set('url', 'https://www.youtube.com/watch?v=' + id);
  url.searchParams.set('format', 'json');
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Video title unavailable');
  const result = await response.json();
  if (!result.title) throw new Error('Missing video title');
  return splitSongName(result.title, result.author_name);
}

function normal(text: string) {
  return text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
}

// A public preview is a reference for the chord set, never a timeline for a different recording.
export async function matchPreview(song: SongIdentity, signal: AbortSignal): Promise<OnlineTrackResult | undefined> {
  const tracks = await searchOnlineSongs(song.title + ' ' + song.artist);
  if (signal.aborted) return;
  const name = normal(song.title);
  const artist = normal(song.artist);
  if (!artist || !name) return;
  return tracks.find(track => {
    const singer = normal(track.artist);
    const trackName = normal(track.title);
    return (trackName === name && (' ' + singer + ' ').includes(' ' + artist + ' ')) ||
      (trackName === artist && singer === name);
  });
}

// Read only the ID3 header and text frames, skipping album artwork.
export async function readSongTags(file: File): Promise<SongIdentity | undefined> {
  const bytes = new Uint8Array(await file.slice(0, 1024 * 1024).arrayBuffer());
  if (bytes.length < 10 || String.fromCharCode(...bytes.subarray(0, 3)) !== 'ID3') return;
  const version = bytes[3];
  if (version !== 3 && version !== 4) return;
  const size = (at: number, base: number) =>
    bytes.subarray(at, at + 4).reduce((total, next) => total * base + next, 0);
  const end = Math.min(10 + size(6, 128), bytes.length);
  let title = '';
  let artist = '';
  let at = 10;
  if (bytes[5] & 64) at += version === 4 ? size(at, 128) : size(at, 256) + 4;
  while (at + 10 < end && bytes[at]) {
    const frame = String.fromCharCode(...bytes.subarray(at, at + 4));
    const length = size(at + 4, version === 4 ? 128 : 256);
    at += 10;
    if (!length || at + length > end) break;
    if (frame === 'TIT2' || frame === 'TPE1') {
      const data = bytes.subarray(at + 1, at + length);
      const encoding = ['windows-1252', data[0] === 254 ? 'utf-16be' : 'utf-16le', 'utf-16be', 'utf-8'][bytes[at]];
      if (encoding) {
        const value = new TextDecoder(encoding).decode(data).split('\0')[0].trim();
        if (frame === 'TIT2') title = value;
        else artist = value;
      }
    }
    at += length;
  }
  return title ? { title, artist } : undefined;
}
