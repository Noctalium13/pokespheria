// Parcours TCG Pocket du jeu de collection virtuelle dans Chromium : PC et mobile, thèmes clair et sombre.
// Usage : node tests/tcg-game/pocket-journey.mjs [dossier-captures]
// Vérifie : bascule JCC ↔ Pocket (bandeau, onglets, adresses #/pocket/…), séries et rayon de boosters, choix du booster
// (Dracaufeu, Mewtwo, Pikachu), variantes affichées, ouverture au toucher avec scène, révélation, résumé, rangement animé,
// ouverture de 10 boosters, statistiques Pocket, sauvegarde séparée (clé propre, JCC intact), export Pocket refusé par
// la collection JCC, promo à 1 carte, absence d'erreur JS et de débordement horizontal ; images des cartes depuis le
// serveur d'images privé (simulé) avec repli sur TCGdex ; scène de 10 boosters légère pour la mémoire graphique d'un téléphone.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const shots = process.argv[2] || null;
if (shots) mkdirSync(shots, { recursive: true });
const port = 8000 + Math.floor(Math.random() * 900);
const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: new URL('../..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const base = `http://127.0.0.1:${port}/tcg-game/index.html`;
const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1,localhost' } : undefined;
const browser = await chromium.launch({ proxy, executablePath: process.env.CHROMIUM_PATH || undefined });
const POCKET = 'pokespheria.tcgGame.pocket.v1', JCC = 'pokespheria.tcgGame.v1';
const failures = [];
const combos = [['pc', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844 }]];
try {
  for (const [device, viewport] of combos) for (const theme of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: shots ? 2 : 1, colorScheme: theme, isMobile: device === 'mobile', hasTouch: device === 'mobile', acceptDownloads: true });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_|net::/.test(m.text())) errors.push(m.text()); });
    const press = async sel => { await page.waitForSelector(sel); await page.waitForFunction(() => !document.documentElement.classList.contains('vt-running')); await page.waitForTimeout(150); await page.locator(sel).first().evaluate(el => { const r = el.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) el.scrollIntoView({ block: 'center', behavior: 'instant' }); }); const b = await page.locator(sel).first().boundingBox(); if (device === 'mobile') await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
    const snap = async n => { if (shots) { await page.waitForTimeout(500); await page.screenshot({ path: `${shots}/pocket-${device}-${theme}-${n}.png`, fullPage: false }); } };
    const stored = key => page.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), key);
    const tag = `${device}/${theme}`;
    try {
      // Accueil Pocket et bascule de jeu.
      await page.goto(`${base}#/pocket`);
      await page.waitForSelector('.club-banner a[href="#/pocket/eras"]');
      assert.match(await page.textContent('.club-kicker'), /TCG Pocket/, `${tag} accueil Pocket`);
      assert.equal(await page.getAttribute('.game-switch a[aria-current=page]', 'data-game'), 'pocket', `${tag} bascule Pocket active`);
      assert.match(await page.textContent('#title .sub'), /TCG Pocket/, `${tag} bandeau Pocket`);
      assert.deepEqual(await page.$$eval('nav.tabs a', as => as.map(a => a.getAttribute('href'))), ['#/pocket', '#/pocket/eras', '#/pocket/collection', '#/pocket/mysteries', '#/pocket/binders', '#/pocket/stats', '#/pocket/achievements'], `${tag} onglets Pocket`);
      assert.equal(await page.getAttribute('.club-settings','href'),'#/pocket/settings',tag+' paramètres Pocket dans le bandeau');
      await snap('1-accueil');
      // Séries puis rayon de boosters.
      await page.click('nav.tabs a[href="#/pocket/eras"]');
      await page.waitForSelector('a.tile[href="#/pocket/era/pocket-A"]');
      assert.equal(await page.locator('a.tile-era').count(), 4, `${tag} séries A, B, C et promos`);
      await snap('2-series');
      await page.click('a.tile[href="#/pocket/era/pocket-A"]');
      await page.waitForSelector('a.shelf-item[href="#/pocket/set/A1"] .pk');
      await snap('3-rayon');
      await press('a.shelf-item[href="#/pocket/set/A1"] .pk');
      // Les trois boosters de l'extension sont côte à côte : toucher l'un d'eux l'ouvre (plus de bouton de choix).
      await page.waitForSelector('.pk-choice .pk-slot > .pk');
      assert.deepEqual(await page.$$eval('.pk-choice strong', els => els.map(e => e.textContent)), ['Mewtwo', 'Dracaufeu', 'Pikachu'], `${tag} boosters côte à côte`);
      assert.deepEqual(await page.$$eval('.pk-choice .pk-slot > .pk', els => els.map(e => e.dataset.set)), ['A1/mewtwo', 'A1/charizard', 'A1/pikachu'], `${tag} un booster par visuel`);
      const tops = await page.$$eval('.pk-choice .pk-slot > .pk', els => els.map(e => Math.round(e.getBoundingClientRect().top / 40)));
      assert.equal(new Set(tops).size, 1, `${tag} boosters sur une même ligne`);
      assert.equal(await page.locator('.seg button:text-is("Dracaufeu")').count(), 0, `${tag} plus de bouton de choix du booster`);
      assert.match(await page.textContent('main'), /Booster rare/, `${tag} variantes affichées`);
      // Nombre de boosters en haut de la page, avant les boosters (demande de l'utilisateur du 19/12/2026).
      assert.equal(await page.locator('.count-control .seg button').count(), 2, `${tag} 1 ou 10 boosters`);
      assert.ok(await page.locator('.count-control').evaluate(c => !!(c.compareDocumentPosition(document.querySelector('.pk-choices')) & Node.DOCUMENT_POSITION_FOLLOWING)), `${tag} nombre au-dessus des boosters`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${tag} pas de débordement horizontal`);
      assert.match(await page.textContent('main'), /pas des taux officiels/, `${tag} fiabilité annoncée`);
      await snap('4-booster');
      // Ouverture du booster Dracaufeu au toucher, avec la scène.
      await press('.pk-choice:nth-child(2) .pk-slot > .pk');
      await page.waitForSelector('.op-ov.in .pk-live');
      assert.equal(await page.locator('.op-ov .op-skip').count(), 0, `${tag} pas de Passer sur la scène d'ouverture`);
      // Avant la déchirure : rien d'enregistré et aucun indice du contenu ; « Retour » ramène au choix sans rien ouvrir (19/12/2026).
      assert.equal((await stored(POCKET))?.stats?.packs ?? 0, 0, `${tag} rien d'enregistré avant la déchirure`);
      assert.ok(await page.locator('.op-stage').evaluate(s => s.classList.contains('tier-base') && !s.classList.contains('charged') && !s.querySelector('.charged')), `${tag} aucun indice avant la déchirure`);
      await press('.op-back');
      await page.waitForSelector('.op-ov', { state: 'detached' });
      assert.equal(await page.evaluate(() => location.hash), '#/pocket/set/A1', `${tag} Retour : choix du booster`);
      assert.equal((await stored(POCKET))?.stats?.packs ?? 0, 0, `${tag} Retour : rien d'ouvert`);
      await press('.pk-choice:nth-child(2) .pk-slot > .pk');
      await page.waitForSelector('.op-ov.in .pk-live');
      await page.waitForFunction(() => document.querySelector('.op-ov .pk-live')?.getAnimations({ subtree: true }).every(a => a.playState !== 'running' || a.effect?.getComputedTiming().endTime === Infinity));
      const box = await page.locator('.op-ov .pk-live').boundingBox();
      if (device === 'mobile') await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      else { await page.mouse.move(box.x + 10, box.y + box.height * .1); await page.mouse.down(); for (let k = 1; k <= 8; k++) await page.mouse.move(box.x + 10 + k * box.width * .1, box.y + box.height * .1); await page.mouse.up(); }
      await page.waitForSelector('.rv-top .cback', { timeout: 10000 });
      assert.equal(await page.evaluate(() => location.hash), '#/pocket/reveal', `${tag} révélation Pocket`);
      assert.equal((await stored(POCKET)).stats.packs, 1, `${tag} tirage Pocket enregistré à la déchirure`);
      assert.ok(JSON.stringify((await stored(POCKET)).openings[0]).includes('charizard'), `${tag} booster Dracaufeu ouvert`);
      assert.equal((await stored(JCC))?.stats?.packs ?? 0, 0, `${tag} collection JCC intacte`);
      assert.equal(await page.getByRole('button', { name: 'Tout révéler' }).count(), 0, `${tag} première ouverture : pas de Tout révéler`);
      await press('.rv-top'); await page.waitForSelector('.rv-top .card');
      await page.waitForTimeout(600); await snap('5-revelation');
      async function revealPack(firstUp) {
        const size=Number(await page.locator('.rv-meter').getAttribute('max'));
        assert.ok(size===5 || size===6);
        for(let card=1;card<=size;card++){
          if(card>1 || !firstUp) await page.getByRole('button',{name:'Retourner la carte '+card+' sur '+size,exact:true}).click({timeout:5000});
          await page.getByRole('button',{name:'Ranger la carte '+card+' sur '+size,exact:true}).click({timeout:5000});
        }
      }
      await revealPack(true);
      await page.waitForSelector('text=Résumé de l’ouverture');
      const n = await page.locator('.cards .card').count();
      const saved = await stored(POCKET);
      assert.equal(n, saved.openings[0].cards.length, `${tag} cartes du résumé`);
      assert.ok(n === 5 || (n === 6 && saved.openings[0].packVariant === 'plus1'), `${tag} 5 cartes (6 pour un booster +1)`);
      assert.ok(saved.openings[0].cards.every(([k]) => k.startsWith('A1-')), `${tag} cartes de l’extension`);
      await page.waitForSelector('.dock.done', { timeout: 15000 });
      await snap('6-resume');
      await page.waitForSelector('.place-bar', { timeout: 8000 });
      assert.equal(await page.evaluate(() => location.hash), '#/pocket/collection/A1', `${tag} rangement dans la collection Pocket`);
      await page.waitForSelector('.place-bar.done', { timeout: 20000 });
      assert.equal(await page.locator('.cards .card.pending').count(), 0, `${tag} emplacements remplis`);
      await snap('7-rangement');
      // Dix boosters d'une autre extension, scène passée : révélation booster par booster (« 1/10 », « 2/10 »…), puis « Passer ».
      await page.goto(`${base}#/pocket/set/A2`); await page.waitForSelector('.pk-choice .pk-slot > .pk');
      await page.click('.seg button:text-is("10")');
      // « Passer » de la révélation : seulement après une ouverture sans nouvelle carte du même nombre (état simulé, 19/12/2026).
      await page.evaluate(() => localStorage.setItem('pokespheria.tcgGame.revealSkip.v1', JSON.stringify({ jcc: { 1: true, 10: true, 36: true }, pocket: { 1: true, 10: true } })));
      await press('.pk-choice .pk-slot > .pk');
      await page.waitForSelector('.op-ov.in .op-count');
      await page.waitForFunction(() => document.querySelector('.op-ov .pk-live')?.getAnimations({ subtree: true }).every(a => a.playState !== 'running' || a.effect?.getComputedTiming().endTime === Infinity));
      await page.locator('.op-ov .pk-live').click();
      await page.waitForSelector('.rv-pack');
      assert.equal(await page.locator('.rv-skip').count(), 1, `${tag} Passer après une ouverture sans nouvelle carte`);
      assert.equal(await page.textContent('.rv-pack'), '1/10', `${tag} premier booster sur 10`);
      assert.match(await page.textContent('.rv-count'), /^Carte 1 \/ [56] /, `${tag} cartes du premier booster`);
      await revealPack(false);
      await page.waitForFunction(()=>document.querySelector('.rv-pack')?.textContent==='2/10');
      assert.equal(await page.textContent('.rv-pack'), '2/10', `${tag} booster suivant`);
      await snap('7b-dix-boosters');
      await page.click('.rv-skip');
      await page.waitForSelector('text=10 boosters ouverts');
      await page.waitForSelector('.place-bar.done', { timeout: 120000 });
      assert.equal((await stored(POCKET)).stats.packs, 11, `${tag} 11 boosters Pocket`);
      // « Ouvrir encore » reste en haut de la collection après le rangement et relance directement 10 boosters (19/12/2026).
      assert.ok(await page.locator('.again-row.stick a').evaluate(a => a.getBoundingClientRect().top < innerHeight / 3), `${tag} Ouvrir encore en haut`);
      await press('.again-row.stick a');
      await page.waitForSelector('.op-ov.in .op-count');
      assert.equal(await page.textContent('.op-ov.in .op-count'), '×10', `${tag} Ouvrir encore : 10 boosters`);
      assert.equal((await stored(POCKET)).stats.packs, 11, `${tag} Ouvrir encore : rien d'enregistré avant la déchirure`);
      await page.waitForFunction(() => document.querySelector('.op-ov .pk-live')?.getAnimations({ subtree: true }).every(a => a.playState !== 'running' || a.effect?.getComputedTiming().endTime === Infinity));
      await page.locator('.op-ov .pk-live').click();
      await page.waitForSelector('.rv-pack');
      assert.equal((await stored(POCKET)).stats.packs, 21, `${tag} Ouvrir encore : tirage enregistré à la déchirure`);
      // L'ouverture précédente a donné de nouvelles cartes : pas de « Passer » à la révélation (le tirage est déjà sauvegardé).
      assert.equal(await page.locator('.rv-skip').count(), 0, `${tag} Passer masqué après de nouvelles cartes`);
      await page.goto(`${base}#/pocket/stats`); await page.waitForSelector('table');
      assert.match(await page.textContent('main'), /Booster rare/, `${tag} statistiques des variantes`);
      await snap('8-statistiques');
      // Promos : booster d'une carte.
      await page.goto(`${base}#/pocket/set/P-A`); await page.waitForSelector('.pk-choice .pk-slot > .pk');
      assert.equal(await page.locator('.pk-choice').count(), 13, `${tag} 13 volumes promo côte à côte`);
      assert.match(await page.textContent('.lead'), /^Booster de 1 carte\./, `${tag} promo à 1 carte`);
      // Sauvegarde Pocket : export, puis refus dans la collection JCC.
      await page.goto(`${base}#/pocket/settings`); await page.waitForSelector('text=Sauvegarde de la collection Pocket');
      assert.match(await page.textContent('main'), /Intégrité de l’historique : vérifiée/, `${tag} intégrité Pocket`);
      await snap('9-parametres');
      const [dl] = await Promise.all([page.waitForEvent('download'), page.click('button:text-is("Exporter")')]);
      assert.match(dl.suggestedFilename(), /^pokespheria-collection-virtuelle-pocket-/, `${tag} nom du fichier Pocket`);
      const file = await dl.path();
      await page.click('.game-switch a[data-game="jcc"]');
      await page.waitForSelector('.club-banner a[href="#/eras"]');
      assert.match(await page.textContent('.club-kicker'), /JCC Pokémon/, `${tag} retour au JCC`);
      assert.deepEqual(await page.$$eval('nav.tabs a', as => as.map(a => a.getAttribute('href'))), ['#/', '#/eras', '#/collection', '#/mysteries', '#/binders', '#/stats', '#/achievements'], `${tag} onglets JCC`);
      await page.goto(`${base}#/settings`); await page.waitForSelector('text=Sauvegarde');
      await page.setInputFiles('input[type=file]', { name: 'pocket.json', mimeType: 'application/json', buffer: readFileSync(file) });
      await page.waitForSelector('#toast:not([hidden])');
      assert.match(await page.textContent('#toast'), /collection de TCG Pocket/, `${tag} export Pocket refusé par le JCC`);
      assert.equal((await stored(JCC))?.stats?.packs ?? 0, 0, `${tag} collection JCC toujours intacte`);
      assert.equal((await stored(POCKET)).stats.packs, 21, `${tag} collection Pocket intacte`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(overflow <= 1, `${tag} débordement horizontal ${overflow}px`);
      assert.deepEqual(errors, [], `${tag} erreurs JS`);
      console.log(`OK ${tag}`);
    } catch (e) { if (shots) await page.screenshot({ path: `${shots}/pocket-${device}-${theme}-ECHEC.png` }).catch(() => {}); failures.push(`${tag}: ${e.message}`); console.log(`ÉCHEC ${tag}: ${e.message.split('\n')[0]} @ ${page.url()} erreurs=${JSON.stringify(errors)}`); }
    await ctx.close();
  }
  // Images des cartes depuis la copie privée du serveur d'images (serveur simulé), repli sur TCGdex si une image y manque.
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
    const SRV = 'https://images.exemple.ts.net', asked = [];
    await page.route(`${SRV}/**`, route => { const u = new URL(route.request().url()).pathname; asked.push(u); return /\/tcgp\/A1\/002\/|\/pocket-boosters\/B1\//.test(u) ? route.fulfill({ status: 404, body: '' }) : route.fulfill({ status: 200, contentType: 'image/png', body: PNG }); });
    await page.route('https://assets.tcgdex.net/**', route => route.fulfill({ status: 200, contentType: 'image/png', body: PNG }));
    await page.addInitScript(s => localStorage.setItem('pokespheria.regionalServer.v1', s), SRV);
    try {
      await page.goto(`${base}#/pocket/collection/A1`);
      const src = label => page.locator(`.cards .card[aria-label^="${label} —"] img`).first().getAttribute('src');
      await page.waitForFunction(s => document.querySelector('.cards .card img')?.getAttribute('src').startsWith(s), SRV, { timeout: 15000 });
      assert.equal(await src('Bulbizarre'), `${SRV}/images/tcg/tcgdex/fr/tcgp/A1/001/high.webp`, 'image privée');
      await page.waitForFunction(() => document.querySelector('.cards .card[aria-label^="Herbizarre —"] img')?.getAttribute('src').startsWith('https://assets.tcgdex.net/'), null, { timeout: 15000 });
      assert.equal(await src('Herbizarre'), 'https://assets.tcgdex.net/fr/tcgp/A1/002/low.webp', 'repli TCGdex');
      // Images des cartes, plus le test des visuels français (booster Mewtwo) et le dos des cartes Pocket.
      assert.ok(asked.every(p => p.startsWith('/images/tcg/tcgdex/fr/tcgp/') || p === '/images/tcg/pocket-boosters/A1/mewtwo.webp' || p === '/images/tcg/backs/pocket.webp'), `chemins demandés ${asked.slice(0, 3)}`);
      // Extension sans image TCGdex : images flibustier de la copie privée, illustration du booster aussi.
      await page.goto(`${base}#/pocket/collection/B3`);
      await page.waitForFunction(s => document.querySelector('.cards .card img:not([hidden])')?.getAttribute('src') === `${s}/images/tcg/pocket/B3/1.webp`, SRV, { timeout: 15000 });
      await page.goto(`${base}#/pocket/set/B3`); await page.waitForSelector('.pk-slot > .pk');
      // Vrai booster français (copie privée Poképédia), illustration flibustier sous lui en repli.
      assert.equal(await page.getAttribute('.pk-slot > .pk .pk-official', 'src'), `${SRV}/images/tcg/pocket-boosters/B3/pulsing-aura.webp`, 'vrai booster B3');
      assert.match(await page.locator('.pk-slot > .pk').innerHTML(), /\/images\/tcg\/pocket\/B3\/194\.webp/, 'illustration privée du booster B3 en repli');
      // Rayon : vrais boosters ; un booster absent du serveur (B1, simulé) redevient reconstitué avec le logo français.
      await page.goto(`${base}#/pocket/era/pocket-B`); await page.waitForSelector('a.shelf-item[href="#/pocket/set/B2"] .pk');
      assert.equal(await page.getAttribute('a.shelf-item[href="#/pocket/set/B2"] .pk-official', 'src'), `${SRV}/images/tcg/pocket-boosters/B2/fantastical-parade.webp`, 'vrai booster B2');
      await page.waitForSelector('a.shelf-item[href="#/pocket/set/B1"] .pk-logo', { timeout: 15000 });
      assert.equal(await page.getAttribute('a.shelf-item[href="#/pocket/set/B1"] .pk-logo', 'src'), `${SRV}/images/tcg/pocket-logos/B1.webp`, 'logo français B1');
      assert.equal(await page.locator('a.shelf-item[href="#/pocket/set/B1"] .pk-official').count(), 0, 'booster B1 manquant remplacé');
      assert.ok(asked.every(p => /^\/images\/tcg\/(tcgdex\/(fr|en)\/tcgp|pocket\/B[1-4]|pocket-boosters\/|pocket-logos\/|backs\/pocket\.webp$)/.test(p)), `chemins demandés ${asked.slice(-3)}`);
      assert.ok(asked.includes('/images/tcg/backs/pocket.webp'), 'dos des cartes Pocket demandé');
      await page.goto(`${base}#/pocket/settings`); await page.waitForSelector('text=Images des cartes');
      await page.waitForSelector('.srv-status.ok');
      // JCC : panneau du serveur inchangé.
      await page.goto(`${base}#/settings`); await page.waitForSelector('text=Vrais boosters');
      assert.deepEqual(errors, [], 'erreurs JS');
      console.log('OK images privées Pocket');
    } catch (e) { failures.push(`images privées: ${e.message}`); console.log(`ÉCHEC images privées: ${e.message.split('\n')[0]}`); }
    await ctx.close();
  }
  // Sans serveur d'images : cartes B3 en fiche, aucune requête d'image hors TCGdex.
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const hosts = new Set();
    page.on('request', r => { if (r.resourceType() === 'image') hosts.add(new URL(r.url()).hostname); });
    await page.route('https://assets.tcgdex.net/**', route => route.abort());
    try {
      await page.goto(`${base}#/pocket/collection/B3`); await page.waitForSelector('.cards .card');
      await page.waitForTimeout(800);
      assert.equal(await page.locator('.cards .card img:not([hidden])').count(), 0, 'B3 sans image visible');
      assert.ok([...hosts].every(h => h === '127.0.0.1' || h === 'assets.tcgdex.net'), `hôtes d'images ${[...hosts]}`);
      console.log('OK sans serveur');
    } catch (e) { failures.push(`sans serveur: ${e.message}`); console.log(`ÉCHEC sans serveur: ${e.message.split('\n')[0]}`); }
    await ctx.close();
  }
  // Scène de 10 boosters sur téléphone : peu de couches graphiques. Avec une couche 3D par morceau de chaque booster
  // (162 couches, ~400 Mo à densité 3,5), un Galaxy S25 Ultra laissait le booster de tête invisible ou incomplet.
  {
    const ctx = await browser.newContext({ viewport: { width: 412, height: 891 }, deviceScaleFactor: 3.5, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    try {
      await page.goto(`${base}#/pocket/set/A1`); await page.waitForSelector('.pk-choice .pk-slot > .pk');
      await page.click('.seg button:text-is("10")');
      await page.locator('.pk-choice .pk-slot > .pk').first().evaluate(e => e.click());
      await page.waitForSelector('.op-ov.in .op-count'); await page.waitForTimeout(1200);
      const cdp = await ctx.newCDPSession(page);
      const layers = await new Promise(r => { cdp.on('LayerTree.layerTreeDidChange', e => { if (e.layers) r(e.layers); }); cdp.send('LayerTree.enable'); });
      const drawn = layers.filter(l => l.drawsContent), mb = drawn.reduce((t, l) => t + l.width * l.height * 3.5 * 3.5 * 4, 0) / 1048576;
      assert.ok(drawn.length <= 40, `${drawn.length} couches graphiques dans la scène de 10 boosters`);
      assert.ok(mb <= 220, `${Math.round(mb)} Mo de couches graphiques dans la scène de 10 boosters`);
      console.log(`OK scène de 10 boosters légère (${drawn.length} couches, ~${Math.round(mb)} Mo)`);
    } catch (e) { failures.push(`scène 10 boosters: ${e.message}`); console.log(`ÉCHEC scène 10 boosters: ${e.message.split('\n')[0]}`); }
    await ctx.close();
  }
  // Message temporaire (« Booster rare… », « Plus de boosters gratuits… ») : il disparaît au bout de 3,5 s (19/12/2026,
  // la règle display:flex de .foot l'emportait sur l'attribut hidden et le message restait affiché).
  {
    const ctx = await browser.newContext({ viewport: { width: 412, height: 891 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    try {
      await page.goto(`${base}#/pocket/set/A1`); await page.waitForSelector('.pk-choice .pk-slot > .pk');
      // Mode progression sans booster gratuit : toucher un booster affiche un message temporaire.
      assert.ok(await page.evaluate(k => { const v = JSON.parse(localStorage.getItem(k) || 'null'); if (!v) return false; v.settings.mode = 'progression'; v.progression.tokens = 0; localStorage.setItem(k, JSON.stringify(v)); return true; }, POCKET), 'sauvegarde Pocket créée');
      await page.reload(); await page.waitForSelector('.pk-choice .pk-slot > .pk');
      await page.locator('.pk-choice .pk-slot > .pk').first().evaluate(e => e.click());
      await page.waitForSelector('#toast', { state: 'visible' });
      await page.waitForSelector('#toast', { state: 'hidden', timeout: 6000 });
      console.log('OK message temporaire masqué');
    } catch (e) { failures.push(`message temporaire: ${e.message}`); console.log(`ÉCHEC message temporaire: ${e.message.split('\n')[0]}`); }
    await ctx.close();
  }
} finally { await browser.close(); server.kill(); }
if (failures.length) { console.error(failures.join('\n')); process.exit(1); }
