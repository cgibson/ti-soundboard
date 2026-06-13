from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from soundbar.config_loader import ConfigStore
from soundbar.models import ButtonConfigWithUrls, ConfigResponse, SoundboardConfig
from soundbar.settings import Settings


def _build_response(config: SoundboardConfig) -> ConfigResponse:
    buttons: list[ButtonConfigWithUrls] = []
    for button in config.buttons:
        image_url = f"/icons/{button.image}" if button.image else None
        buttons.append(
            ButtonConfigWithUrls(
                **button.model_dump(),
                sound_url=f"/sounds/{button.soundfile}",
                image_url=image_url,
            )
        )
    return ConfigResponse(
        title=config.title,
        buttons_horizontal=config.buttons_horizontal,
        buttons=buttons,
    )


def create_app(settings: Settings, config_store: ConfigStore | None = None) -> FastAPI:
    store = config_store or ConfigStore(settings.config_path)
    app = FastAPI(title="Twilight Imperium Soundboard")
    app.state.settings = settings
    app.state.config_store = store

    @app.get("/api/config", response_model=ConfigResponse)
    def get_config() -> ConfigResponse:
        return _build_response(store.get())

    @app.post("/api/reload", response_model=ConfigResponse)
    def reload_config() -> ConfigResponse:
        config, error = store.try_reload()
        if error is not None:
            raise HTTPException(status_code=422, detail=error)
        assert config is not None
        return _build_response(config)

    @app.get("/sounds/{filename}")
    def get_sound(filename: str) -> FileResponse:
        path = _safe_asset_path(settings.sounds_dir, filename)
        if not path.is_file():
            raise HTTPException(status_code=404, detail="Sound not found")
        return FileResponse(path)

    @app.get("/icons/{filename}")
    def get_icon(filename: str) -> FileResponse:
        path = _safe_asset_path(settings.icons_dir, filename)
        if not path.is_file():
            raise HTTPException(status_code=404, detail="Icon not found")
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


def _safe_asset_path(base_dir: Path, filename: str) -> Path:
    if ".." in filename or filename.startswith("/"):
        raise HTTPException(status_code=400, detail="Invalid filename")
    resolved = (base_dir / filename).resolve()
    base_resolved = base_dir.resolve()
    if not str(resolved).startswith(str(base_resolved)):
        raise HTTPException(status_code=400, detail="Invalid filename")
    return resolved
