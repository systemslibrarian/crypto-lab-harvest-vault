import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/*
 * 8 December 2026 — NIST / NSA official-guidance note. Expected strings come
 * from the sources, not from this lab:
 *   NIST statement, 3 December 2026 (nist.gov): "aggressively accelerate",
 *     "prioritizing high-risk and critical applications and systems", "revised
 *     and more aggressive deprecation timeline", "remains confident"; it does
 *     not contain "8547" and gives no dates.
 *   NSA (National Security Systems): CNSA 2.0 is the NSS suite.
 * claims-baseline.json was captured from the pre-edit build.
 */
const here = dirname(fileURLToPath(import.meta.url));
const NIST_URL = 'https://www.nist.gov/pqc/nist-statement-implications-recent-research-cryptographic-security';
const NSA_URL = 'https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/';
const STATEMENT_DATES = ['3 December 2026', '2 December 2026'];
const STANDARDIZED = /(ML-KEM|ML-DSA|FN-DSA|SLH-DSA|AES|X25519|P-256|P-384|post-quantum standards)/;
const MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December';

/** Every date-like string must be one of the two statement dates; no other year may appear. */
function extraDates(text: string): string[] {
  const full = [...text.matchAll(new RegExp(`\\b\\d{1,2} (?:${MONTHS}) \\d{4}\\b|\\b(?:${MONTHS}) \\d{1,2},? \\d{4}\\b`, 'g'))].map((m) => m[0]);
  const bad = full.filter((d) => !STATEMENT_DATES.includes(d));
  let rest = text;
  for (const d of STATEMENT_DATES) rest = rest.split(d).join(' ');
  return [...bad, ...[...rest.matchAll(/\b(?:19|20)\d{2}\b/g)].map((m) => m[0])];
}
const normalise = (s: string) =>
  s.replace(/\s+/g, ' ').trim()
    .replace(/\b[0-9A-Fa-f]{8,}\b/g, '<hex>')
    .replace(/(?:\b[0-9A-F]{2}\b ){7}\b[0-9A-F]{2}\b/g, '<fingerprint>')
    .replace(/\b[0-9a-f]{6,}…/g, '<hex…>')
    .replace(/\b\d{8,}\b/g, '<num>')
    .replace(/\b6[34]-bit\b/g, '<6x>-bit');

async function noteText(page: Page) {
  await page.goto('./');
  const note = page.locator('#guidance-dec-2026');
  await expect(note).toHaveCount(1);
  return (await note.evaluate((el) => el.textContent ?? '')).replace(/\s+/g, ' ');
}

test.describe('NIST / NSA guidance note (December 2026)', () => {
  test('(a) cites both official sources', async ({ page }) => {
    const t = await noteText(page);
    expect(t).toContain('NIST statement of 3 December 2026');
    expect(t).toContain('NSA release of 2 December 2026');
    const hrefs = await page.locator('#guidance-dec-2026 a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    expect(hrefs).toEqual([NIST_URL, NSA_URL]);
    for (const h of hrefs) expect(h).not.toMatch(/utm_|opencryptology/);
  });

  test('(b) carries the classification', async ({ page }) => {
    expect(await noteText(page)).toContain('official guidance · announced revision, not yet published');
  });

  test('(c) scope caveats: no IR 8547 amendment, no new deadline, NSS kept separate', async ({ page }) => {
    const t = await noteText(page);
    for (const s of ['aggressively accelerate', 'prioritizing high-risk and critical applications and systems', 'revised, more aggressive deprecation timeline', 'sets no dates', 'does not mention IR 8547', 'unchanged', 'no new deadline', 'CNSA 2.0']) {
      expect(t).toContain(s);
    }
    expect(t).not.toMatch(/amend(s|ed|ing)? IR 8547/i);
    // NSA wording follows the advisory (CSA PP-26-4956), not the release headline.
    for (const s of ['Immediate Actions to Push Toward Post-Quantum', 'CSA PP-26-4956', 'planned, coordinated post-quantum transition', 'CNSA 2.0 as the post-quantum guidance specific to National Security Systems', 'sets no new deadline']) {
      expect(t).toContain(s);
    }
    expect(t).not.toMatch(/advises an immediate|immediate (CNSA 2\.0 )?transition|National Security Systems only/i);
    // NIST (non-NSS) and NSA (NSS) are separate sentences: no sentence names both agencies.
    for (const sentence of t.split(/(?<=\.)\s+/)) {
      expect(/\bNIST\b/.test(sentence) && /\bNSA\b/.test(sentence)).toBe(false);
    }
    // It sits with the IR 8547 note.
    await expect(page.locator('.urgent-reality #guidance-dec-2026')).toHaveCount(1);
  });

  test('(d) no break/insecure wording next to a standardized primitive', async ({ page }) => {
    const t = await noteText(page);
    for (const m of t.matchAll(/\b(broken|break|breaks|insecure)\b/gi)) {
      expect(STANDARDIZED.test(t.slice(Math.max(0, m.index! - 80), m.index! + 80))).toBe(false);
    }
  });

  test('extra: the note contains no date other than the two statement dates', async ({ page }) => {
    expect(extraDates(await noteText(page))).toEqual([]);
  });

  test('(e) lab outputs are unchanged apart from the note', async ({ page }) => {
    const baseline = JSON.parse(readFileSync(join(here, 'claims-baseline.json'), 'utf8'));
    await page.goto('./');
    await page.waitForLoadState('networkidle');
    const { visible, all } = await page.evaluate(() => {
      document.getElementById('guidance-dec-2026')?.remove();
      // Use a fixed counter sample for this copy snapshot. Timer behavior has its own test.
      const counter = document.getElementById('traffic-counter');
      if (counter) counter.textContent = '23';
      return { visible: document.body.innerText, all: document.body.textContent ?? '' };
    });
    const sha = (s: string) => createHash('sha256').update(normalise(s)).digest('hex');
    // Check the Q-Day copy explicitly. Keep the original whole-page snapshot for every other word.
    expect(all).toContain("“We can wait for Q-Day before we migrate.”");
    expect(all).toContain("Quantum computers already exist. Q-Day would require one capable of breaking deployed public-key systems. Waiting leaves more time for an adversary to record and retain traffic protected by quantum-vulnerable key establishment. The risk matters for records that must still be confidential when the adversary could recover the session key.");
    expect(all).toContain("Quantum computers exist today. Q-Day is when one could run a long calculation reliably enough to break the public-key protection in this scenario. The date you choose is a planning assumption.");
    const priorCopy = (text: string) => text
      .split("“We can wait for Q-Day before we migrate.”").join("“We can wait until quantum computers actually arrive.”")
      .split("Quantum computers already exist. Q-Day would require one capable of breaking deployed public-key systems. Waiting leaves more time for an adversary to record and retain traffic protected by quantum-vulnerable key establishment. The risk matters for records that must still be confidential when the adversary could recover the session key.").join("Waiting leaves more time for an adversary to record and retain traffic protected by quantum-vulnerable key establishment. The risk matters for records that must still be confidential when the adversary could recover the session key.")
      .split("Quantum computers exist today. Q-Day is when one could run a long calculation reliably enough to break the public-key protection in this scenario. The date you choose is a planning assumption.").join("A hypothetical date when a quantum computer could break the vulnerable public-key protection in the scenario. The calculator lets you choose that date.");
    expect(sha(priorCopy(visible))).toBe(baseline.sha256);
    expect(sha(priorCopy(all))).toBe(baseline.textContentSha256);
  });

  test('(f) README carries the same citations, label and caveats', () => {
    const readme = readFileSync(join(here, '..', 'README.md'), 'utf8');
    const head = '**Official guidance — 3 December 2026**';
    const start = readme.indexOf(head);
    expect(start).toBeGreaterThan(-1);
    const section = readme.slice(start, readme.indexOf('\n## ', start));
    expect(section).toContain(`(${NIST_URL})`);
    expect(section).toContain(`(${NSA_URL})`);
    expect(section).toContain('official guidance · announced revision, not yet published');
    expect(section).toContain('does not mention IR 8547');
    expect(section).toContain('**Non-NSS (NIST).**');
    expect(section).toContain('**NSA advisory (CNSA 2.0 for NSS).**');
    // NSA wording follows the advisory (CSA PP-26-4956), not the release headline.
    for (const s of ['*Immediate Actions to Push Toward Post-Quantum*', 'CSA PP-26-4956', 'planned, coordinated post-quantum transition', 'CNSA 2.0 as the post-quantum guidance specific to National Security Systems', 'sets no new deadline']) {
      expect(section).toContain(s);
    }
    expect(section).not.toMatch(/advises an immediate|immediate (CNSA 2\.0 )?transition|National Security Systems only/i);
    expect(extraDates(section.replace(head, ''))).toEqual([]);
    expect(readme).not.toMatch(/opencryptology\.org|utm_/);
  });
});
