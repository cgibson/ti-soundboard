from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from soundbar.config_loader import ConfigStore
from soundbar.models import SoundboardConfig
from soundbar.settings import Settings


def create_app(settings: Settings, config_store: ConfigStore | None = None) -> FastAPI:
    store = config_store or ConfigStore(settings.config_path)
    app = FastAPI(title="Twilight Imperium Soundboard")
    app.state.settings = settings
    app.state.config_store = store

    @app.get("/api/config", response_model=SoundboardConfig)
    def get_config() -> SoundboardConfig:
        return store.get()

    @app.post("/api/reload", response_model=SoundboardConfig)
    def reload_config() -> SoundboardConfig:
        config, error = store.try_reload()
        if error is not None:
            raise HTTPException(status_code=422, detail=error)
        assert config is not None
        return config

    @app.get("/sounds/{filename}")
    def get_sound(filename: str) -> FileResponse:
        path = _resolve_asset(settings.sounds_dir, filename)
        return FileResponse(path)

    @app.get("/icons/{filename}")
    def get_icon(filename: str) -> FileResponse:
        path = _resolve_asset(settings.icons_dir, filename)
        return FileResponse(path)

    assets_dir = settings.frontend_dist / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    index_path = settings.frontend_dist / "index.html"

    @app.get("/")
    def index() -> FileResponse:
        if not index_path.is_file():
            raise HTTPException(status_code=503, detail="Frontend not built")
        return FileResponse(index_path)

    return app


def _resolve_asset(base_dir: Path, filename: str) -> Path:
    path = (base_dir / filename).resolve()
    if not path.is_file():
        raise HTTPException(status_code=404, detail="File not found")
    return path
