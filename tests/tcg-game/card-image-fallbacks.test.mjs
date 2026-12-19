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
    if (e.priv) continue; // copie privée seulement : test suivant
    const u = new URL(e.img);
    assert.equal(u.protocol, 'https:', id);
    assert.ok(['assets.tcgdex.net', 'images.pokemontcg.io'].includes(u.hostname), id + ' ' + u.hostname);
    assert.ok(!u.search && !u.hash, id);
    assert.ok(['fr', 'en'].includes(e.language), id);
  }
});

// Scans choisis à la main (19/12/2026) : uniquement depuis le serveur privé, chemin terminé par l'empreinte, source citée.
test('copies privées choisies à la main (card-image-private.json)', () => {
  const manual = read('data/tcg-game/boosters/card-image-private.json').cards;
  for (const [id, e] of Object.entries(file.cards).filter(([, e]) => e.priv)) {
    assert.ok(manual[id], id + ' absent de card-image-private.json');
    assert.equal(e.img, undefined, id + ' : jamais d’adresse tierce');
    assert.equal(e.priv, manual[id].priv, id);
    assert.ok(['fr', 'en'].includes(e.language), id);
  }
  for (const [id, m] of Object.entries(manual)) {
    assert.match(m.sha256, /^[a-f0-9]{64}$/, id);
    assert.match(m.priv, /^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+){1,2}$/, id);
    assert.ok(m.priv.endsWith(m.sha256.slice(0, 12)), id);
    assert.equal(new URL(m.source).protocol, 'https:', id);
    assert.ok(file.cards[id]?.priv === m.priv, id + ' non repris dans card-image-fallbacks.json');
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
