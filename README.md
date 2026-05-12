# Music Stream App

A modern, browser-based local music player built with Next.js and Tailwind CSS.

## Features

- Local File Support: Drag and drop MP3, WAV, FLAC, M4A, and OGG files.
- AI Metadata Parsing: Automatically cleans messy filenames using Groq AI.
- Synchronized Lyrics: Fetches lyrics from LRCLIB using cleaned metadata.
- Minimal Interface: A widget-based design for a clean listening experience.
- Privacy-Focused: No files are uploaded to a server; everything runs locally in the browser.

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables:
   Create a .env.local file in the root directory and add your Groq API key:
   ```env
   NEXT_PUBLIC_GROQ_API_KEY=your_api_key_here
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```

4. Open http://localhost:3000 in your browser.

## Technologies Used

- Next.js (App Router)
- Tailwind CSS
- Framer Motion
- Lucide React
- Music-Metadata
- Groq AI API
- LRCLIB API
