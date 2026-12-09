import * as React from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { AudioMedia } from "..";
import type { ExternalPlayback } from "..";

beforeEach(() => {
  window.HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined);
  window.HTMLMediaElement.prototype.pause = vi.fn();
});

const ext = (over: Partial<ExternalPlayback> = {}): ExternalPlayback => ({
  mode: "external",
  state: { isPlaying: false, currentTime: 30, duration: 60 },
  onPlay: vi.fn(),
  onPause: vi.fn(),
  ...over,
} as ExternalPlayback);

describe("AudioMedia external", () => {
  it("matches snapshot", () => {
    const { container } = render(<AudioMedia playback={ext({ onSeek: vi.fn() })} />);
    expect(container).toMatchSnapshot();
  });

  it("renders no <audio> and shows elapsed / total", () => {
    const { container } = render(<AudioMedia playback={ext()} />);
    expect(container.querySelector("audio")).toBeNull();
    expect(screen.getByText("0:30 / 1:00")).toBeTruthy();
  });

  it("uses durationFallback while duration unknown", () => {
    render(
      <AudioMedia
        durationFallback="2:00"
        playback={ext({ state: { isPlaying: false, currentTime: 0, duration: Infinity } })}
      />
    );
    expect(screen.getByText("0:00 / 2:00")).toBeTruthy();
  });

  it("timeDisplay none / elapsed", () => {
    const { rerender } = render(<AudioMedia timeDisplay="none" playback={ext()} />);
    expect(screen.queryByText(/0:30/)).toBeNull();
    rerender(<AudioMedia timeDisplay="elapsed" playback={ext()} />);
    expect(screen.getByText("0:30")).toBeTruthy();
  });

  it("calls onPlay / onPause", () => {
    const onPlay = vi.fn();
    const onPause = vi.fn();
    const { rerender } = render(<AudioMedia playback={ext({ onPlay, onPause })} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(onPlay).toHaveBeenCalled();
    rerender(
      <AudioMedia
        playback={ext({ onPlay, onPause, state: { isPlaying: true, currentTime: 1, duration: 60 } })}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(onPause).toHaveBeenCalled();
  });

  it("loading disables play and sets aria-busy", () => {
    render(
      <AudioMedia
        playback={ext({ state: { isPlaying: false, currentTime: 0, duration: 0, isLoading: true } })}
      />
    );
    const btn = screen.getByRole("button", { name: "Loading" }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(btn.getAttribute("aria-busy")).toBe("true");
  });

  it("waveform inert without onSeek", () => {
    render(<AudioMedia playback={ext()} />);
    const slider = screen.getByRole("slider");
    expect(slider.getAttribute("aria-disabled")).toBe("true");
    expect(slider.getAttribute("tabindex")).toBeNull();
  });

  it("keyboard seek reports a fraction", () => {
    const onSeek = vi.fn();
    render(<AudioMedia playback={ext({ onSeek })} />);
    fireEvent.keyDown(screen.getByRole("slider"), { key: "End" });
    expect(onSeek).toHaveBeenCalledWith(1);
  });

  it("speed pill only with both rate props", () => {
    const { rerender } = render(<AudioMedia playback={ext()} />);
    expect(screen.queryByText("1x")).toBeNull();
    rerender(<AudioMedia playback={ext({ playbackRate: 1, onPlaybackRateChange: vi.fn() })} />);
    expect(screen.getByText("1x")).toBeTruthy();
  });

  it("download only with onDownload; busy until promise settles", async () => {
    const { rerender } = render(<AudioMedia playback={ext()} download={{ filename: "a.mp3" }} />);
    expect(screen.queryByLabelText("Download audio")).toBeNull();
    let resolve!: () => void;
    const onDownload = () => new Promise<void>((r) => (resolve = r));
    rerender(<AudioMedia playback={ext()} download={{ onDownload }} />);
    const btn = screen.getByLabelText("Download audio") as HTMLButtonElement;
    fireEvent.click(btn);
    expect(await screen.findByLabelText("Download audio")).toHaveProperty("disabled", true);
    resolve();
    await vi.waitFor(() => expect((screen.getByLabelText("Download audio") as HTMLButtonElement).disabled).toBe(false));
  });

  it("forwards ref to root div and merges className", () => {
    const ref = React.createRef<HTMLDivElement>();
    render(<AudioMedia ref={ref} className="x" playback={ext()} />);
    expect(ref.current?.tagName).toBe("DIV");
    expect(ref.current?.className).toContain("x");
  });
});

describe("AudioMedia internal", () => {
  const internal = (over = {}) => ({ mode: "internal" as const, src: "a.mp3", ...over });

  it("renders one audio element and plays", () => {
    const onPlayChange = vi.fn();
    const { container } = render(<AudioMedia playback={internal({ onPlayChange })} />);
    expect(container.querySelectorAll("audio")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(window.HTMLMediaElement.prototype.play).toHaveBeenCalled();
    expect(onPlayChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole("button", { name: "Pause" })).toBeTruthy();
  });

  it("stores a seek made before duration is known and applies it on metadata", () => {
    const onSeek = vi.fn();
    const { container } = render(<AudioMedia playback={internal({ onSeek })} />);
    const audio = container.querySelector("audio") as HTMLAudioElement;
    Object.defineProperty(audio, "duration", { value: Infinity, configurable: true });
    fireEvent.keyDown(screen.getByRole("slider"), { key: "End" });
    expect(onSeek).toHaveBeenCalledWith(1);
    expect(screen.getByRole("slider").getAttribute("aria-valuenow")).toBe("100");
    Object.defineProperty(audio, "duration", { value: 40, configurable: true });
    fireEvent(audio, new Event("durationchange"));
    expect(audio.currentTime).toBe(40);
  });

  it("reports media errors", () => {
    const onError = vi.fn();
    const { container } = render(<AudioMedia playback={internal({ onError })} />);
    fireEvent.error(container.querySelector("audio") as HTMLAudioElement);
    expect(onError).toHaveBeenCalled();
  });

  it("remounts when mode changes", () => {
    const { container, rerender } = render(<AudioMedia playback={internal()} />);
    expect(container.querySelector("audio")).not.toBeNull();
    rerender(<AudioMedia playback={ext()} />);
    expect(container.querySelector("audio")).toBeNull();
  });
});
