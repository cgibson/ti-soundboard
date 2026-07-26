from __future__ import annotations

from pathlib import Path

import yaml
from pydantic import ValidationError

from soundbar.models import SoundboardConfig


class ConfigLoadError(Exception):
    """Raised when configuration cannot be loaded or validated."""


def _load_from_disk(config_path: Path) -> SoundboardConfig:
    try:
        raw_text = config_path.read_text(encoding="utf-8")
        raw_data = yaml.safe_load(raw_text)
        return SoundboardConfig.model_validate(raw_data)
    except FileNotFoundError as exc:
        raise ConfigLoadError(f"Config file not found: {config_path}") from exc
    except ValidationError as exc:
        raise ConfigLoadError(f"Invalid configuration: {exc}") from exc
    except yaml.YAMLError as exc:
        raise ConfigLoadError(f"Malformed YAML: {exc}") from exc


class ConfigStore:
    def __init__(self, config_path: Path) -> None:
        self._config_path = config_path
        self._config = _load_from_disk(config_path)

    @property
    def config_path(self) -> Path:
        return self._config_path

    def get(self) -> SoundboardConfig:
        return self._config.model_copy(deep=True)

    def reload(self) -> SoundboardConfig:
        self._config = _load_from_disk(self._config_path)
        return self._config.model_copy(deep=True)

    def try_reload(self) -> tuple[SoundboardConfig | None, str | None]:
        try:
            return self.reload(), None
        except ConfigLoadError as exc:
            return None, str(exc)
