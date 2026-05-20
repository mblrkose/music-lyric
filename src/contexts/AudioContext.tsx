'use client';

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Song, LyricsData } from '@/types';
import { fetchLyrics } from '@/utils/lyrics';
import { toast } from 'react-hot-toast';

interface AudioContextType {
  songs: Song[];
  currentSong: Song | null;
  isPlaying: boolean;
  volume: number;
  currentTime: number;
  duration: number;
  lyrics: LyricsData | null;
  isLoadingLyrics: boolean;
  queue: Song[];
  recentlyPlayed: Song[];
  playSong: (song: Song) => void;
  togglePlay: () => void;
  nextSong: () => void;
  prevSong: () => void;
  seek: (time: number) => void;
  setVolume: (volume: number) => void;
  addSongs: (newSongs: Song[]) => void;
  removeSong: (id: string) => void;
  shuffle: boolean;
  setShuffle: (shuffle: boolean) => void;
  repeat: 'none' | 'one' | 'all';
  setRepeat: (repeat: 'none' | 'one' | 'all') => void;
  refreshLyrics: () => Promise<void>;
}

const AudioContext = createContext<AudioContextType | undefined>(undefined);

export const AudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [songs, setSongs] = useState<Song[]>([]);
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.7);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [lyrics, setLyrics] = useState<LyricsData | null>(null);
  const [isLoadingLyrics, setIsLoadingLyrics] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<'none' | 'one' | 'all'>('none');
  const [queue, setQueue] = useState<Song[]>([]);
  const [recentlyPlayed, setRecentlyPlayed] = useState<Song[]>([]);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Initialize
  useEffect(() => {
    // Load recently played from localStorage (optional, but keep it for UX if you want, 
    // or remove it too if they want zero storage)
    const storedRecent = localStorage.getItem('recentlyPlayed');
    if (storedRecent) {
      try {
        // ... handled later
      } catch (e) {}
    }
  }, []);

  useEffect(() => {
    audioRef.current = new Audio();
    audioRef.current.volume = volume;

    const audio = audioRef.current;
    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleDurationChange = () => setDuration(audio.duration);
    const handleEnded = () => nextSong();

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('durationchange', handleDurationChange);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('durationchange', handleDurationChange);
      audio.removeEventListener('ended', handleEnded);
      audio.pause();
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  useEffect(() => {
    if (currentSong) {
      loadLyrics(currentSong);
      
      setRecentlyPlayed(prev => {
        const filtered = prev.filter(s => s.id !== currentSong.id);
        const updated = [currentSong, ...filtered].slice(0, 10);
        return updated;
      });
    } else {
      setLyrics(null);
    }
  }, [currentSong]);

  const loadLyrics = async (song: Song) => {
    setIsLoadingLyrics(true);
    const data = await fetchLyrics(song.artist, song.title, song.file.name);
    setLyrics(data);
    setIsLoadingLyrics(false);
  };

  const playSong = (song: Song) => {
    if (!audioRef.current) return;
    
    if (currentSong?.id === song.id) {
      togglePlay();
      return;
    }

    setCurrentSong(song);
    audioRef.current.src = song.url;
    audioRef.current.play().catch(console.error);
    setIsPlaying(true);
    
    if (!queue.find(s => s.id === song.id)) {
      setQueue(prev => [...prev, song]);
    }
  };

  const togglePlay = () => {
    if (!audioRef.current || !currentSong) return;

    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(console.error);
    }
    setIsPlaying(!isPlaying);
  };

  const nextSong = () => {
    if (songs.length === 0) return;
    
    let nextIndex = 0;
    if (currentSong) {
      const currentIndex = songs.findIndex(s => s.id === currentSong.id);
      if (shuffle) {
        nextIndex = Math.floor(Math.random() * songs.length);
      } else {
        nextIndex = (currentIndex + 1) % songs.length;
      }
    }
    
    if (repeat === 'none' && currentSong && songs.findIndex(s => s.id === currentSong.id) === songs.length - 1 && !shuffle) {
      setIsPlaying(false);
      return;
    }

    if (repeat === 'one' && currentSong) {
      playSong(currentSong);
    } else {
      playSong(songs[nextIndex]);
    }
  };

  const prevSong = () => {
    if (songs.length === 0 || !currentSong) return;
    
    const currentIndex = songs.findIndex(s => s.id === currentSong.id);
    let prevIndex = (currentIndex - 1 + songs.length) % songs.length;
    
    playSong(songs[prevIndex]);
  };

  const seek = (time: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const addSongs = async (newSongs: Song[]) => {
    const uniqueNewSongs = newSongs.filter(ns => !songs.some(ps => ps.title === ns.title && ps.artist === ns.artist));
    setSongs(prev => [...prev, ...uniqueNewSongs]);
    toast.success(`Added ${newSongs.length} songs`);
  };

  const removeSong = async (id: string) => {
    setSongs(prev => prev.filter(s => s.id !== id));
    if (currentSong?.id === id) {
      if (audioRef.current) audioRef.current.pause();
      setCurrentSong(null);
      setIsPlaying(false);
    }
  };

  const refreshLyrics = async () => {
    if (!currentSong) return;
    setIsLoadingLyrics(true);
    setLyrics(null);
    try {
      const data = await fetchLyrics(currentSong.artist, currentSong.title, currentSong.file.name);
      setLyrics(data);
    } catch (e) {
      console.error("Failed to refresh lyrics:", e);
    } finally {
      setIsLoadingLyrics(false);
    }
  };

  return (
    <AudioContext.Provider value={{
      songs, currentSong, isPlaying, volume, currentTime, duration, lyrics, isLoadingLyrics, queue, recentlyPlayed,
      playSong, togglePlay, nextSong, prevSong, seek, setVolume, addSongs, removeSong,
      shuffle, setShuffle, repeat, setRepeat, refreshLyrics
    }}>
      {children}
    </AudioContext.Provider>
  );
};

export const useAudio = () => {
  const context = useContext(AudioContext);
  if (context === undefined) {
    throw new Error('useAudio must be used within an AudioProvider');
  }
  return context;
};

