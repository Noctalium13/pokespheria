// Tests du moteur de boosters : node --test tests/tcg-game/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openPack, createRng, expectedRates, validateDefinition, slotWeights } from '../../tcg-game/engine/booster-engine.mjs';
import { binomialZ, chiSquareSurvival, normalCdf, wilson } from '../../tcg-game/engine/stats.mjs';

const load = id => JSON.parse(readFileSync(new URL(`../../data/tcg-game/boosters/sets/${id}.json`, import.meta.url)));
const index = JSON.parse(readFileSync(new URL('../../data/tcg-game/boosters/index.json', import.meta.url)));
const catalog = id => JSON.parse(readFileSync(new URL(`../../data/tcg-game/catalog/sets/intl/${id}.json`, import.meta.url)));

test('graine identique → boosters identiques ; graines différentes → tirages différents', () => {
  const def = load('sv03.5');
  const run = seed => { const rng = createRng(seed); return Array.from({ length: 50 }, () => openPack(def, { rng }).cards.map(c => c.key).join()); };
  const a = run('x'), b = run('x'), c = run('y');
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
});

test('toutes les définitions sont cohérentes (poids, lots non vides, taille)', () => {
  for (const s of index.sets) assert.deepEqual(validateDefinition(load(s.id)), [], s.id);
});

test('composition Écarlate & Violet : 4 C, 3 U, 2 inversées/hits, 1 rare, aucune carte hors extension', () => {
  const def = load('sv01');
  const cards = new Map(catalog('sv01').cards.map(c => [c.id, c]));
  const rng = createRng('composition');
  for (let i = 0; i < 2000; i++) {
    const p = openPack(def, { rng });
    assert.equal(p.cards.length, 10);
    const by = s => p.cards.filter(c => c.slot === s);
    assert.equal(by('common').length, 4);
    assert.equal(by('uncommon').length, 3);
    for (const c of p.cards) {
      const card = cards.get(c.cardId);
      assert.ok(card, `carte hors extension ${c.cardId}`);
      if (c.slot === 'common') assert.equal(card.rarity, 'Common');
      if (c.slot === 'uncommon') assert.equal(card.rarity, 'Uncommon');
    }
    assert.equal(new Set(by('common').map(c => c.key)).size, 4, 'pas de commune en double dans un booster');
  }
});

test('Set de Base 1re édition : seules des variantes tamponnées, holo et non-holo séparées', () => {
  const def = load('base1');
  assert.ok(def.editions['1st-edition'] && def.editions.unlimited);
  const rng = createRng('base');
  for (let i = 0; i < 500; i++) for (const c of openPack(def, { edition: '1st-edition', rng }).cards) assert.match(c.variant, /\+1st-edition$/);
  const rare = def.editions.unlimited.slots.find(s => s.id === 'rare');
  const holo = new Set(rare.outcomes.find(o => o.id === 'rare-holo').pool.map(k => k.split('|')[0]));
  const plain = new Set(rare.outcomes.find(o => o.id === 'rare').pool.map(k => k.split('|')[0]));
  assert.equal([...holo].filter(x => plain.has(x)).length, 0, 'une rare ne peut pas être à la fois holo et non holo');
});

test('taux attendus : somme des moyennes = nombre de cartes ; P(au moins 1) ≤ moyenne', () => {
  const def = load('sv03.5');
  const rates = expectedRates(def);
  const total = [...rates.values()].reduce((a, e) => a + e.mean, 0);
  assert.ok(Math.abs(total - 10) < 1e-6, `somme ${total}`);
  for (const e of rates.values()) assert.ok(e.pAtLeastOne <= e.mean + 1e-12 && e.pAtLeastOne > 0);
  // Une carte d'un groupe observé hérite d'une catégorie « statistique » (répartition uniforme), jamais « officielle ».
  const sir = [...rates.entries()].find(([k]) => k.startsWith('sv03.5-199|'));
  assert.equal(sir[1].category, 'statistical');
});

test('le mode personnalisé ne modifie pas la définition historique', () => {
  const def = load('sv03.5');
  const before = JSON.stringify(def);
  const custom = { 'rare/group:ultra-rare': 10 };
  const w = slotWeights(def.editions.unlimited.slots.find(s => s.id === 'rare'), custom);
  assert.ok(w[1] > def.editions.unlimited.slots.find(s => s.id === 'rare').outcomes[1].weight);
  openPack(def, { custom, rng: createRng('c') });
  assert.equal(JSON.stringify(def), before);
  assert.equal(openPack(def, { custom, rng: createRng('c') }).basis, 'custom');
});

test('puissance du test statistique : un biais de 10 % sur une issue est détecté', () => {
  const def = structuredClone(load('sv03.5'));
  const slot = def.editions.unlimited.slots.find(s => s.id === 'rare');
  const expected = slot.outcomes.map(o => o.weight);
  slot.outcomes[0].weight *= 1.1; // moteur volontairement faussé
  const rng = createRng('power');
  const N = 200000;
  let k = 0;
  for (let i = 0; i < N; i++) if (openPack(def, { rng }).cards.some(c => c.outcome === slot.outcomes[0].id)) k++;
  const z = binomialZ(k, N, expected[0]);
  assert.ok(Math.abs(z) > 5, `biais non détecté (z=${z})`);
});

test('outils statistiques', () => {
  assert.ok(Math.abs(normalCdf(1.96) - 0.975) < 1e-4);
  assert.ok(Math.abs(chiSquareSurvival(30.14, 19) - 0.05) < 0.01);
  const [lo, hi] = wilson(50, 1000);
  assert.ok(lo < 0.05 && hi > 0.05);
});

test('clés carte|variante : exactement un séparateur, carte présente dans le catalogue', () => {
  for (const s of index.sets.slice(0, 40)) {
    const ids = new Set(catalog(s.id).cards.map(c => c.id));
    for (const e of Object.values(load(s.id).editions)) for (const sl of e.slots) for (const o of sl.outcomes) for (const k of o.pool) {
      assert.equal(k.split('|').length, 2, k);
      assert.ok(ids.has(k.split('|')[0]), k);
    }
  }
});
