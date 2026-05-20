'use client';

import React, { useCallback, useState } from 'react';
import { useAudio } from '@/contexts/AudioContext';
import { extractMetadata } from '@/utils/metadata';
import { v4 as uuidv4 } from 'uuid';
import { Upload, Music, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

const UploadZone = () => {
  const { addSongs } = useAudio();
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const processFiles = async (files: FileList | File[]) => {
    setIsProcessing(true);
    const audioFiles = Array.from(files).filter(file => 
      ['audio/mpeg', 'audio/wav', 'audio/flac', 'audio/mp4', 'audio/ogg', 'audio/x-m4a'].includes(file.type) ||
      file.name.match(/\.(mp3|wav|flac|m4a|ogg)$/i)
    );

    if (audioFiles.length === 0) {
      setIsProcessing(false);
      return;
    }

    const newSongs = await Promise.all(
      audioFiles.map(async (file) => {
        const metadata = await extractMetadata(file);
        return {
          id: uuidv4(),
          title: metadata.title,
          artist: metadata.artist,
          album: metadata.album,
          duration: metadata.duration,
          coverArt: metadata.coverArt,
          file,
          url: URL.createObjectURL(file),
          addedAt: Date.now(),
          isAnalyzed: true,
        };
      })
    );

    addSongs(newSongs);
    setIsProcessing(false);
  };

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    processFiles(e.dataTransfer.files);
  }, [addSongs]);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processFiles(e.target.files);
    }
  };

  return (
    <div 
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`relative group h-32 border-2 border-dashed rounded-3xl transition-all flex flex-col items-center justify-center gap-2 cursor-pointer overflow-hidden ${
        isDragging ? 'border-green-500 bg-green-500/5 scale-[1.02]' : 'border-white/10 hover:border-white/20 bg-white/5'
      }`}
    >
      <input 
        type="file" 
        multiple 
        accept="audio/*"
        onChange={onFileChange}
        className="absolute inset-0 opacity-0 cursor-pointer z-10"
      />
      
      {isProcessing ? (
        <div className="flex items-center gap-3">
          <Loader2 size={24} className="text-green-500 animate-spin" />
          <p className="font-bold text-sm">Analyzing tracks...</p>
        </div>
      ) : (
        <>
          <div className={`p-2 rounded-full transition-transform duration-300 ${isDragging ? 'bg-green-500 text-black scale-110' : 'bg-white/10 text-white'}`}>
            <Upload size={20} />
          </div>
          <div className="text-center">
            <h3 className="text-sm font-bold">Drop music here</h3>
            <p className="text-[10px] text-gray-500 uppercase tracking-widest font-black">AI will analyze titles</p>
          </div>
        </>
      )}
    </div>
  );
};

export default UploadZone;
