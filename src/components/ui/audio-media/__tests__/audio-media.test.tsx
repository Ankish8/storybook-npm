import * as React from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import userEvent from "@testing-library/user-event";
import { createEvent, fireEvent, render, screen } from "@testing-library/react";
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
    expect(slider.getAttribute("tabindex")).toBe("-1");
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
    expect(screen.queryByLabelText("Download")).toBeNull();
    let resolve!: () => void;
    const onDownload = () => new Promise<void>((r) => (resolve = r));
    rerender(<AudioMedia playback={ext()} download={{ onDownload }} />);
    fireEvent.click(screen.getByLabelText("Download"));
    expect(await screen.findByLabelText("Downloading")).toHaveProperty("disabled", true);
    resolve();
    await vi.waitFor(() => expect((screen.getByLabelText("Download") as HTMLButtonElement).disabled).toBe(false));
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

  it("renders <source type> and no src on <audio>", () => {
    const { container } = render(<AudioMedia playback={internal({ src: "a.ogg", mimeType: "audio/ogg" })} />);
    const audio = container.querySelector("audio") as HTMLAudioElement;
    expect(audio.getAttribute("src")).toBeNull();
    expect(audio.getAttribute("data-testid")).toBe("audio-media-source");
    const source = audio.querySelector("source");
    expect(source?.getAttribute("src")).toBe("a.ogg");
    expect(source?.getAttribute("type")).toBe("audio/ogg");
  });

  it("resets to the start when playback ends", () => {
    const { container } = render(<AudioMedia playback={internal()} />);
    const audio = container.querySelector("audio") as HTMLAudioElement;
    Object.defineProperty(audio, "duration", { value: 100, configurable: true });
    fireEvent(audio, new Event("durationchange"));
    audio.currentTime = 100;
    fireEvent(audio, new Event("timeupdate"));
    expect(screen.getByText("1:40 / 1:40")).toBeTruthy();
    fireEvent(audio, new Event("ended"));
    expect(audio.currentTime).toBe(0);
    expect(screen.getByText("0:00 / 1:40")).toBeTruthy();
    expect(screen.getByRole("slider").getAttribute("aria-valuenow")).toBe("0");
  });

  it("initialises defaultPlaybackRate on the element", () => {
    const { container } = render(<AudioMedia playback={internal()} />);
    fireEvent.click(screen.getByText("1x"));
    const audio = container.querySelector("audio") as HTMLAudioElement;
    expect(audio.defaultPlaybackRate).toBe(1);
  });

  it("pauses on unmount", () => {
    const { unmount } = render(<AudioMedia playback={internal()} />);
    (window.HTMLMediaElement.prototype.pause as ReturnType<typeof vi.fn>).mockClear();
    unmount();
    expect(window.HTMLMediaElement.prototype.pause).toHaveBeenCalled();
  });

  it("download default action calls downloadAudioFile(src, filename)", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("blocked"));
    vi.stubGlobal("fetch", fetchMock);
    render(<AudioMedia playback={internal({ src: "x/a.mp3" })} download={{ filename: "v.mp3" }} />);
    fireEvent.click(screen.getByLabelText("Download"));
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledWith("x/a.mp3"));
    vi.unstubAllGlobals();
  });
});

// jsdom has no PointerEvent, so clientX must be attached by hand.
const pointer = (el: Element, type: string, clientX: number) => {
  const e = createEvent[type as "pointerDown"](el, { pointerId: 1 });
  Object.defineProperty(e, "clientX", { value: clientX });
  fireEvent(el, e);
};

describe("AudioMedia interaction", () => {
  it("keeps clicks inside the player from reaching the parent", () => {
    const parent = vi.fn();
    render(
      <div onClick={parent}>
        <AudioMedia playback={ext({ onSeek: vi.fn() })} download={{ onDownload: vi.fn() }} />
      </div>
    );
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    fireEvent.click(screen.getByRole("slider"));
    fireEvent.click(screen.getByRole("button", { name: "Download" }));
    expect(parent).not.toHaveBeenCalled();
  });

  it("a plain click seeks", () => {
    const onSeek = vi.fn();
    render(<AudioMedia playback={ext({ onSeek })} />);
    fireEvent.click(screen.getByRole("slider"));
    expect(onSeek).toHaveBeenCalledTimes(1);
  });

  it("scrub shows the pointer position and commits once on release", () => {
    const onSeek = vi.fn();
    render(
      <AudioMedia playback={ext({ onSeek, state: { isPlaying: true, currentTime: 10, duration: 100 } })} />
    );
    const slider = screen.getByRole("slider");
    slider.getBoundingClientRect = () => ({ left: 0, width: 100 }) as DOMRect;
    pointer(slider, "pointerDown", 20);
    pointer(slider, "pointerMove", 80);
    expect(screen.getByText("1:20 / 1:40")).toBeTruthy();
    expect(onSeek).not.toHaveBeenCalled();
    pointer(slider, "pointerUp", 80);
    fireEvent.click(slider, { clientX: 80 });
    expect(onSeek).toHaveBeenCalledTimes(1);
    expect(onSeek).toHaveBeenCalledWith(0.8);
  });

  it("readout sits below the row with 11px text", () => {
    render(<AudioMedia playback={ext()} />);
    const p = screen.getByText("0:30 / 1:00");
    expect(p.className).toContain("text-[11px]");
    expect(p.style.paddingLeft).toBe("52px");
    expect(screen.getByRole("button", { name: "Play" }).className).toContain("disabled:cursor-wait");
  });

  it("waveform is named Audio progress", () => {
    render(<AudioMedia playback={ext()} />);
    expect(screen.getByRole("slider", { name: "Audio progress" })).toBeTruthy();
  });
});

describe("AudioMedia speedMenuClassName", () => {
  const withRate = ext({ playbackRate: 1, onPlaybackRateChange: vi.fn() });
  const open = async () => {
    await userEvent.click(screen.getByText("1x"));
    return screen.findByRole("menu");
  };

  it("keeps the default z-index without the prop", async () => {
    render(<AudioMedia playback={withRate} />);
    expect((await open()).className).toContain("z-[9999]");
  });

  it("overrides the z-index on the menu only (external)", async () => {
    render(<AudioMedia playback={withRate} speedMenuClassName="z-[1000011]" />);
    const trigger = screen.getByText("1x").closest("button") as HTMLElement;
    const menu = await open();
    expect(menu.className).toContain("z-[1000011]");
    expect(menu.className).not.toContain("z-[9999]");
    expect(trigger.className).not.toContain("z-[1000011]");
  });

  it("reaches the menu in internal mode", async () => {
    render(
      <AudioMedia playback={{ mode: "internal", src: "a.mp3" }} speedMenuClassName="z-[1000011]" />
    );
    const menu = await open();
    expect(menu.className).toContain("z-[1000011]");
    expect(menu.className).not.toContain("z-[9999]");
  });
});
