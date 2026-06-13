import { describe, expect, it } from "vitest";
import { AudioManager } from "./audioManager";
import {
  applyButtonColors,
  createSoundButton,
  hexToRgba,
  renderSoundboard,
} from "./soundboard";
import type { ConfigResponse } from "./types";

const sampleConfig: ConfigResponse = {
  title: "Twilight Imperium Soundboard",
  buttons_horizontal: 3,
  buttons: [
    {
      text: "One",
      soundfile: "one.wav",
      image: null,
      text_color: "#f0f0f0",
      button_color: "#666666",
      sound_url: "/sounds/one.wav",
      image_url: null,
    },
    {
      text: "Two",
      soundfile: "two.wav",
      image: "two.png",
      text_color: "#ffffff",
      button_color: "#aa0000",
      sound_url: "/sounds/two.wav",
      image_url: "/icons/two.png",
    },
  ],
};

describe("soundboard rendering", () => {
  it("sets grid columns from buttons_horizontal", () => {
    const root = document.createElement("div");
    renderSoundboard(root, sampleConfig, new AudioManager());
    const grid = root.querySelector(".soundboard-grid") as HTMLElement;
    expect(grid.style.gridTemplateColumns).toBe("repeat(3, minmax(0, 1fr))");
  });

  it("renders text when no image_url", () => {
    const button = createSoundButton(sampleConfig.buttons[0], 0, new AudioManager());
    expect(button.textContent).toBe("One");
    expect(button.querySelector("img")).toBeNull();
  });

  it("renders image when image_url is set", () => {
    const button = createSoundButton(sampleConfig.buttons[1], 1, new AudioManager());
    const img = button.querySelector("img");
    expect(img).not.toBeNull();
    expect(img?.getAttribute("src")).toBe("/icons/two.png");
  });

  it("applies default colors when values are empty", () => {
    const el = document.createElement("button");
    applyButtonColors(el, {
      ...sampleConfig.buttons[0],
      text_color: "",
      button_color: "",
    });
    expect(el.style.color).toBeTruthy();
    expect(el.style.borderColor).toBeTruthy();
    expect(el.style.backgroundColor).toContain("rgba");
  });

  it("converts hex to rgba", () => {
    expect(hexToRgba("#ff0000", 0.5)).toBe("rgba(255, 0, 0, 0.5)");
    expect(hexToRgba("#f00", 0.25)).toBe("rgba(255, 0, 0, 0.25)");
  });
});
