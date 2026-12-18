// Images de secours JCC (18/12/2026) : fichier reproductible, adresses sûres, aucune carte de Booster Club sans image
// hors de la liste `unresolved`, et copie privée des images pokemontcg.io au même chemin que le module Cartes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { build } from '../../scripts/tcg-game/build-card-image-fallbacks.mjs';
import { albumIndex } from '../../tcg-game/album.mjs';

const read = p => JSON.parse(readFileSync(new URL('../../' + p, import.meta.url), 'utf8'));
const file = read('data/tcg-game/boosters/card-image-fallbacks.json');

test('le fichier correspond au module Cartes (node scripts/tcg-game/build-card-image-fallbacks.mjs)', async () => {
  assert.deepEqual(await build(), file);
});

test('adresses HTTPS de TCGdex ou pokemontcg.io seulement', () => {
  for (const [id, e] of Object.entries(file.cards)) {
    const u = new URL(e.img);
    assert.equal(u.protocol, 'https:', id);
    assert.ok(['assets.tcgdex.net', 'images.pokemontcg.io'].includes(u.hostname), id + ' ' + u.hostname);
    assert.ok(!u.search && !u.hash, id);
    assert.ok(['fr', 'en'].includes(e.language), id);
  }
});

test('chaque carte JCC a une image, sauf celles listées sans image', () => {
  const unresolved = new Set(Object.values(file.unresolved).flat());
  for (const f of readdirSync(new URL('../../data/tcg-game/boosters/sets/', import.meta.url))) {
    const set = f.replace(/\.json$/, '');
    let data; try { data = read(`data/tcg-cards/set-${Buffer.from(set).toString('hex')}.json`); } catch { continue; }
    const own = new Set(Object.values(data.languages || {}).flatMap(l => l.cards || []).filter(c => c.image).map(c => c.id));
    for (const id of albumIndex(read(`data/tcg-game/boosters/sets/${f}`)).all.keys())
      assert.ok(own.has(id) || file.cards[id] || unresolved.has(id), `${id} sans image`);
  }
});

test('copie privée des images pokemontcg.io', async () => {
  globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
  const { privateCdnCard } = await import('../../tcg-game/fx.mjs');
  const base = 'https://serveur.example.ts.net';
  assert.equal(privateCdnCard('https://images.pokemontcg.io/sm75/1_hires.png', base), base + '/images/tcg/pokemontcg-cdn/sm75/1_hires.png');
  for (const bad of ['http://images.pokemontcg.io/sm75/1_hires.png', 'https://images.pokemontcg.io/sm75/../x.png', 'https://images.pokemontcg.io/sm75/1.png?x', 'https://exemple.com/sm75/1.png'])
    assert.equal(privateCdnCard(bad, base), null, bad);
  assert.equal(privateCdnCard('https://images.pokemontcg.io/sm75/1_hires.png', ''), null);
});
