import { LyricsData, LyricLine } from '@/types';

const LRCLIB_GET_URL = 'https://lrclib.net/api/get';
const LRCLIB_SEARCH_URL = 'https://lrclib.net/api/search';

const parseSyncedLyrics = (lrc: string): LyricLine[] => {
  return lrc
    .split('\n')
    .map((line: string) => {
      const match = line.match(/\[(\d+):(\d+\.?\d*)\](.*)/);
      if (match) {
        const minutes = parseInt(match[1]);
        const seconds = parseFloat(match[2]);
        const text = match[3].trim();
        return {
          time: minutes * 60 + seconds,
          text: text || " ", // Handle instrumental lines
        };
      }
      return null;
    })
    .filter((line): line is LyricLine => line !== null);
};

export const fetchLyrics = async (artist: string, title: string): Promise<LyricsData | null> => {
  try {
    const isUnknownArtist = artist.toLowerCase().includes('unknown');
    const query = isUnknownArtist ? title : `${artist} ${title}`;
    
    // 1. Try exact match first if we have a real artist
    let data;
    if (!isUnknownArtist) {
      const params = new URLSearchParams({ artist, track_name: title });
      const response = await fetch(`${LRCLIB_GET_URL}?${params.toString()}`);
      if (response.ok) {
        data = await response.json();
      }
    }

    // 2. Try search if exact match failed or was skipped
    if (!data) {
      const searchParams = new URLSearchParams({ q: query });
      const response = await fetch(`${LRCLIB_SEARCH_URL}?${searchParams.toString()}`);
      if (response.ok) {
        const results = await response.json();
        if (results && results.length > 0) {
          data = results[0];
        }
      }
    }

    if (!data) return null;

    if (data.syncedLyrics) {
      const syncedLyrics = parseSyncedLyrics(data.syncedLyrics);
      return {
        syncedLyrics,
        plainLyrics: data.plainLyrics || data.syncedLyrics.replace(/\[.*?\]/g, ''),
        isSynced: true,
      };
    }

    if (data.plainLyrics) {
      return {
        plainLyrics: data.plainLyrics,
        isSynced: false,
      };
    }

    return null;
  } catch (error) {
    console.error('Lyrics fetch failed:', error);
    return null;
  }
};
