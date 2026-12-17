// Tests de la collection virtuelle TCG Pocket : node --test tests/tcg-game/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { openPack, createRng, expectedRates, validateDefinition, packVariants } from '../../tcg-game/engine/booster-engine.mjs';
import { emptySave, applyOpening, exportSave, importSave, rebuildFromHistory, mergeSaves, saveGame, STORAGE_KEY, POCKET_STORAGE_KEY } from '../../tcg-game/engine/collection-store.mjs';
import { binomialZ, chiSquareSurvival } from '../../tcg-game/engine/stats.mjs';

const read = p => JSON.parse(readFileSync(new URL(`../../${p}`, import.meta.url)));
const index = read('data/tcg-game/pocket/index.json');
const def = id => read(`data/tcg-game/pocket/sets/${id}.json`);
const catalog = id => read(`data/tcg-game/pocket/catalog/${id}.json`);
const STAR = new Set(['AR', 'SR', 'SAR', 'IM', 'S', 'SSR', 'UR']);

test('Pocket : 26 extensions, 58 boosters, définitions cohérentes et source figée', () => {
  assert.equal(index.sets.length, 26);
  assert.equal(index.sets.reduce((a, s) => a + s.packs.length, 0), 58);
  assert.equal(index.source.rates.revision, 'eb6ce58efd9495c534fc6727a121ac23689f90be');
  assert.match(index.source.rates.origin, /non officiels/);
  for (const s of index.sets.filter(x => x.playable)) {
    const d = def(s.id);
    assert.deepEqual(validateDefinition(d), [], s.id);
    assert.equal(d.game, 'pocket');
    for (const e of Object.values(d.editions)) for (const v of e.variants) for (const sl of v.slots) for (const o of sl.outcomes) assert.equal(o.reliability, 'community', `${s.id} : jamais « officiel »`);
  }
});

test('Pocket : chaque carte tirable existe dans le catalogue de son extension, aucune carte inventée', () => {
  let inPacks = 0;
  for (const s of index.sets.filter(x => x.playable)) {
    const d = def(s.id), cards = new Map(catalog(s.id).cards.map(c => [c.id, c]));
    const reach = new Set();
    for (const e of Object.values(d.editions)) for (const v of e.variants) for (const sl of v.slots) for (const o of sl.outcomes) for (const k of o.pool) {
      const [id, finish] = k.split('|');
      const c = cards.get(id);
      assert.ok(c, `${k} absente du catalogue ${s.id}`);
      assert.equal(c.finish, finish);
      assert.equal(c.rarity, o.rarity, `${k} : rareté du lot`);
      reach.add(id);
    }
    assert.deepEqual([...cards.keys()].filter(id => !reach.has(id)).sort(), [...d.unreachable].sort(), `${s.id} : cartes hors booster`);
    assert.equal(s.coverage.inPacks, reach.size);
    inPacks += reach.size;
    for (const c of cards.values()) assert.ok(c.name.en, `${c.id} : nom source`);
  }
  assert.equal(inPacks, 4450); // même couverture que data/pocket-odds.json (docs/pocket-odds.md)
});

test('Pocket : probabilités par carte identiques au calcul indépendant de data/pocket-odds.json (58 boosters)', () => {
  const odds = read('data/pocket-odds.json');
  assert.equal(odds.revision, index.source.rates.revision);
  let checked = 0;
  for (const p of odds.packs) {
    const setId = p.set.replace(/^PROMO-/, 'P-');
    const d = def(setId);
    const [ed] = Object.entries(d.editions).find(([, e]) => e.file.endsWith(p.file.split('/')[1]));
    const rates = expectedRates(d, { edition: ed });
    const byNum = new Map([...rates].map(([k, e]) => [String(Number(k.split('|')[0].split('-').at(-1))), e]));
    assert.equal(byNum.size, Object.keys(p.cards).length, `${p.set} ${p.name}`);
    for (const [num, prob] of Object.entries(p.cards)) {
      assert.ok(Math.abs(byNum.get(num).pAtLeastOne - prob) < 1e-9, `${p.set} ${p.name} n° ${num}`);
      assert.equal(byNum.get(num).category, 'community');
      checked++;
    }
  }
  assert.equal(checked, 4757);
});

test('Pocket : composition des variantes (5 cartes, +1 à 6 cartes, booster rare entièrement étoilé)', () => {
  const d = def('B1');
  const rng = createRng('pocket-composition');
  const cards = new Map(catalog('B1').cards.map(c => [c.id, c]));
  const seen = {};
  for (let i = 0; i < 20000; i++) {
    const p = openPack(d, { edition: 'mega-gyarados', rng });
    seen[p.packVariant] = (seen[p.packVariant] || 0) + 1;
    assert.equal(p.cards.length, p.packVariant === 'plus1' ? 6 : 5);
    if (p.packVariant === 'rare') for (const c of p.cards) assert.ok(STAR.has(cards.get(c.cardId).rarity));
    if (p.packVariant === 'normal') for (const c of p.cards.slice(0, 3)) assert.equal(cards.get(c.cardId).rarity, 'C');
  }
  assert.ok(seen.normal > seen.plus1);
});

test('Pocket : fréquences observées conformes aux taux (variantes et raretés du 4e emplacement)', () => {
  const d = def('A1'), N = 200000, rng = createRng('pocket-stats');
  const variants = packVariants(d.editions.charizard);
  const counts = { normal: 0, rare: 0 }, slot4 = {};
  for (let i = 0; i < N; i++) {
    const p = openPack(d, { edition: 'charizard', rng });
    counts[p.packVariant]++;
    if (p.packVariant === 'normal') { const o = p.cards[3].outcome; slot4[o] = (slot4[o] || 0) + 1; }
  }
  const pRare = variants.find(v => v.id === 'rare').weight;
  assert.ok(Math.abs(binomialZ(counts.rare, N, pRare)) < 4.5, `booster rare : ${counts.rare}`);
  const outs = variants.find(v => v.id === 'normal').slots[3].outcomes;
  let chi = 0;
  for (const o of outs) { const exp = counts.normal * o.weight; chi += ((slot4[o.id] || 0) - exp) ** 2 / exp; }
  assert.ok(chiSquareSurvival(chi, outs.length - 1) > 1e-4, `χ² ${chi}`);
});

test('Pocket : la suite aléatoire et les taux du JCC physique sont inchangés par les variantes', () => {
  const out = [];
  const { openPack: op, createRng: cr, expectedRates: er } = { openPack, createRng, expectedRates };
  for (const id of ['base1', 'sv01', 'sv03.5', 'swsh1', 'ecard1']) {
    const f = new URL(`../../data/tcg-game/boosters/sets/${id}.json`, import.meta.url);
    if (!existsSync(f)) continue;
    const d = JSON.parse(readFileSync(f));
    const rng = cr(`empreinte-${id}`);
    for (const ed of Object.keys(d.editions)) for (let i = 0; i < 300; i++) out.push(op(d, { edition: ed, rng }).cards.map(c => c.key).join(','));
    for (const ed of Object.keys(d.editions)) for (const [k, e] of er(d, { edition: ed })) out.push(`${k}:${e.mean.toPrecision(12)}:${e.pAtLeastOne.toPrecision(12)}`);
  }
  // Empreinte calculée avec le moteur 1.0.0 (avant l'ajout des variantes Pocket).
  assert.equal(createHash('sha256').update(out.join('\n')).digest('hex'), 'c02b48f126ad72d69b984101cd240d5f6983b045dc1a36787504a144ce6b98e1');
});

test('Pocket : sauvegarde séparée, variante consignée, import croisé refusé', async () => {
  assert.notEqual(POCKET_STORAGE_KEY, STORAGE_KEY);
  const s = emptySave('pocket');
  assert.equal(saveGame(s), 'pocket');
  assert.equal(saveGame(emptySave()), 'jcc');
  const d = def('A1');
  const p = openPack(d, { edition: 'pikachu', rng: createRng('sauvegarde') });
  applyOpening(s, { ...p, opId: 'op-1', mode: 'authentic', dataVersion: d.profile, openedAt: '2026-12-17T10:00:00Z' });
  assert.equal(s.openings[0].packVariant, p.packVariant);
  assert.equal(saveGame(rebuildFromHistory(s)), 'pocket');
  assert.equal(saveGame(mergeSaves(s, emptySave('pocket'))), 'pocket');
  const text = await exportSave(s);
  assert.equal(saveGame(await importSave(text, { game: 'pocket' })), 'pocket');
  await assert.rejects(importSave(text), /collection de TCG Pocket/);
  await assert.rejects(importSave(await exportSave(emptySave()), { game: 'pocket' }), /collection du JCC physique/);
});

test('Pocket : images des cartes depuis la copie privée du serveur d’images, chemin TCGdex conservé', async () => {
  const { privatePocketCard } = await import('../../tcg-game/fx.mjs');
  const base = 'https://serveur.exemple.ts.net';
  assert.equal(privatePocketCard('https://assets.tcgdex.net/fr/tcgp/A1/001', base), `${base}/images/tcg/tcgdex/fr/tcgp/A1/001/high.webp`);
  assert.equal(privatePocketCard('https://assets.tcgdex.net/en/tcgp/P-A/012/', base), `${base}/images/tcg/tcgdex/en/tcgp/P-A/012/high.webp`);
  // Sans serveur réglé, ou pour toute autre adresse (JCC physique, autre hôte, chemin piégé) : pas d'adresse privée.
  assert.equal(privatePocketCard('https://assets.tcgdex.net/fr/tcgp/A1/001', ''), null);
  for (const url of ['https://assets.tcgdex.net/fr/base/base1/4', 'http://assets.tcgdex.net/fr/tcgp/A1/001', 'https://example.com/fr/tcgp/A1/001',
    'https://assets.tcgdex.net/fr/tcgp/A1/../001', 'https://assets.tcgdex.net/de/tcgp/A1/001', 'https://assets.tcgdex.net/fr/tcgp/A1/001?x=1', null, 'pas une adresse'])
    assert.equal(privatePocketCard(url, base), null, String(url));
  // Toutes les images TCGdex du catalogue Pocket ont une adresse privée correspondante.
  for (const s of index.sets) for (const c of catalog(s.id).cards) if (c._img) assert.ok(privatePocketCard(c._img, base), c._img);
});

test('Pocket : cartes sans image TCGdex reliées à l’image flibustier de la copie privée uniquement', async () => {
  const { privateImage } = await import('../../tcg-game/fx.mjs');
  const base = 'https://serveur.exemple.ts.net';
  let n = 0;
  for (const s of index.sets) for (const c of catalog(s.id).cards) {
    if (c._img) { assert.equal(c._priv, undefined, c.id); continue; }
    const flibSet = s.id.replace(/^P-([A-Z])$/, 'PROMO-$1');
    assert.equal(c._priv, `pocket/${flibSet}/${Number(c.localId)}`, c.id);
    assert.equal(privateImage(c._priv, base), `${base}/images/tcg/${c._priv}.webp`, c.id);
    n++;
  }
  assert.equal(n, 2226);
  assert.equal(index.source.privateImages.version, '2.14.0');
  // Aucune image tierce ajoutée au dépôt.
  assert.equal(existsSync(new URL('../../data/tcg-game/pocket/images', import.meta.url)), false);
});

test('Pocket : logo d’une extension depuis la copie privée du serveur d’images', async () => {
  const { privatePocketLogo } = await import('../../tcg-game/fx.mjs');
  const base = 'https://serveur.exemple.ts.net';
  assert.equal(privatePocketLogo('https://assets.tcgdex.net/en/tcgp/B1/logo', base), `${base}/images/tcg/tcgdex/en/tcgp/B1/logo.webp`);
  for (const url of ['https://assets.tcgdex.net/en/sv/sv01/logo', 'https://assets.tcgdex.net/en/tcgp/B1/logo?x', 'https://example.com/en/tcgp/B1/logo', 'https://assets.tcgdex.net/en/tcgp/../logo', null])
    assert.equal(privatePocketLogo(url, base), null, String(url));
  assert.equal(privatePocketLogo('https://assets.tcgdex.net/en/tcgp/B1/logo', ''), null);
});

test('Pocket : visuels français Poképédia (boosters, logos, dos) : métadonnées seules, rattachées aux bons boosters', async () => {
  const { POCKET_SETS, boosterFile, logoFile } = await import('../../scripts/tcg-game/build-pocket-visuals.mjs');
  const idx = JSON.parse(readFileSync(new URL('../../data/tcg-game/pocket/index.json', import.meta.url)));
  const pv = JSON.parse(readFileSync(new URL('../../data/tcg-game/pocket/pokepedia-visuals.json', import.meta.url), 'utf8'));
  assert.equal(pv.schema, 'pokespheria.tcg-game.pocket-visuals/1');
  assert.equal(boosterFile('A1', 'charizard', 3), 'Fichier:Booster Puissance Génétique Dracaufeu.png');
  assert.equal(boosterFile('A4b', 'deluxe-pack-ex', 1), 'Fichier:Booster Booster de Luxe ex.png');
  assert.equal(boosterFile('P-A', 'vol-12', 13), 'Fichier:Booster Promo-A, vol. 12.png');
  assert.equal(logoFile('B4'), 'Fichier:Logo Domination Céleste JCCP.png');
  assert.equal(logoFile('P-A'), null);
  const refOk = r => r && /^https:\/\/www\.pokepedia\.fr\/images\//.test(r.original) && /^[0-9a-f]{40}$/.test(r.sha1) && r.bytes > 0 && /^Fichier:/.test(r.file);
  let packs = 0;
  for (const s of idx.sets) {
    assert.ok(POCKET_SETS[s.id], `${s.id} rattachée à Poképédia`);
    const v = pv.sets[s.id];
    assert.ok(v?.name, `${s.id} nom français`);
    for (const [id, r] of Object.entries(v.packs)) { assert.ok(s.packs.some(p => p.id === id), `${s.id}/${id} existe dans le jeu`); assert.ok(refOk(r), `${s.id}/${id} référence`); packs++; }
    if (!POCKET_SETS[s.id].promo) assert.ok(refOk(v.logo), `${s.id} logo français`);
  }
  assert.ok(packs >= 57, `${packs} boosters`);
  assert.deepEqual(Object.keys(pv.sets.A1.packs), ['mewtwo', 'charizard', 'pikachu']);
  assert.equal(pv.sets.B3.name, 'Aura Palpitante');
  assert.ok(refOk(pv.cardBack) && pv.cardBack.file === 'Fichier:Verso d\'une carte JCCP.png', 'dos des cartes Pocket');
  assert.ok(!/data:image|base64/.test(JSON.stringify(pv)), 'aucune image dans le dépôt');
});
