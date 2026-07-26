import { describe, expect, it, vi } from "vitest";
import { AudioManager } from "./audioManager";

function mockAudioContext(): { decodeAudioData: ReturnType<typeof vi.fn>; fetch: ReturnType<typeof vi.fn> } {
  const mockSource = {
    buffer: null,
    detune: { value: 0 },
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    onended: null as (() => void) | null,
  };

  const decodeAudioData = vi.fn().mockResolvedValue({} as AudioBuffer);

  vi.stubGlobal("AudioContext", vi.fn(() => ({
    state: "running",
    resume: vi.fn(),
    decodeAudioData,
    createBufferSource: vi.fn().mockReturnValue(mockSource),
    destination: {} as AudioDestinationNode,
  })));

  const fetch = vi.fn().mockResolvedValue({
    arrayBuffer: vi.fn().mockResolvedValue(new ArrayBuffer(0)),
  });
  vi.stubGlobal("fetch", fetch);

  return { decodeAudioData, fetch };
}

describe("AudioManager", () => {
  it("tracks multiple overlapping instances", async () => {
    mockAudioContext();
    const manager = new AudioManager();

    await manager.play(0, "/sounds/a.wav");
    await manager.play(0, "/sounds/a.wav");
    expect(manager.getActiveCount(0)).toBe(2);
  });

  it("cancel clears all instances for a button", async () => {
    mockAudioContext();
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

  it("caches decoded buffers — fetch called once per URL", async () => {
    const { fetch } = mockAudioContext();
    const manager = new AudioManager();

    await manager.play(0, "/sounds/a.wav");
    await manager.play(0, "/sounds/a.wav");
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith("/sounds/a.wav");
  });
});
