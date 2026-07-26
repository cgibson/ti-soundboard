import { GalaxyBackground } from "./galaxyBackground";
import { initSoundboard } from "./soundboard";
import "./styles.css";

const app = document.querySelector<HTMLElement>("#app");
if (!app) {
  throw new Error("Missing #app root element");
}

const galaxy = new GalaxyBackground(document.body);
const soundboardRoot = document.createElement("div");
soundboardRoot.className = "soundboard-shell";
app.appendChild(soundboardRoot);

const pitchIndicator = document.createElement("div");
pitchIndicator.className = "pitch-indicator";
pitchIndicator.setAttribute("aria-live", "polite");
pitchIndicator.textContent = "♯ ±0";
document.body.appendChild(pitchIndicator);

let hideTimer: ReturnType<typeof setTimeout> | null = null;

function showPitch(cents: number): void {
  const sign = cents >= 0 ? "+" : "";
  const icon = cents === 0 ? "♮" : cents > 0 ? "♯" : "♭";
  pitchIndicator.textContent = `${icon} ${sign}${cents / 100}`;
  pitchIndicator.classList.add("visible");
  if (hideTimer) clearTimeout(hideTimer);
  hideTimer = setTimeout(() => pitchIndicator.classList.remove("visible"), 2000);
}

void initSoundboard(soundboardRoot).then((audioManager) => {
  document.addEventListener("keydown", (event) => {
    const target = event.target as HTMLElement;
    if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable) return;

    switch (event.key) {
      case "[":
        audioManager.setPitch(audioManager.getPitch() - 100);
        showPitch(audioManager.getPitch());
        event.preventDefault();
        break;
      case "]":
        audioManager.setPitch(audioManager.getPitch() + 100);
        showPitch(audioManager.getPitch());
        event.preventDefault();
        break;
      case "\\":
        audioManager.resetPitch();
        showPitch(0);
        event.preventDefault();
        break;
    }
  });
}).catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Failed to initialize soundboard";
  soundboardRoot.innerHTML = `<p class="error-message">${message}</p>`;
});

window.addEventListener("beforeunload", () => {
  galaxy.destroy();
});
