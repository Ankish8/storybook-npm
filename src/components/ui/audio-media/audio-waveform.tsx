import * as React from "react";
import { BAR_GAP, BAR_WIDTH, SVG_HEIGHT } from "./constants";
import { clamp01 } from "./utils";

interface AudioWaveformProps {
  waveform: number[];
  barCount: number;
  /** 0..1 */
  progress: number;
  playedColor: string;
  unplayedColor: string;
  /** Absent → inert (tabindex -1, aria-disabled). */
  onSeek?: (fraction: number) => void;
  /** Live fraction while dragging; null when idle. */
  scrub: number | null;
  onScrubChange: (fraction: number | null) => void;
}

const AudioWaveform = ({
  waveform,
  barCount,
  progress,
  playedColor,
  unplayedColor,
  onSeek,
  scrub,
  onScrubChange,
}: AudioWaveformProps) => {
  const trackRef = React.useRef<HTMLDivElement>(null);
  // True between a handled pointerup and its trailing click, so one gesture seeks once.
  const pointerHandled = React.useRef(false);
  const svgWidth = barCount * (BAR_WIDTH + BAR_GAP) - BAR_GAP;
  const interactive = Boolean(onSeek);

  const filled = clamp01(scrub ?? progress);
  const filledBars = Math.round(filled * barCount);

  const fractionFromClientX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return 0;
    return clamp01((clientX - rect.left) / rect.width);
  };

  const commit = (fraction: number) => onSeek?.(clamp01(fraction));

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    onScrubChange(fractionFromClientX(e.clientX));
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (scrub === null) return;
    onScrubChange(fractionFromClientX(e.clientX));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (scrub === null) return;
    const f = fractionFromClientX(e.clientX);
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    onScrubChange(null);
    pointerHandled.current = true;
    commit(f);
  };

  // Click alone (assistive tech, synthetic clicks) seeks too; it never reaches the bubble.
  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!interactive) return;
    if (pointerHandled.current) pointerHandled.current = false;
    else commit(fractionFromClientX(e.clientX));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = 1 / barCount;
    const next: Record<string, number> = {
      ArrowRight: filled + step,
      ArrowUp: filled + step,
      ArrowLeft: filled - step,
      ArrowDown: filled - step,
      Home: 0,
      End: 1,
    };
    if (e.key in next) {
      e.preventDefault();
      commit(next[e.key]);
    }
  };

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={interactive ? 0 : -1}
      aria-label="Audio progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(filled * 100)}
      aria-disabled={interactive ? undefined : true}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={
        interactive
          ? "cursor-pointer touch-none focus:outline-none focus-visible:ring-2 focus-visible:ring-semantic-border-focus rounded-sm"
          : "touch-none rounded-sm"
      }
      style={{ height: SVG_HEIGHT }}
      data-testid="waveform-track"
    >
      <svg
        viewBox={`0 0 ${svgWidth} ${SVG_HEIGHT}`}
        preserveAspectRatio="none"
        width="100%"
        height="100%"
        style={{ overflow: "visible" }}
        aria-hidden="true"
        data-testid="waveform-svg"
      >
        {waveform.slice(0, barCount).map((h, i) => (
          <rect
            key={i}
            x={i * (BAR_WIDTH + BAR_GAP)}
            y={(SVG_HEIGHT - h) / 2}
            width={BAR_WIDTH}
            height={h}
            rx={1.5}
            fill={i < filledBars ? playedColor : unplayedColor}
          />
        ))}
      </svg>
    </div>
  );
};

export { AudioWaveform };
