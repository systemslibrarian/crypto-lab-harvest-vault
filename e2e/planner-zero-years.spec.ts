import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('the planner preserves zero-year confidentiality and migration inputs', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./?sector=custom&x=0&y=10&z=10#mosca');
  const x = page.locator('#x-slider');
  const y = page.locator('#y-slider');
  const verdict = page.locator('article.verdict .verdict-line');
  const brief = page.locator('#brief-pre');

  await expect(x).toHaveValue('0');
  await expect(x).toHaveAttribute('aria-valuemin', '0');
  await expect(verdict).toHaveText('Zero-year buffer in this scenario');
  await expect(brief).toContainText('X + Y = 10');
  await x.press('ArrowRight');
  await expect(verdict).toHaveText('Risk in this scenario');
  await x.press('Home');
  await y.press('Home');
  await expect(y).toHaveValue('0');
  await expect(y).toHaveAttribute('aria-valuemin', '0');
  await expect(verdict).toHaveText('Buffer in this scenario');
  await expect(brief).toContainText('X + Y = 0');
  await expect(page).toHaveURL(/[?&]y=0(?:&|#)/);
  await page.reload();
  await expect(x).toHaveValue('0');
  await expect(y).toHaveValue('0');
  await expect(verdict).toHaveText('Buffer in this scenario');

  const scan = await new AxeBuilder({ page }).include('#mosca').include('#brief')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(scan.violations).toEqual([]);
});
