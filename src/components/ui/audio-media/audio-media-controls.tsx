import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "../../../lib/utils";
import { AudioDownloadButton } from "./audio-download-button";
import { AudioSpeedControl } from "./audio-speed-control";
import { AudioWaveform } from "./audio-waveform";
import { DEFAULT_SPEED_OPTIONS, DEFAULT_WAVEFORM, SVG_HEIGHT } from "./constants";
import type { PlaybackController } from "./controller";
import type { AudioMediaTimeDisplay } from "./types";
import { formatTime } from "./utils";

export interface ResolvedDownload {
  onDownload: () => void | Promise<void>;
  isDownloading?: boolean;
}

export interface AudioMediaControlsProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  controller: PlaybackController;
  /** Rendered inside the root, e.g. the internal host's <audio>. */
  children?: React.ReactNode;
  durationFallback?: string;
  timeDisplay?: AudioMediaTimeDisplay;
  showSpeedControl?: boolean;
  speedOptions?: number[];
  speedMenuClassName?: string;
  waveform?: number[];
  barCount?: number;
  playedColor?: string;
  unplayedColor?: string;
  download?: ResolvedDownload | null;
}

const AudioMediaControls = React.forwardRef(
  (
    {
      controller,
      children,
      className,
      durationFallback,
      timeDisplay = "elapsed-total",
      showSpeedControl = true,
      speedOptions = DEFAULT_SPEED_OPTIONS,
      speedMenuClassName,
      waveform = DEFAULT_WAVEFORM,
      barCount = 55,
      playedColor = "#27ABB8",
      unplayedColor = "#C0C3CA",
      download,
      ...props
    }: AudioMediaControlsProps,
    ref: React.Ref<HTMLDivElement>
  ) => {
    const { isPlaying, isLoading, duration, progress } = controller;
    const [scrub, setScrub] = React.useState<number | null>(null);
    // While dragging the readout follows the pointer, not the playing position.
    const currentTime =
      scrub !== null && duration > 0 ? scrub * duration : controller.currentTime;

    const total =
      duration > 0 ? formatTime(duration) : durationFallback;
    const elapsed = formatTime(currentTime);
    const timeLabel =
      timeDisplay === "none"
        ? null
        : timeDisplay === "elapsed" || !total
          ? elapsed
          : `${elapsed} / ${total}`;

    const showSpeed =
      showSpeedControl &&
      controller.playbackRate !== undefined &&
      controller.onPlaybackRateChange !== undefined;

    return (
      <div
        ref={ref}
        className={cn("w-full", className)}
        style={{ padding: "10px 14px 0 14px" }}
        {...props}
      >
        {children}

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (isPlaying) controller.onPause();
              else controller.onPlay();
            }}
            disabled={isLoading}
            aria-label={isLoading ? "Loading" : isPlaying ? "Pause" : "Play"}
            aria-busy={isLoading || undefined}
            className="shrink-0 size-10 rounded-full bg-semantic-primary flex items-center justify-center hover:opacity-90 transition-opacity disabled:cursor-wait"
          >
            {isLoading ? (
              <Loader2 className="size-4 animate-spin text-white" aria-hidden="true" />
            ) : isPlaying ? (
              <svg width="12" height="14" viewBox="0 0 12 14" fill="none" aria-hidden="true">
                <rect x="0" y="0" width="4" height="14" rx="1.2" fill="white" />
                <rect x="8" y="0" width="4" height="14" rx="1.2" fill="white" />
              </svg>
            ) : (
              <svg width="14" height="16" viewBox="0 0 14 16" fill="none" style={{ marginLeft: 2 }} aria-hidden="true">
                <path
                  d="M1 1.87v12.26a1 1 0 001.5.86l10.5-6.13a1 1 0 000-1.72L2.5 1.01A1 1 0 001 1.87z"
                  fill="white"
                />
              </svg>
            )}
          </button>

          <div className="flex-1 min-w-0" style={{ height: SVG_HEIGHT }}>
            <AudioWaveform
              waveform={waveform}
              barCount={barCount}
              progress={progress}
              playedColor={playedColor}
              unplayedColor={unplayedColor}
              onSeek={controller.onSeek}
              scrub={scrub}
              onScrubChange={setScrub}
            />
          </div>

          {showSpeed && (
            <AudioSpeedControl
              rate={controller.playbackRate as number}
              options={speedOptions}
              menuClassName={speedMenuClassName}
              onChange={controller.onPlaybackRateChange as (r: number) => void}
            />
          )}
          {download && (
            <AudioDownloadButton
              onDownload={download.onDownload}
              isDownloading={download.isDownloading}
            />
          )}
        </div>

        {timeLabel && (
          // 52px = 40px play button + 12px gap, so the readout sits under the waveform.
          <p
            className="m-0 text-[11px] text-semantic-text-muted leading-none mt-1"
            style={{ paddingLeft: 52 }}
          >
            {timeLabel}
          </p>
        )}
      </div>
    );
  }
);
AudioMediaControls.displayName = "AudioMediaControls";

export { AudioMediaControls };
