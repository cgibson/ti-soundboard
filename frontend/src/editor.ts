import { saveConfig } from "./api";
import type { ConfigResponse } from "./types";
import { AudioManager } from "./audioManager";
import { renderSoundboard } from "./soundboard";

const USER_SOUNDS_PREFIX = "/user-sounds/";

type RawButton = {
  text: string;
  soundfile: string;
  image: string | null;
  text_color: string;
  button_color: string;
};

type RawConfig = {
  title: string;
  buttons: RawButton[];
};

function rawFromConfig(c: ConfigResponse): RawConfig {
  return {
    title: c.title,
    buttons: c.buttons.map((b) => ({
      text: b.text,
      soundfile: b.sound_url,
      image: null,
      text_color: b.text_color,
      button_color: b.button_color,
    })),
  };
}

export function createEditor(
  root: HTMLElement,
  config: ConfigResponse,
  audioManager: AudioManager,
): HTMLElement {
  const overlay = document.createElement("div");
  overlay.className = "editor-overlay";

  const panel = document.createElement("div");
  panel.className = "editor-panel";

  const raw = rawFromConfig(config);

  function renderEditor() {
    panel.innerHTML = "";

    const header = document.createElement("div");
    header.className = "editor-header";

    const title = document.createElement("h2");
    title.textContent = "Edit Soundboard";
    header.appendChild(title);

    const closeBtn = document.createElement("button");
    closeBtn.className = "editor-close";
    closeBtn.textContent = "✕";
    closeBtn.addEventListener("click", () => overlay.remove());
    header.appendChild(closeBtn);
    panel.appendChild(header);

    // Title
    const titleRow = document.createElement("div");
    titleRow.className = "editor-row";
    const titleLabel = document.createElement("label");
    titleLabel.textContent = "Title";
    titleRow.appendChild(titleLabel);
    const titleInput = document.createElement("input");
    titleInput.type = "text";
    titleInput.value = raw.title;
    titleInput.addEventListener("input", () => {
      raw.title = titleInput.value;
    });
    titleRow.appendChild(titleInput);
    panel.appendChild(titleRow);

    // Buttons
    const buttonsHeader = document.createElement("div");
    buttonsHeader.className = "editor-buttons-header";
    buttonsHeader.textContent = "Buttons";
    panel.appendChild(buttonsHeader);

    raw.buttons.forEach((btn, i) => {
      const card = document.createElement("div");
      card.className = "editor-card";

      // Text
      const textInput = document.createElement("input");
      textInput.type = "text";
      textInput.value = btn.text;
      textInput.placeholder = "Button text";
      textInput.addEventListener("input", () => {
        btn.text = textInput.value;
      });
      card.appendChild(textInput);

      // Color row
      const colorRow = document.createElement("div");
      colorRow.className = "editor-color-row";

      const bgColor = document.createElement("input");
      bgColor.type = "color";
      bgColor.value = btn.button_color;
      bgColor.title = "Button color";
      bgColor.addEventListener("input", () => {
        btn.button_color = bgColor.value;
      });
      colorRow.appendChild(bgColor);

      const textColor = document.createElement("input");
      textColor.type = "color";
      textColor.value = btn.text_color;
      textColor.title = "Text color";
      textColor.addEventListener("input", () => {
        btn.text_color = textColor.value;
      });
      colorRow.appendChild(textColor);

      const colorLabel = document.createElement("span");
      colorLabel.className = "editor-color-label";
      colorLabel.textContent = "bg / text";
      colorRow.appendChild(colorLabel);
      card.appendChild(colorRow);

      // Sound file
      const soundRow = document.createElement("div");
      soundRow.className = "editor-sound-row";

      const soundName = document.createElement("span");
      soundName.className = "editor-sound-name";
      soundName.textContent = btn.soundfile;
      soundRow.appendChild(soundName);

      const uploadBtn = document.createElement("button");
      uploadBtn.className = "editor-upload-btn";
      uploadBtn.textContent = "📁";
      uploadBtn.title = "Upload sound file";
      const fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.accept = "audio/*";
      fileInput.style.display = "none";
      fileInput.addEventListener("change", async () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        const buf = await file.arrayBuffer();
        const filename = `user_${Date.now()}_${file.name}`;
        const url = USER_SOUNDS_PREFIX + filename;
        const cache = await caches.open("sounds-v1");
        await cache.put(url, new Response(buf, {
          headers: { "Content-Type": file.type || "audio/mpeg" },
        }));
        btn.soundfile = url;
        soundName.textContent = file.name;
      });
      uploadBtn.appendChild(fileInput);
      uploadBtn.addEventListener("click", () => fileInput.click());
      soundRow.appendChild(uploadBtn);
      card.appendChild(soundRow);

      // Action buttons
      const actions = document.createElement("div");
      actions.className = "editor-actions";

      const upBtn = document.createElement("button");
      upBtn.textContent = "↑";
      upBtn.title = "Move up";
      upBtn.disabled = i === 0;
      upBtn.addEventListener("click", () => {
        if (i > 0) {
          [raw.buttons[i - 1], raw.buttons[i]] = [raw.buttons[i], raw.buttons[i - 1]];
          renderEditor();
        }
      });
      actions.appendChild(upBtn);

      const downBtn = document.createElement("button");
      downBtn.textContent = "↓";
      downBtn.title = "Move down";
      downBtn.disabled = i === raw.buttons.length - 1;
      downBtn.addEventListener("click", () => {
        if (i < raw.buttons.length - 1) {
          [raw.buttons[i], raw.buttons[i + 1]] = [raw.buttons[i + 1], raw.buttons[i]];
          renderEditor();
        }
      });
      actions.appendChild(downBtn);

      const removeBtn = document.createElement("button");
      removeBtn.textContent = "✕";
      removeBtn.className = "editor-remove-btn";
      removeBtn.title = "Remove button";
      removeBtn.addEventListener("click", () => {
        raw.buttons.splice(i, 1);
        renderEditor();
      });
      actions.appendChild(removeBtn);

      card.appendChild(actions);
      panel.appendChild(card);
    });

    // Add button
    const addBtn = document.createElement("button");
    addBtn.className = "editor-add-btn";
    addBtn.textContent = "+ Add Button";
    addBtn.addEventListener("click", () => {
      raw.buttons.push({
        text: "New",
        soundfile: "",
        image: null,
        text_color: "#f0f0f0",
        button_color: "#666666",
      });
      renderEditor();
    });
    panel.appendChild(addBtn);

    // Save
    const saveBtn = document.createElement("button");
    saveBtn.className = "editor-save-btn";
    saveBtn.textContent = "💾 Save & Apply";
    saveBtn.addEventListener("click", async () => {
      saveBtn.disabled = true;
      saveBtn.textContent = "Saving…";
      try {
        const updated = await saveConfig(raw);
        renderSoundboard(root, updated, audioManager);
        overlay.remove();
      } catch (e) {
        saveBtn.textContent = "Error saving";
        console.error(e);
      }
    });
    panel.appendChild(saveBtn);
  }

  renderEditor();
  overlay.appendChild(panel);
  return overlay;
}
