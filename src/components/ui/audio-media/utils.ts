export const clamp01 = (n: number): number => Math.min(1, Math.max(0, n));

/** Format seconds as "m:ss", or "h:mm:ss" from one hour up. Invalid input → "0:00". */
export const formatTime = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const ss = s.toString().padStart(2, "0");
  return h > 0 ? `${h}:${m.toString().padStart(2, "0")}:${ss}` : `${m}:${ss}`;
};

/** Parse "m:ss" / "h:mm:ss" into seconds. Returns 0 if invalid. */
export const parseTime = (value?: string): number => {
  if (!value) return 0;
  const parts = value.split(":").map(Number);
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  return parts.reduce((total, part) => total * 60 + part, 0);
};

/**
 * webm/ogg/VBR files report Infinity or NaN until durationchange fires, so
 * anything that is not a finite number above 0 counts as "unknown" (0).
 */
export const readDuration = (value: number): number =>
  Number.isFinite(value) && value > 0 ? value : 0;

const MIME_EXTENSIONS: Record<string, string> = {
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/ogg": "ogg",
  "audio/webm": "webm",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/mp4": "m4a",
  "audio/aac": "aac",
};

/** File extension for an audio file: from the mime type, else the URL, else "mp3". */
export const getAudioFileExtension = (src: string, mimeType?: string): string => {
  const fromMime = mimeType && MIME_EXTENSIONS[mimeType.split(";")[0].trim()];
  if (fromMime) return fromMime;
  const match = /\.([a-z0-9]{2,5})$/i.exec(src.split(/[?#]/)[0]);
  return match ? match[1].toLowerCase() : "mp3";
};

const triggerAnchor = (href: string, filename: string) => {
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
};

/**
 * Download `src` as `filename` (default: last URL segment). Fetches a blob so the
 * name sticks cross-origin; if the fetch is blocked (CORS) it falls back to a
 * plain anchor, where the browser may ignore `download` and open the file.
 */
export const downloadAudioFile = async (
  src: string,
  filename?: string,
  mimeType?: string
): Promise<void> => {
  const last = decodeURIComponent(src.split(/[?#]/)[0].split("/").pop() ?? "");
  const name =
    filename || last || `audio.${getAudioFileExtension(src, mimeType)}`;
  try {
    const res = await fetch(src);
    if (!res.ok) throw new Error(String(res.status));
    const url = URL.createObjectURL(await res.blob());
    triggerAnchor(url, name);
    URL.revokeObjectURL(url);
  } catch {
    triggerAnchor(src, name);
  }
};
