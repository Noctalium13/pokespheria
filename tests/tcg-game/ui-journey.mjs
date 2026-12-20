// Parcours utilisateur du jeu dans Chromium : PC et mobile, thèmes clair et sombre.
// Usage : node tests/tcg-game/ui-journey.mjs [dossier-captures]
// Vérifie : chargement sans erreur JS, ouverture d'un booster, révélation, résumé, collection, persistance,
// reprise d'une ouverture interrompue, export/restauration, thème appliqué, absence de débordement horizontal,
// rayon de boosters (choix par clic sur le booster), ouverture par clic sur le booster (sans bouton), scène
// d'ouverture (geste, toucher, Passer), révélation carte par carte, envol vers le classeur, rangement animé des
// nouvelles cartes à leur emplacement dans la collection, réglage « Passer les animations », absence de perte si la
// page est rechargée pendant la scène, aucune image chargée depuis Poképédia, et adresse valide des logos TCGdex.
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
    page.on('pageerror', e => errors.push(e.stack || e.message));
    page.on('requestfailed', r => { if (r.resourceType()==='fetch') console.log(tag, new URL(r.url()).pathname, r.failure()?.errorText); });
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_|net::/.test(m.text())) errors.push(m.text()); });
    const external = [];
    page.on('request', r => { if (/pokepedia\.fr/.test(r.url())) external.push(r.url()); });
    const logoReqs = [];
    page.on('request', r => { if (/^https:\/\/assets\.tcgdex\.net\/.+\/logo/.test(r.url())) logoReqs.push(r.url()); });
    // Les boosters flottent (animation continue) : on touche/clique au centre plutôt que d'attendre qu'ils s'arrêtent.
    const press = async sel => { await page.waitForSelector(sel); await page.waitForFunction(() => !document.documentElement.classList.contains('vt-running')); await page.waitForTimeout(150); /* fin de la transition entre pages */ await page.locator(sel).first().evaluate(el => { const r = el.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) el.scrollIntoView({ block: 'center', behavior: 'instant' }); }); /* le booster bouge (animation) : défilement direct */ const b = await page.locator(sel).first().boundingBox(); if (device === 'mobile') await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
    const snap = async n => { if (shots) { await page.waitForTimeout(500); await page.screenshot({ path: `${shots}/${device}-${theme}-${n}.png`, fullPage: false }); } };
    const tag = `${device}/${theme}`;
    try {
      await page.goto(base);
      await page.waitForSelector('.club-banner a[href="#/eras"]');
      assert.equal(await page.evaluate(() => document.documentElement.dataset.spheriaTheme), theme, `${tag} thème`);
      await snap('1-accueil');
      await page.click('nav.tabs a[href="#/eras"]');
      await page.waitForSelector('a.tile[href="#/era/sv"]');
      await snap('2-eres');
      await page.click('a.tile[href="#/era/sv"]');
      await page.waitForSelector('a.shelf-item[href="#/set/sv03.5"] .pk');
      await snap('3-extensions');
      await press('a.shelf-item[href="#/set/sv03.5"] .pk'); // choisir le booster en le touchant
      await page.waitForSelector('.pk-slot > .pk');
      await page.waitForSelector('.pk-srv:not([hidden])'); // sans serveur d'images : booster reconstitué, raison et lien vers les Paramètres
      assert.ok(/régler dans/.test(await page.textContent('.pk-srv')) && await page.$('.pk-srv a[href="#/settings"]'), `${tag} explication du booster reconstitué`);
      assert.equal(await page.$('text=Ouvrir le booster'), null, `${tag} plus de bouton d’ouverture`);
      await snap('4-booster');
      await press('.pk-slot > .pk'); // ouvrir en touchant le booster
      await page.waitForSelector('.op-ov.in .pk-live');
      // Les cartes sont tirées avant la scène mais enregistrées seulement à la déchirure ; « Retour » est proposé (19/12/2026).
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('pokespheria.tcgGame.v1') || '{}').stats?.packs ?? 0), 0, `${tag} rien d'enregistré avant la déchirure`);
      assert.equal(await page.locator('.op-ov .op-back').innerText(), '← Retour', `${tag} bouton Retour sur la scène`);
      await snap('4b-scene');
      // Attendre que le booster soit arrivé au centre (animations finies) avant de mesurer sa position pour le geste.
      await page.waitForFunction(() => document.querySelector('.op-ov .pk-live')?.getAnimations({ subtree: true })
        .every(a => a.playState !== 'running' || a.effect?.getComputedTiming().endTime === Infinity));
      const box =await page.locator('.op-ov .pk-live').boundingBox();
      if (device === 'mobile') await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); // toucher le booster
      else { // geste : glisser le long du haut du booster
        await page.mouse.move(box.x + 10, box.y + box.height * .1); await page.mouse.down();
        for (let k = 1; k <= 8; k++) await page.mouse.move(box.x + 10 + k * box.width * .1, box.y + box.height * .1);
        await page.mouse.up();
      }
      await page.waitForSelector('.op-stage.torn');
      assert.equal(await page.$('.op-ov .op-back'), null, `${tag} plus de Retour après la déchirure`);
      await page.waitForSelector('.rv-top .cback', { timeout: 10000 });
      assert.equal(await page.$('.op-ov'), null, `${tag} scène fermée`);
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('pokespheria.tcgGame.v1')).stats.packs), 1, `${tag} tirage enregistré à la déchirure`);
      await press('.rv-top'); // retourner la première carte
      await page.waitForSelector('.rv-top .card');
      await page.waitForFunction(() => { const i = document.querySelector('.rv-top .card img'); return !i || i.complete; }, null, { timeout: 10000 }).catch(() => {});
      await page.waitForTimeout(600);
      await snap('5-revelation');
      // Attendre chaque changement de face. Un clic lancé pendant la disparition
      // de la pile pouvait patienter 30 s, au-delà du résumé et du rangement.
      const pile = page.locator('.rv-top');
      for (let n = 1; n <= 10; n++) {
        if (n > 1) {
          await page.getByRole('button', {name: 'Retourner la carte '+n+' sur 10', exact:true}).waitFor({timeout:5000});
          await pile.click({timeout:3000});
        }
        await page.getByRole('button', {name:'Ranger la carte '+n+' sur 10', exact:true}).waitFor({timeout:5000});
        await pile.click({timeout:3000});
      }
      await page.waitForSelector('text=Résumé de l’ouverture');
      assert.equal(await page.locator('.cards .card').count(), 10, `${tag} 10 cartes au résumé`);
      await page.waitForSelector('.dock.done', { timeout: 15000 });
      const dock = await page.evaluate(() => ({ added: document.querySelectorAll('.cards .card .added-tag').length, incoming: document.querySelectorAll('.cards .card.incoming').length, plus: document.querySelector('.dock-plus').textContent, count: document.querySelector('.dock-count').textContent, flying: document.querySelectorAll('.card.fly').length }));
      assert.ok(dock.incoming > 0 && dock.added === dock.incoming, `${tag} nouvelles cartes ajoutées (${dock.added}/${dock.incoming})`);
      assert.equal(dock.plus, `+${dock.incoming}`, `${tag} compteur d’ajout`);
      assert.match(dock.count, /^\d+ \/ \d+ cartes différentes$/, `${tag} progression de l’extension`);
      assert.equal(dock.flying, 0, `${tag} aucune carte restée en vol`);
      await snap('6-resume');
      // Puis le classeur s'ouvre : les nouvelles cartes se rangent à leur emplacement dans la collection.
      await page.waitForSelector('.place-bar', { timeout: 8000 });
      assert.match(await page.evaluate(() => location.hash), /^#\/collection\/sv03\.5$/, `${tag} collection ouverte pour le rangement`);
      await page.waitForTimeout(900); await snap('6b-rangement');
      await page.waitForSelector('.place-bar.done', { timeout: 20000 });
      const placed = await page.evaluate(() => ({ placed: document.querySelectorAll('.cards .card.placed').length, pending: document.querySelectorAll('.cards .card.pending').length, label: document.querySelector('.place-count').textContent, flying: document.querySelectorAll('.card.fly').length }));
      assert.ok(placed.placed > 0, `${tag} cartes rangées`);
      assert.equal(placed.pending, 0, `${tag} aucun emplacement resté vide`);
      assert.equal(placed.flying, 0, `${tag} aucune carte restée en vol (rangement)`);
      assert.match(placed.label, new RegExp(`^${placed.placed} / ${placed.placed} nouvelles cartes rangées`), `${tag} compteur de rangement`);
      await snap('6c-range');
      // Lot de 10 boosters avec révélation manuelle puis passage volontaire au résumé.
      await page.goto(`${base}#/set/sv01`); await page.waitForSelector('.pk-slot > .pk');
      // Logo TCGdex de l'extension : adresse servie par TCGdex (…/logo.webp), jamais …/logo/low.webp (404).
      await page.waitForFunction(() => document.querySelector('.pk-slot .pk-logo, .pk-slot .pk-name'));
      assert.ok(logoReqs.includes('https://assets.tcgdex.net/fr/sv/sv01/logo.webp'), `${tag} logo TCGdex sv01 demandé (${logoReqs.slice(-3)})`);
      assert.ok(!logoReqs.some(u => /\/logo\/low\.webp$/.test(u)), `${tag} aucune adresse de logo invalide`);
      await page.click('.seg button:text-is("10")');
      // « Passer » de la révélation : seulement après une ouverture sans nouvelle carte du même nombre (état simulé, 19/12/2026).
      await page.evaluate(() => localStorage.setItem('pokespheria.tcgGame.revealSkip.v1', JSON.stringify({ jcc: { 1: true, 10: true, 36: true }, pocket: { 1: true, 10: true } })));
      assert.equal(await page.locator('.pk-stack .pk-back').count(), 3 * await page.locator('.pk-stack').count(), `${tag} pile de boosters affichée`);
      await press('.pk-slot > .pk');
      await page.waitForSelector('.op-ov.in .op-count');
      assert.equal(await page.textContent('.op-count'), '×10', `${tag} pile de 10 boosters`);
      await page.waitForSelector('.op-ov.in .pk-live .pk-rest');
      await page.waitForFunction(()=>{const el=document.querySelector('.op-ov.in .pk-live');if(!el)return false;const r=el.getBoundingClientRect();return r.width>0&&r.top>=0&&r.bottom<=innerHeight&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))});
      await snap('10-booster-visible');
      assert.equal(await page.locator('.op-ov .op-skip').count(), 0, `${tag} pas de Passer sur la scène d'ouverture`);
      await page.waitForFunction(() => document.querySelector('.op-ov .pk-live')?.getAnimations({ subtree: true }).every(a => a.playState !== 'running' || a.effect?.getComputedTiming().endTime === Infinity));
      await page.locator('.op-ov .pk-live').click();
      // La déchirure laisse les cartes du lot à retourner manuellement.
      await page.waitForSelector('.rv-top .rv-back');
      assert.equal(await page.textContent('.rv-pack'), '1/10', tag);
      await press('.rv-top');
      await page.waitForSelector('.rv-top .rv-face');
      await press('.rv-top');
      await page.waitForSelector('.rv-mini .card');
      await page.click('.rv-skip');
      await page.waitForSelector('text=10 boosters ouverts');
      await page.waitForSelector('.dock.done', { timeout: 15000 });
      await page.waitForSelector('.place-bar.done', { timeout: 30000 });
      const packs = await page.evaluate(() => JSON.parse(localStorage.getItem('pokespheria.tcgGame.v1')).stats.packs);
      assert.equal(packs, 11, `${tag} 11 boosters enregistrés`);
      await page.goto(`${base}#/collection/sv01`); await page.waitForSelector('.cards .card');
      await snap('7-collection');
      await page.goto(`${base}#/stats`); await page.waitForSelector('table');
      await snap('8-statistiques');
      await page.goto(`${base}#/settings`); await page.waitForSelector('text=Sauvegarde'); await page.waitForSelector('.srv-status.none'); /* Paramètres › Vrais boosters : aucun serveur réglé */
      assert.match(await page.textContent('main'), /Intégrité de l’historique : vérifiée/, `${tag} intégrité`);
      await snap('9-parametres');
      // Reprise après interruption : checkpoint présent mais non appliqué → restauré une seule fois.
      await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('pokespheria.tcgGame.v1')); s.inProgress = { opId: '00000000-0000-4000-8000-000000000001', setId: 'base1', edition: 'unlimited', seed: 'interrupted', mode: 'authentic', startedAt: new Date().toISOString() }; localStorage.setItem('pokespheria.tcgGame.v1', JSON.stringify(s)); });
      await page.goto(`${base}#/`); await page.waitForSelector('.club-banner a[href="#/eras"]'); await page.reload(); await page.waitForSelector('.club-banner a[href="#/eras"]');
      await page.reload(); await page.waitForSelector('.club-banner a[href="#/eras"]');
      const after = await page.evaluate(() => JSON.parse(localStorage.getItem('pokespheria.tcgGame.v1')).stats.packs);
      assert.equal(after, 12, `${tag} reprise appliquée exactement une fois`);
      // Rechargement pendant la scène, avant la déchirure : rien n'a été montré, rien n'est enregistré ni consommé.
      await page.goto(`${base}#/set/sv02`); await page.waitForSelector('.pk-slot > .pk');
      await press('.pk-slot > .pk'); await page.waitForSelector('.op-ov.in');
      await page.reload(); await page.waitForSelector('.pk-slot > .pk');
      const reloaded = await page.evaluate(() => JSON.parse(localStorage.getItem('pokespheria.tcgGame.v1')));
      assert.equal(reloaded.stats.packs, 12, `${tag} rechargement avant la déchirure : rien d'ouvert`);
      assert.equal(reloaded.inProgress, undefined, `${tag} aucune ouverture en suspens`);
      // « Retour » sur la scène : retour au choix du booster, rien d'ouvert ; Échap fait de même au clavier.
      await press('.pk-slot > .pk'); await page.waitForSelector('.op-ov.in .op-back');
      await press('.op-ov .op-back'); await page.waitForSelector('.op-ov', { state: 'detached' });
      assert.equal(await page.evaluate(() => location.hash), '#/set/sv02', `${tag} Retour : page du booster`);
      if (device !== 'mobile') { await press('.pk-slot > .pk'); await page.waitForSelector('.op-ov.in'); await page.keyboard.press('Escape'); await page.waitForSelector('.op-ov', { state: 'detached' }); }
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('pokespheria.tcgGame.v1')).stats.packs), 12, `${tag} Retour : rien d'ouvert`);
      // « Passer les animations » : ni scène ni envol, état final immédiat.
      await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('pokespheria.tcgGame.v1')); s.settings.skipAnimations = true; localStorage.setItem('pokespheria.tcgGame.v1', JSON.stringify(s)); });
      await page.goto(`${base}#/set/sv03`); await page.waitForSelector('.pk-slot > .pk[data-set="sv03"]'); await page.reload(); await page.waitForSelector('.pk-slot > .pk');
      await press('.pk-slot > .pk');
      await page.waitForSelector('.dock.done', { timeout: 5000 });
      assert.equal(await page.$('.op-ov'), null, `${tag} pas de scène quand les animations sont passées`);
      await page.waitForTimeout(1200);
      assert.equal(await page.evaluate(() => location.hash), '#/summary', `${tag} pas de rangement animé quand les animations sont passées`);
      assert.deepEqual(external, [], `${tag} aucune image chargée depuis Poképédia`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(overflow <= 1, `${tag} débordement horizontal ${overflow}px`);
      assert.deepEqual(errors, [], `${tag} erreurs JS`);
      console.log(`OK ${tag}`);
    } catch (e) { if (shots) await page.screenshot({ path: `${shots}/${device}-${theme}-ECHEC.png` }).catch(() => {}); failures.push(`${tag}: ${e.message}`); console.log(`ÉCHEC ${tag}: ${e.message.split("\n")[0]} @ ${page.url()} erreurs=${JSON.stringify(errors)}`); }
    await ctx.close();
  }
} finally { await browser.close(); server.kill(); }
if (failures.length) { console.error(failures.join('\n')); process.exit(1); }
// Parcours TCG Pocket (même module, collection séparée) : lancé ici pour être couvert par le workflow existant.
const { spawnSync } = await import('node:child_process');
const pocket = spawnSync(process.execPath, [new URL('./pocket-journey.mjs', import.meta.url).pathname, ...process.argv.slice(2)], { stdio: 'inherit', env: process.env });
if (pocket.status !== 0) process.exit(pocket.status || 1);
// Une nouvelle carte en plusieurs exemplaires dans un booster : un seul badge « NOUVEAU » (20/12/2026).
const dup = spawnSync(process.execPath, [new URL('./new-duplicates.mjs', import.meta.url).pathname], { stdio: 'inherit', env: process.env });
if (dup.status !== 0) process.exit(dup.status || 1);
