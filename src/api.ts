import type { Song, PlaylistState } from './types';

const API_BASE = 'http://localhost:8082/api/playlist';

function getHeaders(contentType: string = 'application/json') {
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = {};
  if (contentType) {
    headers['Content-Type'] = contentType;
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function handleResponse(response: Response) {
  if (response.status === 401) {
    // Clear stale session
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    localStorage.removeItem('role');
    // Force reload to redirect to login screen
    window.location.reload();
    throw new Error('Unauthorized');
  }
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.message || 'API request failed');
  }
  return response.json();
}

export async function fetchState(): Promise<PlaylistState> {
  const response = await fetch(`${API_BASE}/state`, {
    headers: getHeaders('')
  });
  return handleResponse(response);
}

export async function fetchLibrary(): Promise<Song[]> {
  const response = await fetch(`${API_BASE}/library`);
  return handleResponse(response);
}

export async function fetchHistory(): Promise<Song[]> {
  const response = await fetch(`${API_BASE}/history`, {
    headers: getHeaders('')
  });
  return handleResponse(response);
}

export async function addToEnd(song: Song): Promise<PlaylistState> {
  const response = await fetch(`${API_BASE}/add`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(song),
  });
  return handleResponse(response);
}

export async function playNext(song: Song): Promise<PlaylistState> {
  const response = await fetch(`${API_BASE}/play-next`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(song),
  });
  return handleResponse(response);
}

export async function skipNext(): Promise<PlaylistState> {
  const response = await fetch(`${API_BASE}/next`, {
    method: 'POST',
    headers: getHeaders('')
  });
  return handleResponse(response);
}

export async function skipPrev(): Promise<PlaylistState> {
  const response = await fetch(`${API_BASE}/prev`, {
    method: 'POST',
    headers: getHeaders('')
  });
  return handleResponse(response);
}

export async function selectSong(songId: string, index: number): Promise<PlaylistState> {
  const response = await fetch(`${API_BASE}/select?songId=${songId}&index=${index}`, {
    method: 'POST',
    headers: getHeaders('')
  });
  return handleResponse(response);
}

export async function playSong(): Promise<PlaylistState> {
  const response = await fetch(`${API_BASE}/play`, {
    method: 'POST',
    headers: getHeaders('')
  });
  return handleResponse(response);
}

export async function pauseSong(): Promise<PlaylistState> {
  const response = await fetch(`${API_BASE}/pause`, {
    method: 'POST',
    headers: getHeaders('')
  });
  return handleResponse(response);
}

export async function changeRepeatMode(mode: 'NONE' | 'ONE' | 'ALL'): Promise<PlaylistState> {
  const response = await fetch(`${API_BASE}/repeat?mode=${mode}`, {
    method: 'POST',
    headers: getHeaders('')
  });
  return handleResponse(response);
}

export async function removeCurrent(): Promise<PlaylistState> {
  const response = await fetch(`${API_BASE}/current`, {
    method: 'DELETE',
    headers: getHeaders('')
  });
  return handleResponse(response);
}

export async function removeAtIndex(index: number): Promise<PlaylistState> {
  const response = await fetch(`${API_BASE}/remove/${index}`, {
    method: 'DELETE',
    headers: getHeaders('')
  });
  return handleResponse(response);
}

export async function reorderPlaylist(fromIndex: number, toIndex: number): Promise<PlaylistState> {
  const response = await fetch(`${API_BASE}/reorder`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ fromIndex, toIndex }),
  });
  return handleResponse(response);
}

export async function clearPlaylist(): Promise<PlaylistState> {
  const response = await fetch(`${API_BASE}/clear`, {
    method: 'POST',
    headers: getHeaders('')
  });
  return handleResponse(response);
}

// --- Authentication Endpoints ---

export async function register(username: string, password: string, role: 'USER' | 'ADMIN'): Promise<any> {
  const response = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, role }),
  });
  return handleResponse(response);
}

export async function login(username: string, password: string): Promise<any> {
  const response = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return handleResponse(response);
}

// --- Library Management (Admin only) ---

export async function addSongToLibrary(song: Omit<Song, 'id'>): Promise<Song[]> {
  const response = await fetch(`${API_BASE}/songs`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(song),
  });
  return handleResponse(response);
}

export async function deleteSongFromLibrary(songId: string): Promise<Song[]> {
  const response = await fetch(`${API_BASE}/songs/${songId}`, {
    method: 'DELETE',
    headers: getHeaders(''),
  });
  return handleResponse(response);
}
