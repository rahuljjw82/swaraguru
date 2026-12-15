import {SongShapes,VideoListener,Fingerstyle} from './MusicLab';
import { getVideoSong, matchPreview, readSongTags, splitSongName, youtubeId, type SongIdentity } from '../music/identifySong';
import { suggestRhythm } from '../music/casioCtx9000';
import { analyseRecording, type ChordCue } from '../music/songHarmony';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  SONG_PLAYLIST,
  type LeadInstrumentVoice,
  type SongGenre,
} from '../music/songPlaylist';
import {
  buildExtendedCatalog,
  type ExtendedSongTrack,
} from '../music/songCatalog';
import {
  fetchOnlineLyrics,
  searchOnlineSongs,
  type FetchedLyrics,
  type OnlineTrackResult,
} from '../music/onlineMusicApi';
import {
  backingTrackEngine,
  type PlaybackStepEvent,
} from '../audio/backingTrackEngine';
import type { PitchReading } from '../audio/pitchDetector';
import {
  getSwaraInfo,
  type InstrumentMode,
  type LabelMode,
  WESTERN_NOTES,
} from '../music/sargam';
import { GuitarFretboard } from './GuitarFretboard';
import { StudioKeyboard } from './StudioKeyboard';
import {
  Search,
  Play,
  Pause,
  Square,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Heart,
  Volume2,
  VolumeX,
  Upload,
  Sliders,
  CheckCircle2,
  Sparkles,
  ChevronDown,
  Globe,
  FileText,
  Music,
  ExternalLink,
  Loader2,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Video,
  ArrowDown,
} from 'lucide-react';

interface SongPlaylistViewProps {
  saMidi: number;
  labelMode: LabelMode;
  instrument: InstrumentMode;
  reading: PitchReading | null;
  micActive: boolean;
  onToggleMic: () => void;
  onVirtualPlay: (midi: number, voice?: 'guitar' | 'keyboard') => void;
  onPlayingStateChange?: (playing: boolean, songTitle: string) => void;
}

type SourceMode = 'inbuilt' | 'online' | 'local';
type LangFilter = 'All' | 'Hindi' | 'English' | 'Favorites';

interface LocalTrack extends SongIdentity {
  video: boolean;
  file: File;
  id: string;
  url: string;
}

const ALL_INBUILT_SONGS: ExtendedSongTrack[] = buildExtendedCatalog(SONG_PLAYLIST).map(song => ({
  ...song,
  ctx9000Rhythm: suggestRhythm(song.ctx9000Rhythm.split(' / ')[0]),
}));

function titleKey(title: string) {
  return title.toLowerCase().split(/[([]/)[0].replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
}

function libraryMatch(title:string,artist=''){
  const words=' '+titleKey(title)+' '+titleKey(artist)+' ';
  const clean=(s:string)=>titleKey(s).replace(/ (vibe|style)$/,'');
  return ALL_INBUILT_SONGS.find(s=>clean(s.title)===titleKey(title)) ??
    ALL_INBUILT_SONGS.filter(s=>clean(s.title).length>=8 && words.includes(' '+clean(s.title)+' '))
    .sort((a,b)=>clean(b.title).length-clean(a.title).length)[0];
}
const catalogRhythms = new Map(ALL_INBUILT_SONGS.map(song => [titleKey(song.title), song.ctx9000Rhythm]));

function isSnowman(title: string, artist = '') {
  return !/remix|slowed|sped up|cover|live version/i.test(title) &&
    ((titleKey(title) === 'snowman' && titleKey(artist) === 'sia') ||
      (!artist && /^(sia snowman|snowman sia)$/.test(titleKey(title))));
}

function trackRhythm(title: string, genre = '', artist = '') {
  if (isSnowman(title, artist)) return '#077 Waltz 1';
  return catalogRhythms.get(titleKey(title)) ?? libraryMatch(title,artist)?.ctx9000Rhythm ?? suggestRhythm(title + ' ' + genre);
}
const snowmanChords = ['C#', 'D#m', 'G#', 'A#m', 'F7', 'F#'];
const concertNames = ['D♭', 'E♭m', 'A♭', 'B♭m', 'F7', 'G♭'];
const capoShapes = ['C', 'Dm', 'G', 'Am', 'E7', 'F'];

function strummingGuide(style: string) {
  if (/waltz|3\/4/i.test(style)) return { strokes: '↓ · ↓ ↑ ↓ ↑', count: '1 & 2 & 3 &' };
  if (/6\/8|dadra|3\/8/i.test(style)) return { strokes: '↓ · ↑ ↓ · ↑', count: '1 2 3 4 5 6' };
  if (/rupak|3\+2\+2/i.test(style)) return { strokes: '↓ · ↑ ↓ ↑ ↓ ↑', count: '1 2 3 4 5 6 7' };
  if (/deepchandi/i.test(style)) return { strokes: '↓ · · ↓ · ↓ ↑ ↓ · · ↓ · ↓ ↑', count: '3 + 4 + 3 + 4' };
  if (/^[DU][DU ·]+/.test(style)) {
    return { strokes: style.replace(/\bD\b/g, '↓').replace(/\bU\b/g, '↑'), count: '' };
  }
  if (/reggae/i.test(style)) return { strokes: '· ↑ · ↑ · ↑ · ↑', count: '1 & 2 & 3 & 4 &' };
  if (/rock|downstroke|march/i.test(style)) return { strokes: '↓ · ↓ · ↓ · ↓ ·', count: '1 & 2 & 3 & 4 &' };
  if (/slow|ballad|acoustic|gentle|folk/i.test(style)) return { strokes: '↓ · ↓ ↑ ↓ · ↓ ↑', count: '1 & 2 & 3 & 4 &' };
  return { strokes: '↓ · ↓ ↑ · ↑ ↓ ↑', count: '1 & 2 & 3 & 4 &' };
}

function useAudioChords(url: string | undefined) {
  const [result, setResult] = useState<{ url: string; cues: ChordCue[] } | null>(null);
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 30000);
    analyseRecording(url, controller.signal)
      .then(cues => { if (!controller.signal.aborted) setResult({ url, cues }); })
      .catch(() => { if (!controller.signal.aborted) setResult({ url, cues: [] }); })
      .finally(() => window.clearTimeout(timeout));
    const handleTimeout = () => setResult({ url, cues: [] });
    controller.signal.addEventListener('abort', handleTimeout);
    return () => {
      controller.signal.removeEventListener('abort', handleTimeout);
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [url]);
  return url && result?.url === url ? result.cues : undefined;
}

const FAV_STORAGE_KEY = 'swaraguru_fav_songs_v1';

const GENRES: (SongGenre | 'All')[] = [
  'All',
  'Bollywood Vibe',
  'Patriotic',
  'Devotional & Folk',
  'Classical Raag',
  'Global Classic',
];

const LEAD_VOICES: { id: LeadInstrumentVoice; label: string }[] = [
  { id: 'bansuri', label: 'Bansuri Flute' },
  { id: 'guitar', label: 'Acoustic Guitar' },
  { id: 'keyboard', label: 'Stage Piano' },
  { id: 'harmonium', label: 'Harmonium' },
  { id: 'sitar', label: 'Sitar' },
];

const QUICK_ONLINE_QUERIES = [
  'Kishore Kumar',
  'Arijit Singh',
  'A R Rahman',
  'Kesariya',
  'Ed Sheeran',
  'Coldplay',
];

function fmtTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}


export const SongPlaylistView: React.FC<SongPlaylistViewProps> = ({
  saMidi,
  labelMode,
  instrument,
  reading,

  onVirtualPlay,
  onPlayingStateChange,
}) => {
  const [sourceMode, setSourceMode] = useState<SourceMode>('inbuilt');
  const [showPlaylistPanel, setShowPlaylistPanel] = useState(() => window.innerWidth > 820);
  const [showTools, setShowTools] = useState(false);
  const notesRef = useRef<HTMLDivElement>(null);
  const closeMobileList = () => {
    if (window.innerWidth <= 820) setShowPlaylistPanel(false);
  };

  // Inbuilt catalog filters & favorites
  const [search, setSearch] = useState('');
  const [langFilter, setLangFilter] = useState<LangFilter>('All');
  const [genreFilter, setGenreFilter] = useState<SongGenre | 'All'>('All');
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(FAV_STORAGE_KEY) || '[]') as string[];
    } catch {
      return [];
    }
  });

  // Active inbuilt song & mixer state
  const [selectedSong, setSelectedSong] = useState<ExtendedSongTrack>(ALL_INBUILT_SONGS[0]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [stepEvent, setStepEvent] = useState<PlaybackStepEvent | null>(null);
  const [instrumentalOnly, setInstrumentalOnly] = useState(false);
  const [showMixer, setShowMixer] = useState(false);
  const [leadVolume, setLeadVolume] = useState(0.8);
  const [chordsVolume, setChordsVolume] = useState(0.75);
  const [drumsVolume, setDrumsVolume] = useState(0.7);
  const [speed, setSpeed] = useState(1.0);
  const [loopMode, setLoopMode] = useState<'one' | 'all' | 'off'>('one');
  const [shuffleOn, setShuffleOn] = useState(false);
  const [voiceOverride, setVoiceOverride] = useState<LeadInstrumentVoice>(ALL_INBUILT_SONGS[0].leadVoice);

  // A–B Section Loop
  const [loopA, setLoopA] = useState<number | null>(null);
  const [loopB, setLoopB] = useState<number | null>(null);

  // Online search + synced lyrics + Full-Song YouTube Embed
  const [onlineQuery, setOnlineQuery] = useState('');
  const [onlineLoading, setOnlineLoading] = useState(false);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [onlineResults, setOnlineResults] = useState<OnlineTrackResult[]>([]);
  const [selectedOnline, setSelectedOnline] = useState<OnlineTrackResult | null>(null);
  const [fetchedLyrics, setFetchedLyrics] = useState<FetchedLyrics | null>(null);
  const [lyricsLoading, setLyricsLoading] = useState(false);

  // Embedded Full-Length YouTube Player (solves the 30-second iTunes preview cap!)
  const [ytInput, setYtInput] = useState('');
  const [ytVideoId, setYtVideoId] = useState<string | null>(null);
  const cover = ytVideoId === 'mzelalrFNRk';
  const [videoSong, setVideoSong] = useState<SongIdentity | null>(null);
  const [reference, setReference] = useState<OnlineTrackResult | null>(null);
  const [identifying, setIdentifying] = useState(false);
  const [editName, setEditName] = useState(false);
  const [ytError, setYtError] = useState('');
  const [showYtBox, setShowYtBox] = useState(false);

  // Lyrics Teleprompter controls (Font size + hands-free auto-scroll!)
  const [lyricFontSize, setLyricFontSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [autoScrollLyrics, setAutoScrollLyrics] = useState(true);
  const [teleprompterRunning, setTeleprompterRunning] = useState(false);
  const lyricsContainerRef = useRef<HTMLDivElement | null>(null);
  const activeLyricLineRef = useRef<HTMLParagraphElement | null>(null);

  // Local MP3 Queue state
  const [localTracks, setLocalTracks] = useState<LocalTrack[]>([]);
  const [selectedLocal, setSelectedLocal] = useState<LocalTrack | null>(null);
  const objectUrls = useRef(new Set<string>());
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Unified HTML5 Audio engine for Online Previews + Full-Length Local MP3s
  const audioRef = useRef<HTMLVideoElement | null>(null);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [audioMuted, setAudioMuted] = useState(false);

  // Simultaneous Play-Along live scoring
  const [syncHits, setSyncHits] = useState(0);
  const [syncStatus, setSyncStatus] = useState<'exact' | 'harmony' | 'off' | null>(null);
  const lastScoredStepRef = useRef<number>(-1);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const filteredSongs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ALL_INBUILT_SONGS.filter((song) => {
      if (langFilter === 'Favorites' && !favorites.includes(song.id)) return false;
      if (langFilter === 'Hindi' && song.language !== 'Hindi') return false;
      if (langFilter === 'English' && song.language !== 'English') return false;
      if (genreFilter !== 'All' && song.genre !== genreFilter) return false;
      if (!q) return true;
      return (
        song.title.toLowerCase().includes(q) ||
        song.artistOrStyle.toLowerCase().includes(q) ||
        song.genre.toLowerCase().includes(q) ||
        song.raagOrScale.toLowerCase().includes(q) ||
        song.language.toLowerCase().includes(q) ||
        song.chordsSummary.some((c) => c.toLowerCase().includes(q)) ||
        (song.lyricsLines || []).some((l) => l.toLowerCase().includes(q))
      );
    });
  }, [search, langFilter, genreFilter, favorites]);

  useEffect(() => {
    backingTrackEngine.updateMixer({
      leadVolume: instrumentalOnly ? 0 : leadVolume,
      chordsVolume,
      drumsVolume,
      speed,
      loop: loopMode === 'one',
      leadVoiceOverride: voiceOverride,
    });
  }, [instrumentalOnly, leadVolume, chordsVolume, drumsVolume, speed, loopMode, voiceOverride]);

  useEffect(() => {
    backingTrackEngine.updateSaMidi(saMidi);
  }, [saMidi]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
      audioRef.current.volume = audioMuted ? 0 : 0.9;
    }
  }, [speed, audioMuted]);

  useEffect(() => {
    return () => {
      backingTrackEngine.stop();
      objectUrls.current.forEach(url => URL.revokeObjectURL(url));
      objectUrls.current.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ytVideoId) return;
    if (cover) {
      setVideoSong({title:'Gulabi Aankhen',artist:'Edward Ong · Fingerstyle cover'});
      setIdentifying(false);
      return;
    }
    const controller = new AbortController();
    let current = true;
    const timer = window.setTimeout(() => controller.abort(), 10000);
    getVideoSong(ytVideoId, controller.signal).catch(async()=>{
      const response=await fetch('https://noembed.com/embed?url='+encodeURIComponent('https://www.youtube.com/watch?v='+ytVideoId),{signal:controller.signal});
      const data=await response.json();
      if(!data.title)throw Error('Missing title');
      return splitSongName(data.title,data.author_name);
    })
      .then(song => { if (current) setVideoSong(song); })
      .catch(() => { if (current) setEditName(true); })
      .finally(() => {
        clearTimeout(timer);
        if (current) setIdentifying(false);
      });
    return () => {
      current = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, [ytVideoId,cover]);

  useEffect(() => {
    setReference(null);
    if (!ytVideoId || !videoSong || cover) return;
    const controller = new AbortController();
    matchPreview(videoSong, controller.signal).then(track => {
      if (track && !controller.signal.aborted) setReference(track);
    }).catch(() => {});
    return () => controller.abort();
  }, [ytVideoId, videoSong, cover]);

  useEffect(() => {
    if (!selectedLocal) return;
    let current = true;
    const { file, id } = selectedLocal;
    readSongTags(file).then(tags => {
      if (!current || !tags || (tags.title === selectedLocal.title && tags.artist === selectedLocal.artist)) return;
      const updated = { ...selectedLocal, ...tags };
      setLocalTracks(list => list.map(track => track.id === id ? updated : track));
      setSelectedLocal(updated);
    }).catch(() => {});
    return () => { current = false; };
  }, [selectedLocal]);

  const identity = sourceMode === 'online' ? (ytVideoId ? reference ?? videoSong : selectedOnline)
    : sourceMode === 'local' ? selectedLocal : null;
  const songTitle = identity?.title;
  const songArtist = identity?.artist ?? '';
  const genre = sourceMode === 'online' ? (ytVideoId ? reference?.genre : selectedOnline?.genre) : '';
  const rhythm = sourceMode === 'inbuilt' ? selectedSong.ctx9000Rhythm
    : songTitle && trackRhythm(songTitle, genre, songArtist);

  useEffect(() => {
    let current = true;
    setFetchedLyrics(null);
    const allowLookup = songTitle && !cover && !selectedLocal?.video;
    setLyricsLoading(Boolean(allowLookup));
    if (lyricsContainerRef.current) lyricsContainerRef.current.scrollTop = 0;
    if (allowLookup) {
      fetchOnlineLyrics(songTitle, songArtist).then(lyrics => {
        if (!current) return;
        setFetchedLyrics(lyrics);
        setLyricsLoading(false);
      });
    }
    return () => { current = false; };
  }, [songTitle, songArtist, selectedLocal?.video,cover]);

  const activePlayingNow = sourceMode === 'inbuilt' ? isPlaying : audioPlaying || Boolean(ytVideoId);
  const activeTitleNow =
    sourceMode === 'inbuilt'
      ? selectedSong.title
      : sourceMode === 'online'
      ? songTitle || (ytVideoId ? identifying ? 'Identifying song…' : 'YouTube video' : 'Search a Song')
      : selectedLocal?.title || 'Choose an audio or video file';

  useEffect(() => {
    onPlayingStateChange?.(activePlayingNow, activeTitleNow);
  }, [activePlayingNow, activeTitleNow, onPlayingStateChange]);

  // Active synced lyric line index
  const activeSyncedIdx = useMemo(() => {
    if (!fetchedLyrics?.synced.length) return -1;
    let idx = -1;
    for (let i = 0; i < fetchedLyrics.synced.length; i++) {
      if (fetchedLyrics.synced[i].timeSec <= audioCurrentTime + 0.25) idx = i;
    }
    return idx;
  }, [fetchedLyrics, audioCurrentTime]);

  // Smoothly auto-center the active synced lyric line INSIDE the lyrics stage (zero manual scroll, zero page jump!)
  useEffect(() => {
    if (!autoScrollLyrics || activeSyncedIdx < 0) return;
    const container = lyricsContainerRef.current;
    const lineEl = activeLyricLineRef.current;
    if (!container || !lineEl) return;
    const targetTop =
      lineEl.offsetTop - container.clientHeight / 2 + lineEl.clientHeight / 2;
    container.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
  }, [activeSyncedIdx, autoScrollLyrics]);

  // Hands-free Teleprompter gentle auto-scroll for plain lyrics / YouTube full songs!
  useEffect(() => {
    if (!teleprompterRunning) return;
    const id = window.setInterval(() => {
      const container = lyricsContainerRef.current;
      if (!container) return;
      container.scrollTop += 1;
      if (container.scrollTop + container.clientHeight >= container.scrollHeight - 2) {
        setTeleprompterRunning(false);
      }
    }, 55);
    return () => window.clearInterval(id);
  }, [teleprompterRunning]);

  // Simultaneous live pitch sync
  useEffect(() => {
    if (!reading) return;
    const playedSemi = getSwaraInfo(reading.midi, saMidi).swara.semitone;
    if (sourceMode === 'inbuilt' && isPlaying && stepEvent) {
      const songSemi =
        stepEvent.activeMidi != null
          ? getSwaraInfo(stepEvent.activeMidi, saMidi).swara.semitone
          : null;
      if (songSemi != null && playedSemi === songSemi) {
        setSyncStatus('exact');
        if (lastScoredStepRef.current !== stepEvent.stepIndex) {
          lastScoredStepRef.current = stepEvent.stepIndex;
          setSyncHits((h) => h + 1);
        }
      } else if (selectedSong.scaleSemitones.includes(playedSemi)) {
        setSyncStatus('harmony');
      } else {
        setSyncStatus('off');
      }
    } else if (activePlayingNow) {
      setSyncStatus('harmony');
    }
  }, [reading, sourceMode, isPlaying, stepEvent, saMidi, selectedSong.scaleSemitones, activePlayingNow]);

  const startInbuiltSong = (song: ExtendedSongTrack, startIdx = 0) => {
    if (audioRef.current) {
      audioRef.current.pause();
      setAudioPlaying(false);
    }
    setYtVideoId(null);
    backingTrackEngine.start(
      song,
      saMidi,
      {
        leadVolume: instrumentalOnly ? 0 : leadVolume,
        chordsVolume,
        drumsVolume,
        speed,
        loop: loopMode === 'one',
        leadVoiceOverride: song.id === selectedSong.id ? voiceOverride : song.leadVoice,
      },
      (evt) => {
        setStepEvent(evt);
        if (loopA != null && loopB != null && loopB > loopA && evt.stepIndex >= loopB) {
          window.setTimeout(() => {
            if (backingTrackEngine.isPlaying()) startInbuiltSong(song, loopA);
          }, Math.round((60 / (song.defaultBpm * speed)) * 900));
        }
      },
      () => {
        setIsPlaying(false);
        if (loopMode === 'all' && filteredSongs.length > 1) playAdjacentInbuilt(1);
      },
      startIdx
    );
    setIsPlaying(true);
  };

  const selectInbuiltSong = (song: ExtendedSongTrack, autoPlay = false) => {
    backingTrackEngine.stop();
    setSourceMode('inbuilt');
    setSelectedSong(song);
    setVoiceOverride(song.leadVoice);
    setStepEvent(null);
    setLoopA(null);
    setLoopB(null);
    setSyncHits(0);
    setSyncStatus(null);
    setYtVideoId(null);
    lastScoredStepRef.current = -1;
    setIsPlaying(false);
    if (autoPlay) setTimeout(() => startInbuiltSong(song, 0), 25);
  };

  const playAdjacentInbuilt = (delta: 1 | -1) => {
    const pool = filteredSongs.length > 0 ? filteredSongs : ALL_INBUILT_SONGS;
    if (pool.length === 0) return;
    if (shuffleOn) {
      selectInbuiltSong(pool[Math.floor(Math.random() * pool.length)], true);
      return;
    }
    const curIdx = pool.findIndex((s) => s.id === selectedSong.id);
    selectInbuiltSong(pool[(curIdx + delta + pool.length) % pool.length], true);
  };

  const runOnlineSearch = async (queryText = onlineQuery) => {
    const q = queryText.trim();
    if (!q) return;
    setOnlineQuery(q);
    setOnlineLoading(true);
    setOnlineError(null);
    try {
      const results = await searchOnlineSongs(q, 'IN');
      setOnlineResults(results);
      if (results.length === 0) {
        setOnlineError(`No tracks found for "${q}". Try another song or artist!`);
      }
    } catch {
      setOnlineError('Could not reach online catalog. Use the 143 offline inbuilt songs or load an MP3!');
    } finally {
      setOnlineLoading(false);
    }
  };

  const selectOnlineTrack = (track: OnlineTrackResult, autoPlay = true) => {
    backingTrackEngine.stop();
    setIsPlaying(false);
    setSourceMode('online');
    setSelectedOnline(track);
    setCapo(false);
    setAudioCurrentTime(0);
    setYtVideoId(null);
    setLoopA(null);
    setLoopB(null);
    setTeleprompterRunning(false);

    if (audioRef.current) {
      audioRef.current.src = track.previewUrl;
      audioRef.current.playbackRate = speed;
      audioRef.current.load();
      if (autoPlay) {
        audioRef.current.play().then(() => setAudioPlaying(true)).catch(() => setAudioPlaying(false));
      }
    }
  };

  const handleLoadYouTube = (e: React.FormEvent) => {
    e.preventDefault();
    const id = youtubeId(ytInput);
    if (!id) {
      setYtError('Enter a valid YouTube link or video ID.');
      return;
    }
    setYtError('');
    if (id === ytVideoId) {
      setShowYtBox(false);
      return;
    }
    setVideoSong(null);
    setReference(null);
    setIdentifying(true);
    setEditName(false);
    setCapo(false);
    closeMobileList();
    backingTrackEngine.stop();
    setIsPlaying(false);
    if (audioRef.current) {
      audioRef.current.pause();
      setAudioPlaying(false);
    }
    setAudioCurrentTime(0);
    setYtVideoId(id);
    setShowYtBox(false);
    setYtInput('');
    setTeleprompterRunning(false);
  };

  const handleLoadLocalFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const added: LocalTrack[] = files.map(file => {
      const url = URL.createObjectURL(file);
      objectUrls.current.add(url);
      return {
        ...splitSongName(file.name.replace(/\.[^.]+$/, '')),
        id: url, url, file, video: file.type.startsWith('video/') || /\.(mp4|mov|webm|m4v)$/i.test(file.name),
      };
    });
    setLocalTracks((prev) => [...added, ...prev]);
    setSourceMode('local');
    playLocalTrack(added[0]);
    closeMobileList();
    e.target.value = '';
  };

  const playLocalTrack = (track: LocalTrack) => {
    backingTrackEngine.stop();
    setIsPlaying(false);
    setYtVideoId(null);
    setSourceMode('local');
    setSelectedLocal(track);
    setCapo(false);
    setAudioCurrentTime(0);
    setLoopA(null);
    setLoopB(null);

    if (audioRef.current) {
      audioRef.current.src = track.url;
      audioRef.current.playbackRate = speed;
      audioRef.current.load();
      audioRef.current.play().then(() => setAudioPlaying(true)).catch(() => setAudioPlaying(false));
    }



  };

  const toggleMasterPlay = () => {
    if (sourceMode === 'inbuilt') {
      if (isPlaying) {
        backingTrackEngine.stop();
        setIsPlaying(false);
      } else {
        startInbuiltSong(selectedSong, stepEvent?.stepIndex ?? 0);
      }
      return;
    }

    const audio = audioRef.current;
    if (!audio || !audio.src) return;
    if (audioPlaying) {
      audio.pause();
      setAudioPlaying(false);
    } else {
      audio.play().then(() => setAudioPlaying(true)).catch(() => {});
    }
  };

  const handlePrevTrack = () => {
    if (sourceMode === 'inbuilt') playAdjacentInbuilt(-1);
    else if (sourceMode === 'online' && onlineResults.length > 0 && selectedOnline) {
      const idx = onlineResults.findIndex((r) => r.trackId === selectedOnline.trackId);
      selectOnlineTrack(onlineResults[(idx - 1 + onlineResults.length) % onlineResults.length], true);
    } else if (sourceMode === 'local' && localTracks.length > 0 && selectedLocal) {
      const idx = localTracks.findIndex((r) => r.id === selectedLocal.id);
      playLocalTrack(localTracks[(idx - 1 + localTracks.length) % localTracks.length]);
    }
  };

  const handleNextTrack = () => {
    if (sourceMode === 'inbuilt') playAdjacentInbuilt(1);
    else if (sourceMode === 'online' && onlineResults.length > 0 && selectedOnline) {
      const idx = onlineResults.findIndex((r) => r.trackId === selectedOnline.trackId);
      selectOnlineTrack(onlineResults[(idx + 1) % onlineResults.length], true);
    } else if (sourceMode === 'local' && localTracks.length > 0 && selectedLocal) {
      const idx = localTracks.findIndex((r) => r.id === selectedLocal.id);
      playLocalTrack(localTracks[(idx + 1) % localTracks.length]);
    }
  };

  const handleABLoopClick = () => {
    const curVal = sourceMode === 'inbuilt' ? stepEvent?.stepIndex ?? 0 : audioCurrentTime;
    if (loopA == null) {
      setLoopA(curVal);
      setLoopB(null);
    } else if (loopB == null) {
      if (curVal > loopA) setLoopB(curVal);
      else setLoopA(curVal);
    } else {
      setLoopA(null);
      setLoopB(null);
    }
  };

  const saShift = ((saMidi - 60) % 12 + 12) % 12;
  const transposeLabel = (ch: string) => {
    const m = ch.match(/^([A-G]#?)(.*)$/);
    if (!m) return ch;
    const idx = WESTERN_NOTES.indexOf(m[1] as (typeof WESTERN_NOTES)[number]);
    if (idx === -1) return ch;
    return `${WESTERN_NOTES[(idx + saShift + 12) % 12]}${m[2]}`;
  };

  const activeMidi =
    sourceMode === 'inbuilt'
      ? stepEvent?.activeMidi ??
        (selectedSong.steps[0]?.offset != null ? saMidi + selectedSong.steps[0].offset : null)
      : null;

  const activeChord = stepEvent?.activeChord ?? transposeLabel(selectedSong.chordsSummary[0] || 'C');
  const nextChord =
    stepEvent?.nextChord ??
    (selectedSong.chordsSummary[1] ? transposeLabel(selectedSong.chordsSummary[1]) : null);
  const livePlayedInfo = reading ? getSwaraInfo(reading.midi, saMidi) : null;

  const builtIn = sourceMode === 'inbuilt';
  const snowman = !!songTitle && isSnowman(songTitle, songArtist);
  const match = useMemo(() => songTitle && !builtIn
    ? libraryMatch(songTitle,songArtist)
    : undefined, [songTitle, songArtist, builtIn]);
  const recording = ytVideoId ? reference?.previewUrl : builtIn ? undefined
    : sourceMode === 'online' ? selectedOnline?.previewUrl : selectedLocal?.url;
  const cues = useAudioChords(recording);
  const [capo, setCapo] = useState(false);
  const atTime = cues?.findIndex(cue => cue.time > audioCurrentTime) ?? 0;
  const cueIndex = atTime === -1 ? (cues?.length ?? 0) - 1 : atTime - 1;
  const detected = useMemo(() => [...new Set(cues?.map(cue => cue.name))], [cues]);
  const guideChords = builtIn ? selectedSong.chordsSummary.map(transposeLabel)
    : snowman ? snowmanChords : detected.length ? detected
    : match ? match.chordsSummary : [];
  const displayChord = (name: string) => {
    if (!snowman) return name;
    const index = snowmanChords.indexOf(name === 'F' ? 'F7' : name);
    return (capo ? capoShapes : concertNames)[index] ?? '';
  };
  const now = builtIn ? activeChord : ytVideoId ? undefined : displayChord(cues?.[cueIndex]?.name ?? '');
  const upcoming = builtIn ? nextChord : ytVideoId ? undefined : displayChord(cues?.[cueIndex + 1]?.name ?? '');
  const style = builtIn ? selectedSong.guitarStrum : match?.guitarStrum ?? '';
  const pattern = strummingGuide(/^[DU][DU ·]+/.test(style) ? style : style + ' ' + (rhythm || ''));
  const guideLabel = builtIn ? 'Chords' : snowman ? 'Snowman · D♭ major'
    : detected.length ? (ytVideoId ? 'Estimated from matching preview' : 'Estimated chords') : match ? 'Library arrangement'
    : identifying ? 'Looking up video…' : recording && !cues ? 'Checking the recording…' : 'No reliable chord match yet';

  const synced = sourceMode !== 'inbuilt' && !!fetchedLyrics?.synced.length && !ytVideoId;
  const currentStep = stepEvent?.stepIndex ?? 0;

  useEffect(() => {
    const row = notesRef.current;
    const note = row?.querySelector<HTMLElement>('[aria-current="step"]');
    if (!row || !note) return;
    const bounds = row.getBoundingClientRect();
    const target = note.getBoundingClientRect();
    if (target.left < bounds.left || target.right > bounds.right) {
      row.scrollLeft += target.left - bounds.left - (bounds.width - target.width) / 2;
    }
  }, [currentStep, selectedSong.id, sourceMode, showPlaylistPanel]);

  function changeSource(mode: SourceMode) {
    setShowPlaylistPanel(true);
    if (mode === sourceMode) return;
    backingTrackEngine.stop();
    setIsPlaying(false);
    setStepEvent(null);
    audioRef.current?.pause();
    audioRef.current?.removeAttribute('src');
    setAudioPlaying(false);
    setAudioDuration(0);
    setAudioCurrentTime(0);
    setYtVideoId(null);
    setSelectedOnline(null);
    setSelectedLocal(null);
    setFetchedLyrics(null);
    setTeleprompterRunning(false);
    setLoopA(null);
    setLoopB(null);
    setSourceMode(mode);
  }

  return (
    <div className="playlist-studio-view jam">
      <video
        playsInline
        hidden={!selectedLocal?.video}
        style={{ width: '100%', maxHeight: '42vh', background: '#000', borderRadius: 12 }}
        ref={audioRef}
        onTimeUpdate={() => {
          const a = audioRef.current;
          if (!a) return;
          setAudioCurrentTime(a.currentTime);
          if (loopA != null && loopB != null && loopB > loopA && a.currentTime >= loopB) {
            a.currentTime = loopA;
          }
        }}
        onLoadedMetadata={() => {
          if (audioRef.current) setAudioDuration(audioRef.current.duration || 0);
        }}
        onEnded={() => {
          if (loopMode === 'one' && audioRef.current) {
            audioRef.current.currentTime = loopA ?? 0;
            audioRef.current.play().catch(() => {});
          } else if (loopMode === 'all') {
            handleNextTrack();
          } else {
            setAudioPlaying(false);
          }
        }}
      />

      <div className="jam-toolbar">
        <button className="library-toggle" aria-expanded={showPlaylistPanel} onClick={() => setShowPlaylistPanel(v => !v)}>
          {showPlaylistPanel ? <PanelLeftClose size={18}/> : <PanelLeftOpen size={18}/>}
          {showPlaylistPanel ? 'Hide list' : 'Find song'}
        </button>
        <div className="jam-sources" role="group" aria-label="Music source">
          <button aria-pressed={sourceMode === 'inbuilt'} onClick={() => changeSource('inbuilt')}><Music size={16}/>Library</button>
          <button aria-pressed={sourceMode === 'online'} onClick={() => changeSource('online')}><Globe size={16}/>Online</button>
          <button aria-pressed={sourceMode === 'local'} onClick={() => changeSource('local')}><Upload size={16}/>Files</button>
        </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,video/*"
            multiple
            onChange={handleLoadLocalFiles}
            style={{ display: 'none' }}
          />
      </div>

      <div className={`playlist-studio-grid ${showPlaylistPanel ? 'with-list' : 'wide-focus'}`}>
        {/* ZONE 1: Collapsible Song List */}
        {showPlaylistPanel && (
          <aside className="studio-card playlist-list-card">
            {sourceMode === 'inbuilt' && (
              <>
                <div className="search-box-wrap" style={{ marginBottom: 7, minWidth: 0 }}>
                  <Search size={14} className="search-icon" />
                  <input
                    type="text"
                    className="studio-search-input compact-input"
                    placeholder={`Search ${ALL_INBUILT_SONGS.length} songs…`}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  {search && (
                    <button className="search-clear-btn" onClick={() => setSearch('')} aria-label="Clear">
                      <X size={13} />
                    </button>
                  )}
                </div>

                <div className="compact-filter-row">
                  {(['All', 'Hindi', 'English', 'Favorites'] as LangFilter[]).map((lf) => (
                    <button
                      key={lf}
                      className={`mini-chip-btn ${langFilter === lf ? 'active' : ''}`}
                      onClick={() => setLangFilter(lf)}
                    >
                      {lf === 'Favorites' ? `♥${favorites.length}` : lf}
                    </button>
                  ))}
                  <select
                    className="studio-select compact-select"
                    value={genreFilter}
                    onChange={(e) => setGenreFilter(e.target.value as SongGenre | 'All')}
                    aria-label="Filter genre"
                    
                  >
                    {GENRES.map((g) => (
                      <option key={g} value={g}>
                        {g === 'All' ? 'All Genres' : g}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="playlist-items-scroll custom-scroll">
                  {filteredSongs.length === 0 ? (
                    <div className="empty-records-box">
                      No match.{' '}
                      <button
                        className="mini-link-btn active"
                        onClick={() => {
                          changeSource('online');
                          runOnlineSearch(search);
                        }}
                      >
                        Search Online →
                      </button>
                    </div>
                  ) : (
                    filteredSongs.map((song) => {
                      const isSel = song.id === selectedSong.id;
                      const isFav = favorites.includes(song.id);
                      return (
                        <div
                          key={song.id}
                          className={`playlist-song-item ${isSel ? 'selected' : ''}`}
                          onClick={() => { selectInbuiltSong(song, false); closeMobileList(); }}
                        >
                          <button
                            className={`playlist-mini-play ${isSel && isPlaying ? 'playing' : ''}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              closeMobileList();
                              if (isSel) toggleMasterPlay();
                              else selectInbuiltSong(song, true);
                            }}
                            aria-label={`Play ${song.title}`}
                          >
                            {isSel && isPlaying ? <Pause size={12} /> : <Play size={12} />}
                          </button>
                          <div className="playlist-item-info">
                            <div className="playlist-item-title" title={song.title}>{song.title}</div>
                            <div className="playlist-item-meta" title={song.ctx9000Rhythm}>
                              {song.language} · {song.ctx9000Rhythm.split(' ')[0]} · {song.defaultBpm} BPM
                            </div>
                          </div>
                          <button
                            className={`fav-star-btn ${isFav ? 'fav' : ''}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFavorite(song.id);
                            }}
                            aria-pressed={isFav}
                            aria-label={`Favorite ${song.title}`}
                          >
                            <Heart size={13} fill={isFav ? 'currentColor' : 'none'} />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            )}

            {sourceMode === 'online' && (
              <>
                <form
                  className="online-search-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    runOnlineSearch();
                  }}
                >
                  <div className="search-box-wrap" style={{ flex: 1, minWidth: 0 }}>
                    <Search size={14} className="search-icon" />
                    <input
                      type="text"
                      className="studio-search-input compact-input"
                      placeholder="Hindi/English song or artist…"
                      value={onlineQuery}
                      onChange={(e) => setOnlineQuery(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn-primary btn-sm" disabled={onlineLoading}>
                    {onlineLoading ? <Loader2 size={14} className="spin" /> : 'Go'}
                  </button>
                </form>

                <div className="compact-filter-row" style={{ marginTop: 7 }}>
                  {QUICK_ONLINE_QUERIES.map((q) => (
                    <button key={q} className="mini-chip-btn" onClick={() => runOnlineSearch(q)}>
                      {q}
                    </button>
                  ))}
                </div>

                {onlineError && <div className="online-err-msg">{onlineError}</div>}

                <div className="playlist-items-scroll custom-scroll" style={{ marginTop: 6 }}>
                  {onlineResults.length === 0 && !onlineLoading ? (
                    <div className="empty-records-box">
                      Search by song title or artist.
                    </div>
                  ) : (
                    onlineResults.map((tr) => {
                      const isSel = selectedOnline?.trackId === tr.trackId;
                      return (
                        <div
                          key={tr.trackId}
                          className={`playlist-song-item ${isSel ? 'selected' : ''}`}
                          onClick={() => { selectOnlineTrack(tr, true); closeMobileList(); }}
                        >
                          <img src={tr.artworkUrl} alt={tr.title} className="online-art-thumb" />
                          <div className="playlist-item-info">
                            <div className="playlist-item-title">{tr.title}</div>
                            <div className="playlist-item-meta">{tr.artist}</div>
                            <div className="song-rhythm">Try {trackRhythm(tr.title, tr.genre, tr.artist)}</div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            )}

            {sourceMode === 'local' && (
              <>
                <div className="playlist-col-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="picker-label" style={{ margin: 0 }}>Your files</span>
                  <button className="btn-amber btn-sm" onClick={() => fileInputRef.current?.click()}>
                    Add file
                  </button>
                </div>
                <div className="playlist-items-scroll custom-scroll">
                  {localTracks.length === 0 ? (
                    <div className="empty-records-box">
                      Choose a song or video. Audio analysis runs on this device.
                    </div>
                  ) : (
                    localTracks.map((tr) => {
                      const isSel = selectedLocal?.id === tr.id;
                      return (
                        <div
                          key={tr.id}
                          className={`playlist-song-item ${isSel ? 'selected' : ''}`}
                          onClick={() => { playLocalTrack(tr); closeMobileList(); }}
                        >
                          <span className={`playlist-mini-play ${isSel && audioPlaying ? 'playing' : ''}`}>
                            {isSel && audioPlaying ? <Pause size={12} /> : <Play size={12} />}
                          </span>
                          <div className="playlist-item-info">
                            <div className="playlist-item-title">{tr.title}</div>
                            <div className="song-rhythm">Try {trackRhythm(tr.title, '', tr.artist)}</div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            )}
        </aside>
        )}

        <section className="studio-card player-center-card">
          <div className="jam-heading">
            {sourceMode === 'online' && !ytVideoId && selectedOnline?.artworkUrl &&
              <img src={selectedOnline.artworkUrl} alt="" className="now-playing-art" />}
            <div>
              <h2>{activeTitleNow}</h2>
              <div className="jam-caption">
                {sourceMode === 'inbuilt'
                  ? selectedSong.language + ' · ' + selectedSong.raagOrScale
                  : songArtist || (sourceMode === 'local' ? 'Local file' : '')}
              </div>
            </div>
            {rhythm && !cover && (
              <div className="jam-preset">
                <span>CT-X9000IN · {sourceMode === 'inbuilt' ? 'Rhythm' : 'Suggested rhythm'}</span>
                <strong>{rhythm}</strong>
                {!builtIn && <small>{snowman ? '3/4 · 105 BPM' : 'Estimated from title or style'}</small>}
              </div>
            )}
          </div>
          {/* Full-Song Upgrade Helper Bar for Online 30s Previews */}
          {sourceMode === 'online' && (
            <div className="full-song-upgrade-bar">
              <div className="full-song-bar-top">
                <span className="full-song-note">
                  {ytVideoId
                    ? 'YouTube'
                    : 'Song preview'}
                </span>
                <div className="full-song-btns">
                  {selectedOnline && !ytVideoId && (
                    <a
                      href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                        `${selectedOnline.title} ${selectedOnline.artist} full song`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mini-chip-btn"
                    >
                      <ExternalLink size={11} /> Find on YouTube
                    </a>
                  )}
                  <button
                    className={`mini-chip-btn ${showYtBox ? 'active' : ''}`}
                    onClick={() => setShowYtBox((v) => !v)}
                  >
                    <Video size={12} /> {ytVideoId ? 'Change YT Link' : 'Paste YouTube Link'}
                  </button>
                  {ytVideoId && (
                    <button className="mini-chip-btn" onClick={() => { setYtVideoId(null); setTeleprompterRunning(false); }}>
                      ✕ Close Video
                    </button>
                  )}
                </div>
              </div>

              {ytVideoId && !cover && !identifying && (
                <div>
                  <button type="button" className="mini-chip-btn" onClick={() => setEditName(v => !v)}>
                    {videoSong ? 'Correct song' : 'Enter song name'}
                  </button>
                  {editName && (
                    <form className="yt-paste-form" style={{ flexWrap: 'wrap' }} onSubmit={e => {
                      e.preventDefault();
                      const fields = new FormData(e.currentTarget);
                      const title = String(fields.get('title')).trim();
                      if (!title) return;
                      setReference(null);
                      setVideoSong({ title, artist: String(fields.get('artist')).trim() });
                      setEditName(false);
                    }}>
                      <input name="title" aria-label="Song title" className="studio-text-input" placeholder="Song title" defaultValue={videoSong?.title} required />
                      <input name="artist" aria-label="Artist" className="studio-text-input" placeholder="Artist" defaultValue={videoSong?.artist} />
                      <button className="btn-amber btn-sm">Find guide</button>
                    </form>
                  )}
                </div>
              )}
              {showYtBox && ytError && <p role="alert">{ytError}</p>}
              {showYtBox && (
                <form className="yt-paste-form" style={{flexWrap: 'wrap'}} onSubmit={handleLoadYouTube}>
                  <input
                    type="text"
                    className="studio-text-input compact-input"
                    style={{ flex: '1 1 160px', minWidth: 0 }}
                    placeholder="Paste YouTube link"
                    value={ytInput}
                    onChange={(e) => setYtInput(e.target.value)}
                  />
                  <button type="submit" className="btn-amber btn-sm">
                    Load video
                  </button>
                  <small style={{width:'100%'}}>Title lookup uses YouTube, then Noembed if needed. Use Files for private recordings.</small>
                </form>
              )}
            </div>
          )}

          {/* Embedded Full-Length YouTube Player right inside SwaraGuru! */}
          {ytVideoId ? (
            <div className="yt-embed-wrap">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${ytVideoId}?autoplay=${cover?0:1}&rel=0`}
                title="Full Song Player"
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
                className="yt-embed-iframe"
              />
            </div>
          ) : (
            <>
              {/* Compact Multi-Function Transport Bar */}
              <div className="media-deck-controls compact">
                <div className="transport-cluster">
                  <button className="icon-ctrl-btn" onClick={handlePrevTrack} title="Previous">
                    <SkipBack size={15} />
                  </button>
                  <button
                    className={`play-circle-btn ${activePlayingNow ? 'playing' : ''}`}
                    onClick={toggleMasterPlay}
                    aria-label={activePlayingNow ? 'Pause' : 'Play'}
                  >
                    {activePlayingNow ? <Square size={15} /> : <Play size={17} />}
                  </button>
                  <button className="icon-ctrl-btn" onClick={handleNextTrack} title="Next">
                    <SkipForward size={15} />
                  </button>
              </div>
              <div className="jam-tempo">
                {sourceMode === 'inbuilt' && <span>{Math.round(selectedSong.defaultBpm * speed)} BPM</span>}
                <select aria-label="Playback speed" value={speed} onChange={e => setSpeed(Number(e.target.value))}>
                  {[0.6, 0.75, 1, 1.15].map(rate => <option key={rate} value={rate}>{rate}×</option>)}
                </select>
              </div>
              <button className="jam-tools-toggle" aria-label="Practice tools" aria-expanded={showTools} onClick={() => setShowTools(v => !v)}>
                <Sliders size={16}/> <span>Practice tools</span><ChevronDown size={14}/>
              </button>
            </div>
            {showTools && (
              <div className="pro-practice-cluster">
                  <button
                    className={`icon-ctrl-btn ${shuffleOn ? 'active' : ''}`}
                    onClick={() => setShuffleOn((v) => !v)}
                    title="Shuffle" aria-pressed={shuffleOn}
                  >
                    <Shuffle size={14} />
                  </button>
                  <button
                    className={`icon-ctrl-btn ${loopMode !== 'off' ? 'active' : ''}`}
                    onClick={() =>
                      setLoopMode((m) => (m === 'one' ? 'all' : m === 'all' ? 'off' : 'one'))
                    }
                    title={`Repeat: ${loopMode}`}
                  >
                    <Repeat size={14} />
                    <span className="tiny-mode-sub">{loopMode === 'one' ? '1' : loopMode === 'all' ? '∞' : ''}</span>
                  </button>
                  <button
                    className={`mini-chip-btn ${loopA != null ? 'active' : ''}`}
                    onClick={handleABLoopClick}
                    title="Loop A–B section"
                  >
                    {loopA == null ? 'A–B Loop' : loopB == null ? 'Set B…' : 'A–B ON ✕'}
                  </button>
                  {sourceMode === 'inbuilt' ? (
                    <>
                      <button
                        className={`mini-chip-btn ${instrumentalOnly ? 'active' : ''}`}
                        onClick={() => setInstrumentalOnly((v) => !v)}
                      >
                        {instrumentalOnly ? <VolumeX size={12} /> : <Volume2 size={12} />}
                        <span>{instrumentalOnly ? 'Guide off' : 'Guide on'}</span>
                      </button>
                      <button
                        className={`mini-chip-btn ${showMixer ? 'active' : ''}`}
                        onClick={() => setShowMixer((v) => !v)}
                      >
                        <Sliders size={12} /> Mixer
                      </button>
                    </>
                  ) : (
                    <button
                      className="icon-ctrl-btn"
                      onClick={() => setAudioMuted((m) => !m)}
                      title="Mute / Unmute"
                    >
                      {audioMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                    </button>
                  )}
                </div>
            )}
              {/* Seekable Timeline */}
              <div className="scrub-bar-row">
                <span className="time-mono">
                  {sourceMode === 'inbuilt'
                    ? `B${(stepEvent?.stepIndex ?? 0) + 1}`
                    : fmtTime(audioCurrentTime)}
                </span>
                <input
                  type="range"
                  min={0}
                  max={
                    sourceMode === 'inbuilt'
                      ? Math.max(1, selectedSong.steps.length - 1)
                      : Math.max(1, audioDuration)
                  }
                  step={sourceMode === 'inbuilt' ? 1 : 0.1}
                  value={sourceMode === 'inbuilt' ? stepEvent?.stepIndex ?? 0 : audioCurrentTime}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (sourceMode === 'inbuilt') startInbuiltSong(selectedSong, Math.round(v));
                    else if (audioRef.current) {
                      audioRef.current.currentTime = v;
                      setAudioCurrentTime(v);
                    }
                  }}
                  className="scrub-slider"
                  aria-label="Seek timeline"
                />
                <span className="time-mono">
                  {sourceMode === 'inbuilt' ? `${selectedSong.steps.length}` : fmtTime(audioDuration)}
                </span>
              </div>
            </>
          )}

          {/* Collapsible 3-Track Mixer */}
          {sourceMode === 'inbuilt' && showTools && showMixer && (
            <div className="jam-mixer-strip compact-mixer">
              <div className="mixer-cell">
                <span className="mixer-lbl">Lead</span>
                <select
                  className="studio-select compact-select"
                  value={voiceOverride}
                  onChange={(e) => setVoiceOverride(e.target.value as LeadInstrumentVoice)}
                >
                  {LEAD_VOICES.map((v) => (
                    <option key={v.id} value={v.id}>{v.label}</option>
                  ))}
                </select>
              </div>
              <label className="mixer-cell">
                <span className="mixer-lbl">Vol {instrumentalOnly ? '0%' : `${Math.round(leadVolume * 100)}%`}</span>
                <input type="range" min={0} max={1} step={0.05} value={instrumentalOnly ? 0 : leadVolume} onChange={(e) => { const v = parseFloat(e.target.value); setLeadVolume(v); if (v > 0) setInstrumentalOnly(false); }} className="mini-slider" />
              </label>
              <label className="mixer-cell">
                <span className="mixer-lbl">Chords {Math.round(chordsVolume * 100)}%</span>
                <input type="range" min={0} max={1} step={0.05} value={chordsVolume} onChange={(e) => setChordsVolume(parseFloat(e.target.value))} className="mini-slider" />
              </label>
              <label className="mixer-cell">
                <span className="mixer-lbl">Beat {Math.round(drumsVolume * 100)}%</span>
                <input type="range" min={0} max={1} step={0.05} value={drumsVolume} onChange={(e) => setDrumsVolume(parseFloat(e.target.value))} className="mini-slider" />
              </label>
            </div>
          )}
          {cover ? <Fingerstyle embedded/> : (builtIn || songTitle || ytVideoId) && (
            <section className="playing-guide" aria-label="Song chords and strumming">
              <div className="chord-set">
                <div className="guide-heading">
                  <span>{guideLabel}</span>
                  {snowman && (
                    <button className="mini-chip-btn" aria-pressed={capo} onClick={() => setCapo(value => !value)}>
                      {capo ? 'Capo 1 · show original' : 'Try capo 1'}
                    </button>
                  )}
                </div>
                {guideChords.length>0 && <SongShapes key={String(ytVideoId)+songTitle+capo} names={guideChords.map(displayChord)} now={now||undefined}/>}
                {snowman && capo && <small>Keep capo 1 on. Read frets from it. Sound samples play the written shapes without capo.</small>}
                {ytVideoId && !snowman && !!cues?.length && <details className="song-changes">
                  <summary>Chord changes in the matching preview</summary>
                  <p>These times start at the preview, so use the chord mic for the video.</p>
                  <div style={{display:'flex',flexWrap:'wrap',gap:9}}>{cues.map(c=><span key={c.time}>{c.time.toFixed(1)}s · <b>{c.name}</b></span>)}</div>
                </details>}
                {ytVideoId && guideChords.length>0 && <small>Practice guide · timing and key may differ from the video. Start with one downstroke per beat, then add the skips and upstrokes.</small>}
                {ytVideoId && !guideChords.length && !identifying && <small>Check the song name above or use the chord mic below.</small>}
                {snowman && (
                  <details className="song-changes">
                    <summary>{capo ? 'Capo 1' : 'No capo'} · Verse &amp; chorus</summary>
                    <p>Verse · {capo ? 'C Dm G C · Am Dm G C' : 'D♭ E♭m A♭ D♭ · B♭m E♭m A♭ D♭'}</p>
                    <p>Chorus · {capo ? 'E7 Am G C · E7 Am F G' : 'F7 B♭m A♭ D♭ · F7 B♭m G♭ A♭'}</p>
                  </details>
                )}
                {!builtIn && !snowman && !match && !detected.length && !!cues &&
                  <small>Audio unclear or unavailable. Try a clearer recording.</small>}
              </div>
              <div className="song-strokes">
                <div className="guide-heading">Guitar · suggested strum</div>
                <strong>{pattern.strokes}</strong>
                <small>{pattern.count && pattern.count + '  ·  '}↓ Down　↑ Up　· Skip</small>
              </div>
            </section>
          )}
          {ytVideoId && <VideoListener key={ytVideoId}/>}
          {!cover && <div className="jam-stage">
            <div className="jam-cue">
              <span>{builtIn ? 'Now' : now ? 'Now ≈' : snowman ? 'Key' : 'Your Sa'}</span>
              <strong>{now || (snowman ? 'D♭' : WESTERN_NOTES[saShift])}</strong>
              {(builtIn || upcoming) && <span>Next <b>{upcoming || 'End'}</b></span>}
              {livePlayedInfo && <span className="jam-hit">
                {syncStatus === 'exact' ? <CheckCircle2 size={16}/> : <Sparkles size={16}/>}
                {livePlayedInfo.formattedDisplay} ({livePlayedInfo.western})
              </span>}
              {builtIn && syncHits > 0 && <span>{syncHits} hits</span>}
            </div>
            <section className="jam-lyrics">
              <div className="karaoke-stage-head">
                <span><FileText size={15}/> Lyrics</span>
                <div className="karaoke-controls">
              <button
                className={`mini-chip-btn ${(synced ? autoScrollLyrics : teleprompterRunning) ? 'active' : ''}`}
                onClick={() => {
                  if (synced) {
                    setAutoScrollLyrics((v) => !v);
                  } else {
                    setTeleprompterRunning((v) => !v);
                  }
                }}
                title="Hands-free automatic lyrics scrolling"
              >
                <ArrowDown size={11} />
                <span>
                  {synced
                    ? autoScrollLyrics
                      ? 'Auto-Sync'
                      : 'Sync OFF'
                    : teleprompterRunning
                    ? 'Scrolling…'
                    : 'Auto-Scroll'}
                </span>
              </button>

              <button
                className="mini-chip-btn"
                onClick={() =>
                  setLyricFontSize((s) => (s === 'sm' ? 'md' : s === 'md' ? 'lg' : 'sm'))
                }
                title="Cycle lyrics text size"
              >
                {lyricFontSize === 'sm' ? 'A' : lyricFontSize === 'md' ? 'A+' : 'A++'}
              </button>
            </div>
          </div>

          <div
            ref={lyricsContainerRef}
            className={`karaoke-lyrics-body custom-scroll font-${lyricFontSize}`}
          >
            {sourceMode === 'inbuilt' ? (
              <div className="karaoke-lines">
                {(selectedSong.lyricsLines || []).map((line, i) => (
                  <p key={i} className="karaoke-line active">
                    {line.replace(/-\s+(?=\p{L})/gu, '')}
                  </p>
                ))}
              </div>
            ) : lyricsLoading ? (
              <div className="lyrics-loading-row">
                <Loader2 size={18} className="spin" /> Loading synced lyrics…
              </div>
            ) : fetchedLyrics?.synced.length ? (
              <div className="karaoke-lines">
                {fetchedLyrics.synced.map((line, i) => {
                  const isCurrent = i === activeSyncedIdx;
                  const isNear = Math.abs(i - activeSyncedIdx) === 1;
                  return (
                    <p
                      key={i}
                      ref={isCurrent ? activeLyricLineRef : undefined}
                      className={`karaoke-line clickable ${isCurrent ? 'active' : isNear ? 'near' : ''}`}
                      onClick={() => {
                        if (audioRef.current && !ytVideoId) {
                          audioRef.current.currentTime = line.timeSec;
                          setAudioCurrentTime(line.timeSec);
                        }
                      }}
                      title="Click to jump song to this lyric line"
                    >
                      {line.text}
                    </p>
                  );
                })}
              </div>
            ) : fetchedLyrics?.plain ? (
              <div className="karaoke-lines">
                {fetchedLyrics.plain.split('\n').map((line, i) => (
                  <p key={i} className="karaoke-line active-plain">
                    {line || '\u00A0'}
                  </p>
                ))}
              </div>
            ) : (
              <div className="karaoke-empty">
                <p>Choose a track to view available lyrics.</p>
              </div>
            )}
          </div>
        </section>
          </div>}
          {/* Live Swara Note Strip for Inbuilt Songs */}
          {sourceMode === 'inbuilt' && (
            <div className="swara-track-wrap compact">
              <div className="swara-pills-row" ref={notesRef}>
                {selectedSong.steps.map((st, idx) => {
                  const midi = st.offset != null ? saMidi + st.offset : null;
                  const info = midi != null ? getSwaraInfo(midi, saMidi) : null;
                  const isNow = currentStep === idx;
                  const isPast = stepEvent != null && idx < stepEvent.stepIndex;
                  const inLoop = loopA != null && loopB != null && idx >= loopA && idx <= loopB;
                  const hasSharp = info?.western.includes('#') ?? false;
                  return (
                    <React.Fragment key={idx}>
                      <button
                        aria-current={isNow ? 'step' : undefined}
                        className={`swara-step-pill compact ${
                          isNow ? 'demo' : isPast ? 'done-clean' : 'upcoming'
                        } ${hasSharp ? 'has-sharp' : ''} ${inLoop ? 'in-ab-loop' : ''}`}
                        onClick={() => startInbuiltSong(selectedSong, idx)}
                      >
                        {st.chord && <span className="step-chord-tag">{transposeLabel(st.chord)}</span>}
                        <span className="step-swara">
                          {info
                            ? labelMode === 'hindi'
                              ? info.formattedHindi
                              : labelMode === 'western'
                              ? info.western
                              : info.formattedDisplay
                            : '—'}
                        </span>
                        <span className={`step-western ${hasSharp ? 'sharp-note' : ''}`}>
                          {info ? (labelMode === 'western' ? info.formattedDisplay : info.western) : '—'}
                        </span>
                      </button>
                      {st.phraseEnd && <span className="phrase-divider" aria-hidden="true" />}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          )}
          {sourceMode === 'inbuilt' && (
            <details className="jam-tips">
              <summary>Playing style &amp; keyboard tone</summary>
              <p>Style · {selectedSong.guitarStrum}</p>
              <p>Tone · {selectedSong.ctx9000Tone}</p>
            </details>
          )}
        </section>
      </div>

      {/* Simultaneous Interactive Guitar Fretboard & Studio Keyboard */}
      <div className="instruments-stack">
        {(instrument === 'guitar' || instrument === 'both') && (
          <GuitarFretboard
            saMidi={saMidi}
            labelMode={labelMode}
            scaleSemitones={sourceMode === 'inbuilt' ? selectedSong.scaleSemitones : [0, 2, 4, 5, 7, 9, 11]}
            targetMidi={activeMidi}
            detectedMidi={reading?.midi ?? null}
            evalStatus={syncStatus === 'exact' ? 'perfect' : syncStatus === 'off' ? 'wrong_note' : null}
            demoMidi={sourceMode === 'inbuilt' && isPlaying ? activeMidi : null}
            onPlayNote={(m) => onVirtualPlay(m, 'guitar')}
          />
        )}

        {(instrument === 'keyboard' || instrument === 'both') && (
          <StudioKeyboard
            saMidi={saMidi}
            labelMode={labelMode}
            scaleSemitones={sourceMode === 'inbuilt' ? selectedSong.scaleSemitones : [0, 2, 4, 5, 7, 9, 11]}
            targetMidi={activeMidi}
            detectedMidi={reading?.midi ?? null}
            evalStatus={syncStatus === 'exact' ? 'perfect' : syncStatus === 'off' ? 'wrong_note' : null}
            demoMidi={sourceMode === 'inbuilt' && isPlaying ? activeMidi : null}
            onPlayNote={(m) => onVirtualPlay(m, 'keyboard')}
          />
        )}
      </div>
    </div>
  );
};
