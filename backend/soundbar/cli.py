from __future__ import annotations

import argparse
from pathlib import Path

import uvicorn

from soundbar.config_loader import ConfigLoadError, ConfigStore
from soundbar.main import create_app
from soundbar.settings import Settings


def _repo_root() -> Path:
    return Path(__file__).resolve().parents[2]


def build_settings(args: argparse.Namespace) -> Settings:
    return Settings(
        config_path=Path(args.config_path).resolve(),
        sounds_dir=Path(args.sounds_dir).resolve(),
        icons_dir=Path(args.icons_dir).resolve(),
        frontend_dist=Path(args.frontend_dist).resolve(),
        host=args.host,
        port=args.port,
    )


def main() -> None:
    root = _repo_root()
    parser = argparse.ArgumentParser(description="Twilight Imperium Soundboard server")
    parser.add_argument("--host", default="0.0.0.0")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--config-path", default=str(root / "config" / "soundboard.yaml"))
    parser.add_argument("--sounds-dir", default=str(root / "sounds"))
    parser.add_argument("--icons-dir", default=str(root / "icons"))
    parser.add_argument("--frontend-dist", default=str(root / "frontend" / "dist"))
    args = parser.parse_args()

    settings = build_settings(args)
    try:
        config_store = ConfigStore(settings.config_path)
    except ConfigLoadError as exc:
        msg = f"Failed to load configuration: {exc}"
        raise SystemExit(msg) from exc

    app = create_app(settings, config_store)
    uvicorn.run(app, host=settings.host, port=settings.port)


if __name__ == "__main__":
    main()
