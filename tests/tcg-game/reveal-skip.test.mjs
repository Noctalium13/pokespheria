// Bouton de la révélation (demande de l'utilisateur du 19/12/2026) : visible seulement après une ouverture
// sans nouvelle carte, pour le même nombre de boosters ; retiré pour tous les nombres par une nouvelle carte.
import test from 'node:test';
import assert from 'node:assert/strict';
import { noteOpening, nextRevealSkip, REVEAL_SKIP_KEY } from '../../tcg-game/reveal-skip.mjs';

const memory = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

test('exemples de l’utilisateur', () => {
  const s = memory();
  assert.equal(noteOpening('jcc', 1, true, s), false, 'première ouverture : pas de bouton');
  assert.equal(noteOpening('jcc', 1, false, s), false, 'après 1 booster avec nouvelle carte : pas de bouton');
  assert.equal(noteOpening('jcc', 1, false, s), true, 'après 1 booster sans nouvelle carte : bouton pour 1 booster');
  assert.equal(noteOpening('jcc', 10, false, s), false, '… mais pas pour 10 boosters');
  assert.equal(noteOpening('jcc', 10, true, s), true, 'après 10 boosters sans nouvelle carte : bouton pour 10 boosters');
  assert.equal(noteOpening('jcc', 1, false, s), false, 'nouvelle carte (10 boosters) : plus de bouton pour 1 booster');
  assert.equal(noteOpening('jcc', 10, false, s), false, '… ni pour 10 boosters');
  assert.equal(noteOpening('jcc', 1, true, s), true, 'sans nouvelle carte de nouveau : bouton pour 1 booster');
  assert.equal(noteOpening('jcc', 1, false, s), false, 'nouvelle carte (1 booster) : plus de bouton pour 1 booster');
});

test('JCC et Pocket séparés, état illisible ignoré', () => {
  const s = memory();
  noteOpening('pocket', 10, false, s);
  assert.equal(noteOpening('jcc', 10, false, s), false);
  assert.equal(noteOpening('pocket', 10, false, s), true);
  s.setItem(REVEAL_SKIP_KEY, '{oups');
  assert.equal(noteOpening('jcc', 1, false, s), false);
  assert.deepEqual(JSON.parse(s.getItem(REVEAL_SKIP_KEY)), { jcc: { 1: true } });
  assert.deepEqual(nextRevealSkip({ 1: true, 36: true }, 10, false), { 1: true, 10: true, 36: true });
  assert.deepEqual(nextRevealSkip({ 1: true, 36: true }, 10, true), {});
});
