import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('the timeline keeps an out-of-range Q-Day estimate in view', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('./?z=20');
  const estimate = page.locator('#timeline-qday');
  const marker = page.locator('#qday-marker');
  await expect(estimate).toHaveText('Q-Day estimate (2046) falls after the timeline’s last year (2035).');
  await expect(marker).toBeHidden();
  await page.locator('#z-slider').fill('8');
  await expect(estimate).toHaveText('Q-Day estimate (2034).');
  await expect(marker).toBeVisible();
  const position = await marker.evaluate(element => parseFloat(element.style.left));
  expect(position).toBeCloseTo((2034 - 2013) / (2035 - 2013) * 100);
  await page.setViewportSize({ width: 390, height: 850 });
  await page.locator('#z-slider').fill('20');
  await expect(estimate).toBeVisible();
  await expect(estimate).toContainText('2046');
});

test('the timeline labels quantum estimates as projections', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('.');
  const timeline = page.locator('#timeline');
  const detail = timeline.locator('#timeline-details');
  await timeline.getByRole('button', { name: /Google: ECC-256 resource estimate/ }).click();
  await expect(detail).toContainText('models a circuit for secp256k1');
  await expect(detail).toContainText('physical error rate of 0.1%');
  await expect(detail.getByRole('link')).toHaveAttribute('href', 'https://arxiv.org/abs/2603.28846');
  await timeline.getByRole('button', { name: /Oratomic: RSA-2048 resource estimate/ }).click();
  await expect(detail).toContainText('about 102,000 physical qubits and 97 days');
  await expect(detail.getByRole('link')).toHaveAttribute('href', 'https://arxiv.org/abs/2603.28627');
  await timeline.getByRole('button', { name: /Gidney: RSA-2048/ }).click();
  await expect(detail).toContainText('trades longer runtime for fewer qubits');
  await expect(detail.getByRole('link')).toHaveAttribute('href', 'https://arxiv.org/abs/2505.15917');
});

test('the Mosca timeline entry cites the 2013 workshop proceedings', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./#timeline');
  const event = page.getByRole('button', { name: /Mosca/ }).filter({ visible: true });
  await event.press('Enter');
  const detail = page.locator('#timeline-details');
  await expect(detail).toContainText('2013');
  await expect(detail).toContainText('X + Y > Z');
  await expect(detail.getByRole('link', { name: /ETSI Quantum-Safe-Crypto Workshop/ })).toHaveAttribute(
    'href', 'https://docbox.etsi.org/Workshop/2013/201309_CRYPTO/e-proceedings_Crypto_2013.pdf#page=26',
  );
  await expect(detail).toBeFocused();
  const scan = await new AxeBuilder({ page }).include('#timeline')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(scan.violations).toEqual([]);
});

test('timeline bars measure years under the scenario', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./?x=12&y=4&z=10');
  const chart = page.locator('#harvest-bar');
  await expect(chart).toHaveAccessibleName('Modeled time periods');
  await expect(page.locator('#timeline-details h3')).toHaveText('2026 planning baseline');
  await expect(chart).toContainText('After Q-Day');
  await expect(page.locator('.harvest-bar-wrap')).toContainText('Bar widths represent years');
  for (const [years, qDay, horizon] of [[1, 2027, 2035], [10, 2036, 2041], [20, 2046, 2051]]) {
    await page.locator('#z-slider').fill(String(years));
    await expect(chart).toHaveAccessibleDescription(
      `2013–2026 before the planning baseline: 13 years. 2026–${qDay} until modeled Q-Day: ${years} ${years === 1 ? 'year' : 'years'}. ${qDay}–${horizon} after modeled Q-Day: ${horizon - qDay} years.`,
    );
    await expect(page.locator('#harvest-period-values')).toBeVisible();
    const widths = await chart.locator('div').evaluateAll(segments =>
      segments.map(segment => parseFloat((segment as HTMLElement).style.width)));
    expect(widths[1] / widths[0]).toBeCloseTo(years / 13);
    expect(widths[2] / widths[0]).toBeCloseTo((horizon - qDay) / 13);
    expect(widths.reduce((total, width) => total + width, 0)).toBeCloseTo(100);
  }
  const { violations } = await new AxeBuilder({ page }).include('.harvest-bar-wrap')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations).toEqual([]);
});

test('timeline distinguishes a capture scenario from evidence and dates the NIST submissions', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./#timeline');
  const detail = page.locator('#timeline-details');
  await expect(detail).toContainText('Someone with access could record and retain encrypted traffic');
  await expect(detail).toContainText('A signature compromise alone does not expose past session keys.');
  await expect(detail).toContainText('This timeline provides no evidence of actual collection.');
  await expect(detail.getByRole('link', { name: /NIST IR 8547 final/ })).toHaveAttribute(
    'href', 'https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf#page=16',
  );

  const call = page.getByRole('button', { name: /NIST PQC process begins/ }).filter({ visible: true });
  await call.press('Enter');
  await expect(detail).toContainText('In 2017 it received 82 submissions and announced 69 first-round candidates.');
  await expect(call).toHaveAttribute('aria-current', 'true');
  await expect(detail).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(detail.getByRole('link', { name: /NIST Post-Quantum Cryptography Standardization Timeline/ })).toBeFocused();
  const result = await new AxeBuilder({ page }).include('#timeline')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(result.violations).toEqual([]);
});

test('moving Q-Day later gives more slack while migration duration stays fixed', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./?x=4&y=2&z=4#timeline');
  const marker = page.getByRole('button', { name: /Q-Day planning scenario \(2033\)/ }).filter({ visible: true });
  await marker.press('Enter');
  const detail = page.locator('#timeline-details');
  await expect(detail).toBeFocused();
  await expect(detail).toContainText('2033 means Z = 7 years');
  await expect(detail).toContainText('the same confidentiality lifetime X and migration duration Y');
  await expect(detail).toContainText('three more years of schedule slack than a 2030 Q-Day');

  const verdict = page.locator('article.verdict');
  await expect(verdict).toContainText('Risk in this scenario');
  await expect(verdict).toContainText('Latest start to finish migration by Q-Day: 2028');
  await expect(verdict).toContainText('Latest start for the last classical data to age out by Q-Day: 2024');
  await page.locator('#z-slider').fill('7');
  await expect(page.locator('#x-slider')).toHaveValue('4');
  await expect(page.locator('#y-slider')).toHaveValue('2');
  await expect(verdict).toContainText('Buffer in this scenario');
  await expect(verdict).toContainText('Latest start to finish migration by Q-Day: 2031');
  await expect(verdict).toContainText('Latest start for the last classical data to age out by Q-Day: 2027');
});

test('the federal migration order distinguishes a proposed contractor rule', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./#timeline');
  const timeline = page.locator('#timeline');
  await timeline.getByRole('button', { name: /federal post-quantum migration order/i }).filter({ visible: true }).press('Enter');
  const detail = timeline.locator('#timeline-details');
  await expect(detail).toBeFocused();
  await expect(detail).toContainText('directs the FAR Council to publish a proposed rule');
  await expect(detail).toContainText('would require covered contractors');
  await expect(detail.getByRole('link', { name: /Executive Order 14412/ })).toHaveAttribute(
    'href', 'https://www.whitehouse.gov/presidential-actions/2026/06/securing-the-nation-against-advanced-cryptographic-attacks/',
  );
  const scan = await new AxeBuilder({ page }).include('#timeline')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(scan.violations).toEqual([]);
});
