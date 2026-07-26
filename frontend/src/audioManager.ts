const CACHE_NAME = "sounds-v1";

export class AudioManager {
  private ctx: AudioContext | null = null;
  private readonly instances = new Map<number, AudioBufferSourceNode[]>();
  private pitch = 0;

  private getContext(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext();
    }
    return this.ctx;
  }

  private async fetchBytes(url: string): Promise<ArrayBuffer> {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(url);
    if (cached) return cached.arrayBuffer();
    const response = await fetch(url);
    const buf = await response.arrayBuffer();
    void cache.put(url, response.clone());
    return buf;
  }

  /** Preload all sound files into the Cache API. */
  async preload(soundUrls: string[], onProgress?: (loaded: number, total: number) => void): Promise<void> {
    let loaded = 0;
    for (const url of soundUrls) {
      const cache = await caches.open(CACHE_NAME);
      if (!(await cache.match(url))) {
        await cache.put(url, await fetch(url));
      }
      loaded++;
      onProgress?.(loaded, soundUrls.length);
    }
  }

  async play(buttonIndex: number, soundUrl: string): Promise<void> {
    const ctx = this.getContext();
    if (ctx.state === "suspended") await ctx.resume();

    const raw = await this.fetchBytes(soundUrl);
    const buffer = await ctx.decodeAudioData(raw);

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
    for (const source of bucket) source.stop();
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
