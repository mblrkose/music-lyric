'use client';

import React, { useEffect, useRef } from 'react';
import { useAudio } from '@/contexts/AudioContext';
import { motion } from 'framer-motion';

const LyricsPanel = () => {
  const { lyrics, currentTime, isLoadingLyrics, currentSong } = useAudio();
  const activeLineRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Removed auto-scroll useEffect as requested

  if (!currentSong) return (
    <div className="h-full flex items-center justify-center text-gray-500 font-bold">
      Select a song to see lyrics
    </div>
  );

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="p-6 pb-2 flex items-center justify-between">
        <h2 className="font-black text-2xl">Lyrics</h2>
      </div>

      <div 
        ref={containerRef}
        className="flex-1 overflow-y-auto p-6 scrollbar-hide"
      >
        {isLoadingLyrics ? (
          <div className="flex flex-col gap-6">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-8 bg-white/5 rounded-xl animate-pulse-slow w-[80%]" style={{ animationDelay: `${i * 0.1}s` }} />
            ))}
          </div>
        ) : lyrics ? (
          <div className="flex flex-col gap-8 pb-32">
            {lyrics.isSynced && lyrics.syncedLyrics ? (
              lyrics.syncedLyrics.map((line, index) => {
                const isActive = 
                  currentTime >= line.time && 
                  (index === lyrics.syncedLyrics!.length - 1 || currentTime < lyrics.syncedLyrics![index + 1].time);
                
                return (
                  <motion.div
                    key={index}
                    ref={isActive ? activeLineRef : null}
                    initial={{ opacity: 0 }}
                    animate={{ 
                      opacity: isActive ? 1 : 0.2,
                      scale: isActive ? 1.05 : 1,
                    }}
                    transition={{ duration: 0.3 }}
                    className={`text-3xl lg:text-4xl font-black transition-all cursor-default ${
                      isActive ? 'text-green-500' : 'text-white'
                    }`}
                  >
                    {line.text}
                  </motion.div>
                );
              })
            ) : (
              <div className="text-2xl font-black text-gray-400 whitespace-pre-wrap leading-tight">
                {lyrics.plainLyrics}
              </div>
            )}
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-gray-500 text-center">
            <p className="text-xl font-bold">No lyrics found.</p>
            <p className="text-sm opacity-60">Try a different song or check metadata.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default LyricsPanel;
