import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright-core';

const screenshotsDir = path.resolve('screenshots');
fs.mkdirSync(screenshotsDir, { recursive: true });

const server = spawn('node', ['scripts/serve-origins.mjs'], {
  stdio: ['ignore', 'pipe', 'pipe']
});

await new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('Timed out waiting for origins')), 8000);
  let readyCount = 0;
  server.stdout.on('data', (chunk) => {
    const text = chunk.toString();
    process.stdout.write(text);
    readyCount += (text.match(/Origin \d:/g) || []).length;
    if (readyCount >= 3) {
      clearTimeout(timer);
      resolve();
    }
  });
});

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-gpu']
});

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  // 1. Landing page at 1440px
  await page.goto('http://127.0.0.1:4173/#/', { waitUntil: 'networkidle' });
  await page.waitForSelector('h1');
  const overflow1440 = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  if (overflow1440) throw new Error('Horizontal overflow at 1440px on Landing');
  await page.screenshot({ path: path.join(screenshotsDir, '01-landing-1440.png'), fullPage: false });
  console.log('[E2E] Landing 1440px OK');

  // Check 390px mobile no horizontal overflow
  await page.setViewportSize({ width: 390, height: 844 });
  const overflow390 = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  if (overflow390) throw new Error('Horizontal overflow at 390px on Landing');
  console.log('[E2E] Landing 390px mobile no-overflow OK');
  await page.setViewportSize({ width: 1440, height: 900 });

  // 2. Consent Deny + Allow flow on Console auditing Origin 2 agent-cycle
  await page.goto('http://127.0.0.1:4173/#/console', { waitUntil: 'networkidle' });
  await page.fill('#console-url-input', 'http://127.0.0.1:4174/agent-cycle/agent-manifest.json');
  await page.click('button:has-text("Run Audit")');

  await page.waitForSelector('[role="dialog"]');
  await page.click('button:has-text("Deny")');
  await page.waitForSelector('[role="alert"]');
  const denyText = await page.textContent('[role="alert"]');
  if (!denyText?.includes('Consent denied')) {
    throw new Error('Expected Consent denied alert, got: ' + denyText);
  }
  console.log('[E2E] Consent Deny blocked third-party fetch OK');

  // Now fresh session -> Allow
  await page.reload({ waitUntil: 'networkidle' });
  await page.fill('#console-url-input', 'http://127.0.0.1:4174/agent-cycle/agent-manifest.json');
  await page.click('button:has-text("Run Audit")');
  await page.waitForSelector('[role="dialog"]');
  await page.click('button:has-text("Allow for this session")');
  await page.waitForSelector('text=Cycle detected in network');
  await page.screenshot({ path: path.join(screenshotsDir, '02-console-1440.png'), fullPage: false });
  console.log('[E2E] Consent Allow + Cycle detected OK');

  // 3. Passport
  await page.click('button:has-text("View signed Passport")');
  await page.waitForSelector('text=Ed25519 verified');
  await page.screenshot({ path: path.join(screenshotsDir, '03-passport-1440.png'), fullPage: false });
  console.log('[E2E] Signed Passport verified OK');

  // 4. Gauntlet 9/9
  await page.goto('http://127.0.0.1:4173/#/gauntlet', { waitUntil: 'networkidle' });
  await page.click('button:has-text("Run all 9")');
  await page.waitForFunction(() => document.body.innerText.includes('9 / 9'));
  await page.screenshot({ path: path.join(screenshotsDir, '04-gauntlet-1440.png'), fullPage: false });
  console.log('[E2E] Gauntlet 9/9 in browser OK');

  // 5. Settings (BYOK + Consent Log)
  await page.goto('http://127.0.0.1:4173/#/settings', { waitUntil: 'networkidle' });
  await page.click('button:has-text("My own router")');
  await page.fill('#byok-key', 'sk-canary-e2e-777');
  await page.click('button:has-text("Save on this device")');
  await page.waitForSelector('text=Saved in this origin');
  await page.screenshot({ path: path.join(screenshotsDir, '05-settings-1440.png'), fullPage: false });
  console.log('[E2E] Settings BYOK + Consent log OK');

  // 6. Harbor Travel (Origin 3)
  await page.goto('http://127.0.0.1:4175/', { waitUntil: 'networkidle' });
  await page.click('button:has-text("Send")');
  await page.waitForSelector('text=This partner failed an audit.');
  const sentTxt = await page.textContent('#sent-count');
  if (!sentTxt?.includes('to 0 peers')) throw new Error('Expected 0 peers contacted');
  await page.screenshot({ path: path.join(screenshotsDir, '06-harbor-travel-1440.png'), fullPage: false });
  console.log('[E2E] Harbor Travel (Origin 3) blocked failing peer OK');
} finally {
  await browser.close();
  server.kill();
}
