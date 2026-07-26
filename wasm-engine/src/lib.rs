use wasm_bindgen::prelude::*;

// ── Configuration types ──────────────────────────────────────────

#[derive(serde::Deserialize)]
struct RawButton {
    text: String,
    soundfile: String,
    image: Option<String>,
    text_color: Option<String>,
    button_color: Option<String>,
}

#[derive(serde::Deserialize)]
struct RawConfig {
    title: Option<String>,
    buttons: Vec<RawButton>,
}

#[derive(serde::Serialize)]
struct ButtonOut {
    text: String,
    soundfile: String,
    image: Option<String>,
    text_color: String,
    button_color: String,
}

#[derive(serde::Serialize)]
struct ConfigOut {
    title: String,
    buttons: Vec<ButtonOut>,
}

// ── Wasm export ──────────────────────────────────────────────────

static DEFAULT_TITLE: &str = "Twilight Imperium Soundboard";
static DEFAULT_TEXT_COLOR: &str = "#f0f0f0";
static DEFAULT_BUTTON_COLOR: &str = "#666666";

/// Parse a YAML config string into validated JSON.
#[wasm_bindgen]
pub fn parse_config(yaml_str: &str) -> Result<String, String> {
    let raw: RawConfig =
        serde_yaml::from_str(yaml_str).map_err(|e| format!("Invalid YAML: {e}"))?;

    let title = raw.title.unwrap_or_else(|| DEFAULT_TITLE.to_string());

    if raw.buttons.is_empty() {
        return Err("Config must have at least one button".to_string());
    }

    let mut buttons = Vec::with_capacity(raw.buttons.len());
    for (i, b) in raw.buttons.iter().enumerate() {
        if b.text.trim().is_empty() {
            return Err(format!("Button {}: text is empty", i + 1));
        }
        if b.soundfile.trim().is_empty() {
            return Err(format!("Button {}: soundfile is empty", i + 1));
        }
        if let Some(ref img) = b.image {
            if !img.to_lowercase().ends_with(".png") {
                return Err(format!("Button {}: image must be a .png file", i + 1));
            }
        }
        buttons.push(ButtonOut {
            text: b.text.clone(),
            soundfile: b.soundfile.clone(),
            image: b.image.clone(),
            text_color: b
                .text_color
                .clone()
                .unwrap_or_else(|| DEFAULT_TEXT_COLOR.to_string()),
            button_color: b
                .button_color
                .clone()
                .unwrap_or_else(|| DEFAULT_BUTTON_COLOR.to_string()),
        });
    }

    let out = ConfigOut { title, buttons };
    serde_json::to_string(&out).map_err(|e| format!("Serialization error: {e}"))
}
