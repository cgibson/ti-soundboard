export class AudioManager {
  private ctx: AudioContext | null = null;
  private readonly instances = new Map<number, AudioBufferSourceNode[]>();
  private readonly bufferCache = new Map<string, AudioBuffer>();
  private pitch = 0;

  private getContext(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext();
    }
    return this.ctx;
  }

  async play(buttonIndex: number, soundUrl: string): Promise<void> {
    const ctx = this.getContext();
    if (ctx.state === "suspended") {
      await ctx.resume();
    }

    let buffer = this.bufferCache.get(soundUrl);
    if (!buffer) {
      const response = await fetch(soundUrl);
      const arrayBuffer = await response.arrayBuffer();
      buffer = await ctx.decodeAudioData(arrayBuffer);
      this.bufferCache.set(soundUrl, buffer);
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.detune.value = this.pitch;
    source.connect(ctx.destination);
    source.start();

    const bucket = this.instances.get(buttonIndex) ?? [];
    bucket.push(source);
    this.instances.set(buttonIndex, bucket);

    source.onended = () => {
      const current = this.instances.get(buttonIndex) ?? [];
      this.instances.set(
        buttonIndex,
        current.filter((s) => s !== source),
      );
    };
  }

  cancel(buttonIndex: number): void {
    const bucket = this.instances.get(buttonIndex) ?? [];
    for (const source of bucket) {
      source.stop();
    }
    this.instances.set(buttonIndex, []);
  }

  getActiveCount(buttonIndex: number): number {
    return (this.instances.get(buttonIndex) ?? []).length;
  }

  getPitch(): number {
    return this.pitch;
  }

  setPitch(detune: number): void {
    this.pitch = Math.max(-1200, Math.min(1200, detune));
  }

  resetPitch(): void {
    this.pitch = 0;
  }
}
