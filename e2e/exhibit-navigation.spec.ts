import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { observeCurrentExhibit } from '../src/exhibit-navigation.ts';

test('clears the current exhibit when scrolling outside the reading band', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.setContent(`<!doctype html><html lang="en"><head><title>Exhibits</title>
    <style>body{margin:0} nav{position:fixed;top:0} header,section,footer{height:720px}</style></head>
    <body><nav aria-label="Exhibits">
    <a class="step-link" data-step="schedule" href="#schedule">Schedule</a>
    <a class="step-link" data-step="brief" href="#brief">Risk brief</a>
    </nav><header><h1>Planning</h1></header><main>
    <section id="schedule"><h2>Schedule</h2></section>
    <section id="brief"><h2>Risk brief</h2></section>
    </main><footer>End of lesson</footer></body></html>`);
  await page.evaluate(() => { window.scrollTo(0, 0); });
  await page.evaluate(observeCurrentExhibit);
  const selection = page.locator('nav [aria-current="true"]');
  await expect(selection).toHaveCount(0);

  await page.evaluate(() => window.scrollTo(0, document.querySelector('#schedule')!.getBoundingClientRect().top + window.scrollY));
  await expect(selection).toHaveText('Schedule');

  await page.evaluate(() => window.scrollTo(0, document.querySelector('#brief')!.getBoundingClientRect().top + window.scrollY));
  await expect(selection).toHaveText('Risk brief');

  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(selection).toHaveCount(0);
  expect((await new AxeBuilder({ page }).include('nav')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations).toEqual([]);
});
