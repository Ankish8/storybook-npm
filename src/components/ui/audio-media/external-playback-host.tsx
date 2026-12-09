import * as React from "react";
import { AudioMediaControls } from "./audio-media-controls";
import type { PlaybackController } from "./controller";
import type { AudioMediaProps, ExternalPlayback } from "./types";
import { clamp01, readDuration } from "./utils";

type Props = Omit<AudioMediaProps, "playback"> & { playback: ExternalPlayback };

/** Pure display: no <audio>, no playback state. */
const ExternalPlaybackHost = React.forwardRef(
  ({ playback, download, ...rest }: Props, ref: React.Ref<HTMLDivElement>) => {
    const { state } = playback;
    const duration = readDuration(state.duration);
    const currentTime = Number.isFinite(state.currentTime) ? Math.max(0, state.currentTime) : 0;

    const controller: PlaybackController = {
      isPlaying: state.isPlaying,
      isLoading: Boolean(state.isLoading),
      currentTime,
      duration,
      progress: duration > 0 ? clamp01(currentTime / duration) : 0,
      onPlay: playback.onPlay,
      onPause: playback.onPause,
      onSeek: playback.onSeek,
      playbackRate: playback.playbackRate,
      onPlaybackRateChange: playback.onPlaybackRateChange,
    };

    const resolved =
      download && download.onDownload
        ? { onDownload: download.onDownload, isDownloading: download.isDownloading }
        : null;

    return <AudioMediaControls ref={ref} controller={controller} download={resolved} {...rest} />;
  }
);
ExternalPlaybackHost.displayName = "ExternalPlaybackHost";

export { ExternalPlaybackHost };
