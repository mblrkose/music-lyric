import { LyricsData, LyricLine } from '@/types';
import { callGeminiWithRotation } from './gemini';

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

/**
 * Safely extracts and parses a JSON object from a potentially messy model response.
 * Handles unescaped markdown, leading/trailing text, and unescaped newlines.
 */
export const safeJsonParse = (text: string): any => {
  try {
    let cleaned = text.trim();

    // 1. Try direct parsing first
    try {
      return JSON.parse(cleaned);
    } catch (e) {
      // Direct parsing failed, proceed to advanced extraction
    }

    // 2. Locate the first '{' and the last '}' to extract the core JSON object
    const startIdx = cleaned.indexOf('{');
    const endIdx = cleaned.lastIndexOf('}');

    if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
      console.warn("[JSON Parser] No valid JSON object boundaries found in raw response.");
      return { error: "not found" };
    }

    let jsonSubstring = cleaned.substring(startIdx, endIdx + 1);

    // 3. Try to parse the extracted substring
    try {
      return JSON.parse(jsonSubstring);
    } catch (e) {
      // Substring parse failed, try cleaning common JSON issues
    }

    // 4. Advanced Cleaning: Fix unescaped newlines inside JSON string properties
    // Unescaped newlines in multiline JSON strings often cause JSON.parse failures.
    jsonSubstring = jsonSubstring.replace(/"([^"\\]*(?:\\.[^"\\]*)*)"/g, (match, p1) => {
      // Replace raw newlines in string values with escaped '\n'
      const escapedVal = p1.replace(/\n/g, '\\n').replace(/\r/g, '\\r');
      return `"${escapedVal}"`;
    });

    // 5. Try parsing the deeply cleaned JSON
    try {
      return JSON.parse(jsonSubstring);
    } catch (parseError) {
      console.error("[JSON Parser] Failed to parse deeply cleaned JSON substring:", parseError);
      return { error: "not found" };
    }
  } catch (error) {
    console.error("[JSON Parser] safeJsonParse encountered an unexpected error:", error);
    return { error: "not found" };
  }
};

export const fetchLyricsFromGemini = async (artist: string, title: string, filename?: string): Promise<LyricsData | null> => {
  try {
    const prompt = `Perform a live web search using your search tool to find the ACTUAL, verified, and original lyrics of the song "${title}" by "${artist}".
${filename ? `The uploaded song's full raw filename is: "${filename}". Use this full name to help identify acoustic versions, live versions, covers, remixes, and the correct performing artists on the internet.` : ""}

CRITICAL:
1. Your response MUST contain fully-real, original lyrics found from the internet (e.g. Genius, Musixmatch, AZLyrics, etc.).
2. Do NOT under any circumstances generate AI-created, fictional, or hallucinated lyrics.
3. If you cannot find the actual, real lyrics of this song on the internet, you MUST return {"error": "lyrics not found"}.
4. Ensure your output is in valid JSON.

Please structure your response as a JSON object with this exact structure:
{
  "isSynced": boolean, // true if you can provide approximate synchronized LRC timestamps [mm:ss.xx] for each line based on the song, false if plain text
  "syncedLyrics": string, // if isSynced is true, return the full LRC string with timestamps (e.g. "[00:10.00]First line\\n[00:15.00]Second line"). Otherwise, null or empty.
  "plainLyrics": string // the complete plain text lyrics with line breaks (no timestamps)
}`;

    const systemInstruction = `You are a professional music archivist and lyrics database with active Google Search capabilities.
Your goal is to use your search functionality to find the exact, actual, and complete original lyrics for the requested song on the web.
If you find the real lyrics, provide them in the specified JSON format. If you cannot find the real lyrics on the internet, return {"error": "lyrics not found"}.
Ensure you ONLY output valid JSON.`;

    // Pass true as the fourth parameter to enable Google Search grounding
    const rawResponse = await callGeminiWithRotation(prompt, true, systemInstruction, true);
    const result = safeJsonParse(rawResponse);

    if (result.error || (!result.plainLyrics && !result.syncedLyrics)) {
      return null;
    }

    if (result.isSynced && result.syncedLyrics) {
      const parsedSynced = parseSyncedLyrics(result.syncedLyrics);
      if (parsedSynced && parsedSynced.length > 0) {
        return {
          syncedLyrics: parsedSynced,
          plainLyrics: result.plainLyrics || result.syncedLyrics.replace(/\[.*?\]/g, ''),
          isSynced: true,
        };
      }
    }

    if (result.plainLyrics) {
      return {
        plainLyrics: result.plainLyrics,
        isSynced: false,
      };
    }

    return null;
  } catch (error) {
    console.error("Gemini lyrics generation failed:", error);
    return null;
  }
};

export const fetchLyrics = async (artist: string, title: string, filename?: string): Promise<LyricsData | null> => {
  try {
    // For searching, remove parentheses content (acoustic, live, remaster, etc.) 
    // to increase chance of finding a match in LRCLIB
    const cleanSearch = (text: string) => text.replace(/\(.*?\)/g, "").replace(/\[.*?\]/g, "").trim();

    const cleanArtist = cleanSearch(artist);
    const cleanTitle = cleanSearch(title);

    const isUnknownArtist = cleanArtist.toLowerCase().includes('unknown');
    const query = isUnknownArtist ? cleanTitle : `${cleanArtist} ${cleanTitle}`;

    // 1. Try exact match first if we have a real artist
    let data;
    if (!isUnknownArtist) {
      const params = new URLSearchParams({ artist: cleanArtist, track_name: cleanTitle });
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

    // 3. If LRCLIB doesn't have it, fall back to our rotating Gemini system with live Search Grounding!
    if (!data) {
      console.log(`[Lyrics] LRCLIB has no lyrics for "${cleanTitle}" by "${cleanArtist}". Calling rotating Gemini API fallback with Google Search Grounding and full filename...`);
      const geminiLyrics = await fetchLyricsFromGemini(cleanArtist, cleanTitle, filename);
      if (geminiLyrics) {
        return geminiLyrics;
      }
      return null;
    }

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
    // Even if fetch throws an error, try to fall back to Gemini as a final safety measure
    try {
      console.log(`[Lyrics] Fetch error occurred. Retrying with rotating Gemini API...`);
      return await fetchLyricsFromGemini(artist, title, filename);
    } catch (fallbackError) {
      console.error('Gemini fallback failed after lyrics fetch error:', fallbackError);
      return null;
    }
  }
};
