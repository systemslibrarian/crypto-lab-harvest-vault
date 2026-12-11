import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('the copy result identifies a snapshot superseded during the write', async ({ page }) => {
  await page.goto('./?x=6&y=4&z=10');
  await page.evaluate(() => {
    const write = (text: string) => {
      document.body.dataset.queuedCopy = text;
      return new Promise<void>(resolve => window.addEventListener('finish-audit-copy', () => resolve(), { once: true }));
    };
    Object.defineProperty(navigator.clipboard, 'writeText', { configurable: true, value: write });
  });
  const slider = page.locator('#z-slider');
  const brief = page.locator('#copy-brief');
  const current = page.locator('#brief-pre');
  const status = page.locator('#copy-brief-status');

  await brief.press('Enter');
  await expect(page.locator('body')).toHaveAttribute('data-queued-copy', /Zero-year buffer/);
  await slider.fill('11');
  await expect(current).toContainText('Buffer in this scenario');
  await expect(current).toContainText('Latest start to finish migration by Q-Day: 2033');
  await page.evaluate(() => window.dispatchEvent(new Event('finish-audit-copy')));
  await expect(status).toHaveRole('status');
  await expect(status).toHaveText('Earlier result copied — copy again for current values');
  await expect(brief).toHaveAccessibleName('Copy brief');

  await brief.press('Enter');
  await expect(page.locator('body')).toHaveAttribute('data-queued-copy', /Latest start to finish migration by Q-Day: 2033/);
  await page.evaluate(() => window.dispatchEvent(new Event('finish-audit-copy')));
  await expect(status).toHaveText('Copied!');
  await expect(brief).toBeFocused();
  const { violations } = await new AxeBuilder({ page }).include('#brief .brief-actions')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations).toEqual([]);
});
