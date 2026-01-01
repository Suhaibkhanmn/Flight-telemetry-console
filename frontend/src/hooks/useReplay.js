import { useState, useEffect, useRef } from 'react';

export const useReplay = (telemetryData) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const timerRef = useRef(null);

  const total = telemetryData?.length || 0;

  const play = () => {
    if (currentIndex < total - 1) {
      setIsPlaying(true);
    }
  };

  const pause = () => {
    setIsPlaying(false);
  };

  const seek = (index) => {
    const clampedIndex = Math.max(0, Math.min(index, total - 1));
    setCurrentIndex(clampedIndex);
    if (clampedIndex >= total - 1) {
      setIsPlaying(false);
    }
  };

  const reset = () => {
    setCurrentIndex(0);
    setIsPlaying(false);
  };

  useEffect(() => {
    if (isPlaying && currentIndex < total - 1) {
      timerRef.current = setInterval(() => {
        setCurrentIndex(prev => {
          const next = prev + 1;
          if (next >= total - 1) {
            setIsPlaying(false);
            return total - 1;
          }
          return next;
        });
      }, 1000 / speed);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isPlaying, currentIndex, total, speed]);

  return {
    current: telemetryData?.[currentIndex] || null,
    currentIndex,
    total,
    isPlaying,
    speed,
    play,
    pause,
    seek,
    reset,
    setSpeed,
  };
};
