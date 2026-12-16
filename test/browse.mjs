import { chromium } from 'playwright';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
export async function openGame(test = false, width = 1440, height = 810, webgl = true, mobile = false) {
  const args = webgl ? ['--enable-unsafe-swiftshader'] : ['--disable-webgl'];
  const browser = await chromium.launch({
    ...(!existsSync(chromium.executablePath()) ? { channel: 'chrome' } : {}),
    args,
  });
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: mobile, isMobile: mobile });
  const errors = [];
  page.on('pageerror', (err) => {
    console.log(err);
    errors.push(String(err));
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      console.log(msg.text());
      errors.push(msg.text());
    }
    if (msg.type() === 'warning') console.log(msg.text().slice(0, 250));
  });
  await page.goto(pathToFileURL(resolve(test ? 'test/run.html' : 'index.html')).href);
  await page.waitForFunction(() => document.querySelector('#loading').style.opacity === '0', null, {
    timeout: 10000,
  });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(650);
  return { page, browser, errors };
}
