'use client';

import React from 'react';
import { useAudio } from '@/contexts/AudioContext';
import { RefreshCcw, Music, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

const LyricsPanel = () => {
  const { lyrics, isLoadingLyrics, currentSong, refreshLyrics } = useAudio();

  if (!currentSong) return (
    <div className="h-full flex flex-col items-center justify-center text-gray-500 font-bold opacity-30 gap-3">
      <Music size={32} />
      <span className="text-sm uppercase tracking-wider font-black">Select a song to see lyrics</span>
    </div>
  );

  return (
    <div className="flex-1 flex flex-col overflow-hidden h-full">
      {/* Premium Glassmorphic Header */}
      <div className="p-6 pb-4 flex items-center justify-between border-b border-white/5 bg-white/[0.01] backdrop-blur-sm">
        <div className="flex flex-col">
          <h2 className="font-black text-xl tracking-tight text-white">Lyrics</h2>
          <p className="text-[10px] text-gray-400 font-medium truncate max-w-[200px] lg:max-w-xs">
            {currentSong.title} — {currentSong.artist}
          </p>
        </div>
        
        {/* Sleek refresh button */}
        <button 
          onClick={() => refreshLyrics()}
          disabled={isLoadingLyrics}
          className="p-2 hover:bg-white/5 active:scale-95 rounded-xl transition-all text-gray-400 hover:text-white disabled:opacity-30 flex items-center justify-center border border-white/5 hover:border-white/10"
          title="Refresh Lyrics"
        >
          <RefreshCcw size={15} className={isLoadingLyrics ? 'animate-spin text-green-500' : ''} />
        </button>
      </div>

      {/* Aesthetic, smaller, non-sync scrollable lyrics block */}
      <div className="flex-1 overflow-y-auto p-6 scrollbar-hide">
        {isLoadingLyrics ? (
          <div className="flex flex-col gap-5">
            {[...Array(6)].map((_, i) => (
              <div 
                key={i} 
                className="h-4 bg-white/5 rounded-full animate-pulse-slow" 
                style={{ width: `${60 + Math.random() * 30}%`, animationDelay: `${i * 0.15}s` }} 
              />
            ))}
          </div>
        ) : lyrics ? (
          <div className="flex flex-col gap-4 pb-32 select-text">
            {lyrics.isSynced && lyrics.syncedLyrics ? (
              lyrics.syncedLyrics.map((line, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: Math.min(index * 0.02, 0.4) }}
                  className="text-sm lg:text-base font-medium text-white/70 hover:text-white leading-relaxed transition-colors cursor-text max-w-xl"
                >
                  {line.text}
                </motion.div>
              ))
            ) : (
              <div className="text-sm lg:text-base font-medium text-white/70 whitespace-pre-wrap leading-relaxed max-w-xl">
                {lyrics.plainLyrics}
              </div>
            )}
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-gray-500 text-center gap-3 py-20">
            <div className="p-3 bg-white/5 rounded-full border border-white/5">
              <AlertCircle size={20} className="text-gray-400" />
            </div>
            <div>
              <p className="text-base font-bold text-white/50">No lyrics found</p>
              <p className="text-xs text-gray-500 mt-1 max-w-[200px]">Try refreshing or check song metadata tags.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LyricsPanel;
