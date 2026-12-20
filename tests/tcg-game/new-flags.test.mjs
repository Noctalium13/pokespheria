import test from 'node:test';
import assert from 'node:assert/strict';
import { flagNew } from '../../tcg-game/new-flags.mjs';
import { emptySave, applyOpening } from '../../tcg-game/engine/collection-store.mjs';

test('une carte nouvelle en double dans le même booster : un seul exemplaire nouveau', () => {
  const cards = [{ key: 'a|normal' }, { key: 'b|normal' }, { key: 'a|normal' }, { key: 'c|holo' }, { key: 'a|normal' }];
  const save = emptySave();
  save.collection['c|holo'] = { qty: 1, setId: 's' };
  const r = applyOpening(save, { opId: 'op1', setId: 's', edition: 'unlimited', mode: 'authentic', cards, openedAt: '2026-12-20T00:00:00Z' });
  assert.deepEqual(r.newCards, ['a|normal', 'b|normal']);
  const flags = flagNew(cards, r.newCards);
  assert.deepEqual(flags, [true, true, false, false, false]);
  assert.equal(flags.filter(Boolean).length, r.newCards.length, 'autant de badges que de nouvelles cartes');
  assert.equal(flags.filter(f => !f).length, r.duplicates.length, 'les autres exemplaires sont des doublons');
});

test('ordre de révélation différent : le premier exemplaire montré porte le badge', () => {
  assert.deepEqual(flagNew([{ key: 'x' }, { key: 'x' }], ['x']), [true, false]);
  assert.deepEqual(flagNew([{ key: 'x' }], []), [false]);
});
