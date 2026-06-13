from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class Settings:
    config_path: Path
    sounds_dir: Path
    icons_dir: Path
    frontend_dist: Path
    host: str = "0.0.0.0"
    port: int = 8000
