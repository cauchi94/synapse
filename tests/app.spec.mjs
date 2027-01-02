import {test, expect} from '@playwright/test';
import {readdirSync, readFileSync} from 'node:fs';
import {serve} from './server.mjs';
import {readIndex, stamped} from '../tools/stamp.mjs';

let site;
test.beforeAll(async () => { site = await serve(); });
test.afterAll(() => site.close());

// Opens the app with a clock the test moves by hand, without the recorded voice (so what is said goes to the phone's voice, which a test can listen to), and fails the test on any script error.
const errors = [];
test.beforeEach(async ({page}) => {
  errors.length = 0;
  page.on('pageerror', e => errors.push(e.message));
});
test.afterEach(() => expect(errors).toEqual([]));

// The moves are marked as seen, or the first go at a drill would show them.
const seen = Object.fromEntries(['sprint', 'shuffle', 'back', 'hop', 'touch', 'burpee', 'squat', 'knees', 'change', 'tap'].map(k => [k, 1]));
async function open(page, {db = {onboarded: true}, clock = false, voice = false} = {}) {
  if (!voice) await page.route('**/voice/*', r => r.abort());
  db = db && {seen, ...db};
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
  test('every js, css and voice file is in index.html with an up-to-date stamp', () => {
    const html = readIndex();
    for (const dir of ['js', 'css', 'voice']) for (const f of readdirSync(new URL(`../${dir}/`, import.meta.url))) expect(html).toContain(`"${dir}/${f}?v=`);
    expect(html === stamped(html), 'run "npm run stamp"').toBe(true);
  });
});

test.describe('nerve letters', () => {
  test('every letter, number and colour name is drawn, inside its box', async ({page}) => {
    await open(page);
    const bad = await page.evaluate(() => { const bad = [], d = document.createElement('div'); d.style.width = '346px'; document.body.append(d);
      for (const t of [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+−', ...Object.values(PAL).map(p => p[0]), 'HOLD', 'GO', '8 + 7', 'High|knees']) for (const [w, h] of [[346, 440], [450, 262]]) {
        for (const c of t.toUpperCase().replace(/[ |]/g, '')) if (!GLYPH[c]) bad.push(c);
        d.innerHTML = sign(t, w, h); const p = d.querySelector('path'), b = p.getBBox(), s = p.getAttribute('stroke-width') / 2;
        if (/NaN/.test(d.innerHTML) || b.x - s < -1 || b.y - s < -1 || b.x + b.width + s > w + 1 || b.y + b.height + s > h + 1) bad.push(`${t} ${w}`); }
      d.remove(); return bad; });
    expect(bad).toEqual([]);
  });
});

test.describe('a phone on its side', () => {
  // reduced motion still leaves 10 ms transitions: end them, then measure
  const boxes = (page, ...sels) => page.evaluate(S => S.map(s => { const e = document.querySelector(s); e.getAnimations().forEach(a => a.finish()); const r = e.getBoundingClientRect(); return {l: r.left, r: r.right, t: r.top, b: r.bottom}; }), sels);
  const apart = (a, b) => a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t;
  for (const size of [{width: 667, height: 375}, {width: 812, height: 375}]) test(`nothing covers anything at ${size.width} wide`, async ({page}) => {
    await page.setViewportSize(size);
    await open(page, {clock: true});
    const [what, again, start, gear] = await boxes(page, '#what', '#again', '#trstart', '#gear');
    expect([apart(what, start), apart(again, start), apart(what, again), apart(gear, start)]).toEqual([true, true, true, true]);
    await page.click('#trstart'); await running(page); await page.clock.runFor(1000);
    const [tag, hint, puck] = await boxes(page, '#tag', '#skiphint', '#trstart');
    expect([apart(tag, puck), apart(hint, puck), apart(tag, hint)]).toEqual([true, true, true]);
    await page.clock.runFor(8000);
    await expect(page.locator('#run')).not.toHaveClass(/idle/);
    const [ring, stop] = await boxes(page, '#ring', '#stop');
    expect(apart(ring, stop)).toBe(true);
    expect([stop.b <= size.height, stop.r <= size.width, ring.t >= 0, ring.b <= size.height]).toEqual([true, true, true, true]);
  });

  test('a tap test keeps Stop away from the corners you tap', async ({page}) => {
    await page.setViewportSize({width: 812, height: 375});
    await open(page, {clock: true});
    await page.evaluate(() => { const d = testDrill(TESTS[0]); start(d, d.cfg); });
    await page.clock.runFor(9000);
    await expect(page.locator('#guides')).toBeVisible();
    const [ring, stop] = await boxes(page, '#ring', '#stop');
    expect(Math.round((stop.l + stop.r) / 2)).toBe(406);
    expect(apart(ring, stop)).toBe(true);
  });
});

test.describe('sizes', () => {
  test('text, corners and times come from the lists in base.css', () => {
    for (const f of readdirSync(new URL('../css/', import.meta.url)).filter(f => f !== 'run.css')) {
      const css = readFileSync(new URL(`../css/${f}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      const odd = [...css.matchAll(/(?<![\w-])(font|font-size|border-radius|transition|animation):([^;}]*)/g)].map(m => m[0])
        // the switch and the grab handle are round, and the second cue line belongs to the running screens
        .filter(d => /(?<![\w-])\d+px|(?<![\w-])\.\d+s/.test(d) && !/^border-radius:(18|3)px$|--sl/.test(d) && !(f === 'cue.css' && /^font-size:max/.test(d)));
      expect(odd, f).toEqual([]);
    }
  });

  test('every icon that is used is drawn, and no two are the same picture', async ({page}) => {
    await open(page);
    const [gone, twins] = await page.evaluate(() => { const S = [...document.querySelectorAll('symbol')], P = S.map(s => s.innerHTML);
      return [[...Object.values(MEANS)].filter(n => !document.getElementById('i-' + n)), P.filter((x, i) => P.indexOf(x) !== i).length]; });
    expect([gone, twins]).toEqual([[], 0]);
  });

  test('every level name fits on one line', async ({page}) => {
    for (const width of [360, 375, 820]) {
      await page.setViewportSize({width, height: 812}); await open(page); await tab(page, 'drills');
      expect(await page.locator('.levels .nl').evaluateAll(L => Math.max(...L.map(e => e.getBoundingClientRect().height))), `${width}`).toBeLessThan(25);
    }
  });

  test('a tablet has one left edge, a sheet in the middle, and three drills across', async ({page}) => {
    await page.setViewportSize({width: 820, height: 1180});
    await open(page);
    const left = s => page.locator(s).evaluate(e => { e.getAnimations().forEach(a => a.finish()); return Math.round(e.getBoundingClientRect().left); });
    const edge = await left('#upt');
    expect(edge).toBe(90);
    await page.click('#trsetup'); await expect(page.locator('#setup')).toHaveClass(/show/);
    const [top, bottom] = await page.locator('#setup .sheet').evaluate(e => { e.getAnimations().forEach(a => a.finish()); const r = e.getBoundingClientRect(); return [r.top, innerHeight - r.bottom]; });
    expect(Math.abs(top - bottom)).toBeLessThan(2);
    await page.click('#suback');
    await tab(page, 'drills'); expect(await left('#drview [data-v="levels"]')).toBe(edge);
    await page.click('#drview [data-v="all"]');
    expect(await page.locator('#lib .grid').first().evaluate(e => getComputedStyle(e).gridTemplateColumns.split(' ').length)).toBe(3);
    await tab(page, 'home'); await page.click('#gear');
    expect(await left('#set-main')).toBe(edge);
  });
});

test.describe('screens', () => {
  test('first run goes through its three steps to Home', async ({page}) => {
    await open(page, {db: null});
    await page.click('#hellogo'); await page.click('#onbgo1'); await page.click('#onbgo2'); await page.click('#onbskip');
    await expect(page.locator('#onb')).toBeHidden();
    await expect(page.locator('#tab-home')).toBeVisible();
    expect((await store(page)).onboarded).toBe(true);
  });

  test('every tab opens', async ({page}) => {
    await open(page);
    for (const t of ['drills', 'progress', 'home']) { await tab(page, t); await expect(page.locator('#tab-' + t)).toBeVisible(); }
  });

  // in five parts: each one plays many drills
  for (const [view, sel, part] of [['levels', '#lib [data-l]', 0], ['all', '#lib [data-i]', 0], ['all', '#lib [data-i]', 1], ['all', '#lib [data-i]', 2], ['all', '#lib [data-i]', 3]])
    test(`every level and every drill opens its page, acts itself out, and starts: ${view} ${part + 1}`, async ({page}) => {
      test.slow(); // without a graphics chip, as on GitHub, each frame of the 3D person takes long
      await page.addInitScript(() => { speechSynthesis.speak = () => {}; }); // the test browser has no voice, and the app would ask about it
      await open(page, {clock: true});
      await tab(page, 'drills'); await page.click(`#drview [data-v="${view}"]`);
      const n = await page.locator(sel).count(), size = view === 'all' ? Math.ceil(n / 4) : n;
      expect(n).toBeGreaterThan(9);
      for (let i = part * size; i < Math.min(n, (part + 1) * size); i++) {
        await page.click(`#drview [data-v="${view}"]`);
        await page.locator(sel).nth(i).click();
        await expect(page.locator('#shname')).not.toBeEmpty(); await expect(page.locator('#shline')).not.toBeEmpty();
        await page.clock.runFor(3000);
        await expect(page.locator('#sucard > *')).not.toHaveCount(0);
        expect(await page.locator('#setup .sheet').evaluate(e => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(0);
        await page.click('#shstart'); if (await page.locator('#before').isVisible()) await page.click('#bfgo'); await running(page); await page.clock.runFor(9000);
        await page.evaluate(() => halt());
        await tab(page, 'drills'); await page.click('#drview [data-v="all"]');
      }
    });

  test('sets, work and rest change from a drill’s page, and the run uses them', async ({page}) => {
    await open(page, {db: {onboarded: true, saved: [{id: 'u-1', name: 'Mine', cfg: {mode: 'colour', sets: 6}}]}});
    await page.click('#trsetup'); await page.click('#shtime');
    await slide(page, '#tmbody [data-k="sets"]', 3); await slide(page, '#tmbody [data-k="work"]', 30); await slide(page, '#tmbody [data-k="rest"]', 90);
    await page.click('#tmdone');
    await expect(page.locator('#shtime')).toHaveAccessibleName('3 sets of 30 s, rest 90 s. Change');
    expect(await page.locator('#shtime .parts use').evaluateAll(L => L.map(u => u.getAttribute('href')))).toEqual(['#i-sets', '#i-work', '#i-rest']);
    await page.reload();
    await page.click('#trstart'); await running(page);
    expect(await page.evaluate(() => [cfg.sets, cfg.work, cfg.rest])).toEqual([3, 30, 90]);
    await page.evaluate(() => halt());
    await yours(page); await page.click('#savedlist [data-s]'); await page.click('#shtime'); await slide(page, '#tmbody [data-k="sets"]', 9);
    expect((await store(page)).saved[0].cfg.sets).toBe(9);
  });

  test('a swipe walks along the path, a name on it can be tapped, and the arrow brings you back', async ({page}) => {
    await open(page);
    await expect(page.locator('#hello')).toBeHidden();
    const at = page.locator('#trmeta'); await expect(at).toContainText('Level 1');
    await page.mouse.move(195, 250); await page.mouse.down(); await page.mouse.move(195, 420, {steps: 8}); await page.waitForTimeout(120); await page.mouse.up();
    await expect(at).not.toContainText('Level 1');
    await expect(page.locator('#tohere')).toBeVisible(); await page.click('#tohere');
    await expect(at).toContainText('Level 1'); await expect(page.locator('#tohere')).toBeHidden();
    await page.waitForTimeout(900);
    const b = await page.locator('#cells [data-n="2"]').boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    await expect(at).toContainText('Level 2');
  });

  test('the last drill you picked stays on Home, after a level and a reload too', async ({page}) => {
    await page.addInitScript(() => { speechSynthesis.speak = () => {}; speechSynthesis.getVoices = () => [{name: 'x', lang: 'en-GB'}]; });
    await open(page);
    await expect(page.locator('#again')).toBeHidden();
    await page.evaluate(() => { const d = LIB[0].items[0]; go(libDrill(d, LIB[0])); }); await running(page); await page.evaluate(() => { halt(); go(levelDrill(1)); }); await running(page); await page.evaluate(() => halt());
    await page.reload();
    await expect(page.locator('#again')).toBeVisible(); const name = await page.locator('#again > span').last().textContent();
    await page.click('#again'); await expect(page.locator('#shname')).toHaveText(name);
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

  test('Clear history sits alone under Restore, and needs a second tap', async ({page}) => {
    await open(page, {db: {onboarded: true, hist: [{t: 1e12, key: 'prog-1', name: 'Level 1: Colours', level: 1, sets: 6, done: 6, calls: 9, worst: 1}]}});
    await page.click('#gear'); await page.click('#go-backup');
    const [restore, clear] = [await page.locator('#brest').boundingBox(), await page.locator('#bclear').boundingBox()];
    expect(clear.y - restore.y - restore.height).toBeGreaterThanOrEqual(36); expect(clear.height).toBeGreaterThanOrEqual(44);
    await page.click('#bclear'); expect((await store(page)).hist).toHaveLength(1);
    await page.click('#bclear'); expect((await store(page)).hist).toHaveLength(0);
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
    await expect(page.locator('#upt')).toHaveText('Opposite vowels');
    await yours(page); await expect(page.locator('#savedlist [data-s]')).toHaveCount(1);
    await tab(page, 'progress'); await expect(page.locator('#prog')).toContainText('450');
    await page.click('#prview [data-v="weeks"]'); await page.click('#phist'); await expect(page.locator('#histbody')).toContainText('Level 4: Opposite vowels');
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

  test('the opening: the S runs into the path, a tap skips it, and the brain comes once a day', async ({page}) => {
    await open(page, {db: {onboarded: true, level: 4}, clock: true});
    const hello = page.locator('#hello');
    await page.clock.runFor(300); await expect(hello).toBeVisible(); expect(await page.evaluate(() => brain.sOnly)).toBe(false);
    /* the S is really there, whole and standing still, for the better part of a second */
    let still = 0;
    for (let i = 0; i < 60; i++) { await page.clock.runFor(100); if (await page.evaluate(() => brain.live && brain.part(brain.m) === 1 && !brain.part(brain.x))) still++; }
    expect(still).toBeGreaterThan(6);
    await expect(hello).toBeHidden(); expect(await page.evaluate(() => big.grow.t)).toBeGreaterThan(3.9);
    await page.reload(); await page.clock.runFor(100); await expect(hello).toBeVisible(); expect(await page.evaluate(() => brain.sOnly)).toBe(true);
    await page.mouse.click(195, 300); await page.clock.runFor(500); await expect(hello).toBeHidden();
    await expect(page.locator('#trmeta')).toContainText('Level 4');
  });

  test('the first opening: the brain turns into the S by itself, then waits for Get started', async ({page}) => {
    await open(page, {db: {}, clock: true});
    await page.clock.runFor(500); expect(await page.evaluate(() => brain.part(brain.m))).toBe(0);
    for (let i = 0; i < 90; i++) await page.clock.runFor(100);
    expect(await page.evaluate(() => [brain.part(brain.m), brain.part(brain.j)])).toEqual([1, 1]);
    await expect(page.locator('#hellogo')).toBeVisible(); await page.click('#hellogo'); await page.clock.runFor(1500);
    await expect(page.locator('#hello')).toBeHidden(); await expect(page.locator('#onb')).toBeVisible();
  });

  test('the opening with reduced motion still shows the S', async ({page}) => {
    await page.emulateMedia({reducedMotion: 'reduce'});
    await open(page, {db: {}, clock: true});
    await page.clock.runFor(300); await page.click('#hellogo'); await page.clock.runFor(300);
    await expect(page.locator('#hello')).toBeVisible(); expect(await page.evaluate(() => brain.sOnly)).toBe(true);
    await page.clock.runFor(2000); await expect(page.locator('#hello')).toBeHidden(); await expect(page.locator('#onb')).toBeVisible();
  });

  test('a walk through the app: drills, a run, results, Progress, settings', async ({page}) => {
    await open(page);
    await expect(page.locator('#hello')).toBeHidden({timeout: 15000}); await page.keyboard.press('ArrowUp'); await expect(page.locator('#trmeta')).toContainText('Level 2'); await page.click('#trsetup'); await page.waitForTimeout(900); await page.click('#shstart');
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

  // In a tap test the Stop button moves to where "Tap to skip" was as the countdown ends, so a real touch is needed to catch it landing there.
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
    const s = await page.locator('#stop').boundingBox(); await page.touchscreen.tap(s.x + s.width / 2, s.y + s.height / 2); // later on, the real button works
    if (kind === 'tap test') await expect(page.locator('#run')).not.toHaveClass(/show/);
    else await expect(page.locator('#paused')).toBeVisible();
  });

  test('a cue can carry a second line', async ({page}) => {
    await open(page, {clock: true});
    await page.click('#trstart'); await running(page); await page.clock.runFor(8000);
    await page.evaluate(() => show({t: 'colour', v: 'blue', bg: T.blue.bg, text: 'BLUE', sub: 'Shuffle'}));
    await expect(page.locator('#sub')).toHaveText('Shuffle');
    expect(await page.evaluate(() => { const a = document.getElementById('sub').getBoundingClientRect(), b = document.getElementById('stop').getBoundingClientRect(); return a.bottom < b.top || a.top > b.bottom || a.right < b.left; })).toBe(true); // clear of Pause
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

test.describe('on the move', () => {
  const quiet = page => page.addInitScript(() => { window.said = []; speechSynthesis.speak = u => said.push(u.text); });
  const openDrill = async (page, name) => { await tab(page, 'drills'); await page.click('#drview [data-v="all"]'); await page.locator('#lib .po', {hasText: name}).click(); };

  test('Move calls: each cue says a move that fits the way, never twice in a row', async ({page}) => {
    await open(page);
    const bad = await page.evaluate(() => {
      const out = [], run = x => { const g = prepare({...BASE, moves: true, ...x}); let last = '', was = '';
        for (let i = 0; i < 400; i++) { const q = makeCall(last, null, null, g); last = q.key; if (q.t === 'hold') { if (q.sub) out.push('hold moves'); continue; }
          const [x1, y] = wayOf(q, g); if (!q.sub || q.sub === was) out.push(['same', q.sub]); was = q.sub;
          if (q.sub === 'Backpedal' && y > -.3) out.push(['backpedal', q.key]); if (q.sub === 'Shuffle' && Math.abs(x1) < .3) out.push(['shuffle', q.key]);
          if (!q.opp && !g.stroop && !/^[\w ]+, [\w ]+$/.test(q.speak)) out.push(q.speak); } };
      run({mode: 'colour'}); run({mode: 'colour', opp: '0.5', nogo: true}); run({mode: 'colour', layout: 'row3', shape: 'line'}); run({mode: 'arrow', dirs: 8}); run({mode: 'arrow', opp: '0.5'}); run({mode: 'colour', stroop: true});
      return out; });
    expect(bad).toEqual([]);
  });

  test('Work, then react: the exercise first, then the cue, and the picked exercise is kept', async ({page}) => {
    await quiet(page); await open(page, {clock: true});
    await openDrill(page, 'Work, then react');
    await page.click('#shopts [data-o="ex"]'); await page.click('#optlist [data-v="squat"]');
    await page.click('#shstart'); await running(page); await page.clock.runFor(6000);
    await expect(page.locator('#word')).toHaveText('Squats');
    const seen = []; for (let i = 0; i < 60; i++) { await page.clock.runFor(500); const w = await page.evaluate(() => inSet ? document.getElementById('word').textContent : ''); if (w && w !== seen.at(-1)) seen.push(w); }
    expect(seen.length).toBeGreaterThan(4);
    seen.forEach((w, i) => expect(w === 'Squats').toBe(i % 2 === (seen[0] === 'Squats' ? 0 : 1)));
    expect((await store(page)).setup['l-ex'].ex).toBe('squat');
  });

  test('Change of mind: a second cue on the way, always to another place', async ({page}) => {
    await quiet(page); await open(page, {clock: true});
    const same = await page.evaluate(() => { let n = 0; for (const x of [{}, {opp: '0.25'}, {layout: 'line2'}, {mode: 'arrow', opp: '0.5'}]) { const g = prepare({...BASE, flip: true, ...x}), P = courtPlaces(g);
      for (let i = 0; i < 200; i++) { const q = makeCall('', null, null, g), q2 = flipCue(q, g); if (!q2 || String(cueTarget(P, g, q)) === String(cueTarget(P, g, q2))) n++; } } return n; });
    expect(same).toBe(0);
    await openDrill(page, 'Change of mind'); await page.click('#shstart'); await running(page);
    let turns = 0, was = ''; for (let i = 0; i < 1500 && turns < 2; i++) { await page.clock.runFor(200); const t = await page.evaluate(() => inSet ? document.getElementById('tag').textContent : ''); if (t === 'Change' && was !== t) turns++; was = t; }
    expect(turns).toBe(2);
  });

  test('See the moves: the right moves for each drill, and back to the drill', async ({page}) => {
    test.slow(); // about ten seconds of 3D figure, drawn without a graphics card
    await quiet(page); await open(page, {clock: true});
    for (const [name, moves] of [['Move calls', ['Sprint', 'Shuffle', 'Backpedal', 'Hop', 'Touch floor']], ['Work, then react', ['Burpees']], ['Change of mind', ['Change of mind']]]) {
      await openDrill(page, name); await page.click('#shmoves');
      await expect(page.locator('#mvlist .key')).toHaveText(moves.length > 1 ? moves : [moves[0]]);
      for (const m of moves) { if (moves.length > 1) await page.click(`#mvlist .key:text-is("${m}")`); await expect(page.locator('#mvtitle')).toHaveText(m); await expect(page.locator('#mvline')).not.toBeEmpty(); await page.clock.runFor(1500); }
      expect(await page.locator('#mvbg .sheet').evaluate(e => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(0);
      await page.click('#mvdone'); await expect(page.locator('#mvbg')).toBeHidden(); await expect(page.locator('#shname')).toHaveText(name); await page.click('#suback');
    }
    await openDrill(page, 'Edge colours'); await expect(page.locator('#shmoves')).toHaveCount(0);
  });

  test('the first go at a drill shows its moves first, and only once', async ({page}) => {
    await quiet(page); await open(page, {db: {onboarded: true, seen: {hop: 1}}, clock: true});
    await openDrill(page, 'Move calls'); await page.click('#shstart');
    for (const m of ['Sprint', 'Shuffle', 'Backpedal']) { expect(await page.locator('#mvbg .sheet').evaluate(e => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(0); await expect(page.locator('#mvtitle')).toHaveText(m); await expect(page.locator('#mvdone')).toHaveText('Next'); await page.click('#mvdone'); }
    await expect(page.locator('#mvtitle')).toHaveText('Touch floor'); await expect(page.locator('#mvskip')).toBeHidden(); await expect(page.locator('#run')).not.toHaveClass(/show/);
    await expect(page.locator('#mvdone')).toHaveText('Start'); await page.click('#mvdone'); await running(page);
    await page.evaluate(() => halt()); await openDrill(page, 'Move calls'); await page.click('#shstart'); await running(page);
    await page.evaluate(() => halt()); await openDrill(page, 'Work, then react'); await page.click('#shstart');
    await expect(page.locator('#mvtitle')).toHaveText('Burpees'); await page.click('#mvclose'); await expect(page.locator('#run')).not.toHaveClass(/show/);
  });

  test('a foot on the floor never slides, and every move gets where it is going', async ({page}) => {
    await page.emulateMedia({reducedMotion: 'no-preference'}); await open(page);
    const bad = await page.evaluate(() => { const out = [];
      for (const k of ['sprint', 'shuffle', 'back', 'hop']) for (const [x, y] of [[.8, 0], [-.5, .6]]) { const m = new Man(.56), M = MOVE3D[k];
        const a = Math.atan2(x, y); m.face = M.turn === 'go' ? a : M.turn === 'back' ? a + Math.PI : a - Math.PI / 2; if (k === 'shuffle' && Math.cos(m.face) < 0) m.face += Math.PI;
        m.go(x, y, k); m.mix = 1; let was = null, far = 0;
        const at = f => { const [s, g, z] = m.pose[f], c = Math.cos(m.face), n = Math.sin(m.face); return {x: m.x + (s * c + g * n) * m.tall, y: m.y + (-s * n + g * c) * m.tall, z}; };
        for (let i = 0; i < 2000 && m.way; i++) { m.step(.005); if (!m.way) break; const now = {L: at('L'), R: at('R')};
          if (was) for (const f of ['L', 'R']) if (was[f].z < 1e-6 && now[f].z < 1e-6) far = Math.max(far, Math.hypot(now[f].x - was[f].x, now[f].y - was[f].y)); was = now; }
        if (far > .0015) out.push([k, 'slides', far]); if (Math.hypot(m.x - x, m.y - y) > 1e-6) out.push([k, 'not there']); }
      return out; });
    expect(bad).toEqual([]);
  });

  test('a phone that cannot draw the person shows the ball', async ({page}) => {
    await page.addInitScript(() => { const f = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return t === 'webgl' ? null : f.call(this, t, ...a); }; });
    await quiet(page); await open(page, {clock: true}); await openDrill(page, 'Change of mind'); await page.clock.runFor(4000);
    expect(await page.evaluate(() => !!suCourt.man)).toBe(false);
    await expect(page.locator('#sucard > *')).not.toHaveCount(0);
    await page.click('#shmoves'); await expect(page.locator('#mvstage')).toBeHidden(); await expect(page.locator('#mvline')).not.toBeEmpty();
  });

  test('the builder saves the new rules; a move call and an edge cue exclude each other', async ({page}) => {
    await open(page);
    await yours(page); await page.click('#plus'); await page.click('#optlist [data-v="drill"]'); await page.click('#bbody [data-v="arrow"]'); await page.click('#bnext');
    await page.click('#sw-periph'); await page.click('#sw-moves'); await expect(page.locator('#sw-periph')).not.toBeChecked();
    await page.click('#sw-flip'); await page.click('#bbody [data-o="ex"]'); await page.click('#optlist [data-v="mix"]');
    await lastStep(page); await page.click('#bsave');
    const {cfg: c} = (await store(page)).saved[0];
    expect([c.moves, c.flip, c.ex, c.periph, c.work]).toEqual([true, true, 'mix', false, 40]);
  });
});

test.describe('first step, hands and feet, two back', () => {
  const quiet = page => page.addInitScript(() => { window.said = []; speechSynthesis.speak = u => said.push(u.text); });
  const begin = async (page, name) => { await tab(page, 'drills'); await page.click('#drview [data-v="all"]'); await page.locator('#lib .po', {hasText: name}).click(); await page.click('#shstart'); await running(page); };
  // what the running screen shows, each time it changes: [ms, word or picture, tag]
  const watch = async (page, ms, step = 100) => { const out = []; for (let t = 0; t < ms; t += step) { await page.clock.runFor(step);
    const x = await page.evaluate(() => inSet ? [setEnd - rnow(), document.getElementById('word').innerHTML.replace(/<\/?div>/g, ' ').trim(), document.getElementById('tag').textContent] : null);
    if (x && x[1] && (!out.length || x[1] !== out.at(-1)[1])) out.push([t, x[1], x[2], x[0]]); } return out; };

  test('First step: cues keep coming after a random time, each one fresh, and never one without time to run', async ({page}) => {
    await quiet(page); await open(page, {clock: true}); await begin(page, 'First step');
    expect(await page.evaluate(() => { const r = [hasBurst(cfg), cfg.mode]; halt(); const d = savedDrill({id: 'u', name: 'x', cfg: {...cfg, work: 120}}); start(d, ready(d).run); return r; })).toEqual([true, 'arrow']);
    const at = []; let was = '', blank = 0;
    for (let t = 0; t < 124_000; t += 100) { await page.clock.runFor(100);
      const [w, left] = await page.evaluate(() => [inSet ? document.getElementById('word').innerHTML : null, setEnd - rnow()]);
      if (w === null) continue; if (!w) blank++; if (w && !was) at.push([t, left]); was = w; }
    const gaps = at.slice(1).map((x, i) => x[0] - at[i][0]);
    expect(gaps.length).toBeGreaterThan(18); expect(Math.min(...gaps)).toBeGreaterThan(2800); expect(Math.max(...gaps)).toBeLessThan(5800);
    expect(new Set(gaps.map(w => Math.round(w / 300))).size).toBeGreaterThan(2); expect(blank).toBeGreaterThan(300);
    for (const x of at) expect(x[1]).toBeGreaterThan(1800); // time left for the burst
    expect((await page.evaluate(() => said)).filter(w => /set|walk/i.test(w))).toEqual([]);
  });

  // a slow voice: every call takes this long to say
  const slow = (page, ms) => page.addInitScript(ms => { window.said = []; window.cut = []; let end = 0; speechSynthesis.speak = u => { if (u.text.trim()) { said.push(u.text); end = Date.now() + ms; } };
    speechSynthesis.cancel = () => { if (Date.now() < end) cut.push(said.at(-1)); end = 0; };
    Object.defineProperty(speechSynthesis, 'speaking', {get: () => Date.now() < end}); Object.defineProperty(speechSynthesis, 'pending', {get: () => false}); }, ms);
  const fast = {work: 20, sets: 2, rest: 5, gmin: .5, gmax: .6};
  for (const [name, cfg] of Object.entries({'hands and feet': {mode: 'limbs'}, 'move calls': {moves: true}, 'work, then react': {ex: 'mix', ...fast, gmax: .5}, 'remember three': {mode: 'sequence', seqlen: '3'}, 'two back': {mode: 'nback'}, 'first step': {mode: 'arrow', burst: true}, 'follow the rule': {mode: 'multi', rulemode: 'call'}}))
    test(`the next call waits until the voice has finished: ${name}`, async ({page}) => {
      await slow(page, 1900); await open(page, {clock: true});
      await page.evaluate(c => { const d = savedDrill({id: 'u', name: 'x', cfg: {...BASE, ...c}}); start(d, ready(d).run); }, {...fast, ...cfg});
      await page.clock.runFor(8000); await page.evaluate(() => { said.length = 0; cut.length = 0; }); await page.clock.runFor(18_000);
      const [n, c] = await page.evaluate(() => [said.length, cut]); expect(c).toEqual([]); expect(n).toBeGreaterThan(name === 'follow the rule' ? 0 : 3);
    });

  test('a voice that never says it is done holds up one call, not all of them', async ({page}) => {
    await slow(page, 1e9); await open(page, {clock: true});
    await page.evaluate(() => { const d = savedDrill({id: 'u', name: 'x', cfg: {...BASE, mode: 'limbs', work: 60, gmin: 2, gmax: 2}}); start(d, ready(d).run); });
    await page.clock.runFor(8000); await page.evaluate(() => { said.length = 0; }); await page.clock.runFor(20_000);
    expect(await page.evaluate(() => said.length)).toBeGreaterThan(8);
  });

  test('Hands and feet shows the move before the first go, and the hand reaches the foot', async ({page}) => {
    await quiet(page); await open(page, {db: {onboarded: true, seen: {}}});
    await tab(page, 'drills'); await page.click('#drview [data-v="all"]'); await page.locator('#lib .po', {hasText: 'Hands and feet'}).click(); await page.click('#shstart');
    await expect(page.locator('#mvtitle')).toHaveText('Hand to foot'); await page.click('#mvdone'); await running(page); await page.evaluate(() => halt());
    const r = await page.evaluate(() => ['LL', 'LR', 'RL', 'RR'].map(v => { const J = joints(MOVE3D.tap.pose(.47, v)), w = J['ha' + v[0]], e = J['el' + v[0]], h = w.map((x, i) => x + (x - e[i]) / .145 * .045), a = J['an' + v[1]], t = J['toe' + v[1]], o = v[1] === 'L' ? 'R' : 'L';
      return [Math.hypot(...h.map((x, i) => x - (a[i] + t[i]) / 2)) < .062, J['an' + v[1]][2] > .3, J['an' + o][2] < .06]; }));
    expect(r).toEqual(Array(4).fill([true, true, true]));
    expect(await page.evaluate(() => movesOf({...BASE, mode: 'limbs'}))).toEqual(['tap']);
  });

  test('Hands and feet: every pair comes up, never twice in a row, and the words match the picture', async ({page}) => {
    await open(page);
    const r = await page.evaluate(() => { const g = prepare({...BASE, mode: 'limbs', opp: '0.5'}), seen = new Set(); let last = '', bad = [];
      for (let i = 0; i < 300; i++) { const q = makeCall(last, null, null, g); if (q.key === last) bad.push('twice'); last = q.key; seen.add(q.sub);
        const d = document.createElement('div'); d.innerHTML = q.html; const on = [...d.querySelectorAll('path')].map(p => !p.hasAttribute('opacity')), L = q.sub.startsWith('left hand'), F = q.sub.endsWith('left foot');
        if (String(on) !== String([L, !L, F, !F])) bad.push(q.sub); if (!!d.querySelector('[stroke]') !== q.opp) bad.push('outline'); }
      return [seen.size, bad, needCones(g), courtPlaces(g).length, canTest(g)]; });
    expect(r).toEqual([4, [], 0, 0, false]);
  });

  test('Hands and feet fits clear of Pause, on small phones and on its side', async ({page}) => {
    await quiet(page); await open(page, {clock: true}); await begin(page, 'Hands and feet'); await page.clock.runFor(8000);
    for (const size of [{width: 320, height: 568}, {width: 375, height: 812}, {width: 667, height: 375}]) { await page.setViewportSize(size);
      const r = await page.evaluate(() => { const b = s => { const e = document.querySelector(s); e.getAnimations().forEach(a => a.finish()); return e.getBoundingClientRect(); }, p = (b('#ring'), b('#word svg')), x = b('#stop'), t = document.createRange(); b('#sub'); t.selectNodeContents(document.querySelector('#sub')); const w = t.getBoundingClientRect(); // the words, not their full-width box
        return [p.bottom <= w.top + 1, w.bottom <= x.top || w.top >= x.bottom || w.right <= x.left || x.right <= w.left, document.querySelector('#sub').scrollWidth <= document.querySelector('#sub').clientWidth, p.top >= 0]; });
      expect(r, `${size.width}`).toEqual([true, true, true, true]); }
  });

  test('Two back: two to watch, then always the cone from two cues ago, and a pause starts over', async ({page}) => {
    await quiet(page); await open(page, {clock: true}); await begin(page, 'Two back');
    const S = await watch(page, 20_000);
    expect(S.slice(0, 4).map(x => x[2])).toEqual(['Remember', 'Remember', 'Two back', 'Two back']);
    await page.click('#stop'); await page.click('#presume');
    await expect.poll(async () => { await page.clock.runFor(200); return page.evaluate(() => paused); }).toBe(false);
    await page.clock.runFor(500); expect(await page.textContent('#tag')).toBe('Remember');
    const r = await page.evaluate(() => { const g = prepare({...BASE, mode: 'nback'}), h = []; let same = 0, twice = 0; for (let i = 0; i < 2000; i++) { const q = backCue(h, g); if (h.at(-1)?.key === q.key) twice++; if (h.at(-2)?.key === q.key) same++; h.push(q); } return [same / 2000, twice]; });
    expect(r[1]).toBe(0); expect(r[0]).toBeGreaterThan(.15); expect(r[0]).toBeLessThan(.25);
  });

  test('Two back needs three cones and says so', async ({page}) => {
    await open(page, {db: {onboarded: true, cones: ['red', 'blue']}});
    await tab(page, 'drills'); await page.click('#drview [data-v="all"]'); await page.locator('#lib .po', {hasText: 'Two back'}).click();
    await expect(page.locator('#shneed')).toContainText('Needs 3 cones, you have 2'); await expect(page.locator('#shstart')).toBeDisabled();
  });

  test('the builder makes all three, and First step stands alone', async ({page}) => {
    await open(page);
    const make = async cue => { await yours(page); await page.click('#plus'); await page.click('#optlist [data-v="drill"]'); await page.click(`#bbody [data-v="${cue}"]`); };
    await make('colour'); await page.click('#bnext');
    await page.click('#sw-flip'); await page.click('#bbody [data-o="ex"]'); await page.click('#optlist [data-v="squat"]');
    await page.click('#sw-burst'); await expect(page.locator('#sw-burst')).toBeChecked(); await expect(page.locator('#sw-flip')).not.toBeChecked(); await expect(page.locator('#bbody [data-o="ex"]')).toContainText('Off');
    await page.click('#sw-moves'); await expect(page.locator('#sw-burst')).not.toBeChecked(); await page.click('#sw-burst');
    await lastStep(page); await expect(page.locator('#bbody')).toContainText('Longest gap'); await page.click('#bsave');
    await make('limbs'); await expect(page.locator('#bstepname')).toHaveText('Extra rules?'); await expect(page.locator('#sw-periph')).toHaveCount(0); await lastStep(page); await page.click('#bsave');
    await make('nback'); await lastStep(page); await page.click('#bsave');
    const c = (await store(page)).saved.map(s => s.cfg);
    expect([c[0].burst, c[0].moves, c[0].flip, c[0].ex, c[0].work, c[1].mode, c[2].mode, c[2].work]).toEqual([true, false, false, '', 30, 'limbs', 'nback', 30]);
  });
});

test.describe('interval timer', () => {
  const B = (name, x) => ({name, by: 'time', work: 20, reps: 5, pace: 0, sets: 1, rest: 10, ...x});
  const T = {id: 'i-1', name: 'Mine', warm: 30, cool: 30, rounds: 2, brk: 60, blocks: [B('Burpees', {sets: 2}), B('Squats', {by: 'reps', pace: 2}), B('Lunges', {by: 'reps'})]};
  const quiet = page => page.addInitScript(() => { window.said = []; speechSynthesis.speak = u => said.push(u.text); });
  const tag = page => page.evaluate(() => [...document.getElementById('tag').childNodes].find(n => n.nodeType === 3)?.textContent || '');
  const start = async page => { await yours(page); await page.click('#ivlist [data-iv]'); await page.click('#ivgo'); await running(page); };
  const tapRun = page => page.evaluate(() => document.getElementById('run').dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, cancelable: true})));

  test('+ makes one: sets, reps and rest are kept, and it starts', async ({page}) => {
    await open(page);
    await yours(page); await page.click('#plus'); await page.click('#optlist [data-v="timer"]'); await page.click('#ivback');
    await expect(page.locator('#ivlist button')).toHaveCount(0); // looked, changed nothing
    await page.click('#plus'); await page.click('#optlist [data-v="timer"]');
    await page.click('#ivbody [data-b="0"]'); await page.click('#exq >> text=Squats'); await page.click('#exf [data-v="reps"]');
    for (const [k, v] of [['sets', 4], ['reps', 12], ['rest', 90]]) await slide(page, `#exf [data-k="${k}"]`, v);
    await page.click('#exdone'); await expect(page.locator('#ivbody [data-b="0"]')).toHaveAccessibleName('Squats, 4 sets of 12 reps, rest 1:30 min. Change');
    await page.click('#ivadd'); await page.fill('#exname', 'Box jumps'); await page.click('#exdone'); await page.click('#ivbody [data-up="1"]');
    await page.click('#ivmore'); await slide(page, '#ivxf [data-k="rounds"]', 3); await page.click('#ivxdone');
    await page.reload(); await yours(page); await expect(page.locator('#ivlist button')).toContainText('3 rounds: Box jumps, Squats');
    const [t] = (await store(page)).timers;
    expect([t.rounds, t.blocks.map(b => [b.name, b.by, b.sets, b.reps, b.rest])]).toEqual([3, [['Box jumps', 'reps', 4, 12, 90], ['Squats', 'reps', 4, 12, 90]]]);
    await page.click('#ivlist button'); await page.click('#ivgo'); await running(page); await page.evaluate(() => halt());
    await expect(page.locator('#again')).toHaveAccessibleName(/your last pick/); // Home keeps it within reach
    await page.click('#again'); await expect(page.locator('#ivgo')).toBeVisible(); await page.click('#ivback');
    await yours(page); await page.click('#ivlist button'); await page.click('#ivdel'); await page.click('#ivdel');
    expect((await store(page)).timers).toEqual([]); await tab(page, 'home'); await expect(page.locator('#again')).toBeHidden(); await expect(page.locator('#trmeta')).toContainText('Level 1');
  });

  test('runs in order, at the right lengths, and ends with the time', async ({page}) => {
    await quiet(page); await open(page, {db: {onboarded: true, timers: [T]}, clock: true});
    await start(page);
    const seen = []; let t = 0;
    for (; t < 900 && !await page.locator('#summary').isVisible(); t++) {
      const g = await tag(page); if (g !== seen.at(-1)?.[0]) seen.push([g, 0]); seen.at(-1)[1]++;
      if (g === 'Lunges' && seen.at(-1)[1] === 5) { await tapRun(page); } // done after 5 s
      await page.clock.runFor(1000);
    }
    const round = [['Burpees', 20], ['Rest', 10], ['Burpees', 20], ['Rest', 10], ['Squats', 10], ['Rest', 10], ['Lunges', 5]];
    const want = [['Warm up', 30], ...round, ['Rest', 60], ...round, ['Cool down', 30]];
    expect(seen.slice(0, want.length).map(x => x[0])).toEqual(want.map(x => x[0]));
    want.forEach(([n, s], i) => expect(Math.abs(seen[i][1] - s), `${i} ${n} ${seen[i][1]}`).toBeLessThanOrEqual(1));
    const [rec] = (await store(page)).hist;
    expect([rec.timer, rec.done, rec.sets, rec.key]).toEqual([true, 8, 8, 'i-1']); expect(Math.abs(rec.secs - 290)).toBeLessThan(8);
    await expect(page.locator('#summary')).toContainText('All 8 sets');
    const said = await page.evaluate(() => window.said);
    for (const w of ['Warm up', 'Rest. Next, Squats', '1', '5', 'Lunges, 5 reps', 'Cool down', 'Done']) expect(said).toContain(w);
    await page.click('#sumdone'); await expect(page.locator('#wk')).toContainText('1 day this week');
    await tab(page, 'progress'); await page.click('#prview [data-v="weeks"]'); await page.click('#phist'); await expect(page.locator('#histbody')).toContainText(/Mine.*4:\d\d min/);
  });

  test('pausing a set keeps its time, and a rest can be longer or skipped', async ({page}) => {
    await quiet(page); await open(page, {db: {onboarded: true, timers: [{...T, warm: 0}]}, clock: true});
    await start(page); await page.clock.runFor(12_000);
    await page.click('#stop'); const left = +/(\d+) s left/.exec(await page.textContent('#pinfo'))[1];
    await page.clock.runFor(60_000); await page.click('#presume'); await page.clock.runFor(3600);
    expect(Math.abs(+await page.textContent('#clock') - left)).toBeLessThanOrEqual(1);
    await expect(page.locator('#more15')).toBeHidden();
    for (let i = 0; i < 40 && await tag(page) !== 'Rest'; i++) await page.clock.runFor(1000);
    const r = +await page.textContent('#clock'); await page.click('#more15'); expect(+await page.textContent('#clock')).toBe(r + 15);
    await page.clock.runFor(12_000); expect(await tag(page)).toBe('Rest');
    await tapRun(page); await page.clock.runFor(100); expect(await tag(page)).toBe('Burpees');
    await expect(page.locator('#more15')).toBeHidden();
  });

  test('skipping the rest never ends a tap-when-done set with the same tap', async ({page}) => {
    await quiet(page); await open(page, {db: {onboarded: true, timers: [{...T, warm: 0, rounds: 1, blocks: [B('Squats', {by: 'reps', sets: 3})]}]}, clock: true});
    await start(page); await page.clock.runFor(8000); await tapRun(page); await page.clock.runFor(2000);
    expect(await tag(page)).toBe('Rest');
    await tapRun(page); await tapRun(page); await page.clock.runFor(300); await tapRun(page); await page.clock.runFor(300);
    expect([await tag(page), await page.evaluate(() => setsDone)]).toEqual(['Squats', 1]);
    await page.click('#stop'); await page.click('#presume'); await page.clock.runFor(6000); await tapRun(page); await page.clock.runFor(100); // still works after a pause
    expect(await page.evaluate(() => setsDone)).toBe(2);
  });

  test('runs inside a session with a drill, and only the drill asks about misses', async ({page}) => {
    await quiet(page); await open(page, {db: {onboarded: true, timers: [{...T, warm: 0, cool: 0, rounds: 1, blocks: [B('Plank', {sets: 2})]}]}, clock: true});
    await yours(page); await page.click('#plus'); await page.click('#optlist [data-v="session"]');
    await page.locator('#pklist button', {hasText: 'Timers'}).click(); await page.locator('#pklist [data-i="0"]').click(); await page.click('#pkback');
    await page.locator('#pklist [data-c]').first().click(); await page.locator('#pklist [data-i="0"]').click(); await page.click('#pkdone');
    await page.locator('#sesbody [data-nm="0"]').click(); await expect(page.locator('#timer')).toBeVisible(); await page.click('#ivgo'); await expect(page.locator('#sess')).toBeVisible();
    await page.click('#sesgo'); await running(page);
    for (let i = 0; i < 40 && !await page.locator('#summary').isVisible(); i++) await page.clock.runFor(30_000);
    await expect(page.locator('#summary .seg')).toHaveCount(1); await expect(page.locator('#summary')).toContainText(/Mine.*min/);
    expect((await store(page)).hist.map(h => !!h.timer)).toEqual([true, false]);
  });

  test('a broken or odd saved timer is repaired, not a crash', async ({page}) => {
    await open(page, {db: {onboarded: true, timers: [null, {id: 'i-2'}, {id: 'i-3', blocks: [{}, {name: 'X', by: 'reps', sets: 'a', reps: -4, rest: 1e9}]}], cur: {kind: 'timer', id: 'i-9'}}});
    await expect(page.locator('#trstart')).toBeVisible();
    await yours(page); await page.click('#ivlist button'); await expect(page.locator('#ivbody [data-b]')).toHaveCount(2);
  });
});

test('with reduced motion the court still has its colours', async ({page}) => {
  await open(page);
  expect(await page.evaluate(() => { readTheme(); return [theme.acc, theme.ink].map(String); })).toEqual(['207,69,6', '31,24,20']);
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

<<<<<<< HEAD
test.describe('steady', () => {
  // the spoken words and the big word on the screen, with the second each came
  const watch = page => page.evaluate(() => { window.said = []; speak = t => { if (t.trim()) said.push([Math.round(rnow() / 1000), t]); }; });
  const begin = async (page, db = {}) => { await open(page, {db: {onboarded: true, steady: true, voice: true, ...db}, clock: true}); await page.evaluate(() => { voiceOk = true; }); await watch(page); await page.click('#trstart'); };

  test('the switch leaves only steady drills and your own, and off brings the path back', async ({page}) => {
    await open(page);
    const before = await page.locator('#upt').textContent();
    await page.click('#gear'); await page.locator('#psteady').check(); await page.click('#setback');
    expect(await page.locator('#stpick button').allTextContents()).toEqual(['Left or right', 'Step and hold', 'Seated march']);
    await expect(page.locator('#upt')).toHaveText('Left or right'); await expect(page.locator('#cells')).toBeHidden();
    await page.keyboard.press('ArrowUp'); await expect(page.locator('#upt')).toHaveText('Left or right'); // no levels to walk to
    await page.click('#stpick >> text=Seated march'); await expect(page.locator('#upt')).toHaveText('Seated march');
    await tab(page, 'drills');
    await expect(page.locator('#drview [data-v="levels"]')).toBeHidden();
    await expect(page.locator('#lib .po')).toHaveCount(3);
    await page.click('#qopen'); await page.fill('#q', 'burpees'); await expect(page.locator('#lib .nrow')).toHaveCount(0);
    await page.click('#qclose'); await page.reload();
    await expect(page.locator('#stpick [aria-pressed="true"]')).toHaveText('Seated march');
    await page.click('#gear'); await page.locator('#psteady').uncheck(); await page.click('#setback');
    await expect(page.locator('#upt')).toHaveText(before); await expect(page.locator('#stpick')).toBeHidden(); await expect(page.locator('#again')).toBeHidden();
    expect(await page.evaluate(() => big.nerve.t)).toBe(1);
  });

  test('the safety page comes first, once a day for sitting and once for standing', async ({page}) => {
    await begin(page);
    await expect(page.locator('#before')).toBeVisible(); await expect(page.locator('#run')).not.toHaveClass(/show/);
    await expect(page.locator('#bfpos [aria-pressed="true"]')).toHaveText('Sitting');
    await page.click('#bfgo'); await running(page); await page.evaluate(() => halt());
    await page.click('#trstart'); await running(page); await page.evaluate(() => halt());
    await page.click('#trsetup'); await page.click('#shopts [data-v="stand"]'); await expect(page.locator('#shline')).toContainText('Step to the colour');
    await page.click('#shstart'); await expect(page.locator('#bflist')).toContainText('both hands on it');
    await page.click('#bfback'); await expect(page.locator('#before')).toBeHidden(); await expect(page.locator('#run')).not.toHaveClass(/show/);
  });

  test('Step and hold: 4 s to step, a 5 s hold, time to come back, both sides equally, and no step is cut off', async ({page}) => {
    await begin(page, {steadyCur: {kind: 'lib', id: 'l-stay'}, seat: false});
    await page.click('#bfgo'); await running(page);
    await expect(page.locator('#rule')).toHaveText('Both hands on the worktop');
    await page.clock.runFor(95_000);
    const said = await page.evaluate(() => said), at = said.map(x => x[0]), words = said.map(x => x[1]);
    expect(words[0]).toBe('Both hands on the worktop');
    const end = words.indexOf('Well done. Rest'), set = words.slice(1, end);
    expect(end).toBeGreaterThan(0);
    expect(set.length % 3).toBe(0); // every call has its hold and its way back
    for (let i = 1; i < end; i += 3) {
      expect(words.slice(i + 1, i + 3)).toEqual(['Hold', 'Step back']);
      expect(at[i + 1] - at[i]).toBeGreaterThanOrEqual(3); expect(at[i + 2] - at[i + 1]).toBeGreaterThanOrEqual(4); expect(at[i + 3] - at[i + 2]).toBeGreaterThanOrEqual(3);
    }
    const first = set.filter((_, i) => i % 3 === 0).slice(0, 4).sort();
    expect([first[0] === first[1], first[2] === first[3], first[1] !== first[2]]).toEqual([true, true, true]);
    await expect(page.locator('#more15')).toBeVisible();
  });

  test('a steady run asks nothing at the end, and the longer hold he picked is used', async ({page}) => {
    await begin(page, {steadyCur: {kind: 'lib', id: 'l-stay'}, setup: {'l-stay': {stay: 8, sets: 1, work: 30}}});
    await page.click('#bfgo'); await page.clock.runFor(20_000);
    expect(await page.evaluate(() => cfg.stay)).toBe(8);
    await page.clock.runFor(60_000);
    await expect(page.locator('#sumbody h1')).toHaveText('Well done'); await expect(page.locator('#worst')).toHaveCount(0);
    expect((await store(page)).hist[0]).toMatchObject({key: 'l-stay', slow: true, done: 1});
  });

  test('the march is only done sitting, and a drill in a session has the safety page too', async ({page}) => {
    await open(page, {db: {onboarded: true, seat: false, sessions: [{id: 's-1', name: 'Mix', brk: 15, items: [{kind: 'lib', id: 'l-march', name: 'Seated march', test: false, sets: 1}]}]}, clock: true});
    await page.evaluate(() => { voiceOk = true; openSes(db.sessions[0]); });
    await page.click('#sesgo');
    await expect(page.locator('#before')).toBeVisible(); await expect(page.locator('#bfpos')).toBeHidden(); await expect(page.locator('#bflist')).toContainText('without wheels');
    await page.click('#bfgo'); await running(page);
  });
=======
test('Run it again on the results starts the same drill, and Home keeps its own button', async ({page}) => {
  await open(page, {db: {onboarded: true, also: {kind: 'lib', id: 'l-arr'}}});
  await page.evaluate(() => { voiceOk = true; drill = levelDrill(1); cfg = prepare(ready(drill).run); setsDone = 6; running = true; finish(); });
  await page.click('#sumbody [aria-label="Run it again"]'); await running(page);
  await page.evaluate(() => halt());
  await page.click('#again'); await expect(page.locator('#shname')).toHaveText('Arrows');
  expect(await page.evaluate(() => { const L = [...document.querySelectorAll('[id]')].map(e => e.id); return L.filter((x, i) => L.indexOf(x) !== i); })).toEqual([]);
>>>>>>> claude/fix-run-again
});

test.describe('the recorded voice', () => {
  const loaded = async (page, o) => { await page.addInitScript(() => { window.said = []; speechSynthesis.speak = u => said.push(u.text); }); await open(page, {voice: true, ...o}); await page.waitForFunction(() => !!calls1); };
  const sound = page => page.evaluate(async () => { ac = new AudioContext(); await ac.resume(); });

  test('every call the app makes up has a recording', async ({page}) => {
    await loaded(page);
    const missing = await page.evaluate(() => {
      const out = new Set(), need = t => { if (t && !clipParts(t)) out.add(t); };
      const drills = [...LEVELS, ...LIB.flatMap(g => g.items), ...TESTS];
      const extra = [{mode: 'number', numrange: '99'}, {mode: 'maths'}, {mode: 'letter'}, {mode: 'colour', moves: true}, {mode: 'arrow', dirs: 8, moves: true}, {mode: 'colour', nogo: true}];
      for (const cones of [['red', 'blue', 'green', 'yellow'], ['orange', 'purple', 'pink', 'white', 'black']]) { db.cones = cones; applyCones();
        for (const s of [...drills.map(d => d.s), ...extra]) { const g = prepare({...BASE, ...s}); let last = ''; for (let i = 0; i < 1500; i++) { const q = makeCall(last, 'colour', null, g); last = q.key; need(q.speak); } } }
      drills.forEach(d => need('Next: ' + d.name.replace(/\s*\/\s*/g, ' ')));
      Object.values(EX).forEach(e => need(e[0])); Object.values(RL).forEach(r => { need('Rule, ' + r); need('Switch, ' + r); });
      [...QUICKEX, 'Work', 'Exercise 2'].forEach(n => { need(n); need('First, ' + n); need('Rest. Next, ' + n); need(n + ', 10 reps'); need(n + ', 23 reps'); });
      for (let n = 1; n <= 100; n++) need(String(n));
      ['Go', 'Stop', 'Done', 'Switch', 'Half way', 'Rest', 'Warm up', 'Cool down', 'Blue. Up right. 7.'].forEach(need);
      ['Hold', 'Foot back', 'Step back', 'And down', 'Well done. Rest', ...[{sit: true}, {}].flatMap(c => [true, false].map(s => { db.seat = s; return slowReady(c); })).flatMap(t => [t, 'Ten seconds. ' + t])].forEach(t => { if (!clipParts(t, true)?.every(k => k[0] === '~')) out.add('slow: ' + t); });
      return [...out]; });
    expect(missing, 'add them to tools/make-voice.py').toEqual([]);
  });

  test('each recording starts with the call, not with silence, and is short', async ({page}) => {
    await loaded(page); await sound(page);
    const odd = await page.evaluate(() => Object.keys(calls1.at).filter(k => { const b = clipSound(k), x = b.getChannelData(0), top = x.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
      return top < .15 || top > 1 || x.findIndex(v => Math.abs(v) > top * .02) > 24 * 30 || b.duration > (k[0] === '~' ? 2.2 : 1.7) || b.duration < .2; }));
    expect(odd).toEqual([]);
  });

  test('a drill speaks with it, a new call cuts off the old one, and the app knows when it has finished', async ({page}) => {
    await loaded(page);
    await page.evaluate(() => { window.played = []; const p = playClip; playClip = (t, s) => { const ok = p(t, s); if (ok) played.push(t); return ok; }; db.ready = 0; });
    await page.click('#trstart'); await running(page);
    await page.waitForFunction(() => played.length > 1, null, {timeout: 15_000});
    expect(await page.evaluate(() => said.filter(t => t.trim()))).toEqual([]);
    const r = await page.evaluate(async () => { halt(); const out = [talking()]; speak('Left hand, right foot'); const a = clipNow; out.push(talking()); speak('Blue'); out.push(a !== clipNow, talking());
      const t = performance.now(); while (talking() && performance.now() - t < 5000) await new Promise(r => setTimeout(r, 20)); out.push(performance.now() - t < 2000); speak('Stop'); hush(); out.push(talking()); return out; });
    expect(r).toEqual([false, true, true, true, true, false]);
  });

  test('a name with no recording, or a phone voice picked in Settings, is said by the phone', async ({page}) => {
    await loaded(page); await sound(page);
    expect(await page.evaluate(() => { speak('Rest. Next, Bulgarian splits'); speak('Blue'); db.voiceName = 'phone'; speak('Red'); return said; })).toEqual(['Rest. Next, Bulgarian splits', 'Red']);
  });

  test('a phone voice picked before the recorded one came is dropped once, a later pick is kept', async ({page}) => {
    await loaded(page, {db: {onboarded: true, voiceName: 'Daniel'}});
    await page.click('#avatar, [aria-label="Settings"]');
    await expect(page.locator('#pvname')).toContainText('Heart');
    await page.click('#pvname button'); await page.click('#optlist [data-v="phone"]');
    await expect(page.locator('#pvname')).toContainText('Phone’s voice');
    await page.reload(); expect((await store(page)).voiceName).toBe('phone');
    expect(await page.evaluate(() => db.voiceName)).toBe('phone');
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
    await page.waitForFunction(() => !!calls1); // the recorded voice too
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
