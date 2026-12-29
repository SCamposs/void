import { afterEach, expect, it, vi } from "vitest";
import { OrbitAudioAnalyzer } from "../app/modules/orbit/audio/OrbitAudioAnalyzer";

afterEach(() => { vi.unstubAllGlobals(); });

function microphone() {
  const stop = vi.fn();
  const close = vi.fn();
  const stream = { getTracks: () => [{ stop }] };
  const getUserMedia = vi.fn(async () => stream);
  class Context {
    close = close;
    createAnalyser() { throw new Error("Audio device unavailable"); }
  }
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });
  vi.stubGlobal("window", { AudioContext: Context });
  vi.stubGlobal("AudioContext", Context);
  return { stop, close };
}

it("releases a microphone granted after Orbit has closed", async () => {
  const { stop, close } = microphone();
  const analyzer = new OrbitAudioAnalyzer();
  const pending = analyzer.start();
  analyzer.stop();
  expect(await pending).toBe("idle");
  expect(stop).toHaveBeenCalledOnce();
  expect(close).not.toHaveBeenCalled();
});

it("releases both the stream and context if initialization fails", async () => {
  const { stop, close } = microphone();
  const analyzer = new OrbitAudioAnalyzer();
  expect(await analyzer.start()).toBe("unavailable");
  analyzer.stop();
  expect(stop).toHaveBeenCalledOnce();
  expect(close).toHaveBeenCalledOnce();
});
