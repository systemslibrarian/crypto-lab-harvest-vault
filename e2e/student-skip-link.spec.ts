import { expect, test } from "@playwright/test";

for (const width of [390, 1280]) {
  test(`skip to content focuses the Harvest Vault lesson at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 840 });
    await page.goto("./");
    await expect(page.getByRole("main")).toBeVisible();
    const skip = page.getByRole("link", { name: /^Skip to (main )?content$/ });
    await expect(skip.first()).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(skip.first()).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#app")).toBeFocused();
    await expect(page).toHaveURL(/#app$/);
    await expect(skip).toHaveCount(1);
  });
}
