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

test('a pending brief copy announces the earlier profile after a preset replaces the panel', async ({ page }) => {
  await page.goto('./?sector=library&z=10#brief');
  await page.evaluate(() => {
    Object.defineProperty(navigator.clipboard, 'writeText', {
      configurable: true,
      value: (text: string) => {
        document.body.dataset.queuedCopy = text;
        return new Promise<void>(resolve => window.addEventListener('finish-audit-copy', () => resolve(), { once: true }));
      },
    });
  });

  await page.getByLabel('Inventory recency').selectOption('Supported by evidence');
  await page.getByRole('button', { name: 'Copy brief' }).press('Enter');
  await expect(page.locator('body')).toHaveAttribute('data-queued-copy', /Inventory recency: Supported by evidence/);
  await expect(page.locator('body')).toHaveAttribute('data-queued-copy', /Latest start to finish migration by Q-Day: 2032/);

  const preset = page.getByRole('button', { name: 'Gov/Classified', exact: true });
  await preset.press('Enter');
  await expect(page.locator('#brief-pre')).toContainText('Inventory recency: Not recorded');
  await expect(page.locator('#brief-pre')).toContainText('Latest start to finish migration by Q-Day: 2026');
  await page.evaluate(() => window.dispatchEvent(new Event('finish-audit-copy')));
  await expect(page.locator('#copy-brief-status')).toHaveText('Earlier result copied — copy again for current values');
  await expect(preset).toBeFocused();
});
