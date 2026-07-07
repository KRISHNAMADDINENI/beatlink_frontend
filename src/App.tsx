import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Pause, 
  SkipForward, 
  SkipBack, 
  Trash2, 
  Plus, 
  Volume2, 
  VolumeX, 
  RotateCw, 
  Music, 
  AlertCircle
} from 'lucide-react';
import type { Song, PlaylistState } from './types';
import * as api from './api';
import './App.css';

function App() {
  const [playlist, setPlaylist] = useState<PlaylistState>({
    queue: [],
    currentSong: null,
    currentIndex: -1,
    repeatMode: 'NONE',
    isPlaying: false
  });
  const [library, setLibrary] = useState<Song[]>([]);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // User Authentication states
  const [user, setUser] = useState<{ token: string; username: string; role: 'USER' | 'ADMIN' } | null>(() => {
    const token = localStorage.getItem('token');
    const username = localStorage.getItem('username');
    const role = localStorage.getItem('role') as 'USER' | 'ADMIN' | null;
    return (token && username && role) ? { token, username, role } : null;
  });
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authUsername, setAuthUsername] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authRole, setAuthRole] = useState<'USER' | 'ADMIN'>('USER');
  const [authError, setAuthError] = useState<string | null>(null);

  // Admin add song form state
  const [showAddSongForm, setShowAddSongForm] = useState(false);
  const [newSongTitle, setNewSongTitle] = useState('');
  const [newSongArtist, setNewSongArtist] = useState('');
  const [newSongAlbum, setNewSongAlbum] = useState('');
  const [newSongDuration, setNewSongDuration] = useState(240);
  const [newSongCover, setNewSongCover] = useState('');
  const [newSongAudio, setNewSongAudio] = useState('');

  // Special modules states
  const [activeTab, setActiveTab] = useState<'library' | 'history'>('library');
  const [history, setHistory] = useState<Song[]>([]);

  // Drag and drop states
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [dragOverPosition, setDragOverPosition] = useState<'before' | 'after' | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Sync playback history from backend whenever current track changes
  useEffect(() => {
    if (!user) return;
    async function loadHistory() {
      try {
        const hist = await api.fetchHistory();
        setHistory(hist);
      } catch (err) {
        console.warn('Failed to fetch history from backend, fallback to local', err);
        if (playlist.currentSong) {
          setHistory(prev => {
            if (prev.length > 0 && prev[0].id === playlist.currentSong?.id) {
              return prev;
            }
            return [playlist.currentSong!, ...prev].slice(0, 50);
          });
        }
      }
    }
    loadHistory();
  }, [playlist.currentSong]);

  // Fetch initial state
  useEffect(() => {
    if (!user) return;
    async function loadData() {
      try {
        const state = await api.fetchState();
        setPlaylist(state);
        const lib = await api.fetchLibrary();
        setLibrary(lib);
        setError(null);
      } catch (err) {
        console.error('Failed to connect to Spring Boot backend:', err);
        setError('Could not connect to backend server. Make sure it is running on http://localhost:8082');
        showToast('Running in Demo Offline Mode');
        // Load mock library locally in case of failure
        loadLocalMockData();
      }
    }
    loadData();
  }, [user]);

  const loadLocalMockData = () => {
    const mockLib = [
      
      {
        id: "1", 
        title: "Beat It", 
        artist: "Michael Jackson", 
        album: "Thriller", 
        duration: 258, 
        coverUrl: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&auto=format&fit=crop&q=60", 
        audioUrl: "http://localhost:8082/songs/beatit.mp3"
      },
      
      {
        id: "2", 
        title: "Smooth Criminal", 
        artist: "Michael Jackson", 
        album: "Thriller", 
        duration: 363, 
        coverUrl: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300&auto=format&fit=crop&q=60", 
        audioUrl: "http://localhost:8082/songs/Smooth_Criminal.mp3"
      },

      {
        id: "3", 
        title: "Legend", 
        artist: "DSP", 
        album: "Thriller", 
        duration: 363, 
        coverUrl: "https://naasongs.com.co/wp-content/uploads/2018/05/Legend-2014jpeg.jpg", 
        audioUrl: "http://localhost:8082/songs/Legend.mp3"
      },
      {
        id: "4", 
        title: "Animal", 
        artist: "Sonu Nigam", 
        album: "Violence", 
        duration: 363, 
        coverUrl: "https://naa-songs.com/wp-content/uploads/2025/07/ANIMAL-TELUGU-Telugu-2023-20231125141003-500x500-1.jpg", 
        audioUrl: "http://localhost:8082/songs/Animal.mp3"
      },
      {
        id: "5", 
        title: "Nannaku Prematho", 
        artist: "DSP", 
        album: "Thriller", 
        duration: 363, 
        coverUrl: "https://naasongs.com.co/wp-content/uploads/2018/05/Nannaku-Prematho-2015.jpg", 
        audioUrl: "http://localhost:8082/songs/Follow.mp3"
      }
      


      
    ];
    setLibrary(mockLib);
    setPlaylist({
      queue: [mockLib[0], mockLib[1], mockLib[2]],
      currentSong: mockLib[0],
      currentIndex: 0,
      repeatMode: 'NONE',
      isPlaying: false
    });
  };

  // Ref to store the latest onEnded logic, preventing closure stale state
  const handleEndedRef = useRef<() => void>(() => {});
  useEffect(() => {
    handleEndedRef.current = () => {
      if (playlist.repeatMode === 'ONE') {
        if (audioRef.current) {
          audioRef.current.currentTime = 0;
          audioRef.current.play().catch(e => console.warn(e));
        }
      } else {
        onNext();
      }
    };
  }); // Runs on every render to keep callback state fresh

  // Initialize Audio element once on mount
  useEffect(() => {
    const audio = new Audio();
    audioRef.current = audio;

    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };

    const onDurationChange = () => {
      setDuration(audio.duration || 0);
    };

    const onEnded = () => {
      handleEndedRef.current();
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('durationchange', onDurationChange);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('durationchange', onDurationChange);
      audio.removeEventListener('ended', onEnded);
      audioRef.current = null;
    };
  }, []);

  // Sync play/pause, source change, and loop status with playlist state
  useEffect(() => {
    if (!audioRef.current) return;
    const audio = audioRef.current;
    
    // Check if song source changed
    const currentSrc = playlist.currentSong?.audioUrl || '';
    if (audio.src !== currentSrc) {
      if (currentSrc) {
        audio.src = currentSrc;
        audio.load();
      } else {
        audio.src = '';
      }
      setCurrentTime(0);
    }

    // Set loop attribute based on repeatMode
    audio.loop = playlist.repeatMode === 'ONE';

    // Play or pause
    if (playlist.isPlaying && currentSrc) {
      audio.play().catch(e => {
        console.warn('Playback interrupted or blocked by browser autoplays:', e);
      });
    } else {
      audio.pause();
    }
  }, [playlist.currentSong, playlist.isPlaying, playlist.repeatMode]);

  // Handle audio volume
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 3000);
  };

  // --- Auth Handlers ---

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!authUsername.trim() || !authPassword.trim()) {
      setAuthError('Please enter both username and password');
      return;
    }
    try {
      const session = await api.login(authUsername.trim(), authPassword);
      localStorage.setItem('token', session.token);
      localStorage.setItem('username', session.username);
      localStorage.setItem('role', session.role);
      setUser(session);
      showToast(`Welcome back, ${session.username}!`);
      setAuthUsername('');
      setAuthPassword('');
    } catch (err: any) {
      setAuthError(err.message || 'Login failed. Invalid credentials.');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!authUsername.trim() || !authPassword.trim()) {
      setAuthError('Please enter both username and password');
      return;
    }
    try {
      const session = await api.register(authUsername.trim(), authPassword, authRole);
      localStorage.setItem('token', session.token);
      localStorage.setItem('username', session.username);
      localStorage.setItem('role', session.role);
      setUser(session);
      showToast(`Registered successfully as ${session.role}!`);
      setAuthUsername('');
      setAuthPassword('');
    } catch (err: any) {
      setAuthError(err.message || 'Registration failed.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    localStorage.removeItem('role');
    setUser(null);
    setPlaylist({
      queue: [],
      currentSong: null,
      currentIndex: -1,
      repeatMode: 'NONE',
      isPlaying: false
    });
    setHistory([]);
    showToast('Logged out successfully');
  };

  // --- Admin Handlers ---

  const handleAddSong = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSongTitle.trim() || !newSongArtist.trim() || !newSongAudio.trim()) {
      showToast('Title, Artist, and Audio URL are required!');
      return;
    }
    try {
      const updatedLibrary = await api.addSongToLibrary({
        title: newSongTitle.trim(),
        artist: newSongArtist.trim(),
        album: newSongAlbum.trim() || 'Single',
        duration: Number(newSongDuration) || 240,
        coverUrl: newSongCover.trim() || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=300',
        audioUrl: newSongAudio.trim()
      });
      setLibrary(updatedLibrary);
      showToast('Song added to library!');
      setNewSongTitle('');
      setNewSongArtist('');
      setNewSongAlbum('');
      setNewSongCover('');
      setNewSongAudio('');
      setShowAddSongForm(false);
    } catch (err: any) {
      showToast(err.message || 'Failed to add song');
    }
  };

  const handleDeleteSong = async (songId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this song from the system?')) {
      return;
    }
    try {
      const updatedLibrary = await api.deleteSongFromLibrary(songId);
      setLibrary(updatedLibrary);
      const state = await api.fetchState();
      setPlaylist(state);
      showToast('Song deleted from system');
    } catch (err: any) {
      showToast(err.message || 'Failed to delete song');
    }
  };



  // API wrappers with local fallbacks
  const executeAction = async (
    apiCall: () => Promise<PlaylistState>,
    fallbackAction: (prevState: PlaylistState) => PlaylistState,
    successMsg?: string
  ) => {
    try {
      const state = await apiCall();
      setPlaylist(state);
      if (successMsg) showToast(successMsg);
    } catch (err) {
      console.warn('API call failed, running local fallback logic', err);
      setPlaylist(prev => fallbackAction(prev));
      if (successMsg) showToast(successMsg + ' (Local)');
    }
  };

  const onPlayPause = async () => {
    if (!playlist.currentSong && playlist.queue.length > 0) {
      // If no song selected, select first
      await onSelectSong(playlist.queue[0].id, 0);
      return;
    }
    if (!playlist.currentSong) return;

    const playState = !playlist.isPlaying;
    const call = playState ? api.playSong : api.pauseSong;
    executeAction(
      call,
      (prev) => ({ ...prev, isPlaying: playState }),
      playState ? 'Playing' : 'Paused'
    );
  };

  const onNext = async () => {
    executeAction(
      api.skipNext,
      (prev) => {
        if (prev.queue.length === 0) return prev;
        
        let nextIndex = prev.currentIndex;
        let playing = prev.isPlaying;

        if (prev.currentIndex < prev.queue.length - 1) {
          nextIndex = prev.currentIndex + 1;
        } else {
          if (prev.repeatMode === 'ALL') {
            nextIndex = 0;
          } else {
            playing = false; // end of list
          }
        }
        
        return {
          ...prev,
          currentIndex: nextIndex,
          currentSong: prev.queue[nextIndex],
          isPlaying: playing
        };
      },
      'Skipped forward'
    );
  };

  const onPrev = async () => {
    executeAction(
      api.skipPrev,
      (prev) => {
        if (prev.queue.length === 0) return prev;
        
        let prevIndex = prev.currentIndex;
        if (prev.currentIndex > 0) {
          prevIndex = prev.currentIndex - 1;
        } else {
          if (prev.repeatMode === 'ALL') {
            prevIndex = prev.queue.length - 1;
          } else {
            prevIndex = 0; // clamp to start
          }
        }
        
        return {
          ...prev,
          currentIndex: prevIndex,
          currentSong: prev.queue[prevIndex]
        };
      },
      'Skipped backward'
    );
  };

  const onSelectSong = async (songId: string, index: number) => {
    executeAction(
      () => api.selectSong(songId, index),
      (prev) => ({
        ...prev,
        currentIndex: index,
        currentSong: prev.queue[index],
        isPlaying: true
      })
    );
  };

  const onAddToQueue = async (song: Song) => {
    executeAction(
      () => api.addToEnd(song),
      (prev) => {
        const newQueue = [...prev.queue, song];
        const isFirst = prev.queue.length === 0;
        return {
          ...prev,
          queue: newQueue,
          currentSong: isFirst ? song : prev.currentSong,
          currentIndex: isFirst ? 0 : prev.currentIndex
        };
      },
      `Added "${song.title}" to queue`
    );
  };

  const onPlayNext = async (song: Song) => {
    executeAction(
      () => api.playNext(song),
      (prev) => {
        const newQueue = [...prev.queue];
        const isFirst = prev.queue.length === 0;
        const targetIndex = isFirst ? 0 : prev.currentIndex + 1;
        newQueue.splice(targetIndex, 0, song);
        
        return {
          ...prev,
          queue: newQueue,
          currentSong: isFirst ? song : prev.currentSong,
          currentIndex: isFirst ? 0 : (prev.currentIndex >= targetIndex ? prev.currentIndex + 1 : prev.currentIndex)
        };
      },
      `"${song.title}" will play next`
    );
  };

  const onRemoveSong = async (e: React.MouseEvent, index: number) => {
    e.stopPropagation(); // prevent select trigger
    executeAction(
      () => api.removeAtIndex(index),
      (prev) => {
        const newQueue = [...prev.queue];
        newQueue.splice(index, 1);
        
        let newIndex = prev.currentIndex;
        let newCurrent = prev.currentSong;
        let playing = prev.isPlaying;

        if (newQueue.length === 0) {
          newIndex = -1;
          newCurrent = null;
          playing = false;
        } else if (prev.currentIndex === index) {
          // If we remove the active song, advance
          if (index < newQueue.length) {
            newIndex = index;
          } else {
            newIndex = newQueue.length - 1;
          }
          newCurrent = newQueue[newIndex];
        } else if (prev.currentIndex > index) {
          newIndex = prev.currentIndex - 1;
        }

        return {
          ...prev,
          queue: newQueue,
          currentIndex: newIndex,
          currentSong: newCurrent,
          isPlaying: playing
        };
      },
      'Removed track'
    );
  };

  const onClearQueue = async () => {
    executeAction(
      api.clearPlaylist,
      () => ({
        queue: [],
        currentSong: null,
        currentIndex: -1,
        repeatMode: 'NONE',
        isPlaying: false
      }),
      'Queue cleared'
    );
  };

  const onToggleRepeat = async () => {
    const modes: ('NONE' | 'ONE' | 'ALL')[] = ['NONE', 'ONE', 'ALL'];
    const nextModeIndex = (modes.indexOf(playlist.repeatMode) + 1) % modes.length;
    const nextMode = modes[nextModeIndex];

    executeAction(
      () => api.changeRepeatMode(nextMode),
      (prev) => ({ ...prev, repeatMode: nextMode }),
      `Repeat Mode: ${nextMode}`
    );
  };

  // Drag and Drop Handlers
  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    // Required to make firefox drag work
    e.dataTransfer.setData('text/plain', index.toString());
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    // Determine hover position (upper or lower half of card)
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const relativeY = e.clientY - rect.top;
    const isUpperHalf = relativeY < rect.height / 2;

    setDragOverIndex(index);
    setDragOverPosition(isUpperHalf ? 'before' : 'after');
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
    setDragOverPosition(null);
  };

  const handleDrop = async (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex) {
      handleDragEnd();
      return;
    }

    // Determine final target index based on drop position relative to element
    let finalTargetIndex = targetIndex;
    if (dragOverPosition === 'after') {
      finalTargetIndex = targetIndex + 1;
    }
    
    // Adjust target index if source element was before the target
    if (draggedIndex < finalTargetIndex) {
      finalTargetIndex--;
    }

    if (draggedIndex === finalTargetIndex) {
      handleDragEnd();
      return;
    }

    const source = draggedIndex;
    const dest = finalTargetIndex;

    executeAction(
      () => api.reorderPlaylist(source, dest),
      (prev) => {
        const newQueue = [...prev.queue];
        const [movedItem] = newQueue.splice(source, 1);
        newQueue.splice(dest, 0, movedItem);

        // Track the current song pointer
        let newIndex = prev.currentIndex;
        if (prev.currentIndex === source) {
          newIndex = dest;
        } else {
          // Adjust indices for elements shifted by insertion/removal
          if (source < prev.currentIndex && dest >= prev.currentIndex) {
            newIndex--;
          } else if (source > prev.currentIndex && dest <= prev.currentIndex) {
            newIndex++;
          }
        }

        return {
          ...prev,
          queue: newQueue,
          currentIndex: newIndex
        };
      },
      'Queue reordered'
    );

    handleDragEnd();
  };

  // Utilities
  const formatTime = (time: number) => {
    if (isNaN(time)) return '0:00';
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    setCurrentTime(time);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
  };

  if (!user) {
    return (
      <div className="auth-bg">
        <div className="auth-bg-circle3" />
        {toast && <div className="toast">{toast}</div>}
        <div className="auth-card">
          <div className="auth-header">
            <div className="auth-logo">
              <div className="auth-eq">
                <div className="auth-eq-bar" style={{ animationDelay: '0.1s' }} />
                <div className="auth-eq-bar" style={{ animationDelay: '0.3s' }} />
                <div className="auth-eq-bar" style={{ animationDelay: '0.5s' }} />
              </div>
              BEAT<span>LINK</span>
              <div className="auth-eq">
                <div className="auth-eq-bar" style={{ animationDelay: '0.2s' }} />
                <div className="auth-eq-bar" style={{ animationDelay: '0.4s' }} />
                <div className="auth-eq-bar" style={{ animationDelay: '0.6s' }} />
              </div>
            </div>
          </div>

          {/* Sliding Mode Toggle */}
          <div className="auth-toggle-container">
            <div className={`auth-toggle-slider ${authMode === 'register' ? 'register-active' : ''}`} />
            <button 
              type="button" 
              className={`auth-toggle-btn ${authMode === 'login' ? 'active' : ''}`}
              onClick={() => { setAuthMode('login'); setAuthError(null); }}
            >
              Sign In
            </button>
            <button 
              type="button" 
              className={`auth-toggle-btn ${authMode === 'register' ? 'active' : ''}`}
              onClick={() => { setAuthMode('register'); setAuthError(null); }}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={authMode === 'login' ? handleLogin : handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="auth-form-group">
              <label className="auth-label">Username</label>
              <input 
                type="text" 
                className="auth-input"
                placeholder="Enter username" 
                value={authUsername}
                onChange={(e) => setAuthUsername(e.target.value)}
                required
              />
            </div>

            <div className="auth-form-group">
              <label className="auth-label">Password</label>
              <input 
                type="password" 
                className="auth-input"
                placeholder="Enter password" 
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                required
              />
            </div>

            {authMode === 'register' && (
              <div 
                className="auth-checkbox-container"
                onClick={() => setAuthRole(authRole === 'ADMIN' ? 'USER' : 'ADMIN')}
              >
                <input 
                  type="checkbox" 
                  className="auth-checkbox"
                  checked={authRole === 'ADMIN'}
                  onChange={() => {}} // Controlled via container click
                />
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Register as Administrator
                </span>
              </div>
            )}

            {authError && (
              <div className="auth-error-box">
                {authError}
              </div>
            )}

            <button type="submit" className="auth-submit-btn">
              {authMode === 'login' ? 'Proceed' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      {error && (
        <div style={{
          backgroundColor: '#b91c1c',
          color: 'white',
          padding: '8px 16px',
          fontSize: '0.85rem',
          textAlign: 'center',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          zIndex: 999
        }}>
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}

      <div className="main-content">
        {/* Sidebar / Track Library */}
        <aside className="sidebar">
          <div className="user-profile-bar" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(255,255,255,0.02)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'white' }}>{user?.username}</span>
              <span style={{ fontSize: '0.7rem', fontWeight: 600, color: user?.role === 'ADMIN' ? 'var(--primary)' : 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{user?.role}</span>
            </div>
            <button 
              onClick={handleLogout} 
              style={{ background: 'transparent', border: '1px solid rgba(239, 68, 68, 0.4)', color: '#ef4444', fontSize: '0.75rem', padding: '4px 10px', borderRadius: '4px', cursor: 'pointer', transition: 'var(--transition-smooth)' }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              Logout
            </button>
          </div>

          <div className="sidebar-header-tabs">
            <button 
              className={`sidebar-tab-btn ${activeTab === 'library' ? 'active' : ''}`}
              onClick={() => setActiveTab('library')}
            >
              Library
            </button>
            <button 
              className={`sidebar-tab-btn ${activeTab === 'history' ? 'active' : ''}`}
              onClick={() => setActiveTab('history')}
            >
              History
            </button>
          </div>
          
          {user?.role === 'ADMIN' && (
            <div className="admin-actions-bar" style={{ padding: '10px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--primary)' }}>Admin Controls</span>
              <button 
                className="clear-queue-btn" 
                style={{ fontSize: '0.75rem', padding: '4px 10px' }} 
                onClick={() => setShowAddSongForm(!showAddSongForm)}
              >
                {showAddSongForm ? 'Hide Form' : 'Add New Song'}
              </button>
            </div>
          )}

          {showAddSongForm && user?.role === 'ADMIN' && (
            <form onSubmit={handleAddSong} style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '8px', background: 'rgba(255,255,255,0.01)' }}>
              <input 
                type="text" 
                placeholder="Song Title *" 
                value={newSongTitle} 
                onChange={(e) => setNewSongTitle(e.target.value)} 
                required 
                style={{ padding: '6px 10px', background: 'rgba(0,0,0,0.3)', border: '1px solid var(--border-color)', color: 'white', borderRadius: '4px', fontSize: '0.85rem' }} 
              />
              <input 
                type="text" 
                placeholder="Artist *" 
                value={newSongArtist} 
                onChange={(e) => setNewSongArtist(e.target.value)} 
                required 
                style={{ padding: '6px 10px', background: 'rgba(0,0,0,0.3)', border: '1px solid var(--border-color)', color: 'white', borderRadius: '4px', fontSize: '0.85rem' }} 
              />
              <input 
                type="text" 
                placeholder="Album" 
                value={newSongAlbum} 
                onChange={(e) => setNewSongAlbum(e.target.value)} 
                style={{ padding: '6px 10px', background: 'rgba(0,0,0,0.3)', border: '1px solid var(--border-color)', color: 'white', borderRadius: '4px', fontSize: '0.85rem' }} 
              />
              <input 
                type="number" 
                placeholder="Duration (seconds)" 
                value={newSongDuration} 
                onChange={(e) => setNewSongDuration(Number(e.target.value))} 
                style={{ padding: '6px 10px', background: 'rgba(0,0,0,0.3)', border: '1px solid var(--border-color)', color: 'white', borderRadius: '4px', fontSize: '0.85rem' }} 
              />
              <input 
                type="text" 
                placeholder="Cover Art Image URL" 
                value={newSongCover} 
                onChange={(e) => setNewSongCover(e.target.value)} 
                style={{ padding: '6px 10px', background: 'rgba(0,0,0,0.3)', border: '1px solid var(--border-color)', color: 'white', borderRadius: '4px', fontSize: '0.85rem' }} 
              />
              <input 
                type="text" 
                placeholder="Audio MP3 URL *" 
                value={newSongAudio} 
                onChange={(e) => setNewSongAudio(e.target.value)} 
                required 
                style={{ padding: '6px 10px', background: 'rgba(0,0,0,0.3)', border: '1px solid var(--border-color)', color: 'white', borderRadius: '4px', fontSize: '0.85rem' }} 
              />
              <button 
                type="submit" 
                className="clear-queue-btn" 
                style={{ background: 'var(--primary)', color: 'black', border: 'none', fontWeight: 'bold', cursor: 'pointer', padding: '8px' }}
              >
                Submit Song
              </button>
            </form>
          )}
          
          {activeTab === 'library' ? (
            <div className="library-list">
              {library.map((song) => (
                <div key={song.id} className="library-card">
                  <div className="card-img-container">
                    <img src={song.coverUrl} alt={song.title} />
                  </div>
                  <div className="library-card-info">
                    <div className="library-card-title">{song.title}</div>
                    <div className="library-card-artist">{song.artist}</div>
                  </div>
                  <div className="library-card-actions">
                    {user?.role === 'ADMIN' && (
                      <button 
                        className="action-btn" 
                        onClick={(e) => handleDeleteSong(song.id, e)}
                        title="Delete Song from Library"
                        style={{ color: '#ef4444' }}
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                    <button 
                      className="action-btn tooltip-trigger" 
                      onClick={() => onPlayNext(song)}
                      title="Play Next (O(1) Insertion)"
                    >
                      <Plus size={16} />
                    </button>
                    <button 
                      className="action-btn" 
                      onClick={() => onAddToQueue(song)}
                      title="Add to End of Queue"
                    >
                      <Play size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="library-list">
              {history.length === 0 ? (
                <div className="empty-queue" style={{ padding: '20px', gap: '8px', height: 'auto', margin: 'auto 0' }}>
                  <Music className="empty-queue-icon" style={{ width: '36px', height: '36px' }} />
                  <p style={{ fontSize: '0.85rem' }}>No recently played songs</p>
                </div>
              ) : (
                history.map((song, idx) => (
                  <div key={`${song.id}-hist-${idx}`} className="library-card">
                    <div className="card-img-container">
                      <img src={song.coverUrl} alt={song.title} />
                    </div>
                    <div className="library-card-info">
                      <div className="library-card-title">{song.title}</div>
                      <div className="library-card-artist">{song.artist}</div>
                    </div>
                    <div className="library-card-actions">
                      <button 
                        className="action-btn tooltip-trigger" 
                        onClick={() => onPlayNext(song)}
                        title="Play Next (O(1) Insertion)"
                      >
                        <Plus size={16} />
                      </button>
                      <button 
                        className="action-btn" 
                        onClick={() => onAddToQueue(song)}
                        title="Add to End of Queue"
                      >
                        <Play size={16} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </aside>

        {/* Playlist Queue Section */}
        <main className="playlist-area">
          <div className="playlist-header">
            <div className="playlist-header-title">
              <h2>Play Queue</h2>
              <p>{playlist.queue.length} tracks • {formatTime(playlist.queue.reduce((acc, song) => acc + song.duration, 0))} total time</p>
            </div>
            {playlist.queue.length > 0 && (
              <button className="clear-queue-btn" onClick={onClearQueue}>
                Clear Queue
              </button>
            )}
          </div>

          <div className="queue-list">
            {playlist.queue.length === 0 ? (
              <div className="empty-queue">
                <Music className="empty-queue-icon" />
                <h3>Your queue is empty</h3>
                <p>Add songs from the library on the left using the play button or '+' to get started!</p>
              </div>
            ) : (
              playlist.queue.map((song, index) => {
                const isActive = index === playlist.currentIndex;
                const isDragging = index === draggedIndex;
                const isDragOver = index === dragOverIndex;
                
                let dragClass = '';
                if (isDragging) dragClass = 'dragging';
                else if (isDragOver && dragOverPosition === 'before') dragClass = 'drag-over-before';
                else if (isDragOver && dragOverPosition === 'after') dragClass = 'drag-over-after';

                return (
                  <div 
                    key={`${song.id}-${index}`}
                    className={`queue-card ${isActive ? 'active' : ''} ${dragClass}`}
                    draggable
                    onDragStart={(e) => handleDragStart(e, index)}
                    onDragOver={(e) => handleDragOver(e, index)}
                    onDragEnd={handleDragEnd}
                    onDrop={(e) => handleDrop(e, index)}
                    onClick={() => onSelectSong(song.id, index)}
                  >
                    {/* Index or Equalizer */}
                    <div className="queue-index">{index + 1}</div>
                    <div className="queue-equalizer">
                      <div className="eq-bar" style={{ animationPlayState: playlist.isPlaying ? 'running' : 'paused' }}></div>
                      <div className="eq-bar" style={{ animationPlayState: playlist.isPlaying ? 'running' : 'paused' }}></div>
                      <div className="eq-bar" style={{ animationPlayState: playlist.isPlaying ? 'running' : 'paused' }}></div>
                    </div>

                    {/* Cover Image */}
                    <img className="queue-card-img" src={song.coverUrl} alt={song.title} />

                    {/* Track info */}
                    <div className="queue-card-title">{song.title}</div>
                    <div className="queue-card-artist">{song.artist}</div>

                    {/* Duration */}
                    <div className="queue-card-duration">{formatTime(song.duration)}</div>

                    {/* Delete button */}
                    <div className="queue-card-actions">
                      <button 
                        className="queue-remove-btn" 
                        onClick={(e) => onRemoveSong(e, index)}
                        title="Remove track"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </main>
      </div>

      {/* Audio Playback Controls Bar */}
      <footer className="player-bar">
        {/* Track Info */}
        <div className="player-track-info">
          {playlist.currentSong ? (
            <>
              <img 
                className={`player-cover-art ${playlist.isPlaying ? 'playing' : ''}`} 
                src={playlist.currentSong.coverUrl} 
                alt={playlist.currentSong.title} 
              />
              <div className="player-metadata">
                <div className="player-title">{playlist.currentSong.title}</div>
                <div className="player-artist">{playlist.currentSong.artist}</div>
              </div>
            </>
          ) : (
            <>
              <div className="player-cover-art" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.02)' }}>
                <Music size={24} style={{ color: 'var(--text-muted)' }} />
              </div>
              <div className="player-metadata">
                <div className="player-title">No Track Selected</div>
                <div className="player-artist">Choose a track to play</div>
              </div>
            </>
          )}
        </div>

        {/* Center Controls */}
        <div className="player-controls-container">
          <div className="control-buttons">
            {/* Repeat Mode Toggle */}
            <button 
              className={`player-btn ${playlist.repeatMode !== 'NONE' ? 'active' : ''}`} 
              onClick={onToggleRepeat}
              title={`Repeat: ${playlist.repeatMode}`}
            >
              <RotateCw size={18} />
              {playlist.repeatMode === 'ONE' && (
                <span style={{ fontSize: '0.65rem', fontWeight: 800, position: 'absolute', transform: 'translate(10px, -6px)' }}>1</span>
              )}
            </button>

            {/* Skip Back */}
            <button className="player-btn" onClick={onPrev} disabled={playlist.queue.length === 0} title="Previous Track">
              <SkipBack size={20} />
            </button>

            {/* Play/Pause */}
            <button 
              className={`player-btn player-btn-play ${playlist.isPlaying ? 'playing' : ''}`} 
              onClick={onPlayPause}
              disabled={playlist.queue.length === 0}
              title={playlist.isPlaying ? 'Pause' : 'Play'}
            >
              {playlist.isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" style={{ transform: 'translateX(1px)' }} />}
            </button>

            {/* Skip Forward */}
            <button className="player-btn" onClick={onNext} disabled={playlist.queue.length === 0} title="Next Track">
              <SkipForward size={20} />
            </button>

            {/* Delete Active */}
            <button 
              className="player-btn" 
              onClick={(e) => {
                if (playlist.currentIndex !== -1) onRemoveSong(e, playlist.currentIndex);
              }} 
              disabled={playlist.currentIndex === -1}
              title="Delete Current Track & Advance"
            >
              <Trash2 size={18} />
            </button>
          </div>

          {/* Seek Bar */}
          <div className="progress-container">
            <span className="time-stamp">{formatTime(currentTime)}</span>
            <div className="slider-wrapper">
              <input 
                type="range" 
                className="custom-slider"
                min={0}
                max={duration || 100}
                value={currentTime}
                onChange={handleSeek}
              />
            </div>
            <span className="time-stamp">{formatTime(duration)}</span>
          </div>
        </div>

        {/* Right Volume Controls */}
        <div className="player-right-controls">
          <div className="volume-container">
            <button 
              className="player-btn" 
              onClick={() => setIsMuted(!isMuted)}
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <input 
              type="range" 
              className="custom-slider volume-slider"
              min={0}
              max={1}
              step={0.01}
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                setVolume(parseFloat(e.target.value));
                setIsMuted(false);
              }}
            />
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
