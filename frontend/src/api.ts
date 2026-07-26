import init, { parse_config } from "../wasm/soundbar_audio";
import type { ConfigResponse } from "./types";
import { get, set } from "./storage";

let wasmReady = false;

async function ensureWasm(): Promise<void> {
  if (!wasmReady) {
    await init();
    wasmReady = true;
  }
}

interface RawButton {
  text: string;
  soundfile: string;
  image: string | null;
  text_color: string;
  button_color: string;
}

interface RawConfig {
  title: string;
  buttons: RawButton[];
}

function buildResponse(raw: RawConfig): ConfigResponse {
  return {
    title: raw.title,
    buttons: raw.buttons.map((b) => ({
      text: b.text,
      text_color: b.text_color,
      button_color: b.button_color,
      sound_url: b.soundfile.startsWith("/") ? b.soundfile : "/sounds/" + b.soundfile,
      image_url: b.image ? "/icons/" + b.image : null,
    })),
  };
}

export async function fetchConfig(): Promise<ConfigResponse> {
  // Check IndexedDB for a saved config first
  const saved = await get<RawConfig>("config");
  if (saved) return buildResponse(saved);

  // Fall back to static config.yaml
  await ensureWasm();
  const response = await fetch("/config.yaml");
  const yamlText = await response.text();
  const jsonStr = parse_config(yamlText);
  return buildResponse(JSON.parse(jsonStr));
}

export async function reloadConfig(): Promise<ConfigResponse> {
  const saved = await get<RawConfig>("config");
  if (saved) return buildResponse(saved);
  return fetchConfig();
}

export async function saveConfig(raw: RawConfig): Promise<ConfigResponse> {
  await set("config", raw);
  return buildResponse(raw);
}
