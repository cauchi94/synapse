import {test, expect} from '@playwright/test';
import {readdirSync} from 'node:fs';
import {serve} from './server.mjs';
import {readIndex, stamped} from '../tools/stamp.mjs';

let site;
test.beforeAll(async () => { site = await serve(); });
test.afterAll(() => site.close());

// Opens the app with a clock the test moves by hand, and fails the test on any script error.
const errors = [];
test.beforeEach(async ({page}) => {
  errors.length = 0;
  page.on('pageerror', e => errors.push(e.message));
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
    for (const t of ['saved', 'progress', 'train']) { await tab(page, t); await expect(page.locator('#tab-' + t)).toBeVisible(); }
  });

  test('every drill can be picked, and its Set up page opens', async ({page}) => {
    await open(page);
    const types = page.locator('#lib [data-c]'), rows = page.locator('#lib [data-i]');
    await page.click('#trname');
    const counts = []; // drills per type
    for (let g = 0, n = await types.count(); g < n; g++) { await types.nth(g).click(); counts.push(await rows.count()); await page.click('#chooseback'); }
    expect(counts.reduce((a, b) => a + b)).toBeGreaterThan(10);
    await page.click('#chooseback');
    for (let g = 0; g < counts.length; g++) for (let i = 0; i < counts[g]; i++) {
      await page.click('#trname'); await types.nth(g).click();
      const name = await rows.nth(i).locator('.nl').textContent();
      await rows.nth(i).click();
      await expect(page.locator('#trtitle')).toHaveText(name);
      await page.click('#trsetup'); await expect(page.locator('#gohow')).toBeVisible(); await page.click('#suback');
    }
  });

  test('search finds a drill and a level', async ({page}) => {
    await open(page);
    await page.click('#trname'); await page.click('#qopen');
    await page.fill('#q', 'zzzz');
    await expect(page.locator('#lib')).toContainText('Nothing matches');
    await page.fill('#q', 'level 3');
    await page.click('#lib [data-l="3"]');
    await expect(page.locator('#trlevel')).toHaveText('Level 3');
    expect((await store(page)).level).toBe(3);
  });

  test('search forgives typos, and puts real matches first', async ({page}) => {
    await open(page);
    await page.click('#trname'); await page.click('#qopen');
    const names = async q => { await page.fill('#q', q); return page.locator('#lib .nrow .nl').allTextContents(); };
    for (const [typed, found] of [['arows', 'Arrows'], ['colors', 'Colours'], ['vowles', 'Vowels'], ['mispleading', 'Misleading words'], ['odd even', 'Odd / even'], ['4 cones', 'Four cones'], ['stroop', 'Misleading words']])
      expect(await names(typed), typed).toContain(found);
    expect(await names('maths')).toEqual(['Maths, with HOLD', 'Maths']); // typed right: no near misses
    for (const q of ['zzzz', 'level 33', '/']) expect(await names(q), q).toEqual([]);
  });

  test('nothing scrolls on the one-job screens at 375 x 812', async ({page}) => {
    await open(page);
    const fits = async id => expect(await page.locator(id).evaluate(e => e.scrollHeight - e.clientHeight), id).toBeLessThanOrEqual(0);
    await fits('html');
    await page.click('#trlevel'); await fits('#levels'); await page.click('#lvback');
    await page.click('#trsetup'); await fits('#setup'); await page.click('#suback');
    await page.click('#gear'); await fits('#settings'); await page.click('#go-cones'); await fits('#settings');
  });

  test('a full phone says so, keeps the drill on screen, and can try again', async ({page}) => {
    await open(page);
    await tab(page, 'saved'); await page.click('#bfirst');
    while (await page.locator('#bnext').isVisible()) await page.click('#bnext');
    await page.fill('#bname', 'My mix');
    await page.evaluate(() => { window.realSet = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error('full'); }; });
    await page.click('#bsave');
    await expect(page.locator('#builder [role="alert"]')).toContainText('Not saved');
    await expect(page.locator('#bname')).toHaveValue('My mix');
    await page.evaluate(() => { Storage.prototype.setItem = window.realSet; });
    await page.click('#bsave');
    await expect(page.locator('#savedlist [data-s]')).toHaveText(/My mix/);
  });

  test('an old save opens, with its history and drills', async ({page}) => {
    const db = {level: 4, onboarded: true, saved: [{id: 'u-1', name: 'Mine', cfg: {mode: 'colour', cones: '2'}}], hist: [
      {t: 1e12, key: 'prog-4', name: 'Level 4: Letters: vowel left, consonant right + Opposite', level: 4, sets: 6, done: 6, calls: 9, worst: 1},
      {t: 1.1e12, key: 't-react', name: 'Reaction', test: true, sets: 2, done: 2, avg: 450, best: 300, acc: 1, miss: 0, wrong: 0, holdErr: 0, holds: 0, tr: [[450, 1, 0]]}]};
    await open(page, {db});
    await expect(page.locator('#trtitle')).toHaveText('Vowels, with opposites');
    await tab(page, 'saved'); await expect(page.locator('#savedlist [data-s]')).toHaveCount(1);
    await tab(page, 'progress'); await expect(page.locator('#prog')).toContainText('450 ms');
    await page.click('#phist'); await expect(page.locator('#histbody')).toContainText('Level 4: Vowels, with opposites');
  });

  test('an unfinished drill is kept when the builder or the app closes', async ({page}) => {
    await open(page);
    const row = page.locator('#savedlist [data-dr]'), build = async () => { await page.click('#plus'); await page.click('#optlist [data-v="drill"]'); };
    await tab(page, 'saved');
    await build(); await page.click('#bclose'); // looked, changed nothing
    await expect(row).toHaveCount(0);
    await build(); await page.click('#bbody [data-v="letter"]'); await page.click('#bclose');
    await expect(row).toHaveText(/My drill.*Not finished/);
    await row.click(); await expect(page.locator('#bbody [data-v="letter"]')).toHaveAttribute('aria-checked', 'true');
    while (await page.locator('#bnext').isVisible()) await page.click('#bnext');
    await page.fill('#bname', 'Half done');
    await page.reload(); await tab(page, 'saved'); // the phone closed the app on the last step
    await row.click(); await expect(page.locator('#bname')).toHaveValue('Half done');
    await page.click('#bsave');
    await expect(row).toHaveCount(0);
    expect((await store(page)).saved.map(s => [s.name, s.cfg.mode])).toEqual([['Half done', 'letter']]);
    expect((await store(page)).drafts).toEqual([]);
  });

  test('unfinished changes to a saved drill wait on its page, and can be deleted', async ({page}) => {
    await open(page, {db: {onboarded: true, saved: [{id: 'u-1', name: 'Mine', cfg: {mode: 'colour'}}]}});
    const row = page.locator('#savedlist [data-dr]'), edit = page.locator('#shacts [data-a="edit"]');
    await tab(page, 'saved'); await page.click('#savedlist [data-s]');
    await edit.click(); await page.click('#bbody [data-v="maths"]'); await page.click('#bclose');
    await page.click('#suup'); // the drill itself changes meanwhile: 3.5 m
    await edit.click(); await expect(page.locator('#bbody [data-v="maths"]')).toHaveAttribute('aria-checked', 'true');
    await page.click('#bclose'); await page.click('#suback');
    await expect(row).toHaveText(/Mine.*Changes not saved/);
    expect((await store(page)).saved[0].cfg.mode).toBe('colour');
    await page.click('#savedlist [data-dx]'); await expect(row).toHaveCount(1); await page.click('#savedlist [data-dx]');
    await expect(row).toHaveCount(0);
    await page.click('#savedlist [data-s]'); await edit.click(); await page.click('#bbody [data-v="maths"]'); await page.click('#bclose'); await page.click('#suback');
    await row.click(); while (await page.locator('#bnext').isVisible()) await page.click('#bnext');
    await page.click('#bsave');
    const {saved, drafts} = await store(page);
    expect([saved.length, saved[0].cfg.mode, saved[0].cfg.dist, drafts.length]).toEqual([1, 'maths', 3.5, 0]);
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
    await tab(page, 'saved'); await page.click('#plus'); await page.click('#optlist [data-v="drill"]');
    while (await page.locator('#bnext').isVisible()) await page.click('#bnext');
    await page.click('#bsave');
    await expect(page.locator('#savedlist [data-s]')).toHaveCount(1);
    await page.reload(); await tab(page, 'saved');
    await expect(page.locator('#savedlist [data-s]')).toHaveCount(1);
  });
});

test.describe('running', () => {
  // The one acceptance test: open, one tap on Start, train, one tap to answer, and you are back where you began.
  test('one tap starts your drill, one tap ends it', async ({page}) => {
    await open(page, {clock: true});
    await page.click('#trstart'); await running(page);
    await page.clock.runFor(20 * 60_000);
    await page.click('#worst [data-w="1"]');
    await expect(page.locator('#summary')).toBeHidden(); await expect(page.locator('#trstart')).toBeVisible();
    const [rec] = (await store(page)).hist;
    expect([rec.level, rec.worst, rec.done]).toEqual([1, 1, rec.sets]);
  });

  test('a cone drill calls cues, pauses, resumes and ends in a summary', async ({page}) => {
    await open(page, {clock: true});
    await page.click('#trstart'); await running(page);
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

  // The Pause button moves to where "Tap to skip" was as the countdown ends, so a real touch is needed to catch it landing there.
  for (const kind of ['cone drill', 'tap test']) test(`Tap to skip ends only the countdown: ${kind}`, async ({page}) => {
    await open(page, {clock: true});
    if (kind === 'tap test') { await tab(page, 'progress'); await page.click('#ptest'); await page.locator('#tests [data-t]').first().click(); }
    else await page.click('#trstart');
    await running(page); await page.clock.runFor(1200);
    await expect(page.locator('#skiphint')).toBeVisible();
    const b = await page.locator('#skiphint').boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
    await page.touchscreen.tap(x, y); await page.touchscreen.tap(x, y); // the second is a hurried double tap
    await running(page);
    await expect(page.locator('#paused')).toBeHidden();
    expect(await page.evaluate(() => inSet)).toBe(1);
    await page.clock.runFor(1500);
    await page.touchscreen.tap(x, y); // later on, the same spot is the real button
    if (kind === 'tap test') await expect(page.locator('#run')).not.toHaveClass(/show/);
    else await expect(page.locator('#paused')).toBeVisible();
  });

  test('play turns into pause while the drill counts back in', async ({page}) => {
    await open(page, {clock: true});
    await page.click('#trstart'); await running(page);
    await page.clock.runFor(12_000);
    await page.click('#stop'); await page.clock.runFor(1000);
    await page.evaluate(() => { // every shape the icon takes, from here on
      window.shapes = [document.querySelector('#presume path').getAttribute('d')];
      new MutationObserver(l => l.forEach(m => m.type === 'attributes' && m.attributeName === 'd' && shapes.push(m.target.getAttribute('d')))).observe(document.getElementById('presume'), {subtree: true, attributes: true});
    });
    await page.click('#presume');
    await expect(page.locator('#presume')).toHaveAttribute('aria-label', 'Pause');
    await page.clock.runFor(500);
    expect(await page.evaluate(() => new Set(shapes).size)).toBeGreaterThan(3);
    expect(await page.evaluate(() => shapes.at(-1) === twoD(TWO.pause, TWO.pause, 1))).toBe(true);
  });

  test('the voice is asked for inside the tap, and a drill starts even if the sound never wakes', async ({page}) => {
    await page.addInitScript(() => {
      window.said = []; speechSynthesis.speak = u => said.push(u.text);
      AudioContext.prototype.resume = () => new Promise(() => {});
    });
    await open(page, {clock: true});
    expect(await page.evaluate(() => { document.getElementById('trstart').click(); return said.length; })).toBe(1);
    await page.clock.runFor(500); await running(page);
    await page.clock.runFor(12_000);
    expect(await page.evaluate(() => said.length)).toBeGreaterThan(2);
  });

  test('two quick taps on Start run one drill', async ({page}) => {
    await open(page, {clock: true});
    await page.evaluate(() => { const b = document.getElementById('trstart'); b.click(); b.click(); });
    await running(page);
    await page.clock.runFor(20 * 60_000);
    await expect(page.locator('#summary')).toBeVisible();
    expect((await store(page)).hist).toHaveLength(1);
  });

  test('a frozen phone pauses the drill where it froze', async ({page}) => {
    await open(page, {clock: true});
    await page.click('#trstart'); await running(page);
    await page.clock.runFor(12_000);
    const left = +await page.locator('#secs').textContent();
    await page.clock.fastForward(10 * 60_000);
    await expect(page.locator('#paused')).toBeVisible();
    const now = +/(\d+) s left/.exec(await page.locator('#pinfo').textContent())[1];
    expect(Math.abs(now - left)).toBeLessThanOrEqual(1);
  });

  test('a call that takes the sound pauses the drill, a short cut does not', async ({page}) => {
    await page.addInitScript(() => { speechSynthesis.speak = () => {}; });
    await open(page, {clock: true});
    await page.click('#trstart'); await running(page);
    await page.clock.runFor(12_000);
    const sound = s => page.evaluate(v => { Object.defineProperty(ac, 'state', {value: v, configurable: true}); ac.onstatechange(); }, s);
    await sound('interrupted'); await page.clock.runFor(500); await sound('running'); await page.clock.runFor(2000);
    await expect(page.locator('#paused')).toBeHidden();
    await sound('interrupted'); await page.clock.runFor(1500);
    await expect(page.locator('#paused')).toBeVisible();
  });

  test('a tap test scores right answers and shows in Progress', async ({page}) => {
    await open(page, {clock: true});
    await tab(page, 'progress');
    await page.click('#ptest');
    await page.locator('#tests [data-t]').first().click(); await running(page);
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
    // every rep keeps where to go and its cone's colour, and is drawn on the result
    expect(rec.tr.every(x => /^[FB][LR]$/.test(x[3]) && /^#[0-9A-F]{6}$/.test(x[4]))).toBe(true);
    await expect(page.locator('#summary .rep')).toHaveCount(rec.tr.length);
    await page.reload(); await tab(page, 'progress');
    await expect(page.locator('#prog')).toContainText(`${rec.avg}`);
  });

  test('a session runs its drills one after the other', async ({page}) => {
    await open(page, {clock: true});
    await tab(page, 'saved');
    await page.click('#plus'); await page.click('#optlist [data-v="session"]');
    await page.locator('#pklist [data-c]').first().click();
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

test.describe('progress', () => {
  const DAY = 864e5, run = (ago, avg, acc = 1) => ({t: Date.now() - ago * DAY, key: 't-react', name: 'Reaction', test: true, sets: 2, done: 2, avg, best: avg - 60, acc, miss: 0, wrong: 0, holdErr: 0, holds: 0, tr: [[avg, 1, 0]]});
  const steady = page => page.evaluate(() => steady('t-react'));

  test('Sharpness: a day off changes nothing, a bad day only a little', async ({page}) => {
    const good = [9, 8, 7, 6, 5, 4, 3].map(d => run(d, 400));
    await open(page, {db: {onboarded: true, hist: good}});
    const before = await steady(page), bad = await page.evaluate(r => { db.hist.push(r); return score(r); }, run(0, 900, .5));
    expect(before).toBe(await page.evaluate(() => score(db.hist[0])));
    const after = await steady(page);
    expect(after).toBeLessThan(before);
    expect(before - after).toBeLessThanOrEqual(Math.ceil((before - bad) / 5));
    // a run stopped before its first set ended, and another test, leave it alone
    await page.evaluate(r => db.hist.push({...r, done: 0}, {...r, key: 't-other'}), run(0, 900, 0));
    expect(await steady(page)).toBe(after);
  });

  test('the chart shades your usual range, and the page still fits', async ({page}) => {
    await open(page, {db: {onboarded: true, hist: [40, 30, 20, 9, 6, 3, 1].map((d, i) => run(d, 480 - 12 * i))}});
    await tab(page, 'progress');
    await expect(page.locator('#prog')).toContainText(/Sharpness \d+, up \d+ in 30 days/);
    await expect(page.locator('#trend .usual')).toHaveCount(1);
    await expect(page.locator('#trend p')).toHaveText(/your usual range, \d+–\d+ ms/);
    expect(await page.locator('html').evaluate(e => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(0);
    await page.click('#phist');
    await expect(page.locator('#week .wk')).toHaveAttribute('aria-label', /Last 5 weeks: trained on \d+ days/);
    await expect(page.locator('#histbody')).toContainText('Since your first run');
  });

  test('a fast run with many wrong taps does not block "your fastest yet"', async ({page}) => {
    await open(page, {db: {onboarded: true, hist: [run(3, 250, .3), run(2, 450)]}});
    const pb = await page.evaluate(() => {
      const t = TESTS[0]; drill = {...testDrill(t), id: 't-react'}; cfg = {...drill.run, test: true, sets: 1}; setsDone = 1; early = 0; ses = null;
      trials = [{rt: 400, ok: true, hold: false, z: 'FL', hex: ''}]; finish(true); return db.hist.at(-1).pb;
    });
    expect(pb).toBe(true);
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
    await expect(page.locator('#trstart')).toBeVisible();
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
    await expect(page.locator('#trstart')).toBeVisible();
  });
});
