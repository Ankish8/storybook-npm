import * as React from "react";

export type AudioMediaTimeDisplay = "elapsed-total" | "elapsed" | "none";

export interface AudioMediaDownload {
  /** File name to save as. Internal mode falls back to the last URL segment. */
  filename?: string;
  /** Custom handler. A returned promise keeps the button busy until it settles. */
  onDownload?: () => void | Promise<void>;
  /** Force the busy state from outside. */
  isDownloading?: boolean;
}

/** The component owns the <audio> element. Callbacks are notifications. */
export interface InternalPlayback {
  mode: "internal";
  src: string;
  mimeType?: string;
  onPlayChange?: (playing: boolean) => void;
  /** Fraction in [0, 1]. */
  onSeek?: (fraction: number) => void;
  onPlaybackRateChange?: (rate: number) => void;
  onError?: (error: MediaError | null) => void;
}

export interface ExternalPlaybackState {
  isPlaying: boolean;
  /** Seconds. */
  currentTime: number;
  /** Seconds. Non-finite or <= 0 means unknown. */
  duration: number;
  isLoading?: boolean;
}

type ExternalRate =
  | {
      playbackRate: number;
      onPlaybackRateChange: (rate: number) => void;
    }
  | { playbackRate?: undefined; onPlaybackRateChange?: undefined };

/** The caller owns the element; the component only displays state. */
export type ExternalPlayback = {
  mode: "external";
  state: ExternalPlaybackState;
  onPlay: () => void;
  onPause: () => void;
  /** Fraction in [0, 1]. Omit to make the waveform inert. */
  onSeek?: (fraction: number) => void;
} & ExternalRate;

export type AudioMediaPlayback = InternalPlayback | ExternalPlayback;

export interface AudioMediaProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  playback: AudioMediaPlayback;
  /** Shown as the total while the duration is unknown. */
  durationFallback?: string;
  /** Defaults to "elapsed-total". */
  timeDisplay?: AudioMediaTimeDisplay;
  /** Defaults to true. */
  showSpeedControl?: boolean;
  speedOptions?: number[];
  /**
   * Classes for the speed menu, which renders in a portal. Use it to raise
   * the menu above a host layer, e.g. a drawer with a higher z-index.
   */
  speedMenuClassName?: string;
  waveform?: number[];
  /** Defaults to 55. */
  barCount?: number;
  /** Defaults to "#27ABB8". */
  playedColor?: string;
  /** Defaults to "#C0C3CA". */
  unplayedColor?: string;
  /** `false` hides the button. External mode needs `onDownload` to show it. */
  download?: false | AudioMediaDownload;
}
