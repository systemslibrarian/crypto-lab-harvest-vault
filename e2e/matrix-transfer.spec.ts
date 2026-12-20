import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('activating a sector dot carries its Q-Day to the calculator and brief', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./?x=10&y=1&z=4&sector=personal');
  const verdict = page.locator('article.verdict');
  await expect(verdict).toContainText('Risk in this scenario');
  const example = page.locator('#mosca details.checkpoint');
  await example.locator('summary').press('Enter');
  const dot = page.locator('.matrix-dot[data-matrix-sector="personal"]');
  await dot.focus();
  await expect(page.locator('#matrix-info')).toContainText('Z=8 ⇒ X+Y=11');
  const assumption = page.locator('.matrix-z-btn[data-matrix-z="12"]');
  await assumption.click();
  await expect(assumption).toBeFocused();
  await expect(assumption).toHaveAttribute('aria-pressed', 'true');
  await expect(example).toHaveAttribute('open', '');
  await expect(page.locator('#matrix-info')).not.toContainText('Z=8');
  await expect(verdict).toContainText('Z = 4 years');
  await expect(dot).toHaveAccessibleName(/Buffer in this scenario at Z=12/);
  await dot.focus();
  await expect(page.locator('#matrix-info')).toContainText('Z=12 ⇒ X+Y=11');
  await expect(page.locator('#matrix-info')).toContainText('Buffer in this scenario');
  await expect(page.locator('#matrix-info')).toContainText('1 spare year(s)');
  await dot.press('Enter');
  await expect(page.locator('.sector-tab[data-sector="personal"]')).toBeFocused();
  await expect(page.locator('#z-slider')).toHaveValue('12');
  await expect(verdict).toContainText('Buffer in this scenario');
  await expect(page.locator('#brief-pre')).toContainText('1 spare year(s)');
  await expect(page).toHaveURL(/[?&]z=12(?:&|$)/);
  const scan = await new AxeBuilder({ page }).include('article.verdict')
    .withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(scan.violations).toEqual([]);
});
