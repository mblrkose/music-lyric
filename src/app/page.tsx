'use client';

import React from 'react';
import Player from '@/components/player/Player';
import LyricsPanel from '@/components/layout/LyricsPanel';
import SongList from '@/components/library/SongList';
import { useAudio } from '@/contexts/AudioContext';
import { Toaster } from 'react-hot-toast';
import { motion } from 'framer-motion';

export default function Home() {
  const { currentSong } = useAudio();

  return (
    <main className="min-h-screen w-full bg-[#d1d5db] p-6 lg:p-12 overflow-x-hidden selection:bg-green-500/30">
      <Toaster position="bottom-right" />
      
      <div className="max-w-7xl mx-auto flex flex-col gap-8 h-[calc(100vh-160px)]">
        
        {/* Main Content Area */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch overflow-hidden">
          
          {/* Left Section: Library (7 columns) */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-7 widget flex flex-col overflow-hidden"
          >
            <div className="flex-1 overflow-y-auto scrollbar-hide">
              <SongList />
            </div>
          </motion.div>

          {/* Right Section: Lyrics (5 columns) */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-5 widget flex flex-col overflow-hidden"
          >
            <LyricsPanel />
          </motion.div>
        </div>

        {/* Floating Player Bar */}
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 w-full max-w-4xl px-6">
          <div className="widget !p-4 bg-black/80 backdrop-blur-2xl border border-white/10 !rounded-full shadow-2xl flex items-center gap-6">
            {/* Minimal Now Playing Info in the bar */}
            <div className="hidden md:flex items-center gap-3">
              <div className="w-12 h-12 bg-white/5 rounded-2xl overflow-hidden flex-shrink-0 shadow-lg border border-white/10">
                {currentSong?.coverArt && <img src={currentSong.coverArt} alt="" className="w-full h-full object-cover" />}
              </div>
            </div>
            
            <div className="flex-1">
              <Player />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
