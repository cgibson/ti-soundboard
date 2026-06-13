from __future__ import annotations

from pathlib import Path

import pytest
import yaml
from fastapi.testclient import TestClient

from soundbar.config_loader import ConfigStore
from soundbar.main import create_app
from soundbar.settings import Settings


@pytest.fixture
def app_env(tmp_path: Path) -> tuple[TestClient, Path, Path, Path]:
    sounds_dir = tmp_path / "sounds"
    icons_dir = tmp_path / "icons"
    frontend_dist = tmp_path / "dist"
    assets_dir = frontend_dist / "assets"
    sounds_dir.mkdir()
    icons_dir.mkdir()
    assets_dir.mkdir(parents=True)

    (sounds_dir / "alpha.wav").write_bytes(b"RIFF")
    (icons_dir / "beta.png").write_bytes(b"PNG")
    (frontend_dist / "index.html").write_text("<html></html>", encoding="utf-8")

    config_path = tmp_path / "soundboard.yaml"
    config_path.write_text(
        yaml.dump(
            {
                "title": "Test Board",
                "buttons_horizontal": 2,
                "buttons": [
                    {"text": "Alpha", "soundfile": "alpha.wav"},
                    {"text": "Beta", "soundfile": "alpha.wav", "image": "beta.png"},
                ],
            }
        ),
        encoding="utf-8",
    )

    settings = Settings(
        config_path=config_path,
        sounds_dir=sounds_dir,
        icons_dir=icons_dir,
        frontend_dist=frontend_dist,
    )
    store = ConfigStore(config_path)
    client = TestClient(create_app(settings, store))
    return client, config_path, sounds_dir, icons_dir


def test_get_config_returns_urls(app_env: tuple[TestClient, Path, Path, Path]) -> None:
    client, _, _, _ = app_env
    response = client.get("/api/config")
    assert response.status_code == 200
    payload = response.json()
    assert payload["title"] == "Test Board"
    assert payload["buttons_horizontal"] == 2
    assert payload["buttons"][0]["sound_url"] == "/sounds/alpha.wav"
    assert payload["buttons"][1]["image_url"] == "/icons/beta.png"


def test_reload_updates_config(app_env: tuple[TestClient, Path, Path, Path]) -> None:
    client, config_path, _, _ = app_env
    updated = yaml.safe_load(config_path.read_text(encoding="utf-8"))
    updated["buttons"][0]["text"] = "Updated"
    config_path.write_text(yaml.dump(updated), encoding="utf-8")

    response = client.post("/api/reload")
    assert response.status_code == 200
    assert response.json()["buttons"][0]["text"] == "Updated"


def test_reload_invalid_yaml_returns_422(app_env: tuple[TestClient, Path, Path, Path]) -> None:
    client, config_path, _, _ = app_env
    config_path.write_text("broken: yaml: [", encoding="utf-8")

    response = client.post("/api/reload")
    assert response.status_code == 422

    ok_response = client.get("/api/config")
    assert ok_response.json()["buttons"][0]["text"] == "Alpha"


def test_sound_file_404(app_env: tuple[TestClient, Path, Path, Path]) -> None:
    client, _, _, _ = app_env
    assert client.get("/sounds/missing.wav").status_code == 404


def test_icon_file_404(app_env: tuple[TestClient, Path, Path, Path]) -> None:
    client, _, _, _ = app_env
    assert client.get("/icons/missing.png").status_code == 404


def test_sound_file_served(app_env: tuple[TestClient, Path, Path, Path]) -> None:
    client, _, sounds_dir, _ = app_env
    response = client.get("/sounds/alpha.wav")
    assert response.status_code == 200
    assert response.content == (sounds_dir / "alpha.wav").read_bytes()


def test_index_served(app_env: tuple[TestClient, Path, Path, Path]) -> None:
    client, _, _, _ = app_env
    response = client.get("/")
    assert response.status_code == 200
