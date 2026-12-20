// Badge « NOUVEAU » (signalé par l'utilisateur le 20/12/2026) : une carte nouvelle tirée plusieurs fois dans le même
// booster n'est nouvelle qu'une fois. Booster JCC dont les 11 cartes sont la même carte, jamais obtenue :
// révélation (badge sur la première seulement), résumé (1 nouvelle carte, 10 doublons) et sauvegarde (11 exemplaires).
// Usage : node tests/tcg-game/new-duplicates.mjs ; lancé aussi par ui-journey.mjs (workflow tcg-game).
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const root = new URL('../..', import.meta.url).pathname;
const port = 8000 + Math.floor(Math.random() * 900);
const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const base = `http://127.0.0.1:${port}/tcg-game/index.html#/`;
const KEY = 'pokespheria.tcgGame.v1', card = 'base1-9|holo~shadowless+1st-edition';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  for (const [device, viewport, mobile] of [['pc', { width: 1440, height: 900 }, false], ['mobile', { width: 390, height: 844 }, true]]) {
    const ctx = await browser.newContext({ viewport, reducedMotion: 'reduce', isMobile: mobile, hasTouch: mobile });
    const page = await ctx.newPage(), errors = [];
    page.setDefaultTimeout(10000);
    page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
    await page.route(/^https:/, r => r.abort());
    const def = JSON.parse(readFileSync(root + 'data/tcg-game/boosters/sets/base1.json'));
    for (const slot of def.editions['1st-edition'].slots) for (const outcome of slot.outcomes) outcome.pool = [card];
    await page.route('**/boosters/sets/base1.json', r => r.fulfill({ json: def }));
    await page.goto(base + 'set/base1');
    await page.getByRole('button', { name: '1re édition', exact: true }).click();
    await page.locator('.jcc-row .pk-choice [role=button]').first().click();
    // Révélation carte par carte : badge seulement sur le premier exemplaire retourné.
    const seen = await page.evaluate(async () => {
      const flags = [];
      for (let n = 0; n < 80 && !location.hash.endsWith('/summary'); n++) {
        const top = document.querySelector('.rv-top');
        if (!top) { await new Promise(r => setTimeout(r, 25)); continue; }
        const label = top.getAttribute('aria-label') || '';
        top.click();
        await new Promise(r => setTimeout(r, 60));
        if (label.startsWith('Retourner')) flags.push(document.querySelector('.rv-top .new') ? 1 : 0);
      }
      return flags.join('');
    });
    assert.equal(seen, '10000000000', `${device} badge NOUVEAU à la révélation`);
    await page.locator('.dock').waitFor();
    assert.equal(await page.locator('.cards .card .new').count(), 1, `${device} un seul NOUVEAU au résumé`);
    const stats = await page.locator('.stats').innerText();
    assert.match(stats, /1\s*nouvelle carte/, `${device} 1 nouvelle carte`);
    assert.match(stats, /10\s*doublons/, `${device} 10 doublons`);
    const saved = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
    assert.equal(saved.collection[card].qty, 11, `${device} 11 exemplaires sauvegardés`);
    assert.deepEqual(errors, [], `${device} erreurs JS`);
    console.log(`OK ${device} nouvelle carte en 11 exemplaires : 1 NOUVEAU, 10 doublons`);
    await ctx.close();
  }
} finally { await browser.close(); server.kill(); }
