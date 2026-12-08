import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('sector comparisons remain legible and selectable at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('./');
  const matrix = page.locator('#matrix-grid');
  const personal = matrix.getByRole('button', { name: /Personal/ });
  const classified = matrix.getByRole('button', { name: /Government/ });
  for (const dot of await matrix.getByRole('button').all()) {
    expect(await dot.evaluate(button => {
      const box = button.getBoundingClientRect();
      const container = button.closest('#matrix-grid')!.getBoundingClientRect();
      return box.left >= container.left && box.right <= container.right && button.scrollWidth <= button.clientWidth;
    })).toBe(true);
  }
  await expect(personal).toContainText('X=10, Y=1');
  await expect(classified).toContainText('X=30, Y=10');
  await page.getByRole('button', { name: /Z = 12 yr/ }).click();
  await expect(personal).toHaveAccessibleName(/Buffer in this scenario/);
  await expect(classified).toHaveAccessibleName(/Risk in this scenario/);
  const scan = await new AxeBuilder({ page }).include('#matrix-grid')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(scan.violations).toEqual([]);
  await personal.click();
  await expect(page.locator('#z-slider')).toHaveValue('12');
});
