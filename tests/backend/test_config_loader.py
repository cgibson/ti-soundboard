from __future__ import annotations

from pathlib import Path

import pytest
import yaml

from soundbar.config_loader import ConfigLoadError, ConfigStore
from soundbar.models import DEFAULT_BUTTON_COLOR, DEFAULT_TEXT_COLOR, DEFAULT_TITLE


@pytest.fixture
def sample_config_path(tmp_path: Path) -> Path:
    config = {
        "buttons_horizontal": 2,
        "buttons": [
            {"text": "Alpha", "soundfile": "alpha.wav"},
            {
                "text": "Beta",
                "soundfile": "beta.wav",
                "text_color": "#abcdef",
                "button_color": "#123456",
                "image": "beta.png",
            },
        ],
    }
    path = tmp_path / "soundboard.yaml"
    path.write_text(yaml.dump(config), encoding="utf-8")
    return path


def test_load_config_applies_defaults(sample_config_path: Path) -> None:
    store = ConfigStore(sample_config_path)
    config = store.get()
    assert config.title == DEFAULT_TITLE
    assert config.buttons_horizontal == 2
    assert config.buttons[0].text_color == DEFAULT_TEXT_COLOR
    assert config.buttons[0].button_color == DEFAULT_BUTTON_COLOR


def test_load_config_reads_optional_fields(sample_config_path: Path) -> None:
    config = ConfigStore(sample_config_path).get()
    beta = config.buttons[1]
    assert beta.text_color == "#abcdef"
    assert beta.button_color == "#123456"
    assert beta.image == "beta.png"


def test_invalid_yaml_raises(tmp_path: Path) -> None:
    path = tmp_path / "bad.yaml"
    path.write_text("buttons_horizontal: [", encoding="utf-8")
    with pytest.raises(ConfigLoadError, match="Malformed YAML"):
        ConfigStore(path)


def test_missing_required_field_raises(tmp_path: Path) -> None:
    path = tmp_path / "missing.yaml"
    path.write_text(yaml.dump({"buttons_horizontal": 1, "buttons": []}), encoding="utf-8")
    with pytest.raises(ConfigLoadError, match="Invalid configuration"):
        ConfigStore(path)


def test_reload_replaces_config(sample_config_path: Path) -> None:
    store = ConfigStore(sample_config_path)
    assert store.get().buttons[0].text == "Alpha"

    updated = yaml.safe_load(sample_config_path.read_text(encoding="utf-8"))
    updated["buttons"][0]["text"] = "Gamma"
    sample_config_path.write_text(yaml.dump(updated), encoding="utf-8")

    reloaded = store.reload()
    assert reloaded.buttons[0].text == "Gamma"


def test_try_reload_keeps_previous_on_error(sample_config_path: Path) -> None:
    store = ConfigStore(sample_config_path)
    original = store.get().buttons[0].text

    sample_config_path.write_text("not: [valid", encoding="utf-8")
    config, error = store.try_reload()

    assert config is None
    assert error is not None
    assert store.get().buttons[0].text == original


def test_non_png_image_rejected(tmp_path: Path) -> None:
    path = tmp_path / "bad-image.yaml"
    path.write_text(
        yaml.dump(
            {
                "buttons_horizontal": 1,
                "buttons": [{"text": "X", "soundfile": "x.wav", "image": "x.jpg"}],
            }
        ),
        encoding="utf-8",
    )
    with pytest.raises(ConfigLoadError, match="Invalid configuration"):
        ConfigStore(path)
