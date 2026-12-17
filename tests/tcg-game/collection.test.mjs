import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { emptySave, applyOpening, verifyIntegrity, mergeSaves, exportSave, importSave, rebuildFromHistory, grantDailyPacks, STORAGE_KEY, POCKET_STORAGE_KEY, saveGame } from '../../tcg-game/engine/collection-store.mjs';
import { openPack, createRng } from '../../tcg-game/engine/booster-engine.mjs';

const def = JSON.parse(readFileSync(new URL('../../data/tcg-game/boosters/sets/sv01.json', import.meta.url)));
const rng = createRng('collection');
let n = 0;
const opening = (mode = 'authentic') => { const p = openPack(def, { rng }); return { ...p, opId: `op-${++n}`, mode, dataVersion: 'test', openedAt: `2026-12-15T10:00:${String(n % 60).padStart(2, '0')}.${n}Z` }; };

test('une ouverture rejouée n’est comptée qu’une fois', () => {
  const s = emptySave();
  const o = opening();
  assert.equal(applyOpening(s, o).applied, true);
  assert.equal(applyOpening(s, o).applied, false);
  assert.equal(s.stats.packs, 1);
  assert.equal(Object.values(s.collection).reduce((a, e) => a + e.qty, 0), 10);
});

test('nouvelles cartes et doublons sont distingués', () => {
  const s = emptySave();
  const o = opening();
  applyOpening(s, o);
  const again = { ...o, opId: 'copy' };
  const r = applyOpening(s, again);
  assert.equal(r.newCards.length, 0);
  assert.equal(r.duplicates.length, 10);
});

test('fusion PC/mobile sans perte ni double comptage, intégrité vérifiée', () => {
  const pc = emptySave(), mobile = emptySave();
  const shared = opening();
  applyOpening(pc, shared); applyOpening(mobile, shared);
  for (let i = 0; i < 5; i++) applyOpening(pc, opening());
  for (let i = 0; i < 3; i++) applyOpening(mobile, opening('unlimited'));
  const m = mergeSaves(pc, mobile);
  assert.equal(m.stats.packs, 9);
  assert.equal(m.stats.byMode.unlimited, 3);
  assert.ok(verifyIntegrity(m).ok);
  assert.deepEqual(mergeSaves(m, mobile).collection, m.collection);
});

test('export / import : empreinte contrôlée, altération refusée', async () => {
  const s = emptySave();
  for (let i = 0; i < 4; i++) applyOpening(s, opening());
  const text = await exportSave(s);
  const back = await importSave(text);
  assert.deepEqual(back.collection, s.collection);
  const doc = JSON.parse(text);
  doc.payload = doc.payload.replace('"qty":1', '"qty":7');
  await assert.rejects(importSave(JSON.stringify(doc)), /Empreinte/);
});

test('reconstruction depuis l’historique identique à l’état courant', () => {
  const s = emptySave();
  for (let i = 0; i < 20; i++) applyOpening(s, opening());
  assert.deepEqual(rebuildFromHistory(s).collection, s.collection);
  s.collection[Object.keys(s.collection)[0]].qty += 1;
  assert.equal(verifyIntegrity(s).ok, false);
});

test('progression : boosters gratuits une fois par jour, plafonnés', () => {
  const s = emptySave();
  assert.equal(grantDailyPacks(s, '2026-12-15'), 6);
  assert.equal(grantDailyPacks(s, '2026-12-15'), 0);
  for (let d = 16; d < 30; d++) grantDailyPacks(s, `2026-12-${d}`);
  assert.equal(s.progression.tokens, 18);
});

test('clés de stockage propres au jeu (aucune collision avec les modules existants)', () => {
  const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8') + readFileSync(new URL('../../tcg-browser.js', import.meta.url), 'utf8');
  // L'accueil de PokéSpheria peut lire la collection virtuelle (tableau de bord, PR 60) ; aucun autre module ne l'écrit ni ne l'efface.
  for (const key of [STORAGE_KEY, POCKET_STORAGE_KEY]) {
    const writes = [...html.matchAll(/(?:setItem|removeItem)\(\s*(['"`])([^'"`]+)\1/g)].map(m => m[2]);
    assert.ok(!writes.includes(key), `${key} écrite hors du jeu`);
  }
  assert.ok(!html.includes(POCKET_STORAGE_KEY));
  assert.notEqual(STORAGE_KEY, POCKET_STORAGE_KEY);
});
