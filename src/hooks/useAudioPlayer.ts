import { useCallback, useEffect, useRef, useState } from "react";
import { buildAyahAudioUrl } from "@/services/api/alquranCloudClient";

export interface AudioPlayerState {
  activeGlobalAyah: number | null;
  isPlaying: boolean;
  isLoading: boolean;
  error: string | null;
  togglePlayAyah: (globalAyahNumber: number, audioEditionId: string) => void;
  stop: () => void;
}

export function useAudioPlayer(onEnded?: (globalAyahNumber: number) => void): AudioPlayerState {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeAyahRef = useRef<number | null>(null);
  const onEndedRef = useRef(onEnded);

  const [activeGlobalAyah, setActiveGlobalAyah] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    onEndedRef.current = onEnded;
  }, [onEnded]);

  const stop = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
    }
    activeAyahRef.current = null;
    setActiveGlobalAyah(null);
    setIsPlaying(false);
    setIsLoading(false);
    setError(null);
  }, []);

  useEffect(() => {
    return () => {
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.removeAttribute("src");
      }
    };
  }, []);

  const togglePlayAyah = useCallback((globalAyahNumber: number, audioEditionId: string) => {
    if (typeof Audio === "undefined") {
      setError("Audio playback is not available in this environment.");
      return;
    }

    if (!audioRef.current) {
      const audio = new Audio();
      audio.preload = "none";
      audio.addEventListener("playing", () => {
        setIsLoading(false);
        setIsPlaying(true);
        setError(null);
      });
      audio.addEventListener("pause", () => {
        setIsPlaying(false);
        setIsLoading(false);
      });
      audio.addEventListener("ended", () => {
        const finishedAyah = activeAyahRef.current;
        setIsPlaying(false);
        setIsLoading(false);
        if (finishedAyah !== null) {
          onEndedRef.current?.(finishedAyah);
        }
      });
      audio.addEventListener("error", () => {
        if (!audio.getAttribute("src")) return;
        setIsLoading(false);
        setIsPlaying(false);
        setError("Unable to stream audio for this reciter or ayah.");
      });
      audioRef.current = audio;
    }

    const audio = audioRef.current;
    const targetSrc = buildAyahAudioUrl(audioEditionId, globalAyahNumber, 128);
    if (activeAyahRef.current === globalAyahNumber && !audio.paused && audio.src === targetSrc) {
      audio.pause();
      return;
    }

    if (activeAyahRef.current !== globalAyahNumber || audio.src !== targetSrc) {
      audio.src = targetSrc;
    }

    activeAyahRef.current = globalAyahNumber;
    setActiveGlobalAyah(globalAyahNumber);
    setIsLoading(true);
    setError(null);

    void audio.play().catch(() => {
      setIsLoading(false);
      setIsPlaying(false);
      setError("Audio playback failed or was interrupted.");
    });
  }, []);

  return {
    activeGlobalAyah,
    isPlaying,
    isLoading,
    error,
    togglePlayAyah,
    stop,
  };
}
