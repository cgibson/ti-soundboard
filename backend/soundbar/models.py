from pydantic import BaseModel, Field, field_validator

DEFAULT_TITLE = "Twilight Imperium Soundboard"
DEFAULT_TEXT_COLOR = "#f0f0f0"
DEFAULT_BUTTON_COLOR = "#666666"


class ButtonConfig(BaseModel):
    text: str
    soundfile: str
    image: str | None = None
    text_color: str = DEFAULT_TEXT_COLOR
    button_color: str = DEFAULT_BUTTON_COLOR

    @field_validator("text", "soundfile")
    @classmethod
    def must_be_non_empty(cls, value: str) -> str:
        if not value.strip():
            msg = "must not be empty"
            raise ValueError(msg)
        return value

    @field_validator("image")
    @classmethod
    def must_be_png(cls, value: str | None) -> str | None:
        if value is not None and not value.lower().endswith(".png"):
            msg = "image must be a .png file"
            raise ValueError(msg)
        return value


class SoundboardConfig(BaseModel):
    title: str = DEFAULT_TITLE
    buttons_horizontal: int = Field(ge=1)
    buttons: list[ButtonConfig] = Field(min_length=1)


class ButtonConfigWithUrls(ButtonConfig):
    sound_url: str
    image_url: str | None = None


class ConfigResponse(BaseModel):
    title: str
    buttons_horizontal: int
    buttons: list[ButtonConfigWithUrls]
