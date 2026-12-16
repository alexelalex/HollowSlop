import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import { openGame } from './browse.mjs';
import { Game, STEP } from '../src/game.js';
import { scenicRoute } from './route.mjs';
await mkdir('test/shots', { recursive: true });
execFileSync(process.execPath, ['build.mjs']);

// Verify the distributable with real key events and a running animation clock.
async function checkFile(webgl) {
  const { page, browser, errors } = await openGame(false, 1280, 720, webgl);
  try {
    assert.equal(await page.locator('h1').textContent(), 'Moonbell Grotto');
    assert.equal(await page.locator('#hearts svg').count(), 5);
    assert.equal(await page.evaluate(() => typeof window.testGame), 'undefined');
    assert.equal(
      await page.evaluate(() => !!document.querySelector('canvas').getContext('webgl2')),
      webgl,
    );
    await page.screenshot({ path: 'test/shots/' + (webgl ? 'start' : 'fallback') + '.png' });
    await page.keyboard.press('m');
    assert.equal(await page.locator('#volume').getAttribute('aria-label'), 'Unmute');
    await page.locator('#volume').click();
    assert.equal(await page.locator('#volume').getAttribute('aria-label'), 'Mute');
    await page.keyboard.down('d');
    await page.keyboard.down('j');
    await page.waitForFunction(() => Number(document.querySelector('#score').textContent) > 0, null, {
      timeout: 6000,
    });
    await page.keyboard.up('j');
    await page.keyboard.up('d');
    await page.keyboard.press('Escape');
    assert.ok(await page.locator('#overlay').isVisible());
    await page.click('#resume');
    assert.ok(!(await page.locator('#overlay').isVisible()));
    await page.keyboard.press('p');
    await page.click('#restart');
    assert.equal(await page.locator('#score').textContent(), '0');
    if (webgl && (await page.isVisible('#fullscreen'))) {
      await page.click('#fullscreen');
      await page.waitForFunction(() => document.fullscreenElement !== null);
      await page.click('#fullscreen');
      await page.waitForFunction(() => document.fullscreenElement === null);
    }
    assert.deepEqual(errors, []);
    console.log(
      'Passed offline launch, audio controls, combat, pause and restart in ' +
        (webgl ? 'WebGL 2' : 'fallback mode'),
    );
  } finally {
    await browser.close();
  }
}

async function checkTouch() {
  const { page, browser, errors } = await openGame(false, 667, 375, true, true);
  try {
    for (const act of ['jump', 'attack', 'dash', 'mend']) {
      await page.tap('[data-act="' + act + '"]');
    }
    await page.waitForFunction(() => document.querySelector('#location').style.opacity === '0');
    await page.tap('#pauseButton');
    for (const [width, height] of [
      [667, 375],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      const box = await page.locator('#resume').boundingBox();
      assert.ok(box.y + box.height <= height);
      assert.ok(await page.isVisible('.touch-guide'));
    }
    await page.tap('#resume');
    assert.ok(!(await page.isVisible('#overlay')));
    assert.deepEqual(errors, []);
    console.log('Passed touch input and portrait and landscape menus');
  } finally {
    await browser.close();
  }
}

function recording() {
  const keys = {
    left: 'ArrowLeft',
    right: 'KeyD',
    up: 'KeyW',
    down: 'ArrowDown',
    jump: 'Space',
    dash: 'ShiftLeft',
    attack: 'KeyJ',
  };
  const play = scenicRoute(),
    g = new Game(),
    chunks = [];
  let held = new Set();
  for (let i = 0; i < 7200 && g.mode !== 'won'; i++) {
    const next = play(g);
    for (const k of next) if (!held.has(k)) g.press(k);
    held = next;
    g.step(held);
    const input = [...held].map((k) => keys[k]).join(',');
    if (chunks.at(-1)?.input === input && chunks.at(-1).frames < 10) chunks.at(-1).frames++;
    else chunks.push({ input, frames: 1 });
  }
  assert.equal(g.mode, 'won');
  return chunks;
}

async function replay() {
  execFileSync(process.execPath, ['build.mjs', '--test']);
  const { page, browser, errors } = await openGame(true, 1100, 680);
  try {
    await page.click('#volume');
    const path = recording();
    let status;
    for (let i = 0; i < path.length; i += 45) {
      status = await page.evaluate(
        ({ chunk, step }) => {
          const press = (type, code) =>
            document.body.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
          let last = window.prevKeys || [];
          for (const { input, frames } of chunk) {
            const next = input ? input.split(',') : [];
            for (const k of last) if (!next.includes(k)) press('keyup', k);
            for (const k of next) if (!last.includes(k)) press('keydown', k);
            last = next;
            window.testGame.update(frames * step);
          }
          window.prevKeys = last;
          const g = window.testGame.game;
          return { mode: g.mode, bells: g.bells, health: g.p.max, deaths: g.deaths };
        },
        { chunk: path.slice(i, i + 45), step: STEP },
      );
    }
    assert.deepEqual(status, { mode: 'won', bells: [true, true], health: 7, deaths: 0 });
    assert.equal(await page.locator('h2').textContent(), 'Bells Awaken');
    assert.ok((await page.locator('#result').textContent()).includes('2 / 2'));
    await page.screenshot({ path: 'test/shots/ending.png' });
    await page.click('#restart');
    assert.equal(await page.locator('#hearts svg').count(), 5);
    assert.ok(!(await page.locator('#overlay').isVisible()));
    assert.deepEqual(errors, []);
    console.log('Passed keyboard replay through both bells, victory and play again');
  } finally {
    await browser.close();
    await rm('test/run.html', { force: true });
  }
}
await checkFile(true);
await checkFile(false);
await checkTouch();
await replay();
