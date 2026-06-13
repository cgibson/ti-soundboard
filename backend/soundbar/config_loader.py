from __future__ import annotations

import threading
from pathlib import Path
from typing import TYPE_CHECKING

import yaml
from pydantic import ValidationError

from soundbar.models import SoundboardConfig

if TYPE_CHECKING:
    pass


class ConfigLoadError(Exception):
    """Raised when configuration cannot be loaded or validated."""


class ConfigStore:
    def __init__(self, config_path: Path) -> None:
        self._config_path = config_path
        self._lock = threading.Lock()
        self._config = self._load_from_disk()

    @property
    def config_path(self) -> Path:
        return self._config_path

    def _load_from_disk(self) -> SoundboardConfig:
        try:
            raw_text = self._config_path.read_text(encoding="utf-8")
            raw_data = yaml.safe_load(raw_text)
            return SoundboardConfig.model_validate(raw_data)
        except FileNotFoundError as exc:
            raise ConfigLoadError(f"Config file not found: {self._config_path}") from exc
        except ValidationError as exc:
            raise ConfigLoadError(f"Invalid configuration: {exc}") from exc
        except yaml.YAMLError as exc:
            raise ConfigLoadError(f"Malformed YAML: {exc}") from exc

    def get(self) -> SoundboardConfig:
        with self._lock:
            return self._config.model_copy(deep=True)

    def reload(self) -> SoundboardConfig:
        with self._lock:
            self._config = self._load_from_disk()
            return self._config.model_copy(deep=True)

    def try_reload(self) -> tuple[SoundboardConfig | None, str | None]:
        with self._lock:
            try:
                self._config = self._load_from_disk()
                return self._config.model_copy(deep=True), None
            except ConfigLoadError as exc:
                return None, str(exc)
