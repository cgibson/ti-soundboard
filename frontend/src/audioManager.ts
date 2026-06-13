export class AudioManager {
  private readonly instances = new Map<number, HTMLAudioElement[]>();

  play(buttonIndex: number, soundUrl: string): HTMLAudioElement {
    const audio = new Audio(soundUrl);
    const bucket = this.instances.get(buttonIndex) ?? [];
    bucket.push(audio);
    this.instances.set(buttonIndex, bucket);

    const cleanup = (): void => {
      const current = this.instances.get(buttonIndex) ?? [];
      this.instances.set(
        buttonIndex,
        current.filter((item) => item !== audio),
      );
    };

    audio.addEventListener("ended", cleanup);
    audio.addEventListener("error", cleanup);
    void audio.play();
    return audio;
  }

  cancel(buttonIndex: number): void {
    const bucket = this.instances.get(buttonIndex) ?? [];
    for (const audio of bucket) {
      audio.pause();
      audio.currentTime = 0;
    }
    this.instances.set(buttonIndex, []);
  }

  getActiveCount(buttonIndex: number): number {
    return (this.instances.get(buttonIndex) ?? []).length;
  }
}
