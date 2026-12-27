#!/usr/bin/env node
'use strict';
// 0.45.0: volumetric atmosphere and game-bible requirements, in a real browser with the shipped HTML.
// 0.46.0 adds the lighting part: relief, final image, effects, cast shadows, procedural scenery and room acoustics.
// --part atmosphere | bible | threats | lighting | arsenal | route | all (default). Parts are independent and may run in parallel.
// The route part automates aim and ticks through the test API; it is not a human playtest.
const fs = require('node:fs'), path = require('node:path'), { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const option = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; };
const html = path.resolve(option('--html', path.join(root, 'game/JOUER_DERNIERE_LIGNE.html')));
const part = option('--part', 'all'), out = path.resolve(option('--out', path.join(root, 'artifacts/bible-0450')));
if (!['all', 'atmosphere', 'bible', 'threats', 'lighting', 'arsenal', 'particles', 'route'].includes(part)) throw new Error('Unknown --part');
const checks = [], errors = [], measures = {};
const check = (name, ok, detail = null) => { checks.push({ name, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ' ' + JSON.stringify(detail)?.slice(0, 700)}`); };
const ROUTES = { campaign: 'startNew', north: 'startNorth', metro: 'startMetro', air: 'startAir', highway: 'startHighway', water: 'startWater', tower: 'startTower', dark: 'startDark' };
const VIEWS = ['right', 'left', 'front', 'rear'];
let browser;
async function open({ init, query = '?test=1', context } = {}) {
  const own = context || await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await own.setOffline(true);
  const page = await own.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  if (init) await page.addInitScript(init);
  await page.goto(pathToFileURL(html).href + query);
  await page.locator('#dl42Boot').waitFor({ state: 'detached' });
  if (query) await page.evaluate(routes => {
    __DL.stopLoop(); __DL.setSettings({ cinematics: false, sound: false });
    const T = window.T = {
      camp(route, night = 1) { __DL.showMenu(); route === 'campaign' ? __DL.startNew('campaign') : __DL[routes[route]](); __DL.setRun({ night }); },
      go(route, night = 1, seconds = 0) { T.camp(route, night); __DL.start(); __DL.stopLoop(); for (let i = 0; i < seconds * 20; i++) __DL.step(.05); },
      view(v) { __DL.readState().wave.fronts.view = v; },
      put(type, patch) { __DL.clearEnemies(); __DL.spawn(type); const z = __DL.readState().enemies[0]; __DL.setEnemy(0, patch(z)); return __DL.readState().enemies[0]; },
      world() { const s = __DL.readState(); return JSON.stringify([s.enemies, s.run, s.wave?.time, s.wave?.kills]); },
      pixels(x = 0, y = 0, w = 1440, h = 700) { const c = document.getElementById('game'), d = c.getContext('2d').getImageData(x, y, w, h).data; let sum = 0, n = 0, hash = 0, set = new Set(); for (let i = 0; i < d.length; i += 4 * 37) { const v = d[i] + d[i + 1] + d[i + 2]; sum += v; n++; hash = (hash * 31 + v) | 0; if (set.size < 5000) set.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); } return { mean: sum / n, hash, colours: set.size }; }
    };
  }, ROUTES);
  return page;
}

async function atmosphere() {
  const page = await open();
  await page.waitForFunction(() => __DL.v24ArtStatus().settled);
  const covered = await page.evaluate(() => ({ missing: __DL.actors450.missing(), states: __DL.actors450.state() }));
  check('Every regular enemy has a painted body; only the two giants keep their own painter', JSON.stringify(covered.missing) === '["metroWorm","airLeviathan"]', covered.missing);
  for (const route of Object.keys(ROUTES)) {
    const r = await page.evaluate(({ route, views }) => {
      T.go(route, route === 'campaign' ? 14 : 4, 5); const before = T.world(), rows = [];
      for (const v of views) { T.view(v); const base = T.world(); __DL.atmosphere450.force('medium'); __DL.render(); const p = T.pixels(); rows.push({ v, ok: p.mean > 4 && p.colours > 150, same: T.world() === base, p }); }
      return { rows, state: __DL.atmosphere450.state() };
    }, { route, views: VIEWS });
    check(`${route}: four views render with the shared weather field and leave the fight untouched`, r.rows.every(x => x.ok && x.same) && r.state.tier === 'medium' && !r.state.failed, r);
  }
  const tiers = await page.evaluate(() => {
    const o = {}; T.go('water', 4, 3); T.view('right');
    for (const t of ['high', 'medium', 'low', 'off']) { __DL.atmosphere450.force(t); const a = __DL.atmosphere450.state().counts; __DL.render(); const b = __DL.atmosphere450.state().counts; o[t] = { sky: b.sky - a.sky, sea: b.sea - a.sea, light: b.light - a.light, p: T.pixels() }; }
    return o;
  });
  check('Quality tiers: high adds clouds, sea and indirect light', tiers.high.sky && tiers.high.sea && tiers.high.light, tiers);
  check('Quality tiers: low skips indirect light, off draws no volumetric pass', tiers.low.sky && !tiers.low.light && !tiers.off.sky && !tiers.off.sea && tiers.off.p.colours > 100, tiers);
  const flash = await page.evaluate(() => {
    T.go('water', 10); __DL.atmosphere450.force('high'); const storm = __DL.atmosphere450.climate(); let full = 0, calm = 0;
    for (let i = 0; i < 1500; i++) { __DL.setSettings({ reducedFlashes: false }); full = Math.max(full, __DL.atmosphere450.lightning({ ...storm, storm: 1, open: true }, i * .05)); __DL.setSettings({ reducedFlashes: true }); calm = Math.max(calm, __DL.atmosphere450.lightning({ ...storm, storm: 1, open: true }, i * .05)); }
    __DL.setSettings({ reducedFlashes: false }); return { storm, full, calm };
  });
  check('Reduced flashes cap lightning at a quarter of its strength', flash.full > .5 && flash.calm > 0 && flash.calm <= .25, flash);
  await page.evaluate(() => { __DL.atmosphere450.force('high'); T.go('water', 4, 1); __DL.render(); __DL.atmosphere450.lose(); });
  await page.waitForTimeout(250);
  const lost = await page.evaluate(() => { __DL.render(); __DL.step(.05); return { s: __DL.atmosphere450.state(), p: T.pixels() }; });
  check('Losing the WebGL context returns to the Canvas renderer mid-fight', lost.s.tier === 'off' && lost.p.colours > 100, lost);
  await page.context().close();
  const none = await open({ init: () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; } });
  const fb = await none.evaluate(() => { T.go('highway', 2, 2); __DL.render(); return { s: __DL.atmosphere450.state(), p: T.pixels() }; });
  check('A browser without WebGL plays with the previous Canvas sky', fb.s.tier === 'off' && fb.p.colours > 100, fb);
  await none.context().close();
}

async function bible() {
  const page = await open();
  const sheets = await page.evaluate(() => {
    const o = {}, R = __DL.bible450.routes;
    for (const [id, r] of Object.entries(R)) {
      const last = { campaign: 24, north: 16 }[id] || 12, seen = new Set(); T.camp(id);
      const own = __DL.bible450.routeId(); for (let n = 1; n <= last; n++) { __DL.setRun({ night: n }); for (const t of __DL.buildWave(n)) seen.add(t); }
      __DL.setTab('readiness'); o[id] = { own, fields: ['situation', 'goal', 'victory', 'constraint', 'back'].every(k => r[k]?.length > 30), absent: r.threats.filter(t => !seen.has(t)), inPreparation: !!document.querySelector(`#shopBody [data-dl450-route="${id}"]`), button: !!document.getElementById(r.button) };
    } return o;
  });
  check('Eight route sheets state situation, goal, victory rule, constraint and return', Object.keys(sheets).length === 8 && Object.values(sheets).every(s => s.fields && s.button), sheets);
  check('Dominant threats on each sheet really appear in that route', Object.values(sheets).every(s => !s.absent.length), sheets);
  check('Preparation shows the sheet of its own route', Object.entries(sheets).every(([id, s]) => s.own === id && s.inPreparation), sheets);
  await page.evaluate(() => __DL.showMenu()); await page.click('#dl403-hubNav [data-page=dossiers]'); await page.click('#dl450RoutesBtn');
  check('Route sheets open from Dossiers with real clicks', await page.locator('#dialogBody .dl450-route').count() === 8);
  await page.keyboard.press('Escape'); check('Escape returns to the menu', await page.locator('#menuScreen').isVisible());

  const shop = await page.evaluate(() => {
    T.camp('campaign'); __DL.setTab('arsenal'); const defs = __DL.getDefs(), W = defs.weapons || defs.WEAPONS, cards = [...document.querySelectorAll('[data-weapon-card]')];
    return { n: W.length, cards: cards.length, costed: cards.filter(c => /Usage/.test(c.querySelector('.dl450-cost')?.textContent || '')).length, roles: W.every(w => w.role && w.desc), wrong: W.filter(w => { const c = __DL.bible450.cost(w.id); return w.id !== 'pistol' && Math.abs(c.magazine - w.ammoPrice / w.pack * w.mag) > 1e-9; }).map(w => w.id) };
  });
  check('All 53 weapons show role, state and cost of use from their own data', shop.n === 53 && shop.cards === 53 && shop.costed === 53 && shop.roles && !shop.wrong.length, shop);
  const mods = await page.evaluate(() => {
    T.camp('campaign'); __DL.setMeta({ xp: 9000 }); const G = DL36Gunsmith, d = __DL.getDefs(), W = d.weapons || d.WEAPONS, bad = []; let pairs = 0, mounted = 0, refused = 0;
    for (const w of W) {
      __DL.setRun({ weapons: { ...__DL.readState().run.weapons, [w.id]: { mag: w.mag, reserve: 0, level: 0 } } }); const total = () => { const a = __DL.readState().run.weapons[w.id]; return w.id === 'pistol' ? 0 : a.mag + a.reserve; }, base = total();
      for (const att of G.attachments) {
        G.ensure().selected = w.id; G.config(w.id).active = {}; const cash = __DL.readState().run.cash, ok = G.equip(att.id), on = Object.values(G.config(w.id).active).includes(att.id); pairs++;
        if (ok) mounted++; else refused++;
        if (ok !== on) bad.push([w.id, att.id, 'state']); if (__DL.readState().run.cash !== cash || total() !== base) bad.push([w.id, att.id, 'resources']);
      } G.config(w.id).active = {};
    } return { pairs, mounted, refused, bad: bad.slice(0, 12) };
  });
  check('Gunsmith: every weapon/accessory pair is either mounted or refused, without cost or stock change', !mods.bad.length && mods.mounted > 45 && mods.refused > 45, mods);

  const report = await page.evaluate(() => {
    T.camp('highway'); const buy = __DL.buyEquippedSupply(), before = __DL.readState().run.cash; __DL.start(); __DL.stopLoop(); for (let i = 0; i < 100; i++) __DL.step(.05);
    const s = __DL.readState(); s.wave.highway.distance = s.wave.highway.target; __DL.completeWave(); __DL.setTab('report');
    const b = __DL.bible450.report(), root = document.querySelector('[data-dl450-report]'), cash = __DL.readState().run.cash; __DL.setTab('arsenal'); __DL.setTab('report');
    return { buy, before, b, phase: __DL.readState().phase, columns: root ? [...root.querySelectorAll('[data-col]')].map(x => x.dataset.col) : [], cash, again: __DL.readState().run.cash, text: root?.innerText };
  });
  check('Report separates engaged expenses, rewards and remaining resources', report.columns.join() === 'spent,rewards,left' && report.b?.totalSpent > 0 && report.b.totalRewards > 0, report);
  check('Report totals reconcile with the ledger and reopening pays nothing', report.b && Math.abs(report.b.opening - report.b.totalSpent + report.b.totalRewards + report.b.other - report.b.closing) < .01 && report.cash === report.again && report.cash === report.b.closing, report);
  await page.context().close();

  // Resume: same route, equipment and stocks after a real reload, at the three moments named by the bible.
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } }); let p = await open({ context });
  const snap = () => { const r = __DL.readState().run; return JSON.stringify([r.mode, r.night, r.cash, r.wall, r.health, r.weapons, r.loadout, r.inventory, r.traps, r.allies, r.totalSpent]); };
  await p.evaluate(() => { T.camp('water'); __DL.saveCamp(); });
  for (const moment of ['before the night', 'after a purchase', 'after the report']) {
    if (moment === 'after a purchase') await p.evaluate(() => { __DL.buyEquippedSupply(); });
    if (moment === 'after the report') await p.evaluate(() => { __DL.start(); __DL.stopLoop(); for (let i = 0; i < 40; i++) __DL.step(.05); const w = __DL.readState().wave; w.water.distance = w.water.target; __DL.completeWave(); __DL.setTab('report'); });
    const saved = await p.evaluate(snap); await p.close(); p = await open({ context });
    await p.click('#dl403-hubNav [data-page=resume]'); await p.click('#continueBtn');
    const loaded = await p.evaluate(snap); check(`Closing and resuming ${moment} restores route, equipment and stocks`, saved === loaded, { saved, loaded });
  }
  // Settings: persistence, invalid value, older profile.
  await p.evaluate(() => __DL.showMenu()); await p.click('#dl403-hubNav [data-page=options]'); await p.click('#settingsBtn'); await p.evaluate(() => document.querySelectorAll('#dialogBody details').forEach(d => { d.open = true; })); await p.selectOption('#dl450Atmosphere', 'medium'); await p.check('#dl450Readable');
  await p.close(); p = await open({ context });
  const st = await p.evaluate(() => {
    const s = __DL.getData().settings, old = JSON.parse(JSON.stringify(__DL.getData())); delete old.settings.atmosphere; delete old.settings.readable450; const v = __DL.validateSave(old); let refused = false;
    try { __DL.validateSave({ ...old, settings: { ...old.settings, atmosphere: 'ultra' } }); } catch (_) { refused = true; }
    return { atmosphere: s.atmosphere, readable: s.readable450, cls: document.getElementById('shell').classList.contains('dl450-readable'), old: [v.version, v.settings.atmosphere, v.settings.readable450], refused };
  });
  check('Atmosphere and readability settings survive a reload', st.atmosphere === 'medium' && st.readable && st.cls, st);
  check('A profile without the new settings stays version 12 with safe defaults; an unknown value is refused', st.old.join() === '12,auto,false' && st.refused, st);
  await context.close();
}

async function threats() {
  const page = await open();
  await page.click('#dl403-hubNav [data-page=dossiers]'); await page.click('#fieldGuideBtn'); await page.click('[data-guide-category="enemies"]');
  const cards = await page.evaluate(() => [...document.querySelectorAll('#guideResults .field-entry')].map(e => ({ id: e.querySelector('h3').textContent, ok: /PRIORITÉ [1-4]/.test(e.textContent) && /Signal : .{20}/.test(e.textContent) && /Contre-jeu : .{15}/.test(e.textContent) })));
  check('Every bestiary entry gives priority, signal and counter-play', cards.length > 55 && cards.every(c => c.ok), { n: cards.length, bad: cards.filter(c => !c.ok) });
  const specials = {
    roadJumper: ['highway', "z=>({x:600,road:{...z.road,warn:.8}})"], roadSpitter: ['highway', "z=>({x:700,road:{...z.road,spit:.5}})"], waterSpitter: ['water', "z=>({x:760,water:{...z.water,spit:.5}})"],
    metroSpitter: ['metro', "z=>({x:782,metro:{...z.metro,spit:.5}})"], airSpore: ['air', "z=>({x:800,air:{...z.air,spit:.5}})"], darkSpitter: ['dark', "z=>({x:760,dark:{...z.dark,spit:.5}})"], darkFuse: ['dark', "z=>({x:800})"],
    spitter: ['campaign', "z=>({x:820,spit:.5})"], flanker: ['campaign', "z=>({x:600,flank:{state:'warn',timer:.8,from:z.feet,to:620,fromLane:0}})"], bomber: ['campaign', "z=>({x:940})"], ram: ['campaign', "z=>({x:600,boss:{...z.boss,state:'windup',timer:2}})"],
    roadBoss: ['highway', "z=>({x:600,boss:{...z.boss,state:'windup',timer:2}})"], waterBoss: ['water', "z=>({x:600,boss:{...z.boss,state:'windup',timer:2}})"], towerBoss: ['tower', "z=>({x:600,boss:{...z.boss,state:'windup',timer:2}})"], darkBoss: ['dark', "z=>({x:600,boss:{...z.boss,state:'windup',timer:2}})"]
  };
  const rows = await page.evaluate(specials => {
    const o = {}; for (const [type, [route, src]] of Object.entries(specials)) { T.go(route, 2); T.view('right'); const z = T.put(type, eval(src)), w = __DL.bible450.windup(z.id); __DL.setEnemy(0, { stun: 2 }); const stunned = __DL.bible450.windup(z.id); o[type] = { w, stunned }; } return o;
  }, specials);
  check('Fifteen special attacks are announced with action and counter', Object.values(rows).every(r => r.w?.action && r.w.hint), rows);
  check('Stunning the source removes each announcement', Object.values(rows).every(r => r.stunned === null), rows);
  const jump = await page.evaluate(() => { const o = {}; for (const stun of [0, 1.5]) { T.go('highway', 1); const z = T.put('roadJumper', z => ({ x: 600, hp: 1e5, maxHp: 1e5, stun, road: { ...z.road, warn: .8 } })), lane = z.lane; for (let i = 0; i < 24; i++) __DL.step(.05); o[stun] = __DL.readState().enemies.find(e => e.id === z.id).lane !== lane; } return o; });
  check('Glissière jumper: unanswered it changes lane, stunned it does not', jump[0] === true && jump[1.5] === false, jump);

  // Same encounter in the four views: identical seed, input and ticks.
  const views = await page.evaluate(views => {
    const random = Math.random, o = {}; try { for (const v of views) { let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; T.go('campaign', 5); __DL.setBallisticSeed?.(99); T.view(v); for (let i = 0; i < 240; i++) { __DL.step(.05); if (i % 10 === 0) __DL.render(); } const st = __DL.readState(); o[v] = { n: st.enemies.length, x: st.enemies.map(z => Math.round(z.x * 10)), hp: st.enemies.map(z => Math.round(z.hp)), wall: st.run.wall, cash: st.run.cash, ammo: st.run.weapons, seed: st.run.seed }; } } finally { Math.random = random; } return o;
  }, VIEWS);
  const same = ['left', 'front', 'rear'].every(v => views[v].n === views.right.n && JSON.stringify([views[v].x, views[v].hp, views[v].wall, views[v].cash, views[v].ammo]) === JSON.stringify([views.right.x, views.right.hp, views.right.wall, views.right.cash, views.right.ammo]));
  check('The same encounter gives identical enemies, wall and stocks in all four views', same && views.right.n > 0, views);

  const edge = await page.evaluate(() => {
    const o = {}; T.go('highway', 5); T.view('rear'); T.put('roadJumper', z => ({ x: -80, road: { ...z.road, warn: .8 } })); o.off = __DL.bible450.offscreen(); __DL.render(); o.edges = __DL.bible450.cues().edges;
    __DL.setSettings({ threatCues: false }); __DL.render(); const b = __DL.bible450.cues().edges; o.disabled = b; __DL.setSettings({ threatCues: true });
    T.go('dark', 4); T.view('right'); __DL.readState().run.dark.circuits.fill(0); const z = T.put('darkSpitter', z => ({ x: 760, dark: { ...z.dark, spit: .5, mark: 0, revealed: 0 } })); o.lit = __DL.targetVisible(z); o.dark = __DL.bible450.offscreen(); o.listed = __DL.bible450.threats().length; return o;
  });
  check('An attack prepared outside the frame raises an edge arrow', edge.off.length === 1 && edge.off[0].side && edge.edges === 1, edge);
  check('Hidden Zone Noire contacts reveal a lane, never a position or a name', edge.lit === false && (edge.dark.length === 1 && edge.dark[0].x === null && edge.dark[0].side === null && edge.dark[0].action === 'BRUIT DANS LE NOIR' && edge.listed === 0), edge);

  const audio = await page.evaluate(async () => {
    __DL.setSettings({ sound: true, audioSubtitles: true }); T.go('highway', 5); T.view('right'); __DL.clearEnemies(); __DL.render(); const from = () => __DL.bible450.cues().sounds.length, o = {};
    const tick = s => { for (let i = 0; i < s * 20; i++) { __DL.step(.05); __DL.render(); } };
    let n = from(); T.put('roadSpitter', z => ({ x: 700, road: { ...z.road, spit: .6 } })); __DL.render(); o.ranged = __DL.bible450.cues().sounds.slice(n); o.caption = document.getElementById('audioCaption')?.textContent;
    __DL.clearEnemies(); n = from(); __DL.setRun({ wall: __DL.readState().run.wallMax * .4 }); __DL.render(); o.wall = __DL.bible450.cues().sounds.slice(n);
    n = from(); const r = __DL.readState().run, id = r.activeId; r.weapons[id].mag = 1; __DL.reload(); for (let i = 0; i < 100; i++) { __DL.clearEnemies(); __DL.step(.05); __DL.render(); } o.reload = __DL.bible450.cues().sounds.slice(n); o.mag = __DL.readState().run.weapons[id].mag; o.voice = __DL.bible450.cues().spoken; o.context = __DL.getAudioState().context; __DL.setSettings({ sound: false }); return o;
  });
  check('A ranged attack has its own sound and caption', audio.ranged.includes('threat:ranged') && /VOIE [AB]/.test(audio.caption), audio);
  check('Crossing half defence sounds an alert', audio.wall.includes('defence:half'), audio);
  check('A completed reload is confirmed', audio.reload.some(s => s.startsWith('reloaded:')) && audio.mag > 1, audio);
  check('Short comms name the speaker of the route', audio.voice.some(v => v.startsWith('Lila — «')), audio);
  const untouched = await page.evaluate(() => { __DL.setSettings({ readable450: true }); T.go('campaign', 8, 6); T.view('front'); const a = T.world(); for (let i = 0; i < 5; i++) __DL.render(); const same = a === T.world(), marks = __DL.bible450.cues().marks; __DL.setSettings({ readable450: false }); return { same, marks }; });
  check('Cues and brackets never write to the fight', untouched.same && untouched.marks > 0, untouched);
  await page.context().close();
}

async function route() {
  const page = await open(); const rows = [];
  await page.evaluate(() => { const r = Math.random; let s = 20261222; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; T.camp('highway'); __DL.setSettings({ activeReload: false }); });
  for (let n = 1; n <= 12; n++) {
    const row = await page.evaluate(() => {
      const S = __DL, r0 = S.readState().run, cash = r0.cash, night = r0.night;
      // Ordinary production purchases, in the order a careful player would make them.
      const click = q => { const b = document.querySelector('#shopBody ' + q); if (b && !b.disabled) { b.click(); return true; } return false; };
      const bought = []; S.setTab('base'); for (const b of [...document.querySelectorAll('#shopBody button')]) if (/RÉPAR|RENFORC/i.test(b.textContent) && !b.disabled && S.readState().run.cash > 900) { b.click(); bought.push(b.textContent.trim()); break; }
      for (let i = 0; i < 6; i++) { const q = S.equippedSupplyPlan(); if (!q.affordable || !q.items.length) break; const w = S.readState().run.weapons, l = S.readState().run.loadout.filter(Boolean); if (l.every(id => w[id].reserve > 500)) break; if (!S.buyEquippedSupply()) break; }
      S.loadCampMagazines(); const spent = cash - S.readState().run.cash; S.start(); S.stopLoop(); if (S.readState().phase !== 'combat') return { night, phase: S.readState().phase, failed: 'departure' };
      const wave = S.readState().wave; let cues = 0, minWall = 1e9, frames = 0;
      for (; frames < 24000 && S.readState().phase === 'combat'; frames++) {
        const s = S.readState(), r = s.run, a = r.weapons[r.activeId]; if (a.mag + (r.activeId === 'pistol' ? 1 : a.reserve) <= 0) document.getElementById('pistolBtn')?.click();
        const list = s.enemies.filter(z => !z.dead && S.targetVisible(z)).sort((x, y) => (S.bible450.windup(y.id) ? 200 : 0) + y.x - (S.bible450.windup(x.id) ? 200 : 0) - x.x);
        if (list.length) { const p = S.projectedEnemy(list[0]); S.setScreenAim(p.x, p.head); S.fire(); if (list.length > 7 && list[0].x > 700 && r.inventory[0] > 0) S.grenade(); }
        if (r.wall < r.wallMax * .4 && r.inventory[1] > 0) S.repair(); if (r.health < 45 && r.inventory[2] > 0) S.heal();
        minWall = Math.min(minWall, r.wall); S.step(.05); if (S.bible450.threats().length || S.bible450.offscreen().length) cues++;
      }
      const s = S.readState(); return { night, phase: s.phase, seconds: Math.round(wave.time), total: wave.total, kills: wave.kills, bought, spent, cash: s.run?.cash, minWall: Math.round(minWall), health: s.run?.health, cues, report: S.bible450.report() };
    });
    rows.push(row); if (!['camp', 'highwayEnding'].includes(row.phase)) break;
  }
  measures.route = rows; const last = rows.at(-1), ok = rows.filter(r => r.night && ['camp', 'highwayEnding'].includes(r.phase));
  check('Motorway: an automated player finishes all twelve crossings with native rules', rows.length === 12 && last.phase === 'highwayEnding', rows.map(r => [r.night, r.phase, r.seconds, r.kills + '/' + r.total, r.cash, r.minWall]));
  check('Motorway: no debt in any crossing, prepared attacks announced in at least half of them', ok.length > 0 && ok.every(r => r.cash >= 0) && ok.filter(r => r.cues > 0).length >= ok.length / 2, rows);
  await page.context().close();
}

async function lighting() {
  const page = await open();
  await page.waitForFunction(() => __DL.v24ArtStatus().settled);
  const r = await page.evaluate(() => {
    const N = () => __DL.next460.state(), diff = (a, b) => Object.fromEntries(Object.keys(b.counts).map(k => [k, b.counts[k] - a.counts[k]])), o = { tiers: {} };
    const boom = () => { __DL.explosion(700, 560, 120, 1, false); __DL.render(); };
    for (const t of ['high', 'medium', 'low', 'off']) { T.go('highway', 7, 3); T.view('front'); __DL.atmosphere450.force(t); __DL.render(); const a = N(); __DL.setTimers({ cooldown: 0, flash: 0 }); __DL.render(); __DL.setScreenAim(700, 330); __DL.fire(); __DL.render(); boom(); const b = N(); o.tiers[t] = { ...diff(a, b), puffs: b.puffs, tier: __DL.atmosphere450.state().tier, colours: T.pixels().colours }; }
    // The same seeded fight, drawn with every effect or with none, must end in the same state.
    const seeded = t => { const keep = Math.random; let s = 77; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647; try { T.go('campaign', 6, 2); __DL.atmosphere450.force(t); for (let i = 0; i < 24; i++) { __DL.setTimers({ cooldown: 0 }); __DL.setScreenAim(500, 520); __DL.fire(); if (i === 6) __DL.explosion(600, 560, 120, 60, true); __DL.step(.05); __DL.render(); } return JSON.stringify(__DL.readState().enemies.map(z => [z.type, z.x, z.y, z.hp, z.burn])) + __DL.readState().run.cash + '|' + __DL.readState().wave.kills; } finally { Math.random = keep; } };
    o.off = seeded('off'); o.high = seeded('medium');
    T.go('highway', 3, 3); T.view('right'); __DL.atmosphere450.force('high'); boom(); __DL.step(.05); __DL.render(); const p0 = N().puffs, w0 = T.world(); for (let i = 0; i < 6; i++) __DL.render(); o.frozen = { p0, p1: N().puffs, same: w0 === T.world() };
    __DL.setTimers({ flash: .05 }); const lum = () => Math.max(0, ...__DL.next460.gather().map(l => l[4])); __DL.setSettings({ reducedFlashes: false }); const full = lum(); __DL.setSettings({ reducedFlashes: true }); o.flash = { full, calm: lum() }; __DL.setSettings({ reducedFlashes: false });
    T.go('dark', 4, 1); T.view('right'); __DL.readState().run.dark.circuits.fill(0); const glow = x => { __DL.setTimers({ flash: 0 }); const z = T.put('walker', z => ({ x, burn: 3, dark: { ...z.dark, mark: 0, revealed: 0 } })); return { visible: __DL.targetVisible(z), lights: __DL.next460.gather().length }; }; o.dark = { hidden: glow(300), seen: (__DL.readState().run.dark.circuits.fill(100), glow(300)) };
    o.art = {}; for (const [k, f] of Object.entries(__DL.next460.art)) o.art[k] = f().getContext('2d').getImageData(0, 0, 150, 140).data.some(v => v > 0);
    return o;
  });
  const T = r.tiers;
  check('High and medium light the drawing: relief, final image, cast shadows, fire, smoke and casings', ['high', 'medium'].every(t => T[t].tier === t && T[t].relief > 0 && T[t].final > 0 && T[t].shadow > 0 && T[t].fire === 1 && T[t].smoke > 0 && T[t].casing > 0 && T[t].colours > 150), T);
  check('Low keeps the light path of a modest machine, off keeps the previous Canvas drawing', !T.low.relief && !T.low.final && !T.low.fire && T.low.shadow > 0 && T.low.pine > 0 && Object.entries(T.off).every(([k, v]) => ['puffs', 'tier', 'colours'].includes(k) || !v) && T.off.colours > 100, T);
  check('The same seeded fight gives the same enemies, damage and money with effects on or off', r.off === r.high && r.off.length > 60, [r.off.slice(0, 300), r.high.slice(0, 300)]);
  check('Effects freeze with the fight and redrawing never changes it', r.frozen.p0 > 0 && r.frozen.p0 === r.frozen.p1 && r.frozen.same, r.frozen);
  check('Reduced flashes also dim the light thrown by the muzzle', r.flash.full > 0 && r.flash.calm < r.flash.full * .8, r.flash);
  check('Zone Noire: a hidden burning enemy emits no light that would reveal it', !r.dark.hidden.visible && r.dark.hidden.lights === 0 && r.dark.seen.visible && r.dark.seen.lights === 1, r.dark);
  check('Ridges, city blocks and conifers are generated in code', Object.values(r.art).every(Boolean), r.art);
  const rooms = {};
  await page.evaluate(() => { __DL.setSettings({ sound: true, masterVolume: .8 }); __DL.atmosphere450.force('low'); });
  for (const route of ['metro', 'air']) { await page.evaluate(route => { T.go(route, 2, 1); }, route); await page.mouse.click(700, 420); await page.evaluate(() => __DL.next460.mix()); await page.waitForTimeout(700); rooms[route] = await page.evaluate(() => __DL.next460.state()); }
  await page.evaluate(() => { __DL.setSettings({ sound: false }); __DL.next460.mix(); }); await page.waitForTimeout(300); rooms.mute = await page.evaluate(() => __DL.next460.state());
  check('Each place has its own reverberation on the common mixer', rooms.metro.room === 'metro' && rooms.air.room === 'air' && rooms.metro.buffer > rooms.air.buffer && rooms.metro.wet > rooms.air.wet, rooms);
  check('Muting also silences the reverberation', rooms.metro.master > .1 && rooms.mute.master < .01, rooms);
  await page.context().close();
}

// 0.47.0: painted weapons, finishes, the eight added weapons and the surface-map passes.
async function arsenal() {
  const page = await open();
  await page.waitForFunction(() => __DL.v24ArtStatus().settled);
  const own = await page.evaluate(() => {
    const A = __DL.arsenal470, D = __DL.getDefs(), W = D.weapons || D.WEAPONS, NEW = ['autoPistol', 'cryoProjector', 'sawThrower', 'dragonShotgun', 'teslaProjector', 'rotaryMachine', 'plasmaLauncher', 'railSniper'];
    T.camp('north'); __DL.setMeta({ xp: 9000 }); __DL.setRun({ cash: 60000 }); __DL.setTab('arsenal'); const bought = NEW.map(id => { const w = W.find(v => v.id === id), c = __DL.readState().run.cash; __DL.setTab('arsenal'); document.querySelector(`[data-weapon-card="${id}"] [data-action="weapon"], [data-weapon-card="${id}"] button`)?.click(); const r = __DL.readState().run; return { id, price: w?.price, paid: c - r.cash, mag: r.weapons[id]?.mag, full: w?.mag }; });
    return { looks: W.filter(w => !A.looks().includes(w.id)).map(w => w.id), n: W.length, bought, thumbs: new Set(W.map(w => A.thumb(w.id))).size };
  });
  check('Every weapon has its own painted silhouette and icon', own.n === 53 && !own.looks.length && own.thumbs === 53, { ...own, bought: undefined });
  check('The eight added weapons are bought at the displayed price with one magazine', own.bought.every(b => b.price > 0 && b.paid === b.price && b.mag === b.full), own.bought);
  const skins = await page.evaluate(() => {
    const A = __DL.arsenal470, o = {}; __DL.setMeta({ xp: 0, weaponMastery: {} }); T.camp('campaign'); const stock = () => { const r = __DL.readState().run; return JSON.stringify([r.cash, r.weapons, r.inventory]); }, s0 = stock();
    o.locked = A.choose('assault', 'magma') === false && A.of('assault') === null; o.unknown = A.choose('assault', 'nope') === false && A.choose('ghost', 'maquis') === false;
    o.free = A.choose('assault', 'maquis') && A.of('assault') === 'maquis'; __DL.setMeta({ weaponMastery: { assault: { kills: 250 } } }); o.earned = A.choose('assault', 'magma') && A.of('assault') === 'magma' && A.choose('pistol', 'magma') === false; o.stock = stock() === s0;
    // A finish that is no longer earned is ignored, never applied.
    A.set('smg', 'or'); o.unearned = A.of('smg') === null; A.set('smg', null);
    __DL.setMeta({ xp: 90000, waterBest: 9, darkBest: 9, northBest: 9, weaponMastery: { assault: { kills: 999 } } }); const looks = A.skins().map(k => { A.set('assault', k); return A.thumb('assault'); }); o.distinct = new Set(looks).size === A.skins().length && looks.length >= 17; A.set('assault', null); A.choose('assault', 'magma'); return o;
  });
  check('Finishes: free, earned and locked ones follow their rule and never touch money or stock', Object.values(skins).every(Boolean), skins);
  await page.reload(); await page.locator('#dl42Boot').waitFor({ state: 'detached' });
  const kept = await page.evaluate(() => { __DL.stopLoop(); return __DL.arsenal470.of('assault'); });
  check('A finish survives a page reload', kept === 'magma', kept);
  await page.context().close();
  const p2 = await open(); await p2.waitForFunction(() => __DL.v24ArtStatus().settled);
  const traits = await p2.evaluate(() => {
    const o = {}, arm = id => { __DL.setRun({ weapons: { ...__DL.readState().run.weapons, [id]: { mag: 9, reserve: 0, level: 0 } }, activeId: id }); __DL.setTimers({ cooldown: 0, reload: 0 }); };
    const line = xs => { __DL.clearEnemies(); xs.forEach(x => __DL.spawn('walker')); const E = __DL.readState().enemies; E.forEach((z, i) => __DL.setEnemy(i, { x: xs[i], feet: 620, lane: 1, hp: 900, maxHp: 900, burn: 0, stun: 0 })); return __DL.readState().enemies; };
    const shoot = (id, xs) => { T.go('campaign', 1); T.view('right'); arm(id); line(xs); const z = __DL.readState().enemies[0], p = __DL.projectedEnemy(z); __DL.setScreenAim(p.x, p.body); __DL.fire(); return __DL.readState().enemies.map(e => ({ lost: 900 - e.hp, burn: e.burn > 0, chill: !!__DL.arsenal470.chilled(e) })); };
    o.tesla = shoot('teslaProjector', [900, 820, 700, 300]); o.dragon = shoot('dragonShotgun', [960]); o.cryo = shoot('cryoProjector', [960]); o.assault = shoot('assault', [960]); return o;
  });
  check('Tesla arcs to two neighbours for half damage and stops there', traits.tesla[0].lost > 0 && traits.tesla.filter(e => e.lost > 0).length >= 2 && traits.tesla[3].lost === 0 && traits.tesla.slice(1).every(e => e.lost <= traits.tesla[0].lost), traits.tesla);
  check('Dragon rounds ignite, the cryogenic jet slows, ordinary rounds do neither', traits.dragon[0].burn && traits.cryo[0].chill && !traits.cryo[0].burn && !traits.assault[0].burn && !traits.assault[0].chill && traits.assault[0].lost > 0, traits);
  const maps = await p2.evaluate(() => {
    const M = () => __DL.materials470.state(), o = { passes: __DL.materials470.passes() };
    for (const t of ['high', 'medium', 'low', 'off']) { T.go('campaign', 3, 4); __DL.atmosphere450.force(t); const a = M(), w = T.world(); for (const v of ['front', 'right', 'rear']) { T.view(v); __DL.render(); } const view = T.world() === w; T.view('front'); const b = M(); o[t] = { ...Object.fromEntries(Object.keys(b).map(k => [k, b[k] - a[k]])), colours: T.pixels().colours, view }; }
    // Only the view field may differ; put it back before comparing.
    const same = {}; for (const t of ['high', 'off']) { T.go('water', 4, 3); __DL.atmosphere450.force(t); T.view('front'); const w = T.world(); for (let i = 0; i < 4; i++) __DL.render(); same[t] = w === T.world(); } o.same = same; return o;
  });
  check('High and medium build ground relief, lit bodies, soft shadows, reflections and an emissive mask', ['terrain', 'actor'].every(n => maps.passes.includes(n)) && ['high', 'medium'].every(t => maps[t].terrain > 0 && maps[t].mirror > 0 && maps[t].emit > 0 && maps[t].colours > 150) && maps.high.actor + maps.medium.actor > 0 && maps.high.soft + maps.medium.soft > 0, maps);
  check('Low and off skip those passes and still draw the game', ['low', 'off'].every(t => !maps[t].terrain && !maps[t].actor && !maps[t].mirror && !maps[t].emit && maps[t].colours > 100), maps);
  check('Surface maps never write to the fight', maps.same.high && maps.same.off, maps.same);
  const warm = await p2.evaluate(() => { const o = {}; for (const r of ['campaign', 'tower', 'metro', 'highway']) { __DL.atmosphere450.force('low'); T.go(r, 3); const at = __DL.props470.state().made, view = __DL.readState().wave.fronts.view, bg = []; for (const v of ['right', 'front', 'rear']) { T.view(v); __DL.render(); bg.push(__DL.props470.state().made - at); } o[r] = { at, view, late: bg.at(-1) }; } return o; });
  check('Scenery is painted at departure: opening another view adds at most small pieces', Object.values(warm).every(w => w.at > 0 && w.late <= 6), warm);
  await p2.context().close();
}

// 0.48.0: shadow map, scattered air, instanced particles.
async function particles() {
  const page = await open();
  await page.waitForFunction(() => __DL.v24ArtStatus().settled);
  const r = await page.evaluate(() => {
    const L = __DL.lighting480, o = { tiers: {}, routes: {} }, diff = (a, b) => Object.fromEntries(Object.keys(b).filter(k => typeof b[k] === 'number').map(k => [k, b[k] - a[k]]));
    const cover = ch => { const m = L.read('map'); let n = 0; for (let i = ch; i < m.d.length; i += 4) if (m.d[i] > 127) n++; return n; };
    for (const t of ['high', 'medium', 'low', 'off']) { T.go('campaign', 3, 4); __DL.atmosphere450.force(t); T.view('right'); __DL.fire(); const w = T.world(), a = L.state(); __DL.render(); o.tiers[t] = { ...diff(a, L.state()), same: T.world() === w, error: L.state().error, colours: T.pixels().colours }; }
    __DL.atmosphere450.force('medium');
    for (const route of ['campaign', 'north', 'metro', 'air', 'highway', 'water', 'tower', 'dark']) { T.go(route, 4, 3); const a = L.state(); for (const v of ['front', 'right', 'left', 'rear']) { T.view(v); __DL.render(); } o.routes[route] = { ...diff(a, L.state()), error: L.state().error }; }
    // The map holds one silhouette per visible body, on the side away from the moon, and nothing for an empty road.
    T.go('campaign', 1, 1); T.view('right'); __DL.clearEnemies(); __DL.advance(.3); __DL.render(); o.empty = [cover(1), cover(3)];
    T.put('walker', () => ({ x: 700, feet: 620, lane: 1 })); __DL.advance(.05); __DL.render(); o.moon = [cover(1), cover(3)];
    __DL.setTimers({ cooldown: 0, reload: 0 }); __DL.setScreenAim(700, 560); __DL.fire(); __DL.render(); o.shot = [cover(1), cover(3)];
    T.go('dark', 4, 1); T.view('right'); const D = c => { __DL.readState().run.dark.circuits.fill(c); __DL.setTimers({ flash: 0 }); T.put('walker', z => ({ x: 300, dark: { ...z.dark, mark: 0, revealed: 0 } })); const a = L.state().casters; __DL.render(); return L.state().casters - a; }; o.dark = { hidden: D(0), seen: D(100) };
    return o;
  });
  const R = r.tiers;
  check('High and medium cast a shadow map and draw instanced particles without a GPU error', ['high', 'medium'].every(t => R[t].map === 1 && R[t].stage === 1 && R[t].casters > 0 && R[t].drawn > 500 && R[t].error === 0 && R[t].colours > 150), R);
  check('Hundreds of instances take a handful of draw calls', ['high', 'medium'].every(t => R[t].calls <= 24 && R[t].drawn / R[t].calls > 60), R);
  check('Low and off skip the shadow map and the particles', ['low', 'off'].every(t => !R[t].map && !R[t].stage && !R[t].drawn && R[t].colours > 100), R);
  check('Shadows, air and particles never write to the fight', Object.values(R).every(t => t.same), R);
  check('Eight routes and four views run every pass that applies (no ground shadow over water or open sky) without a GPU error', Object.entries(r.routes).every(([k, v]) => v.error === 0 && v.drawn > 0 && (['water', 'air'].includes(k) ? v.stage === 0 && v.spray > 0 : v.stage === 4)), r.routes);
  check('An empty road has no shadow, a body has one, a shot adds a second one', r.empty.every(v => v === 0) && r.moon[0] > 20 && r.moon[1] === 0 && r.shot[1] > 20, r);
  check('Zone Noire: a hidden enemy casts no shadow that would reveal it', r.dark.hidden === 0 && r.dark.seen === 1, r.dark);
  const air = await page.evaluate(() => { T.go('campaign', 14, 1); T.view('front'); __DL.render(); const m = __DL.lighting480.read('air'), at = (x, y) => m.d.slice((y * m.w + x) * 4, (y * m.w + x) * 4 + 3), n = __DL.lighting480.state().air; for (let i = 0; i < 5; i++) { __DL.advance(.1); __DL.render(); } return { zenith: at(64, 50), horizon: at(100, 2), moon: at(2, 20), away: at(120, 20), again: __DL.lighting480.state().air - n }; });
  check('Scattered air: blue overhead, pale at the horizon, brighter toward the moon, computed once per weather', air.zenith[2] > air.zenith[0] * 1.2 && air.horizon[0] / air.horizon[2] > air.zenith[0] / air.zenith[2] && air.moon[0] > air.away[0] && air.again <= 1, air);
  const calm = await page.evaluate(() => {
    const L = __DL.lighting480, spray = () => { const a = L.state().spray; __DL.advance(.05); __DL.render(); return L.state().spray - a; }, o = {}; T.go('water', 4, 2); __DL.clearEnemies(); T.view('right'); __DL.advance(1.5); o.on = spray(); __DL.setSettings({ motion: false }); o.off = spray(); __DL.setSettings({ motion: true });
    for (let i = 0; i < 90; i++) L.burst('hit', 500, 500, 620); o.cap = L.state().bursts; __DL.advance(1.4); __DL.render(); o.gone = L.state().bursts; return o;
  });
  check('Reduced motion stops the endless sprays; bursts are capped and expire', calm.on > 0 && calm.off === 0 && calm.cap <= 24 && calm.gone <= 6, calm);
  await page.context().close();
}

(async () => {
  let fatal = null; browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'], ...(process.env.HORDE_BROWSER_EXECUTABLE ? { executablePath: process.env.HORDE_BROWSER_EXECUTABLE } : {}) });
  try { for (const [name, run] of Object.entries({ atmosphere, bible, threats, lighting, arsenal, particles, route })) if (part === 'all' || part === name) await run(); check('No JavaScript or console errors', !errors.length, errors); }
  catch (e) { fatal = e; console.error(e); }
  finally { await browser.close(); fs.mkdirSync(out, { recursive: true }); const passed = checks.filter(c => c.ok).length, file = path.join(out, `${part}.json`); fs.writeFileSync(file, JSON.stringify({ part, passed, total: checks.length, fatal: fatal?.stack || null, checks, measures }, null, 2)); console.log(JSON.stringify({ part, passed, total: checks.length, fatal: !!fatal, report: file })); process.exitCode = fatal || passed !== checks.length ? 1 : 0; }
})();
