export interface Song {
  id: string;
  title: string;
  artist: string;
  album?: string;
  duration?: number;
  coverArt?: string;
  file: File;
  url: string;
  addedAt: number;
  isAnalyzed: boolean;
}

export interface LyricLine {
  time: number;
  text: string;
}

export interface LyricsData {
  plainLyrics?: string;
  syncedLyrics?: LyricLine[];
  isSynced: boolean;
}

export interface MetadataResult {
  title: string;
  artist: string;
  album?: string;
  coverArt?: string;
  duration?: number;
}
