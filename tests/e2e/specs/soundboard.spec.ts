import { expect, test } from "@playwright/test";

test("loads title and sound buttons", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Twilight Imperium Soundboard" })).toBeVisible();
  await expect(page.getByRole("button", { name: "War Sun" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Dreadnought" })).toBeVisible();
});

test("click plays sound", async ({ page }) => {
  await page.goto("/");
  const audioPromise = page.waitForEvent("console", {
    predicate: () => false,
    timeout: 1000,
  }).catch(() => null);

  await page.evaluate(() => {
    const original = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function patchedPlay() {
      (window as unknown as { __played: number }).__played =
        ((window as unknown as { __played?: number }).__played ?? 0) + 1;
      return original.call(this);
    };
  });

  await page.getByRole("button", { name: "War Sun" }).click();
  const played = await page.evaluate(() => (window as unknown as { __played?: number }).__played);
  expect(played).toBe(1);
  void audioPromise;
});

test("double-click allows overlapping playback", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    const original = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function patchedPlay() {
      (window as unknown as { __played: number }).__played =
        ((window as unknown as { __played?: number }).__played ?? 0) + 1;
      return original.call(this);
    };
  });

  const button = page.getByRole("button", { name: "War Sun" });
  await button.click();
  await button.click();
  const played = await page.evaluate(() => (window as unknown as { __played?: number }).__played);
  expect(played).toBe(2);
});

test("right-click cancels sound for button", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    HTMLMediaElement.prototype.play = () => Promise.resolve();
    (HTMLMediaElement.prototype as unknown as { pause: () => void }).pause = function pause() {
      (window as unknown as { __paused: number }).__paused =
        ((window as unknown as { __paused?: number }).__paused ?? 0) + 1;
    };
  });

  const button = page.getByRole("button", { name: "War Sun" });
  await button.click();
  await button.click({ button: "right" });
  const paused = await page.evaluate(() => (window as unknown as { __paused?: number }).__paused);
  expect(paused).toBeGreaterThan(0);
});

test("reload picks up config change", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(async () => {
    const response = await fetch("/api/config");
    const config = await response.json();
    config.buttons[0].text = "Reloaded Title";
    (window as unknown as { __mutatedConfig: unknown }).__mutatedConfig = config;
  });

  await page.route("**/api/reload", async (route) => {
    const config = await page.evaluate(
      () => (window as unknown as { __mutatedConfig: unknown }).__mutatedConfig,
    );
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(config),
    });
  });

  await page.getByRole("button", { name: "Reload Config" }).click();
  await expect(page.getByRole("button", { name: "Reloaded Title" })).toBeVisible();
});
