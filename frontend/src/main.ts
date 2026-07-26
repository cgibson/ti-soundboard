import { GalaxyBackground } from "./galaxyBackground";
import { initSoundboard } from "./soundboard";
import { createEditor } from "./editor";
import "./styles.css";

const app = document.querySelector<HTMLElement>("#app");
if (!app) {
  throw new Error("Missing #app root element");
}

const galaxy = new GalaxyBackground(document.body);
const soundboardRoot = document.createElement("div");
soundboardRoot.className = "soundboard-shell";
app.appendChild(soundboardRoot);

// Pitch controls — bottom center bar
const pitchBar = document.createElement("div");
pitchBar.className = "pitch-bar";

const pitchDown = document.createElement("button");
pitchDown.className = "pitch-btn";
pitchDown.textContent = "♭";
pitchDown.title = "Pitch down (1 semitone)";
pitchDown.setAttribute("aria-label", "Pitch down");

const pitchReset = document.createElement("button");
pitchReset.className = "pitch-btn pitch-reset";
pitchReset.textContent = "♮";
pitchReset.title = "Reset pitch";
pitchReset.setAttribute("aria-label", "Reset pitch");

const pitchUp = document.createElement("button");
pitchUp.className = "pitch-btn";
pitchUp.textContent = "♯";
pitchUp.title = "Pitch up (1 semitone)";
pitchUp.setAttribute("aria-label", "Pitch up");

const pitchDisplay = document.createElement("span");
pitchDisplay.className = "pitch-display";
pitchDisplay.textContent = "♮ ±0";

pitchBar.append(pitchDown, pitchReset, pitchUp, pitchDisplay);
document.body.appendChild(pitchBar);

function showPitch(cents: number): void {
  const sign = cents >= 0 ? "+" : "";
  const icon = cents === 0 ? "♮" : cents > 0 ? "♯" : "♭";
  pitchDisplay.textContent = `${icon} ${sign}${cents / 100}`;
}

// Gear button for editor
const gearBtn = document.createElement("button");
gearBtn.className = "gear-btn";
gearBtn.textContent = "⚙";
gearBtn.title = "Edit soundboard";
gearBtn.setAttribute("aria-label", "Edit soundboard");
app.appendChild(gearBtn);

void initSoundboard(soundboardRoot).then(({ audioManager, config }) => {
  // Open editor on gear click
  gearBtn.addEventListener("click", () => {
    const overlay = createEditor(soundboardRoot, config, audioManager);
    document.body.appendChild(overlay);
  });

  // Pitch button handlers
  pitchDown.addEventListener("click", () => {
    audioManager.setPitch(audioManager.getPitch() - 100);
    showPitch(audioManager.getPitch());
  });

  pitchUp.addEventListener("click", () => {
    audioManager.setPitch(audioManager.getPitch() + 100);
    showPitch(audioManager.getPitch());
  });

  pitchReset.addEventListener("click", () => {
    audioManager.resetPitch();
    showPitch(0);
  });

  // Keyboard bindings (desktop)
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
