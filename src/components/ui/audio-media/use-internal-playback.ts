import * as React from "react";
import type { PlaybackController } from "./controller";
import type { InternalPlayback } from "./types";
import { clamp01, readDuration } from "./utils";

/** Owns the <audio> element's state. Spread `audioProps` onto the element. */
export const useInternalPlayback = (playback: InternalPlayback) => {
  const { src, mimeType, onPlayChange, onSeek, onPlaybackRateChange, onError } = playback;
  const audioRef = React.useRef<HTMLAudioElement>(null);
  const pendingSeek = React.useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const [currentTime, setCurrentTime] = React.useState(0);
  const [duration, setDuration] = React.useState(0);
  const [rate, setRate] = React.useState(1);
  // Requested position while the duration is still unknown.
  const [pending, setPending] = React.useState<number | null>(null);

  // New source → reload and reset (the element itself is re-keyed by the host).
  React.useEffect(() => {
    pendingSeek.current = null;
    setPending(null);
    setIsPlaying(false);
    setIsLoading(false);
    setCurrentTime(0);
    setDuration(0);
  }, [src, mimeType]);

  // defaultPlaybackRate survives a reload; playbackRate alone resets on load().
  React.useEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.defaultPlaybackRate = audio.playbackRate = rate;
  }, [rate, src, mimeType]);

  // Browsers pause removed media, jsdom does not. Layout cleanup runs before the ref detaches.
  React.useLayoutEffect(() => () => audioRef.current?.pause(), []);

  const syncDuration = (audio: HTMLAudioElement) => {
    const d = readDuration(audio.duration);
    setDuration(d);
    if (d > 0 && pendingSeek.current !== null) {
      audio.currentTime = pendingSeek.current * d;
      setCurrentTime(audio.currentTime);
      pendingSeek.current = null;
      setPending(null);
    }
  };

  const audioProps = {
    ref: audioRef,
    // With a MIME type the <source type> child lets the browser skip unplayable formats.
    src: mimeType ? undefined : src,
    preload: "metadata" as const,
    "data-testid": "audio-media-source",
    onLoadedMetadata: (e: React.SyntheticEvent<HTMLAudioElement>) => syncDuration(e.currentTarget),
    onDurationChange: (e: React.SyntheticEvent<HTMLAudioElement>) => syncDuration(e.currentTarget),
    onTimeUpdate: (e: React.SyntheticEvent<HTMLAudioElement>) => setCurrentTime(e.currentTarget.currentTime),
    onWaiting: () => setIsLoading(true),
    onCanPlay: () => setIsLoading(false),
    onEnded: (e: React.SyntheticEvent<HTMLAudioElement>) => {
      e.currentTarget.currentTime = 0;
      setCurrentTime(0);
      setIsPlaying(false);
      onPlayChange?.(false);
    },
    onError: (e: React.SyntheticEvent<HTMLAudioElement>) => {
      setIsPlaying(false);
      setIsLoading(false);
      onError?.(e.currentTarget.error);
    },
  };

  const onPlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.defaultPlaybackRate = audio.playbackRate = rate;
    setIsPlaying(true);
    onPlayChange?.(true);
    void Promise.resolve(audio.play()).catch(() => {
      setIsPlaying(false);
      onPlayChange?.(false);
    });
  };

  const onPause = () => {
    audioRef.current?.pause();
    setIsPlaying(false);
    onPlayChange?.(false);
  };

  const seek = (fraction: number) => {
    const f = clamp01(fraction);
    const audio = audioRef.current;
    const d = audio ? readDuration(audio.duration) : 0;
    if (audio && d > 0) {
      audio.currentTime = f * d;
      setCurrentTime(audio.currentTime);
    } else {
      pendingSeek.current = f;
      setPending(f);
    }
    onSeek?.(f);
  };

  const changeRate = (next: number) => {
    setRate(next);
    onPlaybackRateChange?.(next);
  };

  const controller: PlaybackController = {
    isPlaying,
    isLoading,
    currentTime,
    duration,
    progress: pending ?? (duration > 0 ? clamp01(currentTime / duration) : 0),
    onPlay,
    onPause,
    onSeek: seek,
    playbackRate: rate,
    onPlaybackRateChange: changeRate,
  };

  return { audioProps, controller };
};
