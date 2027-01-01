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
const yours = async page => { await tab(page, 'drills'); await page.click('#drview [data-v="yours"]'); };
const slide = (page, sel, v) => page.locator(sel).evaluate((e, x) => { e.value = x; e.dispatchEvent(new Event('input', {bubbles: true})); e.dispatchEvent(new Event('change', {bubbles: true})); }, v);
const lastStep = async page => { while (await page.locator('#bnext').isVisible()) await page.click('#bnext'); };
const leaveBuilder = async page => { while (await page.locator('#builder').isVisible()) await page.click('#bclose'); };
const running = page => expect(page.locator('#run')).toHaveClass(/show/);

test.describe('files', () => {
  test('every js and css file is in index.html with an up-to-date stamp', () => {
    const html = readIndex();
    for (const dir of ['js', 'css']) for (const f of readdirSync(new URL(`../${dir}/`, import.meta.url))) expect(html).toContain(`"${dir}/${f}?v=`);
    expect(html === stamped(html), 'run "npm run stamp"').toBe(true);
  });
});

test.describe('screens', () => {
  test('first run goes through its three steps to Home', async ({page}) => {
    await open(page, {db: null});
    await page.click('#onbgo1'); await page.click('#onbgo2'); await page.click('#onbskip');
    await expect(page.locator('#onb')).toBeHidden();
    await expect(page.locator('#tab-home')).toBeVisible();
    expect((await store(page)).onboarded).toBe(true);
  });

  test('every tab opens', async ({page}) => {
    await open(page);
    for (const t of ['drills', 'progress', 'home']) { await tab(page, t); await expect(page.locator('#tab-' + t)).toBeVisible(); }
  });

  test('every level and every drill opens its page, acts itself out, and starts', async ({page}) => {
    await page.addInitScript(() => { speechSynthesis.speak = () => {}; }); // the test browser has no voice, and the app would ask about it
    await open(page, {clock: true});
    await tab(page, 'drills');
    for (const [view, sel] of [['levels', '#lib [data-l]'], ['all', '#lib [data-i]']]) {
      const n = await page.locator(sel).count();
      expect(n).toBeGreaterThan(9);
      for (let i = 0; i < n; i++) {
        await page.click(`#drview [data-v="${view}"]`);
        await page.locator(sel).nth(i).click();
        await expect(page.locator('#shname')).not.toBeEmpty(); await expect(page.locator('#shline')).not.toBeEmpty();
        await page.clock.runFor(3000);
        await expect(page.locator('#sucard > *')).not.toHaveCount(0);
        expect(await page.locator('#setup .sheet').evaluate(e => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(0);
        await page.click('#shstart'); await running(page); await page.clock.runFor(9000);
        await page.evaluate(() => halt());
        await tab(page, 'drills'); await page.click('#drview [data-v="all"]');
      }
      await page.click('#drview [data-v="all"]');
    }
  });

  test('sets, work and rest change from a drill’s page, and the run uses them', async ({page}) => {
    await open(page, {db: {onboarded: true, saved: [{id: 'u-1', name: 'Mine', cfg: {mode: 'colour', sets: 6}}]}});
    await page.click('#trsetup'); await page.click('#shtime');
    await slide(page, '#tmbody [data-k="sets"]', 3); await slide(page, '#tmbody [data-k="work"]', 30); await slide(page, '#tmbody [data-k="rest"]', 90);
    await page.click('#tmdone');
    await expect(page.locator('#shtime')).toContainText('3 sets of 30 s, rest 90 s');
    await page.reload();
    await page.click('#trstart'); await running(page);
    expect(await page.evaluate(() => [cfg.sets, cfg.work, cfg.rest])).toEqual([3, 30, 90]);
    await page.evaluate(() => halt());
    await yours(page); await page.click('#savedlist [data-s]'); await page.click('#shtime'); await slide(page, '#tmbody [data-k="sets"]', 9);
    expect((await store(page)).saved[0].cfg.sets).toBe(9);
  });

  test('a swipe or a tap on Home brings the next drill, and it is still there after a reload', async ({page}) => {
    await open(page);
    await page.click('#trk [data-j="1"]');
    const name = await page.locator('#trk [aria-current]').textContent();
    expect(name).not.toBe('Colours');
    await page.reload();
    await expect(page.locator('#trk [aria-current]')).toHaveText(name);
  });

  test('two sharp sessions ask about the next level on Home', async ({page}) => {
    const s = t => ({t: Date.now() - t, key: 'prog-1', name: 'Level 1: x', level: 1, sets: 6, done: 6, calls: 9, worst: 0});
    await open(page, {db: {onboarded: true, level: 1, hist: [s(2e8), s(1e8)]}});
    await expect(page.locator('#upt')).toHaveText('Level 2 is ready');
    await page.click('#upMove');
    await expect(page.locator('#trmeta')).toContainText('Level 2');
    expect((await store(page)).level).toBe(2);
  });

  test('search finds a drill and a level', async ({page}) => {
    await open(page);
    await tab(page, 'drills'); await page.click('#qopen');
    await page.fill('#q', 'zzzz');
    await expect(page.locator('#lib')).toContainText('Nothing matches');
    await page.fill('#q', 'level 3');
    await page.click('#lib [data-l="3"]');
    await expect(page.locator('#shname')).toHaveText('Odd or even');
    await page.click('#shmine');
    await expect(page.locator('#trmeta')).toContainText('Level 3');
    expect((await store(page)).level).toBe(3);
  });

  test('search forgives typos, and puts real matches first', async ({page}) => {
    await open(page);
    await tab(page, 'drills'); await page.click('#qopen');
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
    await page.click('#trsetup'); await fits('#setup .sheet'); await page.click('#suback');
    await page.click('#gear'); await fits('#settings'); await page.click('#go-guide'); await fits('#guide'); await page.click('#guback'); await page.click('#setback');
    await tab(page, 'drills'); await fits('html');
    await tab(page, 'progress'); for (const v of ['speed', 'sides', 'weeks']) { await page.click(`#prview [data-v="${v}"]`); await fits('html'); }
  });

  test('a full phone says so, keeps the drill on screen, and can try again', async ({page}) => {
    await open(page);
    await yours(page); await page.click('#bfirst');
    await lastStep(page);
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
    await expect(page.locator('#trk [aria-current]')).toHaveText('Vowels, with opposites');
    await yours(page); await expect(page.locator('#savedlist [data-s]')).toHaveCount(1);
    await tab(page, 'progress'); await expect(page.locator('#prog')).toContainText('450');
    await page.click('#prview [data-v="weeks"]'); await page.click('#phist'); await expect(page.locator('#histbody')).toContainText('Level 4: Vowels, with opposites');
  });

  test('an unfinished drill is kept when the builder or the app closes', async ({page}) => {
    await open(page);
    const row = page.locator('#savedlist [data-dr]'), build = async () => { await page.click('#plus'); await page.click('#optlist [data-v="drill"]'); };
    await yours(page);
    await build(); await page.click('#bclose'); // looked, changed nothing
    await expect(row).toHaveCount(0);
    await build(); await page.click('#bbody [data-v="letter"]'); await expect(page.locator('#bstage')).toBeVisible(); await leaveBuilder(page);
    await expect(row).toHaveText(/My drill.*Not finished/);
    await row.click(); await expect(page.locator('#bbody [data-v="letter"]')).toHaveAttribute('aria-checked', 'true');
    await lastStep(page);
    await page.fill('#bname', 'Half done');
    await page.reload(); await yours(page); // the phone closed the app on the last step
    await row.click(); await expect(page.locator('#bname')).toHaveValue('Half done');
    await page.click('#bsave');
    await expect(row).toHaveCount(0);
    expect((await store(page)).saved.map(s => [s.name, s.cfg.mode])).toEqual([['Half done', 'letter']]);
    expect((await store(page)).drafts).toEqual([]);
  });

  test('unfinished changes to a saved drill wait on its page, and can be deleted', async ({page}) => {
    await open(page, {db: {onboarded: true, saved: [{id: 'u-1', name: 'Mine', cfg: {mode: 'colour'}}]}});
    const row = page.locator('#savedlist [data-dr]'), edit = page.locator('#shacts [data-a="edit"]');
    await yours(page); await page.click('#savedlist [data-s]');
    await edit.click(); await page.click('#bbody [data-v="maths"]'); await leaveBuilder(page);
    await slide(page, '#shopts [data-k="dist"]', 3.5); // the drill itself changes meanwhile: 3.5 m
    await edit.click(); await expect(page.locator('#bbody [data-v="maths"]')).toHaveAttribute('aria-checked', 'true');
    await leaveBuilder(page); await page.click('#suback');
    await expect(row).toHaveText(/Mine.*Changes not saved/);
    expect((await store(page)).saved[0].cfg.mode).toBe('colour');
    await page.click('#savedlist [data-dx]'); await expect(row).toHaveCount(1); await page.click('#savedlist [data-dx]');
    await expect(row).toHaveCount(0);
    await page.click('#savedlist [data-s]'); await edit.click(); await page.click('#bbody [data-v="maths"]'); await leaveBuilder(page); await page.click('#suback');
    await row.click(); await lastStep(page);
    await page.click('#bsave');
    const {saved, drafts} = await store(page);
    expect([saved.length, saved[0].cfg.mode, saved[0].cfg.dist, drafts.length]).toEqual([1, 'maths', 3.5, 0]);
  });

  test('a cone added in Settings is kept after a reload', async ({page}) => {
    await open(page);
    const own = page.locator('#cpick [aria-pressed="true"]');
    await page.click('#gear');
    const n = await own.count();
    await page.locator('#cpick [aria-pressed="false"]').first().click();
    await expect(own).toHaveCount(n + 1);
    await page.reload();
    expect((await store(page)).cones).toHaveLength(n + 1);
    await page.click('#gear'); // and never fewer than two
    for (let i = 0; i < n; i++) await own.first().click();
    await expect(own).toHaveCount(2); await expect(page.locator('#cwarn')).toContainText('at least 2');
  });

  test('a colour of your own is added, named and changed', async ({page}) => {
    await open(page);
    await page.click('#gear'); await page.click('#cpick [data-new]');
    await page.fill('#ccname', 'Teal'); await page.click('#ccsave');
    await expect(page.locator('#cpick [aria-label="Teal cone"]')).toHaveAttribute('aria-pressed', 'true');
    await page.click('#cpick [data-new]'); await page.click('#ccmine [data-id]'); await page.fill('#ccname', 'Sea'); await page.click('#ccsave');
    const {custom, cones} = await store(page);
    expect([custom.map(c => c.name), cones.length]).toEqual([['Sea'], 5]);
  });

  test('a built drill is saved and still there after a reload', async ({page}) => {
    await open(page);
    await yours(page); await page.click('#plus'); await page.click('#optlist [data-v="drill"]');
    await lastStep(page);
    await page.click('#bsave');
    await expect(page.locator('#savedlist [data-s]')).toHaveCount(1);
    await page.reload(); await yours(page);
    await expect(page.locator('#savedlist [data-s]')).toHaveCount(1);
  });
});

test.describe('with motion on', () => {
  test.use({contextOptions: {reducedMotion: 'no-preference'}});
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

  test('a walk through the app: drills, a run, results, Progress, settings', async ({page}) => {
    await open(page);
    await page.click('#trk [data-j="1"]'); await page.click('#trsetup'); await page.waitForTimeout(900); await page.click('#shstart');
    await running(page); await page.click('#stop'); await page.click('#pend');
    await expect(page.locator('#trstart')).toBeVisible();
    await page.evaluate(() => { setsDone = 1; drill = levelDrill(1); cfg = ready(drill).run; ses = null; finish(true); });
    await page.click('#worst [data-w="0"]');
    await expect(page.locator('#wk')).toContainText('1 day this week');
    await tab(page, 'progress'); await page.click('#prview [data-v="weeks"]'); await expect(page.locator('#five')).toBeVisible();
    await page.click('#tab-progress [data-me]'); await page.click('#go-guide');
    while (await page.locator('#guide').isVisible()) await page.click('#gnext');
    await page.click('#setback');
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

  test('a cue can carry a second line', async ({page}) => {
    await open(page, {clock: true});
    await page.click('#trstart'); await running(page); await page.clock.runFor(8000);
    await page.evaluate(() => show({t: 'colour', v: 'blue', bg: T.blue.bg, text: 'BLUE', sub: 'Shuffle'}));
    await expect(page.locator('#sub')).toHaveText('Shuffle');
    expect(await page.evaluate(() => { const a = document.getElementById('sub').getBoundingClientRect(), b = document.getElementById('stop').getBoundingClientRect(); return a.bottom < b.top; })).toBe(true);
    await page.evaluate(() => show(HOLD_CUE));
    await expect(page.locator('#sub')).toBeEmpty();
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
    await yours(page);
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
    await page.click('#prview [data-v="weeks"]');
    await expect(page.locator('#five')).toHaveAttribute('aria-label', /Last 5 weeks: trained on \d+ days/);
    await page.click('#phist');
    await expect(page.locator('#histbody')).toContainText('Since your first run');
  });

  test('Sides names the slowest direction', async ({page}) => {
    const tr = ['FL', 'FR', 'BL', 'BR'].flatMap(z => [0, 1, 2].map(i => [z === 'BL' ? 600 : 400 + i, 1, 0, z, '#1D5BD1']));
    await open(page, {db: {onboarded: true, hist: [{...run(1, 450), tr}]}});
    await tab(page, 'progress'); await page.click('#prview [data-v="sides"]');
    await expect(page.locator('#prog')).toContainText('Back left');
    await expect(page.locator('#side')).toHaveAttribute('aria-label', /Back left 600 ms/);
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
