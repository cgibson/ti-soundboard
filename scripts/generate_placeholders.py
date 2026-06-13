#!/usr/bin/env python3
"""Generate minimal placeholder WAV and PNG assets for development and tests."""

from __future__ import annotations

import struct
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOUNDS = ROOT / "sounds"
ICONS = ROOT / "icons"

MINIMAL_PNG = bytes.fromhex(
    "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489"
    "0000000a49444154789c6300010000050001"
    "0d0a2db40000000049454e44ae426082"
)


def write_wav(path: Path, frequency: int = 440, duration_ms: int = 200) -> None:
    sample_rate = 8000
    num_samples = int(sample_rate * duration_ms / 1000)
    with wave.open(str(path), "w") as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(sample_rate)
        frames = bytearray()
        for i in range(num_samples):
            value = int(16000 * __import__("math").sin(2 * 3.14159265359 * frequency * i / sample_rate))
            frames.extend(struct.pack("<h", value))
        wav_file.writeframes(bytes(frames))


def main() -> None:
    SOUNDS.mkdir(parents=True, exist_ok=True)
    ICONS.mkdir(parents=True, exist_ok=True)

    for name, freq in [
        ("war_sun.wav", 220),
        ("dreadnought.wav", 330),
        ("strategy.wav", 440),
        ("victory.wav", 550),
    ]:
        write_wav(SOUNDS / name, frequency=freq)

    (ICONS / "strategy.png").write_bytes(MINIMAL_PNG)
    print("Generated placeholder sounds and icons.")


if __name__ == "__main__":
    main()
