'use client';

import React, { useState, useMemo } from 'react';
import { useAudio } from '@/contexts/AudioContext';
import UploadZone from './UploadZone';
import { Play, Clock, Trash2, Search, Music } from 'lucide-react';
import { motion } from 'framer-motion';

const shortenText = (text: string, max: number = 30) => {
  if (text.length <= max) return text;
  return text.substring(0, max) + "...";
};

const normalizeTurkish = (text: string) => {
  return text
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c');
};

const SongList = () => {
  const { songs, playSong, currentSong, removeSong } = useAudio();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredSongs = useMemo(() => {
    if (!searchQuery.trim()) return songs;
    const query = normalizeTurkish(searchQuery);
    return songs.filter(song => 
      normalizeTurkish(song.title).includes(query) || 
      normalizeTurkish(song.artist).includes(query)
    );
  }, [songs, searchQuery]);

  return (
    <div className="flex flex-col gap-6 p-2">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-black">Library</h1>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
          <input 
            type="text" 
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-white/5 border border-white/10 rounded-full py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-green-500/50"
          />
        </div>
      </div>

      <UploadZone />

      <div className="flex flex-col gap-2">
        {filteredSongs.length > 0 ? (
          filteredSongs.map((song, index) => (
            <motion.div
              key={song.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              onClick={() => playSong(song)}
              className={`flex items-center gap-4 p-3 rounded-2xl cursor-pointer transition-all hover:bg-white/5 group ${
                currentSong?.id === song.id ? 'bg-white/10' : ''
              }`}
            >
              <div className="w-12 h-12 rounded-xl bg-white/5 flex-shrink-0 overflow-hidden relative">
                {song.coverArt ? (
                  <img src={song.coverArt} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-600">
                    <Music size={20} />
                  </div>
                )}
                <div className={`absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity ${currentSong?.id === song.id ? 'opacity-100' : ''}`}>
                  <Play size={20} fill="white" className="text-white" />
                </div>
              </div>

              <div className="flex-1 min-w-0">
                <h4 className={`font-bold truncate ${currentSong?.id === song.id ? 'text-green-500' : 'text-white'}`}>
                  {shortenText(song.title, 35)}
                </h4>
                <p className="text-sm text-gray-500 truncate">{shortenText(song.artist, 25)}</p>
              </div>

              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  removeSong(song.id);
                }}
                className="opacity-0 group-hover:opacity-100 p-2 hover:text-red-500 transition-all"
              >
                <Trash2 size={18} />
              </button>
            </motion.div>
          ))
        ) : songs.length > 0 && (
          <p className="text-center text-gray-500 py-10">No results found</p>
        )}
      </div>
    </div>
  );
};

export default SongList;
