export interface Song {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number; // in seconds
  coverUrl: string;
  audioUrl: string;
}

export interface PlaylistState {
  queue: Song[];
  currentSong: Song | null;
  currentIndex: number;
  repeatMode: 'NONE' | 'ONE' | 'ALL';
  isPlaying: boolean;
}

export interface UserSession {
  token: string;
  username: string;
  role: 'USER' | 'ADMIN';
}
