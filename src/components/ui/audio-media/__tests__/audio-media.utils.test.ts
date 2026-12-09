import { describe, expect, it } from "vitest";
import { formatTime, getAudioFileExtension, parseTime, readDuration } from "../utils";

describe("formatTime", () => {
  it("formats m:ss", () => {
    expect(formatTime(0)).toBe("0:00");
    expect(formatTime(75)).toBe("1:15");
    expect(formatTime(599)).toBe("9:59");
  });
  it("switches to h:mm:ss past one hour", () => {
    expect(formatTime(3600)).toBe("1:00:00");
    expect(formatTime(3725)).toBe("1:02:05");
  });
  it("returns 0:00 for invalid input", () => {
    expect(formatTime(NaN)).toBe("0:00");
    expect(formatTime(Infinity)).toBe("0:00");
    expect(formatTime(-5)).toBe("0:00");
  });
});

describe("parseTime", () => {
  it("parses m:ss and h:mm:ss", () => {
    expect(parseTime("1:15")).toBe(75);
    expect(parseTime("1:00:00")).toBe(3600);
  });
  it("returns 0 for invalid", () => {
    expect(parseTime(undefined)).toBe(0);
    expect(parseTime("a:b")).toBe(0);
  });
});

describe("readDuration", () => {
  it("accepts finite > 0 only", () => {
    expect(readDuration(30)).toBe(30);
    expect(readDuration(Infinity)).toBe(0);
    expect(readDuration(NaN)).toBe(0);
    expect(readDuration(0)).toBe(0);
    expect(readDuration(-1)).toBe(0);
  });
});

describe("getAudioFileExtension", () => {
  it("maps MIME types, ignoring case and codecs", () => {
    expect(getAudioFileExtension("audio/ogg; codecs=opus")).toBe("ogg");
    expect(getAudioFileExtension("AUDIO/WEBM")).toBe("weba");
    expect(getAudioFileExtension("audio/opus")).toBe("opus");
    expect(getAudioFileExtension("audio/x-m4a")).toBe("m4a");
    expect(getAudioFileExtension("audio/amr")).toBe("amr");
    expect(getAudioFileExtension("audio/3gpp")).toBe("3gp");
  });
  it("defaults to mp3", () => {
    expect(getAudioFileExtension()).toBe("mp3");
    expect(getAudioFileExtension("audio/unknown")).toBe("mp3");
  });
});
