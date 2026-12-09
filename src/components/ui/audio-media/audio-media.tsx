import * as React from "react";
import { ExternalPlaybackHost } from "./external-playback-host";
import { InternalPlaybackHost } from "./internal-playback-host";
import type { AudioMediaProps } from "./types";

const AudioMedia = React.forwardRef(
  ({ playback, ...props }: AudioMediaProps, ref: React.Ref<HTMLDivElement>) =>
    // `key` remounts on mode change so an <audio> never moves between owners.
    playback.mode === "internal" ? (
      <InternalPlaybackHost key="internal" ref={ref} playback={playback} {...props} />
    ) : (
      <ExternalPlaybackHost key="external" ref={ref} playback={playback} {...props} />
    )
);
AudioMedia.displayName = "AudioMedia";

export { AudioMedia };
