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

void initSoundboard(soundboardRoot).catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Failed to initialize soundboard";
  soundboardRoot.innerHTML = `<p class="error-message">${message}</p>`;
});

window.addEventListener("beforeunload", () => {
  galaxy.destroy();
});
