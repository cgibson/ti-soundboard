import { fetchConfig, reloadConfig } from "./api";
import { AudioManager } from "./audioManager";
import type { ButtonConfig, ConfigResponse } from "./types";

const DEFAULT_TEXT_COLOR = "#f0f0f0";
const DEFAULT_BUTTON_COLOR = "#666666";

export function hexToRgba(hex: string, alpha: number): string {
  const normalized = hex.replace("#", "");
  const full =
    normalized.length === 3
      ? normalized
          .split("")
          .map((c) => c + c)
          .join("")
      : normalized;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function applyButtonColors(element: HTMLElement, button: ButtonConfig): void {
  const textColor = button.text_color || DEFAULT_TEXT_COLOR;
  const buttonColor = button.button_color || DEFAULT_BUTTON_COLOR;
  element.style.color = textColor;
  element.style.borderColor = buttonColor;
  element.style.backgroundColor = hexToRgba(buttonColor, 0.35);
}

export function createSoundButton(
  button: ButtonConfig,
  index: number,
  audioManager: AudioManager,
): HTMLButtonElement {
  const el = document.createElement("button");
  el.type = "button";
  el.className = "sound-button";
  el.dataset.index = String(index);
  applyButtonColors(el, button);

  if (button.image_url) {
    const img = document.createElement("img");
    img.src = button.image_url;
    img.alt = button.text;
    img.className = "sound-button__icon";
    el.appendChild(img);
  } else {
    el.textContent = button.text;
  }

  el.addEventListener("click", () => {
    audioManager.play(index, button.sound_url);
  });

  el.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    audioManager.cancel(index);
  });

  el.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      audioManager.play(index, button.sound_url);
    }
  });

  return el;
}

export function renderSoundboard(
  root: HTMLElement,
  config: ConfigResponse,
  audioManager: AudioManager,
): void {
  root.innerHTML = "";

  const header = document.createElement("header");
  header.className = "soundboard-header";

  const title = document.createElement("h1");
  title.className = "soundboard-title";
  title.textContent = config.title;

  const reloadButton = document.createElement("button");
  reloadButton.type = "button";
  reloadButton.className = "reload-button";
  reloadButton.textContent = "Reload Config";

  const status = document.createElement("p");
  status.className = "reload-status";
  status.setAttribute("aria-live", "polite");

  reloadButton.addEventListener("click", async () => {
    reloadButton.disabled = true;
    status.textContent = "Reloading…";
    try {
      const updated = await reloadConfig();
      renderSoundboard(root, updated, audioManager);
      status.textContent = "Config reloaded.";
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : "Reload failed.";
    } finally {
      reloadButton.disabled = false;
    }
  });

  header.append(title, reloadButton);
  root.append(header, status);

  const grid = document.createElement("main");
  grid.className = "soundboard-grid";

  config.buttons.forEach((button, index) => {
    grid.appendChild(createSoundButton(button, index, audioManager));
  });

  root.appendChild(grid);
}

export async function initSoundboard(appRoot: HTMLElement): Promise<{ audioManager: AudioManager; config: ConfigResponse }> {
  const audioManager = new AudioManager();
  const config = await fetchConfig();
  renderSoundboard(appRoot, config, audioManager);

  // Preload all sound files into Cache API for offline playback
  const status = appRoot.querySelector(".reload-status");
  if (status) status.textContent = "Caching sounds…";
  const urls = config.buttons.map((b) => b.sound_url);
  await audioManager.preload(urls, (loaded, total) => {
    if (status) status.textContent = `Caching sounds… ${loaded}/${total}`;
  });
  if (status) status.textContent = "";

  return { audioManager, config };
}
