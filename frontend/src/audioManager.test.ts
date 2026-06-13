import { describe, expect, it, vi } from "vitest";
import { AudioManager } from "./audioManager";

describe("AudioManager", () => {
  it("tracks multiple overlapping instances", () => {
    const manager = new AudioManager();
    const playMock = vi.fn().mockResolvedValue(undefined);

    vi.stubGlobal(
      "Audio",
      vi.fn(function Audio(this: HTMLAudioElement) {
        this.play = playMock;
        this.pause = vi.fn();
        this.addEventListener = vi.fn();
      }),
    );

    manager.play(0, "/sounds/a.wav");
    manager.play(0, "/sounds/a.wav");
    expect(manager.getActiveCount(0)).toBe(2);
    expect(playMock).toHaveBeenCalledTimes(2);
  });

  it("cancel clears all instances for a button", () => {
    const manager = new AudioManager();
    const pauseMock = vi.fn();

    vi.stubGlobal(
      "Audio",
      vi.fn(function Audio(this: HTMLAudioElement) {
        this.play = vi.fn().mockResolvedValue(undefined);
        this.pause = pauseMock;
        this.addEventListener = vi.fn();
      }),
    );

    manager.play(1, "/sounds/b.wav");
    manager.play(1, "/sounds/b.wav");
    manager.cancel(1);
    expect(manager.getActiveCount(1)).toBe(0);
    expect(pauseMock).toHaveBeenCalledTimes(2);
  });
});
