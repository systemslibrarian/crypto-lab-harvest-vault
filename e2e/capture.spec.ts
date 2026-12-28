import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Functional gate for the capture-then-upgrade exhibit. These assert the outcome
 * the page computes, not the copy it prints around it: a session captured before
 * the PQC upgrade must come back at Q-Day byte-identical, and a session captured
 * after it must not come back at all — with the failure reported as an AES-GCM
 * tag rejection rather than a shrug.
 */

const ROW = (n: number) => `.capture-table tbody tr:nth-child(${n})`;

async function send(page: Page, message: string): Promise<void> {
  await page.fill('#capture-message', message);
  await page.click('#send-session');
  await expect(page.locator('#capture-status')).toContainText('captured over the');
}

async function runQDay(page: Page): Promise<void> {
  await page.click('#run-qday');
  await expect(page.locator('#capture-status')).toContainText('Q-Day complete');
}

test.beforeEach(async ({ page }) => {
  await page.goto('.');
  await page.locator('#capture').scrollIntoViewIfNeeded();
});

test('the capture guidance documents both handshakes and stays visible after sending', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  const scope = page.locator('#capture-scope');
  await expect(scope).toContainText('public Diffie–Hellman values, the AES-GCM nonce');
  await expect(scope).toContainText('public KEM key and KEM ciphertext');
  await expect(scope).toContainText('fingerprint covers these fields and the handshake mode');
  await expect(scope.getByRole('link', { name: 'packet lengths and timing' }))
    .toHaveAttribute('href', 'https://www.rfc-editor.org/rfc/rfc8446.html#appendix-E.3');
  await send(page, 'The reading room opens at ten.');
  await page.getByRole('button', { name: 'Deploy the PQC upgrade' }).click();
  const message = 'The reading room closes at five.';
  await send(page, message);
  await expect(page.locator(ROW(2))).toContainText('Hybrid — DH + Ring-LWE');
  await expect(page.locator(ROW(2))).not.toContainText(message);
  await expect(scope).toBeVisible();
  const audit = await new AxeBuilder({ page }).include('#capture-scope')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(audit.violations).toEqual([]);
});

test('the store excludes plaintext from the captured copy', async ({
  page,
}) => {
  const secret = 'ILS-API session for patron 4471';
  await send(page, secret);
  const store = await page.locator('#capture-body').innerText();
  expect(store).not.toContain(secret);
  expect(store).toContain('Classical — DH only');
});

test('a session captured before the upgrade is recovered at Q-Day, byte-identical', async ({
  page,
}) => {
  const secret = 'sent in 2026, before anyone deployed ML-KEM';
  await send(page, secret);
  await runQDay(page);

  const row = page.locator(ROW(1));
  await expect(row).toContainText('RECOVERED');
  await expect(row).not.toContainText('NOT RECOVERED');
  await expect(row).toContainText(secret);
  await expect(row).toContainText('byte-identical to what was sent');
  await expect(row).toContainText('unchanged since capture');
  await expect(page.locator('.capture-verdict')).toHaveClass(/at-risk/);
  // Nobody deployed an upgrade in this run, so the verdict must not speak of one.
  await expect(page.locator('.capture-verdict')).toContainText('All 1 session(s) came back, 1 of them byte-identical');
  await expect(page.locator('.capture-verdict')).not.toContainText('The upgrade did not');
});

test('a session captured after the upgrade survives Q-Day, for a stated reason', async ({
  page,
}) => {
  await page.click('#deploy-pqc');
  await expect(page.locator('#deploy-pqc')).toBeDisabled();
  await expect(page.locator('#send-session')).toHaveText('Send over the hybrid handshake');

  const secret = 'sent after the upgrade landed';
  await send(page, secret);
  await runQDay(page);

  const row = page.locator(ROW(1));
  await expect(row).toContainText('NOT RECOVERED');
  await expect(row).toContainText('AES-GCM authentication failed');
  await expect(row).not.toContainText(secret);
  // The break still happened — the attacker solved the discrete log and came up
  // short on key material. "exponents tried" is printed from the actual loop count.
  await expect(row).toContainText('exponents tried');
  await expect(page.locator('#capture-status')).toContainText('0 of 1 captured session(s) recovered');
  await expect(page.locator('.capture-verdict')).toHaveClass(/ok/);
});

test('upgrading after a capture protects the next message and not the last one', async ({
  page,
}) => {
  const before = 'message one, pre-upgrade';
  const after = 'message two, post-upgrade';

  await send(page, before);
  const firstFingerprint = await page.locator(`${ROW(1)} .small-note`).first().innerText();

  await page.click('#deploy-pqc');
  await send(page, after);

  // The upgrade did not rewrite the stored record: same fingerprint line as
  // before it was deployed.
  await expect(page.locator(`${ROW(1)} .small-note`).first()).toHaveText(firstFingerprint);

  await runQDay(page);

  await expect(page.locator(ROW(1))).toContainText('RECOVERED');
  await expect(page.locator(ROW(1))).toContainText(before);
  await expect(page.locator(ROW(2))).toContainText('NOT RECOVERED');
  await expect(page.locator(ROW(2))).not.toContainText(after);

  const verdict = page.locator('.capture-verdict');
  await expect(verdict).toContainText('Captured before it: 1 session(s), of which Q-Day recovered 1');
  await expect(verdict).toContainText('Captured after it: 1 session(s), of which Q-Day recovered 0');
  await expect(verdict).toContainText('The upgrade did not un-capture anything');
  await expect(verdict).toContainText('2 of 2 stored record(s) hash to exactly what they hashed');
  await expect(page.locator('#capture-status')).toContainText('1 of 2 captured session(s) recovered');
});

test('resetting the exhibit empties the store and re-arms the upgrade', async ({ page }) => {
  await send(page, 'temporary');
  await page.click('#deploy-pqc');
  await page.click('#reset-capture');
  await expect(page.locator('.capture-table')).toHaveCount(0);
  await expect(page.locator('#deploy-pqc')).toBeEnabled();
  await expect(page.locator('#run-qday')).toBeDisabled();
});

test('ordinary capture preserves surrounding whitespace and asks for a blank message to be filled', async ({ page }) => {
  const encryptedMessages: number[][] = [];
  await page.exposeFunction('recordCaptureMessage', (bytes: number[]) => {
    encryptedMessages.push(bytes);
  });
  await page.addInitScript(() => {
    const record = (window as Window & {
      recordCaptureMessage: (bytes: number[]) => Promise<void>;
    }).recordCaptureMessage;
    const encrypt = crypto.subtle.encrypt.bind(crypto.subtle);
    crypto.subtle.encrypt = async (algorithm, key, data) => {
      const name = typeof algorithm === 'string' ? algorithm : algorithm.name;
      if (name === 'AES-GCM') {
        const bytes = ArrayBuffer.isView(data)
          ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
          : new Uint8Array(data);
        await record([...bytes]);
      }
      return encrypt(algorithm, key, data);
    };
  });
  await page.reload();

  const input = page.getByLabel('Message to send');
  const status = page.locator('#capture-status');
  const sendButton = page.locator('#send-session');
  const original = '  Café  ';

  await input.fill(original);
  await sendButton.click();
  await expect(status).toContainText('Session 1 captured');
  await expect(input).toHaveValue(original);
  await expect(page.locator('.capture-table tbody tr')).toHaveCount(1);
  expect(encryptedMessages).toEqual([[32, 32, 67, 97, 102, 195, 169, 32, 32]]);

  await input.fill('');
  await sendButton.click();
  await expect(status).toHaveText('Enter a message before sending.');
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('');
  await expect(page.locator('.capture-table tbody tr')).toHaveCount(1);
  expect(encryptedMessages).toHaveLength(1);
});
