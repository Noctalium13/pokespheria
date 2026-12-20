// Synchronisation et ouverture en même temps (signalé le 20/12/2026 : lot de 10 boosters Pocket perdu, cartes grisées).
import test from 'node:test';
import assert from 'node:assert/strict';
import { emptySave, applyOpening, syncMerge, adoptSynced, syncSignature } from '../../tcg-game/engine/collection-store.mjs';

const card = (id, v = 'normal') => ({ key: `${id}|${v}`, cardId: id, variant: v, slot: 's', outcome: 'o' });
const open = (save, opId, ids) => applyOpening(save, { opId, setId: 'A1', edition: 'mewtwo', mode: 'authentic', cards: ids.map(i => card(i)), openedAt: '2026-12-20T10:00:00Z' });

test('lot ouvert pendant l’échange avec le serveur : rien n’est perdu, il repart au prochain envoi', () => {
  const local = emptySave('pocket');
  open(local, 'avant', ['A1-001']);
  const cloud = emptySave('pocket');
  // La synchronisation calcule ce qu'elle envoie…
  const synced = { ...syncMerge(local, cloud), pending: [] };
  // … pendant que le joueur ouvre 10 boosters sur l'appareil (nouvelle carte A1-050 dans le 3e).
  for (let i = 1; i <= 10; i++) open(local, 'lot-' + i, i === 3 ? ['A1-050', 'A1-001'] : ['A1-001']);
  const { save, again } = adoptSynced(local, synced);
  assert.equal(save.openings.length, 11, 'les 10 boosters du lot sont gardés');
  assert.equal(save.collection['A1-050|normal'].qty, 1, 'la nouvelle carte reste dans la collection');
  assert.equal(save.collection['A1-001|normal'].qty, 11);
  assert.deepEqual(save.pending, Array.from({ length: 10 }, (_, i) => 'lot-' + (i + 1)), 'seuls les boosters non envoyés restent à envoyer');
  assert.equal(again, true, 'nouvel envoi prévu');
});

test('rien de nouveau pendant l’échange : la sauvegarde synchronisée est adoptée telle quelle', () => {
  const local = emptySave('pocket');
  open(local, 'a', ['A1-001']);
  const cloud = emptySave('pocket');
  open(cloud, 'b', ['A1-002']);
  const synced = { ...syncMerge(local, cloud), pending: [] };
  const { save, again } = adoptSynced(local, synced);
  assert.equal(again, false);
  assert.equal(syncSignature(save), syncSignature(synced));
  assert.deepEqual(save.pending, []);
  assert.equal(save.collection['A1-002|normal'].qty, 1, 'les boosters de l’autre appareil arrivent');
});

test('réglages et boosters gratuits changés pendant l’échange : ceux de l’appareil sont gardés', () => {
  const local = emptySave('pocket');
  const synced = { ...syncMerge(local, emptySave('pocket')), pending: [] };
  local.settings.skipAnimations = true; local.progression.tokens = 2;
  const { save } = adoptSynced(local, synced);
  assert.equal(save.settings.skipAnimations, true);
  assert.equal(save.progression.tokens, 2);
});

test('ouverture écartée par une réinitialisation faite sur un autre appareil : elle ne reste pas en attente', () => {
  const local = emptySave('pocket');
  open(local, 'ancienne', ['A1-001']); // ouverte le 20/12 à 10 h
  const cloud = { ...emptySave('pocket'), epoch: 'reset-1', resetAt: '2026-12-20T11:00:00Z' };
  const synced = { ...syncMerge(local, cloud), pending: [] };
  const { save, again } = adoptSynced(local, synced);
  assert.equal(save.openings.length, 0, 'la réinitialisation est suivie');
  assert.deepEqual(save.pending, []);
  assert.equal(again, false);
});
