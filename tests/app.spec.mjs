import {test, expect} from '@playwright/test';
import {readdirSync} from 'node:fs';
import {serve} from './server.mjs';
import {readIndex, stamped} from '../tools/stamp.mjs';

let site;
test.beforeAll(async () => { site = await serve(); });
test.afterAll(() => site.close());

// Opens the app with a clock the test moves by hand, and fails the test on any script error.
const errors = [];
test.beforeEach(async ({page, context}) => {
  errors.length = 0;
  page.on('pageerror', e => errors.push(e.message));
  await context.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
});
test.afterEach(() => expect(errors).toEqual([]));

async function open(page, {db = {onboarded: true}, clock = false} = {}) {
  await page.addInitScript(d => { if (d && !localStorage.reactionApp) localStorage.reactionApp = JSON.stringify(d); }, db);
  if (clock) await page.clock.install();
  await page.goto(site.url);
}
const store = page => page.evaluate(() => JSON.parse(localStorage.reactionApp));
const tab = (page, name) => page.locator(`.tabbar [data-tab="${name}"]`).click();
const running = page => expect(page.locator('#run')).toHaveClass(/show/);

test.describe('files', () => {
  test('every js and css file is in index.html with an up-to-date stamp', () => {
    const html = readIndex();
    for (const dir of ['js', 'css']) for (const f of readdirSync(new URL(`../${dir}/`, import.meta.url))) expect(html).toContain(`"${dir}/${f}?v=`);
    expect(html === stamped(html), 'run "npm run stamp"').toBe(true);
  });
});

test.describe('screens', () => {
  test('first run goes through its three steps to Train', async ({page}) => {
    await open(page, {db: null});
    await page.click('#onbgo1'); await page.click('#onbgo2'); await page.click('#onbskip');
    await expect(page.locator('#onb')).toBeHidden();
    await expect(page.locator('#tab-train')).toBeVisible();
    expect((await store(page)).onboarded).toBe(true);
  });

  test('every tab opens', async ({page}) => {
    await open(page);
    for (const t of ['saved', 'progress', 'guide', 'train']) { await tab(page, t); await expect(page.locator('#tab-' + t)).toBeVisible(); }
  });

  test('every drill opens its sheet', async ({page}) => {
    await open(page);
    const groups = page.locator('#chips [data-c]'), rows = page.locator('#lib [data-i]');
    let seen = 0;
    for (let g = 0; g < await groups.count(); g++) {
      await groups.nth(g).click();
      for (let i = 0; i < await rows.count(); i++, seen++) {
        const name = await rows.nth(i).locator('span > b').last().textContent();
        await rows.nth(i).click();
        await expect(page.locator('#shname')).toHaveText(name);
        await page.click('#shclose');
      }
    }
    expect(seen).toBeGreaterThan(10);
  });

  test('search finds a drill and a level', async ({page}) => {
    await open(page);
    await page.fill('#q', 'level 3');
    await expect(page.locator('#lib [data-l="3"]')).toBeVisible();
    await page.fill('#q', 'zzzz');
    await expect(page.locator('#lib')).toContainText('Nothing matches');
  });

  test('a cone added in Settings is kept after a reload', async ({page}) => {
    await open(page);
    const cones = page.locator('#cpick [data-i]');
    await page.click('#gear'); await page.click('#go-cones');
    const n = await cones.count();
    await page.click('#cpick [data-add]');
    await expect(cones).toHaveCount(n + 1);
    await page.reload();
    expect((await store(page)).cones).toHaveLength(n + 1);
  });

  test('a built drill is saved and still there after a reload', async ({page}) => {
    await open(page);
    await page.click('#plus');
    while (await page.locator('#bnext').isVisible()) await page.click('#bnext');
    await page.click('#bsave');
    await expect(page.locator('#savedlist [data-s]')).toHaveCount(1);
    await page.reload(); await tab(page, 'saved');
    await expect(page.locator('#savedlist [data-s]')).toHaveCount(1);
  });
});

test.describe('running', () => {
  test('a cone drill calls cues, pauses, resumes and ends in a summary', async ({page}) => {
    await open(page, {clock: true});
    await page.locator('#lib [data-i]').first().click();
    await page.click('#shstart'); await running(page);
    await page.clock.runFor(12_000);
    await page.click('#stop');
    await expect(page.locator('#paused')).toBeVisible();
    const left = await page.locator('#pinfo').textContent();
    await page.clock.runFor(60_000);
    expect(await page.locator('#pinfo').textContent()).toBe(left);
    await page.click('#presume');
    await page.clock.runFor(20 * 60_000);
    await expect(page.locator('#summary')).toBeVisible();
    const [rec] = (await store(page)).hist;
    expect(rec.calls).toBeGreaterThan(5);
    expect(rec.done).toBe(rec.sets);
  });

  test('a tap test scores right answers and shows in Progress', async ({page}) => {
    await open(page, {clock: true});
    await tab(page, 'progress');
    await page.locator('#tests [data-t]').first().click();
    await page.click('#shstart'); await running(page);
    for (let i = 0; i < 900 && !await page.locator('#summary').isVisible(); i++) {
      await page.clock.runFor(250);
      await page.evaluate(() => {
        if (phase !== 'cue' || performance.now() - cur.t0 < 150) return; // under 100 ms counts as a guess
        const z = cur.ans.z, at = (lo, hi, size) => z.includes(lo) ? size * .2 : z.includes(hi) ? size * .8 : size / 2;
        document.getElementById('run').dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, cancelable: true, clientX: at('L', 'R', innerWidth), clientY: at('F', 'B', innerHeight)}));
      });
    }
    await expect(page.locator('#summary')).toBeVisible();
    const [rec] = (await store(page)).hist;
    expect(rec.test).toBe(true);
    expect(rec.acc).toBeGreaterThan(.9);
    expect(rec.avg).toBeGreaterThan(99);
    await page.reload(); await tab(page, 'progress');
    await expect(page.locator('#prog')).toContainText(`${rec.avg}`);
  });

  test('a session runs its drills one after the other', async ({page}) => {
    await open(page, {clock: true});
    await tab(page, 'saved');
    await page.click('#seslist [data-new]');
    for (const i of [0, 1]) await page.locator(`#pklist [data-i="${i}"]`).click();
    await page.click('#pkdone'); await page.click('#sesgo'); await running(page);
    for (let i = 0; i < 40 && !await page.locator('#summary').isVisible(); i++) { await page.clock.runFor(60_000); }
    await expect(page.locator('#summary')).toBeVisible();
    expect((await store(page)).hist).toHaveLength(2);
  });

  test('500 random taps cause no errors', async ({page}) => {
    await open(page, {clock: true});
    for (let round = 0; round < 10; round++) {
      await page.evaluate(seed => {
        const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
        for (let i = 0; i < 50; i++) {
          const e = document.elementFromPoint(rnd() * innerWidth, rnd() * innerHeight);
          if (!e || e.closest('a,input[type=file],input[type=color]')) continue;
          e.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, cancelable: true}));
          e.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}));
        }
      }, 1000 + round);
      await page.clock.runFor(3000);
    }
  });
});

test.describe('offline', () => {
  const ready = async page => { await page.goto(site.url); await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForFunction(() => navigator.serviceWorker.controller); };
  // A new version of the app: changed js/main.js, and an index.html that names it.
  const release = async mark => {
    const {readFileSync} = await import('node:fs');
    site.files['js/main.js'] = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8') + `\nwindow.version='${mark}';`;
    site.files['index.html'] = readIndex().replace(/js\/main\.js\?v=\w+/, `js/main.js?v=${mark}`).replace('<title>Synapse', `<title>${mark}`);
  };
  test.describe.configure({mode: 'serial'});
  test.beforeEach(() => { site.down = false; site.broken = null; site.files = {}; });
  test.afterEach(() => { site.down = false; site.broken = null; site.files = {}; });

  test('opens with no connection', async ({page}) => {
    await ready(page);
    site.down = true;
    await page.reload();
    await expect(page.locator('#lib [data-i]').first()).toBeVisible();
  });

  test('an update arrives on the next open, and works offline', async ({page}) => {
    await ready(page);
    await release('new1');
    await page.reload();
    expect(await page.evaluate(() => [document.title, window.version])).toEqual(['new1', 'new1']);
    site.down = true;
    await page.reload();
    expect(await page.evaluate(() => [document.title, window.version])).toEqual(['new1', 'new1']);
  });

  test('a half-downloaded update keeps the old version whole', async ({page}) => {
    await ready(page);
    await release('new2');
    site.broken = 'js/main.js';
    await page.reload();
    expect(await page.evaluate(() => [document.title, window.version])).toEqual(['Synapse', undefined]);
    await expect(page.locator('#lib [data-i]').first()).toBeVisible();
  });
});
