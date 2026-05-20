import * as mm from 'music-metadata-browser';
import { MetadataResult } from '@/types';

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_API_KEY = process.env.NEXT_PUBLIC_GROQ_API_KEY;

const NOISE_WORDS = [
  'official', 'video', 'lyrics', 'hd', 'audio', 'feat', 'ft.', '1080p', '720p', 
  'music video', 'high quality', 'hq', 'remix', 'edit', 'prod', 'produced by'
];

export const cleanText = (text: string): string => {
  if (!text) return "";
  return text
    .replace(/\.(mp3|wav|flac|m4a|ogg)$/i, "")
    .replace(/\[.*?\]/g, "")
    .replace(/\(.*?\)/g, "")
    .replace(/\|\s*.*$/g, "") // Remove everything after |
    .replace(/\s+/g, " ")
    .trim();
};

const looksMessy = (text: string): boolean => {
  if (!text) return true;
  const lower = text.toLowerCase();
  return NOISE_WORDS.some(word => lower.includes(word)) || 
         text.includes('_') || 
         text.includes('-') && (text.match(/-/g) || []).length > 1;
};

export const parseFilenameWithAI = async (text: string): Promise<{ artist: string; title: string }> => {
  if (!GROQ_API_KEY) {
    console.warn("Groq API key missing. Returning raw text.");
    const cleaned = cleanText(text);
    return { artist: "Unknown Artist", title: cleaned };
  }

  const cleaned = cleanText(text);

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          {
            role: "system",
            content: `You are a professional music metadata analyzer. 
            Your goal is to extract the ORIGINAL artist and track title for lyrics matching.
            
            Rules:
            1. If the song is a cover (e.g., 'Yağmur (Bertuğ Cemil Akustik Cover) Tolgahan Baş'), identify the ORIGINAL artist (Bertuğ Cemil) and title (Yağmur).
            2. Remove all noise (Official Video, HD, Live, etc.).
            3. If multiple artists are mentioned, identify the primary one.
            4. Return ONLY valid JSON.
            
            Format: {"artist": "", "title": ""}`
          },
          {
            role: "user",
            content: cleaned
          }
        ],
        response_format: { type: "json_object" }
      })
    });

    const data = await response.json();
    const result = JSON.parse(data.choices[0].message.content);
    return {
      artist: result.artist || "Unknown Artist",
      title: result.title || cleaned
    };
  } catch (error) {
    console.error("AI parsing failed:", error);
    return { artist: "Unknown Artist", title: cleaned };
  }
};

export const extractMetadata = async (file: File): Promise<MetadataResult> => {
  try {
    const metadata = await mm.parseBlob(file);
    
    let title = metadata.common.title;
    let artist = metadata.common.artist;
    const album = metadata.common.album;
    const duration = metadata.format.duration;
    
    let coverArt: string | undefined;
    if (metadata.common.picture && metadata.common.picture.length > 0) {
      const picture = metadata.common.picture[0];
      const blob = new Blob([new Uint8Array(picture.data)], { type: picture.format });
      coverArt = URL.createObjectURL(blob);
    }

    // AI logic: If metadata is missing OR looks like a messy YouTube title
    if (!title || !artist || looksMessy(title) || looksMessy(artist)) {
      const sourceText = title && artist ? `${artist} - ${title}` : (title || file.name);
      const aiResult = await parseFilenameWithAI(sourceText);
      title = aiResult.title;
      artist = aiResult.artist;
    }

    return {
      title: title || cleanText(file.name),
      artist: artist || "Unknown Artist",
      album,
      duration,
      coverArt
    };
  } catch (error) {
    console.error("Metadata extraction failed:", error);
    const aiResult = await parseFilenameWithAI(file.name);
    return {
      title: aiResult.title,
      artist: aiResult.artist,
    };
  }
};
