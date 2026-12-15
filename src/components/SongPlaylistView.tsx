import { suggestRhythm } from '../music/casioCtx9000';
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
  Mic,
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

interface LocalMp3Track {
  id: string;
  title: string;
  url: string;
}

const ALL_INBUILT_SONGS: ExtendedSongTrack[] = buildExtendedCatalog(SONG_PLAYLIST).map(song => ({
  ...song,
  ctx9000Rhythm: suggestRhythm(song.ctx9000Rhythm.split(' / ')[0]),
}));

function titleKey(title: string) {
  return title.toLowerCase().split(/[([]/)[0].replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
}

const catalogRhythms = new Map(ALL_INBUILT_SONGS.map(song => [titleKey(song.title), song.ctx9000Rhythm]));

function trackRhythm(title: string, genre = '') {
  return catalogRhythms.get(titleKey(title)) ?? suggestRhythm(title + ' ' + genre);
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

function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const re of patterns) {
    const m = trimmed.match(re);
    if (m) return m[1];
  }
  return null;
}

export const SongPlaylistView: React.FC<SongPlaylistViewProps> = ({
  saMidi,
  labelMode,
  instrument,
  reading,
  micActive,
  onToggleMic,
  onVirtualPlay,
  onPlayingStateChange,
}) => {
  const [sourceMode, setSourceMode] = useState<SourceMode>('inbuilt');
  const [showPlaylistPanel, setShowPlaylistPanel] = useState(true);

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
  const [showYtBox, setShowYtBox] = useState(false);

  // Lyrics Teleprompter controls (Font size + hands-free auto-scroll!)
  const [lyricFontSize, setLyricFontSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [autoScrollLyrics, setAutoScrollLyrics] = useState(true);
  const [teleprompterRunning, setTeleprompterRunning] = useState(false);
  const lyricsContainerRef = useRef<HTMLDivElement | null>(null);
  const activeLyricLineRef = useRef<HTMLParagraphElement | null>(null);

  // Local MP3 Queue state
  const [localTracks, setLocalTracks] = useState<LocalMp3Track[]>([]);
  const [selectedLocal, setSelectedLocal] = useState<LocalMp3Track | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Unified HTML5 Audio engine for Online Previews + Full-Length Local MP3s
  const audioRef = useRef<HTMLAudioElement | null>(null);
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
      localTracks.forEach((t) => URL.revokeObjectURL(t.url));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rhythm = sourceMode === 'inbuilt'
    ? selectedSong.ctx9000Rhythm
    : sourceMode === 'online'
    ? selectedOnline && !ytVideoId && trackRhythm(selectedOnline.title, selectedOnline.genre)
    : selectedLocal && trackRhythm(selectedLocal.title);

  const activePlayingNow = sourceMode === 'inbuilt' ? isPlaying : audioPlaying || Boolean(ytVideoId);
  const activeTitleNow =
    sourceMode === 'inbuilt'
      ? selectedSong.title
      : sourceMode === 'online'
      ? selectedOnline?.title || (ytVideoId ? 'YouTube Full Song' : 'Search a Song')
      : selectedLocal?.title || 'Load Full-Length MP3';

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

  const selectOnlineTrack = async (track: OnlineTrackResult, autoPlay = true) => {
    backingTrackEngine.stop();
    setIsPlaying(false);
    setSourceMode('online');
    setSelectedOnline(track);
    setYtVideoId(null);
    setLoopA(null);
    setLoopB(null);
    setTeleprompterRunning(false);
    setFetchedLyrics(null);
    setLyricsLoading(true);
    if (lyricsContainerRef.current) lyricsContainerRef.current.scrollTop = 0;

    if (audioRef.current) {
      audioRef.current.src = track.previewUrl;
      audioRef.current.playbackRate = speed;
      audioRef.current.load();
      if (autoPlay) {
        audioRef.current.play().then(() => setAudioPlaying(true)).catch(() => setAudioPlaying(false));
      }
    }

    const lyr = await fetchOnlineLyrics(track.title, track.artist);
    setFetchedLyrics(lyr);
    setLyricsLoading(false);
  };

  const handleLoadYouTube = (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractYouTubeId(ytInput);
    if (!id) return;
    backingTrackEngine.stop();
    setIsPlaying(false);
    if (audioRef.current) {
      audioRef.current.pause();
      setAudioPlaying(false);
    }
    setYtVideoId(id);
    setShowYtBox(false);
    setYtInput('');
    setTeleprompterRunning(true); // Start hands-free lyrics scroll for full song!
  };

  const handleLoadLocalMp3s = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const added: LocalMp3Track[] = files.map((f) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: f.name.replace(/\.[^.]+$/, ''),
      url: URL.createObjectURL(f),
    }));
    setLocalTracks((prev) => [...added, ...prev]);
    setSourceMode('local');
    playLocalTrack(added[0]);
    e.target.value = '';
  };

  const playLocalTrack = async (track: LocalMp3Track) => {
    backingTrackEngine.stop();
    setIsPlaying(false);
    setYtVideoId(null);
    setSourceMode('local');
    setSelectedLocal(track);
    setLoopA(null);
    setLoopB(null);
    setFetchedLyrics(null);
    setLyricsLoading(true);
    if (lyricsContainerRef.current) lyricsContainerRef.current.scrollTop = 0;

    if (audioRef.current) {
      audioRef.current.src = track.url;
      audioRef.current.playbackRate = speed;
      audioRef.current.load();
      audioRef.current.play().then(() => setAudioPlaying(true)).catch(() => setAudioPlaying(false));
    }

    // Automatically fetch real synced lyrics for full-length local MP3s too!
    const lyr = await fetchOnlineLyrics(track.title, '');
    setFetchedLyrics(lyr);
    setLyricsLoading(false);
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

  return (
    <div className="playlist-studio-view">
      <audio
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

      {/* Slim Source Bar + Collapse Playlist Toggle */}
      <div className="media-source-bar">
        <div className="media-source-left">
          <button
            className="btn-ghost btn-sm"
            onClick={() => setShowPlaylistPanel((v) => !v)}
            title={showPlaylistPanel ? 'Hide song list for wider lyrics & player view' : 'Show song list'}
          >
            {showPlaylistPanel ? <PanelLeftClose size={15} /> : <PanelLeftOpen size={15} />}
            <span>{showPlaylistPanel ? 'Focus View' : 'Show Songs'}</span>
          </button>

          <div className="seg-group" role="tablist" aria-label="Music library source">
            <button
              className={`seg-btn ${sourceMode === 'inbuilt' ? 'active' : ''}`}
              onClick={() => setSourceMode('inbuilt')}
            >
              <Music size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              Inbuilt ({ALL_INBUILT_SONGS.length})
            </button>
            <button
              className={`seg-btn ${sourceMode === 'online' ? 'active' : ''}`}
              onClick={() => setSourceMode('online')}
            >
              <Globe size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              Online &amp; YouTube
            </button>
            <button
              className={`seg-btn ${sourceMode === 'local' ? 'active' : ''}`}
              onClick={() => setSourceMode('local')}
            >
              <Upload size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              Full MP3 ({localTracks.length})
            </button>
          </div>
        </div>

        <div className="playlist-top-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            multiple
            onChange={handleLoadLocalMp3s}
            style={{ display: 'none' }}
          />
          <button
            className="btn-ghost btn-sm"
            onClick={() => fileInputRef.current?.click()}
            title="Load full-length MP3s from PC (with automatic synced lyrics!)"
          >
            <Upload size={14} /> + Full MP3
          </button>
          {!micActive && (
            <button className="btn-emerald btn-sm" onClick={onToggleMic}>
              <Mic size={14} /> Auto-Mic
            </button>
          )}
        </div>
      </div>

      {/* Main Studio Grid: Collapsible Playlist + Side-by-Side (Player | Dedicated Lyrics Stage)! */}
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
                    style={{ marginLeft: 'auto', maxWidth: 110 }}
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
                          setSourceMode('online');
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
                          onClick={() => selectInbuiltSong(song, false)}
                        >
                          <button
                            className={`playlist-mini-play ${isSel && isPlaying ? 'playing' : ''}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (isSel) toggleMasterPlay();
                              else selectInbuiltSong(song, true);
                            }}
                            aria-label={`Play ${song.title}`}
                          >
                            {isSel && isPlaying ? <Pause size={12} /> : <Play size={12} />}
                          </button>
                          <div className="playlist-item-info">
                            <div className="playlist-item-title">{song.title}</div>
                            <div className="playlist-item-meta">
                              <span className="lang-dot">{song.language}</span> · {song.raagOrScale}
                            </div>
                            <div className="song-rhythm">{song.ctx9000Rhythm} · {song.defaultBpm} BPM</div>
                          </div>
                          <button
                            className={`fav-star-btn ${isFav ? 'fav' : ''}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFavorite(song.id);
                            }}
                            aria-label="Favorite"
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
                      Search millions of Hindi &amp; English songs for instant lyrics + preview, or embed any full YouTube song!
                    </div>
                  ) : (
                    onlineResults.map((tr) => {
                      const isSel = selectedOnline?.trackId === tr.trackId;
                      return (
                        <div
                          key={tr.trackId}
                          className={`playlist-song-item ${isSel ? 'selected' : ''}`}
                          onClick={() => selectOnlineTrack(tr, true)}
                        >
                          <img src={tr.artworkUrl} alt={tr.title} className="online-art-thumb" />
                          <div className="playlist-item-info">
                            <div className="playlist-item-title">{tr.title}</div>
                            <div className="playlist-item-meta">{tr.artist}</div>
                            <div className="song-rhythm">Try {trackRhythm(tr.title, tr.genre)}</div>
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
                  <span className="picker-label" style={{ margin: 0 }}>FULL-LENGTH MP3s</span>
                  <button className="btn-amber btn-sm" onClick={() => fileInputRef.current?.click()}>
                    + Add
                  </button>
                </div>
                <div className="playlist-items-scroll custom-scroll">
                  {localTracks.length === 0 ? (
                    <div className="empty-records-box">
                      Load full 4–6 minute MP3/WAV songs from your computer — SwaraGuru auto-fetches synced lyrics &amp; gives you A–B Loop + Slow-Down Speed!
                    </div>
                  ) : (
                    localTracks.map((tr) => {
                      const isSel = selectedLocal?.id === tr.id;
                      return (
                        <div
                          key={tr.id}
                          className={`playlist-song-item ${isSel ? 'selected' : ''}`}
                          onClick={() => playLocalTrack(tr)}
                        >
                          <span className={`playlist-mini-play ${isSel && audioPlaying ? 'playing' : ''}`}>
                            {isSel && audioPlaying ? <Pause size={12} /> : <Play size={12} />}
                          </span>
                          <div className="playlist-item-info">
                            <div className="playlist-item-title">{tr.title}</div>
                            <div className="song-rhythm">Try {trackRhythm(tr.title)}</div>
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

        {/* ZONE 2: Player Deck + Embedded Full-Song YouTube + Live Play-Along */}
        <section className="studio-card player-center-card">
          <div className="player-now-header">
            <div className="player-art-and-title">
              {sourceMode === 'online' && selectedOnline?.artworkUrl ? (
                <img src={selectedOnline.artworkUrl} alt={selectedOnline.title} className="now-playing-art" />
              ) : (
                <div className={`now-playing-eq ${activePlayingNow ? 'anim' : ''}`}>
                  <span /><span /><span /><span />
                </div>
              )}
              <div style={{ minWidth: 0 }}>
                <div className="lesson-stage-eyebrow">
                  <span className="meta-chip">
                    {sourceMode === 'inbuilt'
                      ? `Full Loop · ${selectedSong.language}`
                      : ytVideoId
                      ? 'Full Song (YouTube Embed)'
                      : sourceMode === 'local'
                      ? 'Full-Length MP3'
                      : '30s Preview (Free API)'}
                  </span>
                </div>
                <h3 className="jam-song-title compact-title">{activeTitleNow}</h3>
                <div className="section-sub">
                  {sourceMode === 'inbuilt'
                    ? `Chords: ${selectedSong.chordsSummary.map(transposeLabel).join(' – ')}`
                    : sourceMode === 'online' && selectedOnline
                    ? selectedOnline.artist
                    : 'Play Guitar or CT-X9000IN along'}
                </div>
              </div>
            </div>
          </div>

          {rhythm && (
            <div className="rhythm-guide" aria-live="polite">
              <span>CT-X9000IN · {sourceMode === 'inbuilt' ? 'Rhythm' : 'Suggested rhythm'}</span>
              <strong>{rhythm}</strong>
              {sourceMode === 'inbuilt'
                ? <b>{Math.round(selectedSong.defaultBpm * speed)} BPM</b>
                : <small>Estimated from title or style</small>}
            </div>
          )}

          {/* Full-Song Upgrade Helper Bar for Online 30s Previews */}
          {sourceMode === 'online' && (
            <div className="full-song-upgrade-bar">
              <div className="full-song-bar-top">
                <span className="full-song-note">
                  {ytVideoId
                    ? '✓ Playing FULL song right here!'
                    : 'Free preview is 30s — play the FULL 5-min song here via YouTube or MP3:'}
                </span>
                <div className="full-song-btns">
                  {selectedOnline && (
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
                    <button className="mini-chip-btn" onClick={() => setYtVideoId(null)}>
                      ✕ Close Video
                    </button>
                  )}
                </div>
              </div>

              {showYtBox && (
                <form className="yt-paste-form" onSubmit={handleLoadYouTube}>
                  <input
                    type="text"
                    className="studio-text-input compact-input"
                    placeholder="Paste YouTube URL (e.g. https://youtu.be/...) to play full song inside SwaraGuru…"
                    value={ytInput}
                    onChange={(e) => setYtInput(e.target.value)}
                  />
                  <button type="submit" className="btn-amber btn-sm">
                    Load Full Song
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Embedded Full-Length YouTube Player right inside SwaraGuru! */}
          {ytVideoId ? (
            <div className="yt-embed-wrap">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${ytVideoId}?autoplay=1&rel=0`}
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
                  <button
                    className={`icon-ctrl-btn ${shuffleOn ? 'active' : ''}`}
                    onClick={() => setShuffleOn((v) => !v)}
                    title="Shuffle"
                  >
                    <Shuffle size={14} />
                  </button>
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
                </div>

                <div className="pro-practice-cluster">
                  <button
                    className={`mini-chip-btn ${loopA != null ? 'active' : ''}`}
                    onClick={handleABLoopClick}
                    title="Loop A–B section"
                  >
                    {loopA == null ? 'A–B Loop' : loopB == null ? 'Set B…' : 'A–B ON ✕'}
                  </button>

                  {[0.6, 0.75, 1.0, 1.15].map((sp) => (
                    <button
                      key={sp}
                      className={`mini-chip-btn ${speed === sp ? 'active' : ''}`}
                      onClick={() => setSpeed(sp)}
                    >
                      {sp}×
                    </button>
                  ))}

                  {sourceMode === 'inbuilt' ? (
                    <>
                      <button
                        className={`mini-chip-btn ${instrumentalOnly ? 'active' : ''}`}
                        onClick={() => setInstrumentalOnly((v) => !v)}
                      >
                        {instrumentalOnly ? <VolumeX size={12} /> : <Volume2 size={12} />}
                        <span>{instrumentalOnly ? 'Solo Mode' : 'Guide'}</span>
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
              </div>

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
          {sourceMode === 'inbuilt' && showMixer && (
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

          {/* Live Chord + Simultaneous Play-Along Strip */}
          <div className="jam-live-hud compact-hud">
            <div className="jam-chord-now-box">
              <span className="tip-tag">{sourceMode === 'inbuilt' ? 'CHORD NOW' : 'KEY / SA'}</span>
              <div className="jam-chord-big">
                {sourceMode === 'inbuilt' ? activeChord : `Sa = ${WESTERN_NOTES[saShift]}`}
              </div>
              <div className="jam-chord-sub">
                {sourceMode === 'inbuilt'
                  ? `${nextChord ? `Next: ${nextChord}` : 'End'} · 🎸 ${selectedSong.guitarStrum}`
                  : 'Use Fretboard / Keys below'}
              </div>
            </div>

            <div className={`jam-sync-box status-${syncStatus ?? 'idle'}`}>
              <span className="tip-tag">LIVE PLAY-ALONG</span>
              <div className="jam-sync-verdict">
                {livePlayedInfo ? (
                  syncStatus === 'exact' ? (
                    <>
                      <CheckCircle2 size={14} /> Sync! {livePlayedInfo.formattedDisplay} ({livePlayedInfo.western})
                    </>
                  ) : (
                    <>
                      <Sparkles size={14} /> {livePlayedInfo.formattedDisplay} ({livePlayedInfo.western})
                    </>
                  )
                ) : (
                  <span>Play Guitar / CT-X9000IN along!</span>
                )}
              </div>
              <div className="jam-chord-sub">
                {sourceMode === 'inbuilt' ? `Hits: ${syncHits} · ${selectedSong.ctx9000Tone}` : 'Auto-Mic & MIDI active'}
              </div>
            </div>
          </div>

          {/* Live Swara Note Strip for Inbuilt Songs */}
          {sourceMode === 'inbuilt' && (
            <div className="swara-track-wrap compact">
              <div className="swara-pills-row">
                {selectedSong.steps.map((st, idx) => {
                  const midi = st.offset != null ? saMidi + st.offset : null;
                  const info = midi != null ? getSwaraInfo(midi, saMidi) : null;
                  const isNow = stepEvent?.stepIndex === idx;
                  const isPast = stepEvent != null && idx < stepEvent.stepIndex;
                  const inLoop = loopA != null && loopB != null && idx >= loopA && idx <= loopB;
                  const hasSharp = info?.western.includes('#') ?? false;
                  return (
                    <React.Fragment key={idx}>
                      <button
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
        </section>

        {/* ZONE 3: DEDICATED SIDE-BY-SIDE KARAOKE LYRICS STAGE (Auto-Scrolling, Large Font, No Manual Scroll!) */}
        <section className="studio-card karaoke-lyrics-stage">
          <div className="karaoke-stage-head">
            <span className="coach-badge">
              <FileText size={13} /> LIVE LYRICS STAGE
            </span>
            <div className="karaoke-controls">
              <button
                className={`mini-chip-btn ${autoScrollLyrics || teleprompterRunning ? 'active' : ''}`}
                onClick={() => {
                  if (fetchedLyrics?.synced.length && !ytVideoId) {
                    setAutoScrollLyrics((v) => !v);
                  } else {
                    setTeleprompterRunning((v) => !v);
                  }
                }}
                title="Hands-free automatic lyrics scrolling"
              >
                <ArrowDown size={11} />
                <span>
                  {fetchedLyrics?.synced.length && !ytVideoId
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
                    {line}
                  </p>
                ))}
                <div className="karaoke-footer-guide">
                  <div><strong>🎸 Strum:</strong> {selectedSong.guitarStrum}</div>
                  <div><strong>🎹 CT-X9000IN:</strong> {selectedSong.ctx9000Tone} · {selectedSong.ctx9000Rhythm}</div>
                  <div><strong>🎵 Chords:</strong> {selectedSong.chordsSummary.map(transposeLabel).join(' – ')}</div>
                </div>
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
                <p>Select any Hindi or English song to see live auto-scrolling lyrics right here — hands-free while you play!</p>
              </div>
            )}
          </div>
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
