// Fiche de carte : agrandissement (toucher, Échap) ; collection sur téléphone : 3 cartes par rangée, sans débordement.
// Usage : node tests/tcg-game/card-zoom.mjs [dossier-captures]
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';

const shots = process.argv[2] || null;
if (shots) mkdirSync(shots, { recursive: true });
const port = 8000 + Math.floor(Math.random() * 900);
const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: new URL('../..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const base = `http://127.0.0.1:${port}/tcg-game/index.html`;
const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1,localhost' } : undefined;
const browser = await chromium.launch({ proxy, executablePath: process.env.CHROMIUM_PATH || undefined });
const failures = [];
try {
  for (const [device, viewport, cols] of [['mobile', { width: 390, height: 844 }, 3], ['petit', { width: 320, height: 640 }, 3], ['pc', { width: 1280, height: 860 }, null]]) for (const [game, path] of [['pocket', '#/pocket/collection/A1'], ['jcc', '#/collection/sv01']]) {
    const tag = `${device}/${game}`;
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: shots ? 2 : 1, colorScheme: 'dark', isMobile: device !== 'pc', hasTouch: device !== 'pc' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    try {
      await page.goto(base + path);
      await page.waitForSelector('.cards .card');
      const layout = await page.evaluate(() => { const g = document.querySelector('.cards'); return { cols: getComputedStyle(g).gridTemplateColumns.split(' ').length, overflow: document.documentElement.scrollWidth > innerWidth + 1 }; });
      if (cols) assert.equal(layout.cols, cols, 'cartes par rangée');
      assert.equal(layout.overflow, false, 'débordement horizontal');
      if (shots && game === 'pocket') { await page.waitForTimeout(1500); await page.screenshot({ path: `${shots}/${device}-collection.png` }); }
      await page.locator('.cards .card').first().click();
      await page.waitForSelector('#cardDialog[open] .zoom-btn img');
      if (shots && game === 'pocket') { await page.waitForTimeout(800); await page.screenshot({ path: `${shots}/${device}-fiche.png` }); }
      await page.click('.zoom-btn');
      await page.waitForSelector('.card-zoom');
      await page.waitForFunction(() => document.querySelector('.card-zoom img')?.complete);
      const z = await page.evaluate(() => { const r = document.querySelector('.card-zoom img, .card-zoom .card').getBoundingClientRect(), s = document.querySelector('.zoom-btn').getBoundingClientRect(); return { w: r.width, h: r.height, small: s.width, vh: innerHeight, inView: r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1 }; });
      assert.ok(z.inView, 'carte agrandie entière à l’écran');
      assert.ok(z.w > z.small * 1.2 || z.h > z.vh * 0.75, `carte agrandie (${Math.round(z.w)} px contre ${Math.round(z.small)} px)`);
      if (shots && game === 'pocket') { await page.waitForTimeout(400); await page.screenshot({ path: `${shots}/${device}-agrandie.png` }); }
      await page.keyboard.press('Escape');
      await page.waitForSelector('.card-zoom', { state: 'detached' });
      assert.ok(await page.locator('#cardDialog[open]').count(), 'Échap revient à la fiche sans la fermer');
      await page.click('.zoom-btn'); await page.waitForSelector('.card-zoom');
      await page.click('.card-zoom'); await page.waitForSelector('.card-zoom', { state: 'detached' });
      assert.ok(await page.locator('#cardDialog[open]').count(), 'un toucher revient à la fiche');
      assert.deepEqual(errors, []);
      console.log(`OK ${tag} (${layout.cols} par rangée, agrandie ${Math.round(z.w)}×${Math.round(z.h)})`);
    } catch (e) { failures.push(`${tag}: ${e.message}`); console.log(`ÉCHEC ${tag}: ${e.message.split('\n')[0]}`); if (shots) await page.screenshot({ path: `${shots}/${device}-${game}-ECHEC.png` }).catch(() => {}); }
    await ctx.close();
  }
} finally { await browser.close(); server.kill(); }
if (failures.length) { console.error(failures.join('\n')); process.exit(1); }
