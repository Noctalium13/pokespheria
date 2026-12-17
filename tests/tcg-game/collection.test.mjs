import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { emptySave, applyOpening, verifyIntegrity, mergeSaves, exportSave, importSave, rebuildFromHistory, grantDailyPacks, resetSave, reviveSave, syncMerge, syncSignature, STORAGE_KEY, POCKET_STORAGE_KEY, saveGame } from '../../tcg-game/engine/collection-store.mjs';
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

// Ouverture à une date donnée (synchronisation et réinitialisation).
const at = (iso, mode = 'authentic') => ({ ...opening(mode), openedAt: iso });

test('synchronisation en ligne : union sans perte, réglages et progression de l’appareil gardés, ouverture en cours gardée', () => {
  const local = emptySave(), cloud = emptySave();
  const shared = at('2026-12-17T08:00:00.000Z');
  applyOpening(local, shared); applyOpening(cloud, shared);
  applyOpening(local, at('2026-12-17T09:00:00.000Z')); applyOpening(cloud, at('2026-12-17T09:30:00.000Z'));
  local.settings.mode = 'unlimited'; cloud.settings.mode = 'progression';
  local.progression.tokens = 2; cloud.progression.tokens = 9;
  local.inProgress = { opId: 'x' };
  cloud.achievements.first = { unlockedAt: '2026-12-17T09:30:00.000Z' };
  const m = syncMerge(local, cloud);
  assert.equal(m.stats.packs, 3);
  assert.ok(verifyIntegrity(m).ok);
  assert.equal(m.settings.mode, 'unlimited');
  assert.equal(m.progression.tokens, 2);
  assert.deepEqual(m.inProgress, { opId: 'x' });
  assert.ok(m.achievements.first);
  assert.equal(syncSignature(syncMerge(cloud, m)), syncSignature(m), 'une seconde synchronisation ne change plus rien');
  assert.notEqual(syncSignature(m), syncSignature(cloud));
});

test('réinitialisation : vide la collection, garde les réglages, et ne revient pas par la synchronisation', () => {
  const pc = emptySave(), mobile = emptySave();
  const old = at('2026-12-17T08:00:00.000Z');
  applyOpening(pc, old); applyOpening(mobile, old);
  pc.binders.push({ id: 'b1', name: 'Classeur' }); pc.settings.mode = 'custom';
  const reset = resetSave(pc, '2026-12-17T10:00:00.000Z', 'e1');
  assert.equal(reset.stats.packs, 0); assert.deepEqual(reset.collection, {}); assert.deepEqual(reset.binders, []);
  assert.equal(reset.settings.mode, 'custom'); assert.equal(reset.epoch, 'e1');
  assert.equal(saveGame(resetSave({ ...emptySave('pocket') }, '2026-12-17T10:00:00.000Z', 'p')), 'pocket');
  // Le cloud reçoit la réinitialisation (génération plus récente) : ses anciennes ouvertures ne reviennent pas.
  const cloud = syncMerge(reset, pc);
  assert.equal(cloud.stats.packs, 0); assert.equal(cloud.epoch, 'e1');
  // Le mobile, resté hors ligne, avait ouvert un booster avant et un après la réinitialisation : seul le second est gardé.
  applyOpening(mobile, at('2026-12-17T09:00:00.000Z'));
  const late = at('2026-12-17T11:00:00.000Z'); applyOpening(mobile, late);
  mobile.progression.tokens = 1;
  const m = syncMerge(mobile, cloud);
  assert.equal(m.epoch, 'e1'); assert.equal(m.stats.packs, 1); assert.deepEqual(m.openings.map(o => o.opId), [late.opId]);
  assert.equal(m.progression.tokens, cloud.progression.tokens, 'progression de la nouvelle génération');
  assert.ok(verifyIntegrity(m).ok);
  // Annulation : l'ancienne sauvegarde, plus ce qui a été ouvert depuis, redevient la plus récente et l'emporte à son tour.
  const back = reviveSave(pc, m, '2026-12-17T12:00:00.000Z', 'e2');
  const restored = syncMerge(back, m);
  assert.equal(restored.epoch, 'e2'); assert.equal(restored.stats.packs, 2); assert.equal(restored.binders.length, 1);
  assert.ok(verifyIntegrity(restored).ok);
});
