import { expect, test } from '@playwright/test';

test('the panel and copyable brief distinguish both deadlines across the boundary', async ({ page }) => {
  await page.goto('./?x=6&y=4&z=10');
  for (const [id, value] of [['y-slider','4'], ['z-slider','10']]) await page.locator('#'+id).fill(value);
  for (const x of [2, 6, 10]) {
    await page.locator('#x-slider').fill(String(x));
    for (const panel of [page.locator('article.verdict'), page.locator('#brief-pre')]) {
      await expect(panel).toContainText('Latest start to finish migration by Q-Day: 2032');
      await expect(panel).toContainText('Latest start for the last classical data to age out by Q-Day: '+(2032-x));
      await expect(panel).toContainText(x === 6 ? 'exactly zero spare years' : x === 10 ? '4 year(s) past' : '4 spare year(s)');
    }
  }
});

test('the lesson scopes collection, the classroom model and the planning brief', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.urgent-reality')).toContainText('record and retain');
  await expect(page.locator('.urgent-reality')).toContainText('no evidence');
  await expect(page.locator('.capture-scale')).toContainText('Module-LWE-based ML-KEM');
  await expect(page.locator('#brief-pre')).toContainText('severity bands are teaching heuristics');
});
