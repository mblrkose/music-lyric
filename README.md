# Music Stream App

A browser-based local music player built with Next.js and Tailwind CSS. It runs entirely in the browser — no files are uploaded anywhere.

## What it does

- Accepts MP3, WAV, FLAC, M4A, and OGG files via drag and drop
- Parses and cleans messy filenames using the Groq API
- Fetches synchronized lyrics from LRCLIB based on the cleaned metadata
- Displays an audio visualizer and a lyrics panel
- Stores your library locally using IndexedDB

## Requirements

- Node.js 18 or later
- A Groq API key (required)
- Up to 3 Gemini API keys (used for key rotation to avoid rate limits)

## Setup

### 1. Clone the repository and install dependencies

```bash
npm install
```

### 2. Create the environment file

The project needs API keys to work. These are stored in a file called `.env.local` in the root of the project. This file is not included in the repository because it contains secret keys — you need to create it yourself.

Create a file named `.env.local` in the root directory (same level as `package.json`) with the following content:

```
NEXT_PUBLIC_GROQ_API_KEY=your_groq_key_here
NEXT_PUBLIC_GEMINI_KEY_1=your_gemini_key_here
NEXT_PUBLIC_GEMINI_KEY_2=your_second_gemini_key_here
NEXT_PUBLIC_GEMINI_KEY_3=your_third_gemini_key_here
```

You can use just one Gemini key if you want. The app rotates between up to 3 keys automatically to avoid hitting rate limits.

### 3. Get a Groq API key

1. Go to https://console.groq.com
2. Sign in or create a free account
3. Navigate to "API Keys" in the left sidebar
4. Click "Create API Key", give it a name, and copy the key
5. Paste it as the value for `NEXT_PUBLIC_GROQ_API_KEY` in your `.env.local`

### 4. Get Gemini API keys

1. Go to https://aistudio.google.com/app/apikey
2. Sign in with a Google account
3. Click "Create API key"
4. Copy the key and paste it as `NEXT_PUBLIC_GEMINI_KEY_1` in your `.env.local`
5. Repeat for `NEXT_PUBLIC_GEMINI_KEY_2` and `NEXT_PUBLIC_GEMINI_KEY_3` if you want rotation (optional but recommended)

Both Groq and Gemini offer free tiers that are sufficient for personal use.

### 5. Run the development server

```bash
npm run dev
```

Then open http://localhost:3000 in your browser.

## Tech stack

- Next.js 16 (App Router)
- React 19
- Tailwind CSS 4
- Framer Motion
- Lucide React
- music-metadata (for reading audio file tags)
- idb (IndexedDB wrapper for local storage)
- Groq API (llama model for metadata cleanup)
- Gemini API (with key rotation)
- LRCLIB API (free lyrics source, no key needed)

## Notes

- The `.env.local` file must never be committed to Git. It is already listed in `.gitignore`.
- If you only have one Gemini key, just fill in `NEXT_PUBLIC_GEMINI_KEY_1` and leave the others out.
- The app works offline for playback once files are loaded. API calls are only made when cleaning metadata or fetching lyrics.
