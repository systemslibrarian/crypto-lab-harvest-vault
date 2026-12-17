import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('the Ring-LWE support size is explained before any capture', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('.');
  const lesson = page.getByRole('heading', { name: 'PROVE IT: CAPTURE A HANDSHAKE, THEN UPGRADE' })
    .locator('..');
  const support = lesson.getByText('Toy Ring-LWE support size.', { exact: true }).locator('..');
  await expect(support).toContainText('5 possible values');
  await expect(support.locator('sup')).toHaveText(['256', '179']);
  await expect(support).toContainText('probabilities differ');
  await expect(support).toContainText('The exhibit measures no lattice attack cost');
  await expect(lesson.getByRole('button', { name: 'Run Q-Day' })).toBeDisabled();
  const { violations } = await new AxeBuilder({ page }).include('#ring-lwe-support')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations).toEqual([]);
});

test('the HNDL target and signing-key compromise have separate threat rows', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 850 });
  await page.goto('.');
  const table = page.locator('.threat-model');
  const target = table.locator('.tm-row').filter({ has: page.getByText('Confidentiality target', { exact: true }) });
  await expect(target.locator('dd')).toContainText('key establishment');
  await expect(target.locator('dd')).not.toContainText(/signature/i);
  const signature = table.locator('.tm-row').filter({ has: page.getByText('Separate authentication risk', { exact: true }) });
  await expect(signature.locator('dd')).toContainText('future impersonation or forged signatures');
  await expect(signature.locator('dd')).toContainText('when separate key material protected it');
  const { violations } = await new AxeBuilder({ page }).include('.threat-model')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations).toEqual([]);
});

for (const width of [1280, 390, 320]) {
  test(`recorded-traffic quiz rejects classical PFS and explains both outcomes at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('.');
    const question = page.locator('.quiz-q').nth(2);
    await question.locator('button[data-opt="1"]').click();
    await expect(question.locator('.quiz-explain.bad')).toContainText('Not quite.');
    await expect(question.locator('.quiz-explain')).toContainText('long-term-key compromise');
    await expect(question.locator('.quiz-explain')).toContainText('recorded ephemeral public exchange');
    await question.locator('button[data-opt="0"]').click();
    await expect(question.locator('.quiz-explain.good')).toContainText('Correct.');
    await expect(question.locator('.quiz-explain')).toContainText('present at collection');
    const pfs = page.locator('.mitigation-card').filter({ hasText: 'DEPLOY PERFECT FORWARD SECRECY' });
    await pfs.locator('summary').click();
    await expect(pfs).toContainText('does not stop a quantum attacker');
    await expect(pfs).toContainText('An independent, high-entropy secret already mixed into the key schedule can still matter');
    await expect(page.locator('#brief-pre')).toContainText('A high-entropy secret already mixed into the key schedule');
    await expect(page.locator('#brief-pre')).toContainText('Deleting local data cannot erase a copy already held elsewhere');
    await expect(page.locator('#brief-pre')).toContainText('long-term-key compromise, not solving recorded ephemeral');
    await expect(page.locator('#brief-pre')).not.toContainText('after forward secrecy / hybrid key exchange is deployed is safe');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('the planning quiz distinguishes early and late records in an at-risk schedule', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./?x=6&y=5&z=10');
  const verdict = page.locator('article.verdict');
  await expect(verdict).toContainText('4 years before the assumed Q-Day');
  await expect(verdict).toContainText('migration finishes stay sensitive 1 year(s) past Q-Day');

  const question = page.locator('.quiz-q').filter({ hasText: 'What does Mosca’s planning inequality say?' });
  await question.getByRole('button', { name: /X \+ Y \(11\)/ }).press('Enter');
  const feedback = question.locator('.quiz-explain.good');
  await expect(feedback).toContainText('ages out in year 6');
  await expect(feedback).toContainText('until about year 11');
  await expect(feedback).toContainText('capture, keep and later decrypt the traffic');
  const checkpoint = page.locator('details').filter({ hasText: 'data must stay secret 30 years' });
  await checkpoint.locator('summary').press('Enter');
  await expect(checkpoint).toContainText('25 years past Q-Day');
  await expect(checkpoint).toContainText('record, keep and later decrypt the traffic');

  const { violations } = await new AxeBuilder({ page }).include('.quiz-q').include('#mosca details')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations).toEqual([]);
});

test('migration quiz subtracts the Q-Day estimate from both timelines', async ({ page }) => {
  await page.goto('.');
  const question = page.locator('.quiz-q').filter({ hasText: 'Org A finishes migration' });
  await question.getByRole('button', { name: /Org A —/ }).click();
  const explanation = question.locator('.quiz-explain.good');
  await expect(explanation).toContainText('30 + 3 − 10 = 23 years');
  await expect(explanation).toContainText('30 + 9 − 10 = 29 years');
  await page.getByRole('button', { name: 'Reset quiz' }).click();
  await expect(question.locator('.quiz-explain')).toHaveCount(0);
});

test('the myths distinguish possible collection from a recorded session', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('.');
  const myths = page.locator('#myths');
  await expect(myths).toContainText('If an adversary records a session');
  await expect(myths).toContainText('record and retain traffic protected by quantum-vulnerable key establishment');
  await expect(myths).toContainText('must still be confidential');
  await expect(myths).toContainText('An elliptic-curve signature by itself does not expose old ciphertext.');
  const checkpoint = page.locator('details').filter({ hasText: 'can deploying PQC today protect traffic captured last year?' });
  await checkpoint.locator('summary').click();
  await expect(checkpoint).toContainText('actually negotiate suitable quantum-resistant key establishment');
  const { violations } = await new AxeBuilder({ page }).include('#myths')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations).toEqual([]);
});
