'use client';

import React, { useEffect, useRef } from 'react';
import { useAudio } from '@/contexts/AudioContext';

const AudioVisualizer = () => {
  const { isPlaying } = useAudio();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);

  useEffect(() => {
    if (!isPlaying) {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bars = 30;
    const barWidth = 3;
    const gap = 2;
    
    const heights = Array(bars).fill(0).map(() => Math.random() * 20 + 5);

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      heights.forEach((h, i) => {
        const x = i * (barWidth + gap);
        // Randomly jitter heights to simulate visualization
        const targetH = Math.random() * 25 + 5;
        heights[i] = heights[i] * 0.8 + targetH * 0.2;
        
        ctx.fillStyle = '#1db954';
        ctx.fillRect(x, canvas.height - heights[i], barWidth, heights[i]);
      });

      animationRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isPlaying]);

  return (
    <canvas 
      ref={canvasRef} 
      width={150} 
      height={30} 
      className="opacity-80"
    />
  );
};

export default AudioVisualizer;
