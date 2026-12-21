import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('sector examples distinguish schedule shortfalls from actual traffic exposure', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./?x=10&y=4');
  const scenarios = page.locator('#scenario-strip .sc-verdict');
  await expect(scenarios).toHaveText(Array(3).fill('Risk in this scenario'));
  const dateClaim = page.locator('.myth-card').filter({ hasText: 'exactly 2030' });
  await expect(dateClaim).toContainText('every scenario has a schedule shortfall');
  await expect(dateClaim).toContainText('record, retain and later decrypt');
  await page.locator('#x-slider').fill('2');
  await expect(scenarios.first()).toHaveText('Risk in this scenario');
  await expect(scenarios.last()).toHaveText('Buffer in this scenario');

  const context = page.locator('.sector-context');
  await page.locator('.sector-tab[data-sector="government"]').click();
  await expect(context).toContainText('supplies no evidence that anyone has collected these communications');
  await page.locator('.sector-tab[data-sector="healthcare"]').click();
  await expect(context).toContainText('50-year preset is a classroom confidentiality assumption');
  await page.locator('.sector-tab[data-sector="legal"]').click();
  await expect(context).toContainText('40-year preset is a classroom confidentiality assumption');
  const { violations } = await new AxeBuilder({ page }).include('.sector-context').include('.myth-card')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations).toEqual([]);
});

test('library confidentiality and record retention are separate from the classroom preset', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./?x=5&y=6&z=8&sector=custom');
  const sector = page.locator('.sector-context');
  await expect(sector).toContainText('the end of the last classically protected record’s confidentiality lifetime');
  await page.locator('.sector-tab[data-sector="library"]').click();
  await expect(sector).toContainText('30-year preset is a classroom confidentiality assumption');
  await expect(sector).toContainText('Check retention requirements separately');
  await expect(sector.getByRole('link', { name: 'Florida Statutes §257.261' }))
    .toHaveAttribute('href', 'https://flsenate.gov/Laws/Statutes/2026/0257.261');
  await expect(sector.getByRole('link', { name: /ALA’s library management system/ }))
    .toHaveAttribute('href', 'https://www.ala.org/advocacy/privacy/guidelines/library-management-systems');
  await expect(page.getByText('This exercise creates a toy key exchange', { exact: false })).toHaveCount(1);
  const { violations } = await new AxeBuilder({ page }).include('.sector-context')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations).toEqual([]);
});

test('the panel and copyable brief distinguish both deadlines across the boundary', async ({ page }) => {
  await page.goto('./?x=6&y=4&z=10');
  for (const [id, value] of [['y-slider','4'], ['z-slider','10']]) await page.locator('#'+id).fill(value);
  for (const x of [2, 6, 10]) {
    await page.locator('#x-slider').fill(String(x));
    await expect(page.locator('article.verdict')).toContainText('The last records sent with quantum-vulnerable key establishment');
    await expect(page.locator('#brief-pre')).toContainText('The schedule models quantum-vulnerable key establishment until migration finishes.');
    for (const panel of [page.locator('article.verdict'), page.locator('#brief-pre')]) {
      await expect(panel).toContainText('Latest start to finish migration by Q-Day: 2032');
      await expect(panel).toContainText('Latest start for the last classical data to age out by Q-Day: '+(2032-x));
      await expect(panel).toContainText('Starting at the 2026 planning baseline');
      await expect(panel).toContainText(x === 6 ? 'exactly zero spare years' : x === 10 ? '4 year(s) past' : '4 spare year(s)');
    }
  }
});

test('the example counter pauses across a render and resumes without catch-up', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.install();
  await page.goto('./');
  const counter = page.locator('#traffic-counter');
  const toggle = page.locator('#toggle-traffic-counter');
  await page.clock.runFor(1000);
  await expect(toggle).toHaveText('Pause example counter');
  await toggle.press('Enter');
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveText('Resume example counter');
  const pausedVolume = Number(await counter.innerText());
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await page.clock.runFor(3000);
  await expect(counter).toHaveText(String(pausedVolume));
  await expect(toggle).toHaveText('Resume example counter');
  await toggle.press('Enter');
  await page.clock.runFor(1000);
  await expect(counter).toHaveText(String(pausedVolume + 23));
  await expect(toggle).toHaveText('Pause example counter');
  const { violations } = await new AxeBuilder({ page }).include('.counter-box')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations).toEqual([]);
});

test('the verdict dates baseline traffic separately from the end of migration', async ({ page }) => {
  await page.goto('./?x=6&y=4&z=5');
  const verdict = page.locator('article.verdict');
  const brief = page.locator('#brief-pre');
  await expect(verdict).toContainText('migration finishes stay sensitive 5 year(s) past Q-Day');
  await expect(verdict).toContainText('sent with quantum-vulnerable key establishment');
  await expect(verdict).toContainText('traffic keys can be recovered');
  for (const panel of [verdict, brief]) {
    await expect(panel).toContainText('in 2032, 1 year after the assumed Q-Day');
  }
  const qDay = page.locator('#z-slider');
  await qDay.press('ArrowRight');
  for (const panel of [verdict, brief]) {
    await expect(panel).toContainText('in 2032, at the assumed Q-Day');
  }
  await expect(verdict).toContainText('migration finishes stay sensitive 4 year(s) past Q-Day');
  await expect(brief).toContainText('Starting at the 2026 planning baseline is 4 year(s) past');
  await qDay.press('ArrowRight');
  for (const panel of [verdict, brief]) {
    await expect(panel).toContainText('in 2032, 1 year before the assumed Q-Day');
    await expect(panel).toContainText('Risk in this scenario');
  }
});

test('the lesson scopes collection, the classroom model and the planning brief', async ({ page }) => {
  await page.goto('./?x=3&y=2&z=4');
  await expect(page.locator('.urgent-reality')).toContainText('record and retain');
  await expect(page.locator('.urgent-reality')).toContainText('the last records sent under the old system stay sensitive for 1 year past that date');
  await expect(page.locator('.urgent-reality')).toContainText('no evidence');
  await expect(page.locator('article.verdict')).toContainText('Risk in this scenario');
  await page.locator('#z-slider').press('ArrowRight');
  await expect(page.locator('article.verdict')).toContainText('Zero-year buffer in this scenario');
  await page.locator('#z-slider').press('ArrowRight');
  await expect(page.locator('article.verdict')).toContainText('Buffer in this scenario');
  await expect(page.locator('.capture-scale')).toContainText('Module-LWE-based ML-KEM');
  await expect(page.locator('#brief-pre')).toContainText('severity bands are teaching heuristics');
});

test('the opening, narration and protocol cards state the limits of the scenario', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await expect(page.locator('#threat')).toContainText('would need to record and retain the traffic');
  await expect(page.locator('#threat')).toContainText('depends on the adversary’s access');
  await expect(page.locator('#threat')).toContainText('does not reveal past session keys');
  await expect(page.getByRole('img', { name: /Hypothetical three-act scenario/ })).toHaveAttribute(
    'aria-label', /could read it if they can recover its session keys/,
  );
  await expect(page.locator('.counter-box')).toContainText('Assumed input rate');
  await expect(page.locator('#protocols')).toContainText('encrypts a premaster secret');
  await expect(page.locator('#protocols')).toContainText('TLS 1.3 with ECDHE and no pre-shared key');
  await expect(page.locator('#protocols')).toContainText('recovering the ECDHE secret alone is insufficient');
  await page.locator('#protocols').getByText(/what does classical forward secrecy protect/).click();
  await expect(page.locator('#protocols')).toContainText('this no-PSK handshake has no other secret input');
  await expect(page.locator('#protocols')).toContainText('actually negotiate the profile');
  const scan = await new AxeBuilder({ page }).include('#threat').include('#protocols')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(scan.violations).toEqual([]);
});

test('evidence stays separate from the schedule and the NSA citation identifies the revision', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./?x=6&y=4&z=10');
  const brief = page.locator('#brief-pre');
  const verdict = page.locator('article.verdict');
  const original = await verdict.innerText();
  const evidence = page.getByLabel('Negotiated key-establishment profile');
  await expect(page.locator('#brief-evidence-note')).toContainText('leave the schedule verdict unchanged');
  await expect(brief).toContainText('The schedule gives a timing margin. Exposure also depends on which traffic was recorded and retained');
  await expect(evidence).toHaveValue('Not recorded');
  await evidence.selectOption('Supported by evidence');
  await expect(brief).toContainText('Negotiated key-establishment profile: Supported by evidence');
  await expect(verdict).toHaveText(original);
  await page.getByRole('button', { name: /CNSA 2.0 for new NSS acquisitions/ }).filter({ visible: true }).first().click();
  const detail = page.locator('#timeline-details');
  await expect(detail).toContainText('December 31, 2031');
  await expect(detail).toContainText('subject to exceptions');
  await expect(detail.getByRole('link')).toHaveAttribute('href', /2003071836/);
  await expect(evidence).toHaveValue('Supported by evidence');
  await page.locator('#reset-calc').click();
  await expect(evidence).toHaveValue('Not recorded');
  await expect(brief).not.toContainText('Supported by evidence');
  const scan = await new AxeBuilder({ page }).include('#brief').include('#timeline-details')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(scan.violations).toEqual([]);
});

test('the footer and source card scope the classroom forecast', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./?x=6&y=5&z=10');
  const footer = page.locator('.lab-scope');
  await expect(footer).toContainText('recorded and retained');
  await expect(footer).toContainText('synthetic session');
  const sourceCard = page.locator('.evidence-item').filter({ hasText: 'Mosca’s inequality' });
  await sourceCard.locator('summary').press('Enter');
  const moscaSource = sourceCard.getByRole('link', { name: /Michele Mosca, IEEE/ });
  await expect(moscaSource).toHaveAttribute('href', 'https://doi.org/10.1109/MSP.2018.3761723');
  await expect(sourceCard).toContainText('Illustrative');
  const verdict = page.locator('article.verdict');
  await expect(verdict).toContainText('Latest start to finish migration by Q-Day: 2031');
  await expect(verdict).toContainText('Latest start for the last classical data to age out by Q-Day: 2025');
  await expect(verdict).toContainText('1 year(s) past Q-Day');
  await expect(verdict).not.toContainText('data encrypted at the 2026 planning baseline outlives');

  const axe = await new AxeBuilder({ page })
    .include('.lab-scope')
    .include('article.verdict')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(axe.violations).toEqual([]);
});

test('the Q-Day survey describes expert opinions and leaves the scenario input to the student', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./?x=6&y=4&z=10');
  const source = page.locator('.evidence-item').filter({ hasText: 'Q-Day timing is genuinely uncertain' });
  await source.locator('summary').press('Enter');
  await expect(source).toContainText('factor a 2048-bit RSA modulus in under 24 hours');
  await expect(source).toContainText('Averaging the lower and upper ends of their answer ranges gives 28–49% within 10 years and 51–70% within 15 years');
  await expect(source).toContainText('§4.2.1 and Appendix A.4');
  await expect(source.getByRole('link')).toHaveAttribute('href', /quantum-threat-timeline-report-2025b/);
  await expect(page.locator('article.verdict')).toContainText('Zero-year buffer');
  await page.locator('#z-slider').press('ArrowRight');
  await expect(page.locator('article.verdict')).toContainText('Buffer in this scenario');
  const scan = await new AxeBuilder({ page }).include('#mosca').include('#evidence')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(scan.violations).toEqual([]);
});



test('hybrid mitigation and glossary qualify confidentiality and require profile evidence', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./?x=5&y=6&z=8');
  const card = page.locator('.mitigation-card', { hasText: '3. USE HYBRID CRYPTOGRAPHY' });
  await card.locator('summary').click();
  await expect(card).toContainText('A sound combiner aims to protect confidentiality if either component remains secure');
  await expect(card).toContainText('Peer authentication and fallback policy are separate requirements');
  const glossary = page.locator('#glossary');
  await expect(glossary).toContainText('Combining classical and post-quantum key establishment');
  await expect(glossary).toContainText('Module-LWE key-encapsulation mechanism derived from CRYSTALS-Kyber');
  await expect(page.locator('#brief-pre')).toContainText('Check that new connections negotiate the intended hybrid key-establishment profile');
  await expect(page.locator('#brief-pre')).toContainText('Latest start to finish migration by Q-Day: 2028');
  const scan = await new AxeBuilder({ page }).include('.mitigation-card').include('#glossary')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(scan.violations).toEqual([]);
});

test('the calculator and both copied outputs distinguish risk, zero buffer, and buffer', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./?x=6&y=4&z=10');
  const verdict = page.locator('article.verdict');
  await expect(page.locator('#mosca')).toContainText('Sector presets and color bands are classroom examples');
  for (const [x, result] of [[7, 'Risk in this scenario'], [6, 'Zero-year buffer in this scenario'], [1, 'Buffer in this scenario']] as const) {
    await page.locator('#x-slider').fill(String(x));
    await expect(verdict.locator('.verdict-line')).toHaveText(result);
    await expect(page.locator('#mosca-status')).toContainText(result);
    await expect(page.locator('#brief-pre')).toContainText(result);
    await page.locator('#copy-verdict').click();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain(result);
    await page.locator('#copy-brief').click();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain(result);
  }
  await expect(verdict).toContainText('5 spare year(s)');
  const scan = await new AxeBuilder({ page }).include('article.verdict').include('#scenario-strip').include('#brief')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(scan.violations).toEqual([]);
});

test('profile changes clear brief evidence and changing only Q-Day preserves it', async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./?sector=personal&z=11');
  const brief = page.locator('#brief-pre');
  const profile = page.getByLabel('Negotiated key-establishment profile');
  const inventory = page.getByLabel('Inventory recency');
  await profile.selectOption('Supported by evidence');
  await inventory.selectOption('Reported');
  await expect(page.locator('.verdict-line')).toHaveText('Zero-year buffer in this scenario');
  await page.locator('#z-slider').press('ArrowRight');
  await expect(page.locator('.verdict-line')).toHaveText('Buffer in this scenario');
  await expect(brief).toContainText('Negotiated key-establishment profile: Supported by evidence');

  const shelfLife = page.locator('#x-slider');
  await shelfLife.press('ArrowRight');
  await expect(shelfLife).toBeFocused();
  await expect(page.locator('#mosca-status')).toContainText('Evidence entries cleared for the changed profile');
  await expect(brief).toContainText('Custom profile');
  await expect(profile).toHaveValue('Not recorded');
  await expect(inventory).toHaveValue('Not recorded');
  await expect(brief).toContainText('Inventory recency: Not recorded');

  await profile.selectOption('Reported');
  await page.locator('#y-slider').press('ArrowRight');
  await expect(profile).toHaveValue('Not recorded');
  await page.getByRole('button', { name: 'Copy brief' }).click();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain('Negotiated key-establishment profile: Not recorded');
  expect(copied).toContain('Risk in this scenario');

  const axe = await new AxeBuilder({ page })
    .include('#mosca')
    .include('#brief')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(axe.violations).toEqual([]);
});

test('the brief announces clearing only when evidence was recorded', async ({ page }) => {
  await page.goto('./?sector=personal&z=11');
  const inventory = page.getByLabel('Inventory recency');
  const profile = page.getByLabel('Negotiated key-establishment profile');
  const status = page.locator('#mosca-status');
  const x = page.locator('#x-slider');

  await inventory.selectOption('Reported');
  await inventory.selectOption('Not recorded');
  await x.press('ArrowRight');
  await expect(status).toContainText('X plus Y is 12 years, Z is 11 years');
  await expect(status).not.toContainText('Evidence entries cleared');
  await expect(x).toBeFocused();

  await inventory.selectOption('Reported');
  await profile.selectOption('Supported by evidence');
  await inventory.selectOption('Not recorded');
  await x.press('ArrowRight');
  await expect(status).toContainText('X plus Y is 13 years, Z is 11 years');
  await expect(status).toContainText('Evidence entries cleared');
  await expect(profile).toHaveValue('Not recorded');
});

test('planner presets, matrix and reset keep the open example and announce the new schedule', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./?sector=personal&z=11');
  const planner = page.locator('#mosca');
  const status = planner.getByRole('status').filter({ hasText: /scenario/ });
  const liveRegion = await status.elementHandle();
  const example = planner.locator('details.checkpoint');
  const profile = page.getByLabel('Negotiated key-establishment profile');
  await expect(status).toContainText('Zero-year buffer');
  await example.locator('summary').press('Enter');
  await profile.selectOption('Supported by evidence');

  const government = planner.locator('[data-sector="government"]');
  await government.press('Enter');
  await expect(government).toBeFocused();
  await expect(status).toContainText('X plus Y is 40 years, Z is 11 years');
  await expect(status).toContainText('Evidence entries cleared');
  await expect(profile).toHaveValue('Not recorded');
  await expect(planner.locator('#y-slider')).toHaveAttribute('aria-valuetext', '10 years');
  await expect(page.locator('#brief-pre')).toContainText('Latest start to finish migration by Q-Day: 2027');

  await page.locator('.matrix-dot[data-matrix-sector="personal"]').press('Enter');
  await expect(planner.locator('[data-sector="personal"]')).toBeFocused();
  await expect(planner.locator('#z-slider')).toHaveValue('8');
  await expect(status).toContainText('X plus Y is 11 years, Z is 8 years');
  await planner.locator('#reset-calc').press('Enter');
  await expect(planner.locator('#x-slider')).toBeFocused();
  await expect(status).toContainText('X plus Y is 57 years, Z is 8 years');
  await expect(example).toHaveAttribute('open', '');
  expect(await liveRegion?.evaluate(node => node.isConnected)).toBe(true);

  const scan = await new AxeBuilder({ page }).include('#mosca').include('#mitigations')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(scan.violations).toEqual([]);
});

test('the provider card distinguishes origin authentication from the 2027 roadmap', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./');
  const evidence = page.locator('.evidence-item').filter({ hasText: 'Major providers are already migrating.' });
  await evidence.locator('summary').press('Enter');
  await expect(evidence).toContainText('ML-DSA certificates for configured edge-to-origin authentication');
  await expect(evidence.getByRole('link')).toHaveAttribute('href', /pqc-to-origin/);
  await expect(evidence).toContainText('by the end of 2027');
  await page.getByRole('button', { name: /^2027 Cloudflare full PQC target$/ })
    .filter({ visible: true }).first().click();
  const roadmap = page.locator('#timeline-details');
  await expect(roadmap).toContainText('by the end of 2027');
  await expect(roadmap).toContainText('This is a deployment target');
  await expect(roadmap.getByRole('link')).toHaveAttribute('href', 'https://blog.cloudflare.com/project-quantum-leap/');
  const scan = await new AxeBuilder({ page }).include('.evidence-item').include('#timeline-details')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(scan.violations).toEqual([]);

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByRole('button', { name: /^2027 CNSA 2.0 for new NSS acquisitions$/ }).click();
  await expect(roadmap).toContainText('January 1, 2027');
  await page.getByRole('button', { name: /^2027 Cloudflare full PQC target$/ }).click();
  await expect(roadmap.getByRole('link')).toHaveAttribute('href', 'https://blog.cloudflare.com/project-quantum-leap/');
});


test('blank shared-link inputs keep the preset years and preserve the lesson section', async ({ page }) => {
  await page.goto('./?sector=library&x=&y=%20&z=#brief');
  await expect(page.locator('#x-slider')).toHaveValue('30');
  await expect(page.locator('#y-slider')).toHaveValue('4');
  await expect(page.locator('#z-slider')).toHaveValue('8');
  await expect(page.locator('article.verdict')).toContainText('X + Y = 30 + 4 = 34 years');
  await expect(page.locator('#brief-pre')).toContainText('Latest start for the last classical data to age out by Q-Day: 2000');
  await page.locator('#x-slider').press('ArrowRight');
  await expect(page).toHaveURL(/x=31.*#brief$/);
  await expect(page.locator('article.verdict')).toContainText('X + Y = 31 + 4 = 35 years');
});

test('repeated copy attempts keep the action name and announce the latest result', async ({ page }) => {
  await page.goto('./?sector=personal&z=11');
  await page.clock.install();
  await page.evaluate(() => {
    let count = 0;
    Object.defineProperty(navigator.clipboard, 'writeText', {
      configurable: true,
      value: async () => {
        if (++count === 2) throw new Error('Copy permission was denied');
      },
    });
  });

  const brief = page.locator('#copy-brief');
  const briefStatus = page.locator('#copy-brief-status');
  await brief.press('Enter');
  await expect(briefStatus).toHaveText('Copied!');
  await brief.press('Enter');
  await expect(briefStatus).toHaveText('Copy failed — select & copy manually');
  await page.clock.fastForward(2000);
  await expect(briefStatus).toBeEmpty();
  await expect(brief).toHaveAccessibleName('Copy brief');
  await expect(brief).toBeFocused();

  const verdict = page.locator('#copy-verdict');
  const verdictStatus = page.locator('#copy-verdict-status');
  await verdict.press('Enter');
  await expect(verdictStatus).toHaveText('Copied!');
  await verdict.press('Enter');
  await expect(verdictStatus).toHaveText('Copied!');
  await page.clock.fastForward(2000);
  await expect(verdictStatus).toBeEmpty();
  await expect(verdict).toHaveAccessibleName('Copy verdict');
  await expect(verdict).toBeFocused();
});


test('the glossary scopes quantum search and the schedule identifies its baseline', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./?x=6&y=4&z=10');
  const glossary = page.locator('#glossary');
  await expect(glossary).toContainText('on the order of 2¹²⁸ queries');
  await expect(glossary).toContainText('Practical costs depend on the circuit, available hardware and depth limits.');
  await expect(glossary).toContainText('recording and retaining traffic now');
  await expect(glossary).toContainText('quantum-vulnerable key establishment');
  await expect(page.locator('#threatmodel')).toContainText('key search, hash preimages and hash collisions');
  await expect(page.locator('#mosca')).toContainText('fixed 2026 planning baseline');
  await expect(page.locator('#brief-pre')).toContainText(/Planning baseline\s*\.*\s*2026/);
  await expect(page.locator('#brief-pre')).toContainText('Latest start to finish migration by Q-Day: 2032');
  await expect(page.locator('#brief-pre')).toContainText('Latest start for the last classical data to age out by Q-Day: 2026');
  await page.locator('#z-slider').fill('11');
  await expect(page.locator('#brief-pre')).toContainText('Latest start to finish migration by Q-Day: 2033');
  await expect(page.locator('#brief-pre')).toContainText('Latest start for the last classical data to age out by Q-Day: 2027');
  const scan = await new AxeBuilder({ page }).include('#glossary').include('#mosca')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(scan.violations).toEqual([]);
});

test('mitigation cards distinguish local retention from prior capture and QKD from authentication', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('.');
  const retention = page.locator('.mitigation-card').filter({ hasText: 'MINIMIZE DATA RETENTION' });
  const qkd = page.locator('.mitigation-card').filter({ hasText: 'QUANTUM KEY DISTRIBUTION' });
  await retention.locator('summary').press('Enter');
  await qkd.locator('summary').press('Enter');
  await expect(retention).toContainText('Deleting your copy cannot remove a recording already held elsewhere');
  await expect(qkd).toContainText('The classical discussion still needs authentication.');
  await expect(qkd).toContainText('depends on the protocol, authentication and implementation');
});

test('break-even uses a distinct caution treatment in the planner and scenario strip', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./?x=5&y=4&z=9');
  const verdict = page.locator('article.verdict');
  const late = page.locator('.scenario-chip').filter({ hasText: 'Q-Day 2035' });
  await expect(verdict).toContainText('Zero-year buffer in this scenario');
  await expect(late).toContainText('Zero-year buffer in this scenario');
  await expect(verdict).toHaveClass(/\bzero-buffer\b/);
  await expect(late).toHaveClass(/\bzero-buffer\b/);
  const caution = await verdict.evaluate(node => getComputedStyle(node).borderLeftColor);
  expect(await late.evaluate(node => getComputedStyle(node).borderLeftColor)).toBe(caution);
  const audit = await new AxeBuilder({ page }).include('article.verdict').include('#scenario-strip')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(audit.violations).toEqual([]);

  await page.locator('#x-slider').press('ArrowLeft');
  await expect(verdict).toContainText('Buffer in this scenario');
  expect(await verdict.evaluate(node => getComputedStyle(node).borderLeftColor)).not.toBe(caution);
  await expect(late).toHaveClass(/\bok\b/);
  await page.locator('#x-slider').press('ArrowRight');
  await page.locator('#x-slider').press('ArrowRight');
  await expect(verdict).toContainText('Risk in this scenario');
  await expect(late).toHaveClass(/\bat-risk\b/);
});

test('planning guidance requires the session to use the intended key establishment', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./?sector=personal&z=12');
  const mitigation = page.locator('.mitigation-card').filter({ hasText: 'MIGRATE TO PQC NOW' });
  await mitigation.locator('summary').press('Enter');
  await expect(mitigation).toContainText('Only sessions that negotiate the intended key-establishment profile gain its confidentiality protection.');
  await expect(mitigation).toContainText('ML-DSA serves authentication and does not change the session’s key establishment.');
  await page.getByRole('button', { name: 'Copy brief' }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain(
    'The new session must actually negotiate the intended PQ or hybrid key-establishment profile. Check authentication and fallback separately.',
  );
  const scan = await new AxeBuilder({ page }).include('.mitigation-card').include('#brief')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(scan.violations).toEqual([]);
});

test('the quiz associates the current answer with its explanation', async ({ page }) => {
  await page.goto('./#quiz');
  const question = page.getByRole('group', { name: /What does Mosca’s planning inequality say/ });
  const wrong = question.getByRole('button', { name: /large quantum computers don’t exist/ });
  const right = question.getByRole('button', { name: /X \+ Y \(11\) is greater than Z/ });
  await expect(wrong).not.toHaveAttribute('aria-describedby');
  await wrong.press('Enter');
  await expect(wrong).toBeFocused();
  await expect(wrong).toHaveAccessibleDescription(/^Not quite\. X \+ Y = 11 > Z = 10\./);
  await expect(right).not.toHaveAttribute('aria-describedby');
  await right.press('Enter');
  await expect(right).toBeFocused();
  await expect(right).toHaveAccessibleDescription(/^Correct\. X \+ Y = 11 > Z = 10\./);
  await expect(page.locator('#quiz-score')).toContainText('Score: 1 / 5');
  const result = await new AxeBuilder({ page }).include('#quiz')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(result.violations).toEqual([]);

  const reset = page.getByRole('button', { name: 'Reset quiz' });
  await reset.press('Enter');
  await expect(reset).toBeFocused();
  await expect(right).not.toHaveAttribute('aria-describedby');
  await expect(page.locator('#quiz-score')).toContainText('Answer to check');
});

test('personal planning uses the last record and separates timing from exposure', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./?sector=personal&z=11#mosca');
  const verdict = page.locator('article.verdict');
  const personal = page.locator('.sector-context').filter({ hasText: 'PERSONAL CONTEXT' });
  const z = page.getByRole('slider', { name: /^Z - Q-Day estimate/ });

  await expect(verdict).toContainText('Zero-year buffer in this scenario');
  await z.press('ArrowLeft');
  await expect(z).toBeFocused();
  await expect(verdict).toContainText('Risk in this scenario');
  await expect(verdict).toContainText('stay sensitive 1 year(s) past Q-Day');
  await expect(verdict).toContainText('in 2036, at the assumed Q-Day');
  await expect(personal).toContainText('Add the confidentiality lifetime X to the migration time Y');
  await expect(personal).toContainText('Actual exposure also requires traffic recorded and retained with session keys that can later be recovered.');

  await z.press('ArrowRight');
  await z.press('ArrowRight');
  await expect(verdict).toContainText('Buffer in this scenario');
  await expect(verdict).toContainText('1 year(s) before the estimated Q-Day');
  const glossary = page.locator('#glossary');
  await expect(glossary).toContainText('Equality leaves zero buffer.');
  const scan = await new AxeBuilder({ page }).include('.sector-context').include('#glossary')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(scan.violations).toEqual([]);
});
