// Sauvegarde en ligne de la collection virtuelle, avec un faux service Supabase (aucune connexion réelle) :
// sans compte rien n'est chargé ; deux appareils du même compte fusionnent leurs ouvertures sans perte ; l'adresse du
// serveur d'images est reprise du compte ; une réinitialisation se propage et s'annule ; table absente signalée ;
// bouton de retour à PokéSpheria ; booster ouvert pendant un envoi en cours.
// Usage : node tests/tcg-game/cloud-journey.mjs [dossier-captures]
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { emptySave, applyOpening } from '../../tcg-game/engine/collection-store.mjs';
import { openPack, createRng } from '../../tcg-game/engine/booster-engine.mjs';

const shots = process.argv[2] || null;
if (shots) mkdirSync(shots, { recursive: true });
const port = 8000 + Math.floor(Math.random() * 900);
const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: new URL('../..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const origin = `http://127.0.0.1:${port}`;
const base = `${origin}/tcg-game/index.html`;
const SRV = 'https://images-test.exemple-0000.ts.net';
const SESSION_KEY = 'sb-vsnyiqbragjqyusrgqwo-auth-token';
const USER = { id: '11111111-1111-1111-1111-111111111111', email: 'joueur@example.test' };

// Sauvegardes de départ, construites avec le vrai moteur (mêmes ouvertures que dans le jeu).
const def = JSON.parse(readFileSync(new URL('../../data/tcg-game/boosters/sets/sv01.json', import.meta.url)));
const rng = createRng('cloud');
let n = 0;
const withOpenings = k => { const s = emptySave(); for (let i = 0; i < k; i++) applyOpening(s, { ...openPack(def, { rng }), opId: `op-${++n}`, mode: 'authentic', dataVersion: 'test', openedAt: `2026-12-17T08:0${n}:00.000Z` }); return s; };

// Faux service : base en mémoire (côté Node), partagée par les appareils simulés.
const db = new Map();
let meta = { pokespheria_image_server: SRV }, tableReady = true, writes = 0;
// Envoi retenu (scénario 5) : l'écriture attend que le test la libère, comme un réseau lent.
let gate = null, held = 0;
async function dbCall(table, op, f, v) {
  if (table !== 'tcg_game_saves') return { data: null, error: { code: 'X', message: 'table inattendue' } };
  if (!tableReady) return { data: null, error: { code: 'PGRST205', message: "Could not find the table 'public.tcg_game_saves' in the schema cache" } };
  if (f.user_id !== USER.id) return { data: null, error: { code: '42501', message: 'RLS' } };
  const key = `${f.user_id}|${f.game}`, row = db.get(key);
  if (op === 'select') return { data: row ? structuredClone(row) : null, error: null };
  writes++;
  if (gate) { held++; await gate; }
  if (op === 'insert') { if (db.has(`${v.user_id}|${v.game}`)) return { data: null, error: { code: '23505' } }; db.set(`${v.user_id}|${v.game}`, { save: v.save, revision: v.revision }); return { data: { revision: v.revision }, error: null }; }
  if (!row || row.revision !== f.revision) return { data: null, error: null };
  db.set(key, { save: v.save, revision: v.revision });
  return { data: { revision: v.revision }, error: null };
}
const FAKE_SDK = `
const call = (...a) => window.__fakeDb(...a);
class Q { constructor(t) { this.t = t; this.f = {}; this.op = 'select'; this.v = null; }
  select() { return this; } eq(k, v) { this.f[k] = v; return this; }
  update(v) { this.op = 'update'; this.v = v; return this; } insert(v) { this.op = 'insert'; this.v = v; this.f = { user_id: v.user_id, game: v.game }; return this; }
  maybeSingle() { return call(this.t, this.op, this.f, this.v); } }
export function createClient() { return {
  auth: { getSession: async () => ({ data: { session: { user: await window.__fakeUser() } }, error: null }),
          updateUser: async ({ data }) => { await window.__fakeMeta(data); return { data: {}, error: null }; } },
  from: t => new Q(t) }; }`;

const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1,localhost' } : undefined;
const browser = await chromium.launch({ proxy, executablePath: process.env.CHROMIUM_PATH || undefined });
const failures = [];
async function device(label, { signedIn = true, local = null, server = '', reducedMotion = 'no-preference' } = {}) {
  const ctx = await browser.newContext({ viewport: label === 'mobile' ? { width: 390, height: 844 } : { width: 1280, height: 860 }, deviceScaleFactor: shots ? 2 : 1, reducedMotion });
  const page = await ctx.newPage();
  const errors = [], sdk = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_|net::/.test(m.text())) errors.push(m.text()); });
  await ctx.route('https://cdn.jsdelivr.net/**', r => { sdk.push(r.request().url()); return r.fulfill({ status: 200, contentType: 'text/javascript', body: FAKE_SDK }); });
  await ctx.route(`${SRV}/**`, r => r.abort());
  await ctx.route('https://assets.tcgdex.net/**', r => r.abort());
  await page.exposeFunction('__fakeDb', dbCall);
  await page.exposeFunction('__fakeUser', () => ({ ...USER, user_metadata: { ...meta } }));
  await page.exposeFunction('__fakeMeta', data => { meta = { ...meta, ...data }; });
  await page.addInitScript(([k, signed, save, srv]) => {
    if (sessionStorage.getItem('init')) return; sessionStorage.setItem('init', '1');
    if (signed) localStorage.setItem(k, '{"access_token":"faux"}');
    if (save) localStorage.setItem('pokespheria.tcgGame.v1', save);
    if (srv) localStorage.setItem('pokespheria.regionalServer.v1', srv);
  }, [SESSION_KEY, signedIn, local ? JSON.stringify(local) : null, server]);
  page.on('dialog', d => d.accept());
  return { ctx, page, errors, sdk };
}
const packsIn = (save) => save?.openings?.length ?? -1;
const cloudSave = () => db.get(`${USER.id}|jcc`)?.save;
const localSave = page => page.evaluate(() => JSON.parse(localStorage.getItem('pokespheria.tcgGame.v1')));
const settled = async page => { await page.goto(`${base}#/settings`); await page.waitForSelector('.cloud-status[data-state=ok]', { timeout: 15000 }); };
const snap = async (page, name) => { if (!shots) return; await page.waitForFunction(() => !document.documentElement.classList.contains('vt-running')); await page.waitForTimeout(500); await page.screenshot({ path: `${shots}/${name}.png` }); };

try {
  // 1. Sans compte : le jeu reste local, la bibliothèque en ligne n'est jamais chargée ; bouton de retour à PokéSpheria.
  {
    const { ctx, page, errors, sdk } = await device('pc', { signedIn: false });
    try {
      await page.goto(`${base}#/settings`);
      await page.waitForSelector('.cloud-status[data-state=signed-out]');
      assert.match(await page.textContent('.cloud-status'), /Non connecté/);
      assert.equal(await page.getAttribute('a.icon-btn[href="../"]', 'href'), '../');
      const home = await page.$eval('#home', a => ({ href: a.href, label: a.getAttribute('aria-label'), visible: a.getBoundingClientRect().width > 0 }));
      assert.deepEqual(home, { href: `${origin}/`, label: 'Retour à PokéSpheria', visible: true });
      await page.waitForTimeout(1200);
      assert.deepEqual(sdk, [], 'aucun chargement du service en ligne sans compte');
      await snap(page, '01-pc-non-connecte');
      assert.deepEqual(errors, []);
      console.log('OK sans compte, bouton PokéSpheria');
    } catch (e) { failures.push(`sans compte: ${e.message}`); console.log(`ÉCHEC sans compte: ${e.message.split('\n')[0]}`); }
    await ctx.close();
  }
  // 2. PC (2 boosters, pas d'adresse de serveur) puis mobile (1 autre booster) : fusion sans perte, serveur repris du compte.
  const pc = await device('pc', { local: withOpenings(2) });
  const mobile = await device('mobile', { local: withOpenings(1) });
  try {
    await settled(pc.page);
    assert.equal(packsIn(cloudSave()), 2, 'le PC envoie ses 2 boosters');
    assert.equal(await pc.page.evaluate(() => localStorage.getItem('pokespheria.regionalServer.v1')), SRV, 'adresse du serveur reprise du compte');
    assert.equal(await pc.page.inputValue('.srv-input'), SRV);
    await pc.page.locator('.cloud-status').scrollIntoViewIfNeeded();
    await snap(pc.page, '02-pc-synchronise');
    await settled(mobile.page);
    assert.equal(packsIn(cloudSave()), 3, 'le mobile ajoute le sien');
    assert.equal(packsIn(await localSave(mobile.page)), 3);
    const pcBack = await localSave(pc.page);
    await pc.page.reload(); await settled(pc.page);
    assert.equal(packsIn(await localSave(pc.page)), 3, 'le PC récupère le booster du mobile');
    assert.ok(packsIn(pcBack) === 2);
    await mobile.page.goto(`${base}#/`); await mobile.page.waitForTimeout(300);
    assert.equal(await mobile.page.evaluate(() => JSON.parse(localStorage.getItem('pokespheria.tcgGame.v1')).stats.packs), 3);
    console.log('OK fusion PC/mobile, serveur d’images repris du compte');
    // 3. Réinitialisation sur le mobile : propagée au cloud et au PC ; puis annulée.
    await mobile.page.goto(`${base}#/settings`);
    await mobile.page.click('button.danger');
    await mobile.page.waitForSelector('text=Annuler la réinitialisation');
    await mobile.page.locator('.cloud-status').scrollIntoViewIfNeeded();
    await snap(mobile.page, '03-mobile-reinitialise');
    assert.equal(packsIn(await localSave(mobile.page)), 0);
    await mobile.page.waitForFunction(() => document.querySelector('.cloud-status')?.dataset.state === 'ok');
    await new Promise(r => setTimeout(r, 1500));
    assert.equal(packsIn(cloudSave()), 0, 'réinitialisation envoyée en ligne');
    assert.ok(cloudSave().epoch);
    await pc.page.reload(); await settled(pc.page);
    assert.equal(packsIn(await localSave(pc.page)), 0, 'le PC suit la réinitialisation, sans faire revenir l’ancienne collection');
    await mobile.page.click('text=Annuler la réinitialisation');
    await mobile.page.waitForFunction(() => !document.querySelector('button.danger + button'));
    await new Promise(r => setTimeout(r, 4500));
    assert.equal(packsIn(cloudSave()), 3, 'annulation envoyée en ligne');
    await pc.page.reload(); await settled(pc.page);
    assert.equal(packsIn(await localSave(pc.page)), 3, 'le PC retrouve la collection');
    assert.deepEqual([...pc.errors, ...mobile.errors], []);
    console.log('OK réinitialisation propagée puis annulée');
  } catch (e) { failures.push(`deux appareils: ${e.message}`); console.log(`ÉCHEC deux appareils: ${e.message.split('\n')[0]}`); await snap(pc.page, 'ECHEC-pc'); await snap(mobile.page, 'ECHEC-mobile'); }
  await pc.ctx.close(); await mobile.ctx.close();
  // 4. Table pas encore créée : rien n'est perdu, le joueur est prévenu.
  {
    tableReady = false;
    const { ctx, page, errors } = await device('pc', { local: withOpenings(1), server: SRV });
    try {
      await page.goto(`${base}#/settings`);
      await page.waitForSelector('.cloud-status[data-state=not-ready]', { timeout: 15000 });
      assert.equal(packsIn(await localSave(page)), 1);
      await snap(page, '04-pc-table-absente');
      assert.deepEqual(errors, []);
      console.log('OK table absente signalée');
    } catch (e) { failures.push(`table absente: ${e.message}`); console.log(`ÉCHEC table absente: ${e.message.split('\n')[0]}`); }
    await ctx.close(); tableReady = true;
  }
  // 5. Booster ouvert pendant un envoi en cours (ouvertures enchaînées) : rien n'est perdu, ni sur l'appareil ni en ligne.
  {
    const { ctx, page, errors } = await device('mobile', { local: withOpenings(1), server: SRV, reducedMotion: 'reduce' });
    let release = () => {};
    try {
      await settled(page);
      const before = packsIn(cloudSave());
      assert.equal(packsIn(await localSave(page)), before);
      const openOne = async n => {
        await page.goto(`${base}#/set/sv01`);
        await page.locator('.pk-choice .pk-slot > .pk').first().click();
        await page.waitForFunction(n => JSON.parse(localStorage.getItem('pokespheria.tcgGame.v1')).openings.length === n, n);
      };
      gate = new Promise(r => { release = r; }); held = 0;
      await openOne(before + 1);
      await new Promise((ok, ko) => { const t0 = Date.now(); const w = () => held ? ok() : Date.now() - t0 > 15000 ? ko(new Error('aucun envoi retenu')) : setTimeout(w, 50); w(); });
      await openOne(before + 2);
      assert.equal(packsIn(await localSave(page)), before + 2, 'les deux boosters sont enregistrés');
      gate = null; release();
      const t0 = Date.now();
      while (packsIn(cloudSave()) !== before + 2 && Date.now() - t0 < 15000) await new Promise(r => setTimeout(r, 200));
      assert.equal(packsIn(await localSave(page)), before + 2, 'le booster ouvert pendant l’envoi reste sur l’appareil');
      assert.equal(packsIn(cloudSave()), before + 2, 'puis il est envoyé en ligne');
      assert.deepEqual((await localSave(page)).pending || [], [], 'plus rien en attente');
      assert.deepEqual(errors, []);
      console.log('OK booster ouvert pendant un envoi : rien de perdu');
    } catch (e) { failures.push(`envoi en cours: ${e.message}`); console.log(`ÉCHEC envoi en cours: ${e.message.split('\n')[0]}`); }
    gate = null; release();
    await ctx.close();
  }
} finally { await browser.close(); server.kill(); }
if (failures.length) { console.error(failures.join('\n')); process.exit(1); }
