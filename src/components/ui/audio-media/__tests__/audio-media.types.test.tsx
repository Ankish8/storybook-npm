import { describe, expectTypeOf, it } from "vitest";
import type { AudioMediaPlayback, ExternalPlayback } from "..";

const base = {
  mode: "external" as const,
  state: { isPlaying: false, currentTime: 0, duration: 0 },
  onPlay: () => {},
  onPause: () => {},
};

describe("AudioMedia types", () => {
  it("discriminates on mode", () => {
    expectTypeOf<Extract<AudioMediaPlayback, { mode: "internal" }>>().toHaveProperty("src");
    expectTypeOf<ExternalPlayback>().toHaveProperty("state");
  });

  it("requires playbackRate and onPlaybackRateChange together", () => {
    const ok: ExternalPlayback[] = [
      base,
      { ...base, playbackRate: 1, onPlaybackRateChange: () => {} },
    ];
    void ok;
    // @ts-expect-error rate without handler
    const a: ExternalPlayback = { ...base, playbackRate: 1 };
    // @ts-expect-error handler without rate
    const b: ExternalPlayback = { ...base, onPlaybackRateChange: () => {} };
    void a;
    void b;
  });
});
