import * as React from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { AudioMedia } from "./audio-media";
import type { ExternalPlaybackState } from "./types";

const SRC = "https://www.w3schools.com/html/horse.mp3";

const meta: Meta<typeof AudioMedia> = {
  title: "Components/Audio Media",
  component: AudioMedia,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component: `
A waveform-based audio player with play/pause, seekable waveform, speed control and optional download. Playback is either **internal** (the component owns the \`<audio>\` element) or **external** (the caller owns it and the component only displays state).

### Installation

\`\`\`bash
npx myoperator-ui add audio-media
\`\`\`

### Import

\`\`\`tsx
import { AudioMedia } from "@/components/ui/audio-media"
\`\`\`

### Design Tokens

| Token | CSS Variable | Usage | Preview |
|-------|-------------|-------|---------|
| Play button bg | \`--semantic-primary\` | Play/pause circle | <span style="color:#343e55">&#9632;</span> \`#343E55\` |
| Played bar | — | Played waveform bars (\`playedColor\`) | <span style="color:#27ABB8">&#9632;</span> \`#27ABB8\` |
| Unplayed bar | — | Unplayed waveform bars (\`unplayedColor\`) | <span style="color:#C0C3CA">&#9632;</span> \`#C0C3CA\` |
| Duration text | \`--semantic-text-muted\` | Time label | <span style="color:#717680">&#9632;</span> \`#717680\` |
        `,
      },
    },
  },
  tags: ["autodocs"],
  decorators: [
    (Story) => (
      <div style={{ width: 340, background: "#E7F8EE", borderRadius: 12, padding: "4px 0 10px 0" }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof AudioMedia>;

export const Overview: Story = {
  args: { playback: { mode: "internal", src: SRC } },
};

export const WithDownload: Story = {
  args: {
    playback: { mode: "internal", src: SRC },
    download: { filename: "horse.mp3" },
  },
};

export const TimeDisplayVariants: Story = {
  render: () => (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {(["elapsed-total", "elapsed", "none"] as const).map((t) => (
        <AudioMedia key={t} playback={{ mode: "internal", src: SRC }} timeDisplay={t} />
      ))}
    </div>
  ),
};

export const WithoutSpeedControl: Story = {
  args: { playback: { mode: "internal", src: SRC }, showSpeedControl: false },
};

export const CustomColors: Story = {
  args: {
    playback: { mode: "internal", src: SRC },
    playedColor: "#343E55",
    unplayedColor: "#D5D7DA",
  },
};

const ExternalDemo = () => {
  const [state, setState] = React.useState<ExternalPlaybackState>({
    isPlaying: false,
    currentTime: 12,
    duration: 30,
  });
  const [rate, setRate] = React.useState(1);
  return (
    <AudioMedia
      playback={{
        mode: "external",
        state,
        onPlay: () => setState((s) => ({ ...s, isPlaying: true })),
        onPause: () => setState((s) => ({ ...s, isPlaying: false })),
        onSeek: (f) => setState((s) => ({ ...s, currentTime: f * s.duration })),
        playbackRate: rate,
        onPlaybackRateChange: setRate,
      }}
    />
  );
};

export const ExternalPlayback: Story = {
  render: () => <ExternalDemo />,
  parameters: {
    docs: {
      description: {
        story: "Caller owns playback; the component displays `state` and reports intent via callbacks.",
      },
    },
  },
};
