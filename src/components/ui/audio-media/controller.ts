/** Private contract between the two playback hosts and the shared controls. */
export interface PlaybackController {
  isPlaying: boolean;
  isLoading: boolean;
  /** Seconds. */
  currentTime: number;
  /** Seconds; 0 when unknown. */
  duration: number;
  /** 0..1 fill position; may differ from currentTime/duration while a seek is pending. */
  progress: number;
  onPlay: () => void;
  onPause: () => void;
  /** Absent → waveform is inert. */
  onSeek?: (fraction: number) => void;
  playbackRate?: number;
  onPlaybackRateChange?: (rate: number) => void;
}
