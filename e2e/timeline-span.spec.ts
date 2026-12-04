import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('timeline bars measure years under the scenario', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./?x=12&y=4&z=10');
  const chart = page.getByRole('img', { name: /elapsed years before today/i });
  await expect(chart).toContainText('After Q-Day');
  await expect(page.locator('.harvest-bar-wrap')).toContainText('Bar widths represent years');
  for (const years of [10, 20]) {
    await page.locator('#z-slider').fill(String(years));
    const widths = await chart.locator('div').evaluateAll(segments =>
      segments.map(segment => parseFloat((segment as HTMLElement).style.width)));
    expect(widths[1] / widths[0]).toBeCloseTo(years / 13);
    expect(widths.reduce((total, width) => total + width, 0)).toBeCloseTo(100);
  }
  const { violations } = await new AxeBuilder({ page }).include('.harvest-bar-wrap')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations).toEqual([]);
});
