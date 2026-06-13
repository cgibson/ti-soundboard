"""Smoke test ensuring backend package imports."""

from soundbar.models import DEFAULT_TITLE


def test_default_title() -> None:
    assert DEFAULT_TITLE == "Twilight Imperium Soundboard"
