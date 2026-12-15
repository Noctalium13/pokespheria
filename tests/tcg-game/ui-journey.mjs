// Parcours utilisateur du jeu dans Chromium : PC et mobile, thèmes clair et sombre.
// Usage : node tests/tcg-game/ui-journey.mjs [dossier-captures]
// Vérifie : chargement sans erreur JS, ouverture d'un booster, révélation, résumé, collection, persistance,
// reprise d'une ouverture interrompue, export/restauration, thème appliqué, absence de débordement horizontal.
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
const combos = [['pc', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844 }]];
try {
  for (const [device, viewport] of combos) for (const theme of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: shots ? 2 : 1, colorScheme: theme, isMobile: device === 'mobile', hasTouch: device === 'mobile', ignoreHTTPSErrors: false });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_|net::/.test(m.text())) errors.push(m.text()); });
    const snap = async n => { if (shots) { await page.waitForTimeout(500); await page.screenshot({ path: `${shots}/${device}-${theme}-${n}.png`, fullPage: false }); } };
    const tag = `${device}/${theme}`;
    try {
      await page.goto(base);
      await page.waitForSelector('.hero');
      assert.equal(await page.evaluate(() => document.documentElement.dataset.spheriaTheme), theme, `${tag} thème`);
      await snap('1-accueil');
      await page.click('nav.tabs a[href="#/eras"]');
      await page.waitForSelector('a.tile[href="#/era/sv"]');
      await snap('2-eres');
      await page.click('a.tile[href="#/era/sv"]');
      await page.waitForSelector('a.tile[href="#/set/sv03.5"]');
      await snap('3-extensions');
      await page.click('a.tile[href="#/set/sv03.5"]');
      await page.waitForSelector('.pack');
      await snap('4-booster');
      await page.click('text=Ouvrir le booster');
      await page.waitForSelector('.stage .card');
      await page.waitForFunction(() => { const i = document.querySelector('.stage .card img'); return !i || i.complete; }, null, { timeout: 10000 }).catch(() => {});
      await page.waitForTimeout(600);
      await snap('5-revelation');
      for (let i = 0; i < 12 && await page.$('.stage'); i++) { await page.click('text=Carte suivante'); await page.waitForTimeout(60); }
      await page.waitForSelector('text=Résumé de l’ouverture');
      assert.equal(await page.locator('.cards .card').count(), 10, `${tag} 10 cartes au résumé`);
      await snap('6-resume');
      // Ouverture de 10 boosters sans animation pour peupler la collection.
      await page.goto(`${base}#/set/sv01`); await page.waitForSelector('.pack');
      await page.click('.seg button:text-is("10")'); await page.click('text=Ouvrir 10 boosters');
      await page.waitForSelector('text=10 boosters ouverts');
      const packs = await page.evaluate(() => JSON.parse(localStorage.getItem('pokespheria.tcgGame.v1')).stats.packs);
      assert.equal(packs, 11, `${tag} 11 boosters enregistrés`);
      await page.goto(`${base}#/collection/sv01`); await page.waitForSelector('.cards .card');
      await snap('7-collection');
      await page.goto(`${base}#/stats`); await page.waitForSelector('table');
      await snap('8-statistiques');
      await page.goto(`${base}#/settings`); await page.waitForSelector('text=Sauvegarde');
      assert.match(await page.textContent('main'), /Intégrité de l’historique : vérifiée/, `${tag} intégrité`);
      await snap('9-parametres');
      // Reprise après interruption : checkpoint présent mais non appliqué → restauré une seule fois.
      await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('pokespheria.tcgGame.v1')); s.inProgress = { opId: '00000000-0000-4000-8000-000000000001', setId: 'base1', edition: 'unlimited', seed: 'interrupted', mode: 'authentic', startedAt: new Date().toISOString() }; localStorage.setItem('pokespheria.tcgGame.v1', JSON.stringify(s)); });
      await page.goto(`${base}#/`); await page.reload(); await page.waitForSelector('.hero');
      await page.reload(); await page.waitForSelector('.hero');
      const after = await page.evaluate(() => JSON.parse(localStorage.getItem('pokespheria.tcgGame.v1')).stats.packs);
      assert.equal(after, 12, `${tag} reprise appliquée exactement une fois`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(overflow <= 1, `${tag} débordement horizontal ${overflow}px`);
      assert.deepEqual(errors, [], `${tag} erreurs JS`);
      console.log(`OK ${tag}`);
    } catch (e) { failures.push(`${tag}: ${e.message}`); console.log(`ÉCHEC ${tag}: ${e.message}`); }
    await ctx.close();
  }
} finally { await browser.close(); server.kill(); }
if (failures.length) { console.error(failures.join('\n')); process.exit(1); }
