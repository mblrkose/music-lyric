'use client';

import React, { useState } from 'react';
import { useAudio } from '@/contexts/AudioContext';
import { 
  Play, Pause, SkipBack, SkipForward, Shuffle, 
  Repeat, Volume2, VolumeX
} from 'lucide-react';
import AudioVisualizer from './Visualizer';

const shortenText = (text: string, max: number = 30) => {
  if (text.length <= max) return text;
  return text.substring(0, max) + "...";
};

const Player = () => {
  const { 
    currentSong, isPlaying, togglePlay, nextSong, prevSong,
    currentTime, duration, seek, volume, setVolume,
    shuffle, setShuffle, repeat, setRepeat
  } = useAudio();

  const [isMuted, setIsMuted] = useState(false);
  const [prevVolume, setPrevVolume] = useState(volume);

  const handleToggleMute = () => {
    if (isMuted) {
      setVolume(prevVolume);
      setIsMuted(false);
    } else {
      setPrevVolume(volume);
      setVolume(0);
      setIsMuted(true);
    }
  };

  if (!currentSong) return (
    <div className="flex items-center justify-center text-gray-500 font-bold py-2">
      Ready to play
    </div>
  );

  return (
    <div className="flex items-center gap-6 w-full">
      {/* Play Controls */}
      <div className="flex items-center gap-4">
        <button onClick={prevSong} className="text-gray-400 hover:text-white transition-colors">
          <SkipBack size={24} fill="currentColor" />
        </button>
        <button 
          onClick={togglePlay}
          className="w-12 h-12 flex items-center justify-center bg-white rounded-full text-black hover:scale-110 transition-all shadow-xl"
        >
          {isPlaying ? <Pause size={24} fill="black" /> : <Play size={24} className="ml-1" fill="black" />}
        </button>
        <button onClick={nextSong} className="text-gray-400 hover:text-white transition-colors">
          <SkipForward size={24} fill="currentColor" />
        </button>
      </div>

      {/* Progress & Info */}
      <div className="flex-1 flex flex-col gap-1 min-w-0">
        <div className="flex justify-between items-end mb-1">
          <div className="min-w-0 flex-1">
            <h4 className="font-black text-sm truncate">{shortenText(currentSong.title, 30)}</h4>
            <p className="text-xs text-gray-400 truncate">{shortenText(currentSong.artist, 20)}</p>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setShuffle(!shuffle)}
              className={`transition-colors ${shuffle ? 'text-green-500' : 'text-gray-500 hover:text-white'}`}
            >
              <Shuffle size={14} />
            </button>
            <button 
              onClick={() => setRepeat(repeat === 'all' ? 'one' : repeat === 'one' ? 'none' : 'all')}
              className={`transition-colors ${repeat !== 'none' ? 'text-green-500' : 'text-gray-500 hover:text-white'}`}
            >
              <Repeat size={14} />
            </button>
          </div>
        </div>
        
        <div className="relative h-1.5 bg-white/10 rounded-full group cursor-pointer" 
             onClick={(e) => {
               const rect = e.currentTarget.getBoundingClientRect();
               const x = e.clientX - rect.left;
               seek((x / rect.width) * duration);
             }}>
          <div 
            className="absolute top-0 left-0 h-full bg-green-500 rounded-full"
            style={{ width: `${(currentTime / duration) * 100}%` }}
          />
        </div>
      </div>

      {/* Volume & Viz */}
      <div className="hidden lg:flex items-center gap-4">
        <AudioVisualizer />
        <div className="flex items-center gap-2 w-24">
          <button onClick={handleToggleMute} className="text-gray-500 hover:text-white">
            {isMuted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
          <div className="flex-1 h-1 bg-white/10 rounded-full cursor-pointer"
               onClick={(e) => {
                 const rect = e.currentTarget.getBoundingClientRect();
                 const x = e.clientX - rect.left;
                 setVolume(Math.max(0, Math.min(1, x / rect.width)));
                 setIsMuted(false);
               }}>
            <div 
              className="h-full bg-white rounded-full"
              style={{ width: `${volume * 100}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Player;
