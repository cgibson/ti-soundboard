import { describe, expect, it, vi } from "vitest";
import { AudioManager } from "./audioManager";

function mockEnv() {
  const cache = {
    match: vi.fn().mockResolvedValue(undefined),
    put: vi.fn().mockResolvedValue(undefined),
  };
  vi.stubGlobal("caches", { open: vi.fn().mockResolvedValue(cache) });

  const mockSource = {
    buffer: null,
    detune: { value: 0 },
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    onended: null as (() => void) | null,
  };

  vi.stubGlobal("AudioContext", vi.fn(() => ({
    state: "running" as AudioContextState,
    resume: vi.fn(),
    decodeAudioData: vi.fn().mockResolvedValue({} as AudioBuffer),
    createBufferSource: vi.fn().mockReturnValue(mockSource),
    destination: {} as AudioDestinationNode,
  })));

  const arrayBuf = new ArrayBuffer(44);
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    arrayBuffer: vi.fn().mockResolvedValue(arrayBuf),
    clone: vi.fn().mockReturnThis(),
  }));
}

describe("AudioManager", () => {
  it("tracks multiple overlapping instances", async () => {
    mockEnv();
    const manager = new AudioManager();

    await manager.play(0, "/sounds/a.wav");
    await manager.play(0, "/sounds/a.wav");
    expect(manager.getActiveCount(0)).toBe(2);
  });

  it("cancel clears all instances for a button", async () => {
    mockEnv();
    const manager = new AudioManager();

    await manager.play(1, "/sounds/b.wav");
    await manager.play(1, "/sounds/b.wav");
    manager.cancel(1);
    expect(manager.getActiveCount(1)).toBe(0);
  });

  it("setPitch clamps between -1200 and 1200", () => {
    const manager = new AudioManager();
    manager.setPitch(-2000);
    expect(manager.getPitch()).toBe(-1200);
    manager.setPitch(2000);
    expect(manager.getPitch()).toBe(1200);
    manager.setPitch(300);
    expect(manager.getPitch()).toBe(300);
  });

  it("resetPitch returns to 0", () => {
    const manager = new AudioManager();
    manager.setPitch(500);
    manager.resetPitch();
    expect(manager.getPitch()).toBe(0);
  });

  it("preload fetches and caches sounds", async () => {
    mockEnv();
    const manager = new AudioManager();
    const onProgress = vi.fn();

    await manager.preload(["/sounds/a.wav", "/sounds/b.wav"], onProgress);

    expect(onProgress).toHaveBeenNthCalledWith(1, 1, 2);
    expect(onProgress).toHaveBeenNthCalledWith(2, 2, 2);
  });
});
