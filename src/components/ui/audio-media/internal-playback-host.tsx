import * as React from "react";
import { AudioMediaControls } from "./audio-media-controls";
import type { AudioMediaProps, InternalPlayback } from "./types";
import { useInternalPlayback } from "./use-internal-playback";
import { downloadAudioFile } from "./utils";

type Props = Omit<AudioMediaProps, "playback"> & { playback: InternalPlayback };

const InternalPlaybackHost = React.forwardRef(
  ({ playback, download, ...rest }: Props, ref: React.Ref<HTMLDivElement>) => {
    const { audioProps, controller } = useInternalPlayback(playback);
    const { src, mimeType } = playback;

    const resolved =
      download === false
        ? null
        : {
            onDownload:
              download?.onDownload ??
              (() => downloadAudioFile(src, download?.filename, mimeType)),
            isDownloading: download?.isDownloading,
          };

    return (
      <AudioMediaControls ref={ref} controller={controller} download={resolved} {...rest}>
        {/* keyed so a new src/mimeType reloads a fresh element */}
        <audio key={`${src}|${mimeType ?? ""}`} {...audioProps}>
          {mimeType && <source src={src} type={mimeType} />}
        </audio>
      </AudioMediaControls>
    );
  }
);
InternalPlaybackHost.displayName = "InternalPlaybackHost";

export { InternalPlaybackHost };
