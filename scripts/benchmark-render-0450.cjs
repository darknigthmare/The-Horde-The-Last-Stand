#!/usr/bin/env node
'use strict';
// Mean drawScene() time of two shipped HTML files in the same scene, same process settings, alternating order.
// Local observation on the machine that runs it: not a player frame rate, not a CI threshold.
// node scripts/benchmark-render-0450.cjs --before old.html [--after new.html] [--out report.json]
const fs = require('node:fs'), path = require('node:path'), { pathToFileURL } = require('node:url'), { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), option = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; };
const after = path.resolve(option('--after', path.join(root, 'game/JOUER_DERNIERE_LIGNE.html'))), before = option('--before');
if (!before) throw new Error('--before is required');
const scenes = [['startHighway', 7, 'front'], ['startWater', 10, 'right'], ['startNew', 14, 'rear']];
(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] }), pages = [];
  for (const [label, file, tier] of [['before', path.resolve(before)], ['after-off', after, 'off'], ['after-low', after, 'low'], ['after-medium', after, 'medium'], ['after-high', after, 'high']]) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }); await page.goto(pathToFileURL(file).href + '?test=1'); await page.locator('#dl42Boot').waitFor({ state: 'detached' }); await page.waitForFunction(() => __DL.v24ArtStatus().settled);
    await page.evaluate(t => { __DL.stopLoop(); __DL.setSettings({ cinematics: false, sound: false }); if (t) __DL.atmosphere450.force(t); }, tier); pages.push({ label, page });
  }
  const rows = [];
  for (const [start, night, view] of scenes) { const samples = {};
    for (const { page } of pages) await page.evaluate(({ start, night, view }) => { const r = Math.random; let s = 5; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647; __DL.showMenu(); start === 'startNew' ? __DL.startNew('campaign') : __DL[start](); __DL.setRun({ night }); __DL.start(); __DL.stopLoop(); for (let i = 0; i < 200; i++) __DL.step(.05); __DL.readState().wave.fronts.view = view; for (let i = 0; i < 6; i++) { __DL.step(1 / 60); __DL.render(); } Math.random = r; }, { start, night, view });
    for (let round = 0; round < 3; round++) for (const { label, page } of round % 2 ? [...pages].reverse() : pages) (samples[label] ||= []).push(await page.evaluate(n => { const c = document.getElementById('game').getContext('2d'), t = performance.now(); for (let i = 0; i < n; i++) { __DL.step(1 / 60); __DL.render(); c.getImageData(0, 0, 1, 1); } return (performance.now() - t) / n; }, /medium|high/.test(label) ? 2 : 12));
    rows.push({ scene: `${start}/${night}/${view}`, medianMs: Object.fromEntries(Object.entries(samples).map(([k, v]) => [k, +v.sort((a, b) => a - b)[1].toFixed(1)])) }); console.log(JSON.stringify(rows.at(-1)));
  }
  const report = { method: 'step + render + 1px readback, median of 3 alternated rounds of 12 frames (2 for medium and high), software WebGL', browser: browser.version(), rows }; await browser.close();
  const out = path.resolve(option('--out', path.join(root, 'artifacts/render-0450.json'))); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(report, null, 2));
})();
