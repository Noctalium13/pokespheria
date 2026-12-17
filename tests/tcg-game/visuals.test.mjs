// Habillage des boosters : choix des illustrations reproductible, rattachement des visuels Poképédia aux bonnes
// extensions, métadonnées seulement (aucune image tierce dans le dépôt) et adresses privées bien formées.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { buildPackArt } from '../../scripts/tcg-game/build-pack-art.mjs';
import { matchSet, norm } from '../../scripts/tcg-game/build-pokepedia-visuals.mjs';
import { privateImage, normalizePrivateServer, tcgdexLogo } from '../../tcg-game/fx.mjs';

const root = new URL('../../', import.meta.url).pathname;
const read = p => JSON.parse(readFileSync(root + p, 'utf8'));

test('pack-art.json correspond au choix du jeu (reproductible)', () => {
  assert.deepEqual(read('data/tcg-game/boosters/pack-art.json'), buildPackArt());
});

test('rattachement des noms de fichiers Poképédia', () => {
  const c = [['sv01', 'Écarlate et Violet'], ['sv03', 'Flammes Obsidiennes'], ['sv10', 'Rivalités Destinées'], ['base5', 'Team Rocket'], ['ex8', 'EX Deoxys'], ['pl4', 'Arceus'], ['swsh9', 'Stars Étincelantes'], ['me01', 'Méga-Évolution']].map(([id, n]) => ({ id, n: norm(n) }));
  const other = ['poings fluides'];
  assert.equal(matchSet('Écarlate et Violet Flammes Obsidiennes Dracaufeu Téracristal', c, other).id, 'sv03');
  assert.equal(matchSet('Écarlate et Violet Koraidon', c, other).id, 'sv01');
  // Un Pokémon qui porte le nom d'une extension ne désigne pas cette extension.
  assert.equal(matchSet('Écarlate et Violet Rivalités Destinées Team Rocket', c, other).id, 'sv10');
  assert.equal(matchSet('Épée et Bouclier Stars Étincelantes Arceus', c, other).id, 'swsh9');
  assert.equal(matchSet('EX Émeraude Deoxys', c, other), null);
  assert.equal(matchSet('Platinum Arceus Drattak', c, other).id, 'pl4');
  // Une extension absente du jeu n'est pas attribuée à sa série.
  assert.equal(matchSet('Méga-Évolution Poings Fluides Méga-Absol Z', c, other), null);
  assert.equal(matchSet('Méga-Évolution Méga-Lucario', c, other).id, 'me01');
});

test('pokepedia-visuals.json : métadonnées complètes, sources Poképédia uniquement', () => {
  const v = read('data/tcg-game/boosters/pokepedia-visuals.json');
  const idx = read('data/tcg-game/boosters/index.json');
  for (const s of idx.sets) assert.ok(v.sets[s.id]?.packs.length, `visuel pour ${s.id}`);
  assert.ok(v.cardBack, 'dos des cartes');
  const refs = [...Object.values(v.sets).flatMap(s => [...s.packs, s.logo].filter(Boolean)), ...Object.values(v.eras).flatMap(e => e.logos), v.cardBack];
  for (const r of refs) {
    assert.match(r.original, /^https:\/\/www\.pokepedia\.fr\/images\//);
    assert.match(r.sha1, /^[0-9a-f]{40}$/);
    assert.match(r.file, /^Fichier:/);
  }
});

test('aucune image tierce dans le module ni dans ses données', () => {
  const walk = d => readdirSync(d).flatMap(f => { const p = `${d}/${f}`; return statSync(p).isDirectory() ? walk(p) : [p]; });
  const images = [...walk(root + 'tcg-game'), ...walk(root + 'data/tcg-game')].filter(p => /\.(png|jpe?g|webp|gif|avif)$/i.test(p));
  assert.deepEqual(images, []);
});

test('adresses privées : serveur Tailscale uniquement, chemins sûrs', () => {
  const base = 'https://maison.tailnet.ts.net';
  assert.equal(privateImage('boosters/sv03.5/1', base), `${base}/images/tcg/boosters/sv03.5/1.webp`);
  assert.equal(privateImage('logos/era-sv-1', base), `${base}/images/tcg/logos/era-sv-1.webp`);
  assert.equal(privateImage('backs/jcc', base), `${base}/images/tcg/backs/jcc.webp`);
  assert.equal(privateImage('boosters/../secret', base), null);
  assert.equal(privateImage('boosters/a b', base), null);
  assert.equal(privateImage('boosters/sv03/1', ''), null);
});

test('réglage du serveur d’images : même règle que PokéSpheria (HTTPS Tailscale, sans chemin)', () => {
  assert.equal(normalizePrivateServer('https://pokespheria-vnic.tail0000.ts.net'), 'https://pokespheria-vnic.tail0000.ts.net');
  assert.equal(normalizePrivateServer(' https://pokespheria-vnic.tail0000.ts.net/ '), 'https://pokespheria-vnic.tail0000.ts.net');
  for (const bad of ['http://pokespheria-vnic.tail0000.ts.net', 'https://exemple.com', 'https://a.b.ts.net/images', 'https://a.b.ts.net:8443', 'https://u:p@a.b.ts.net', 'https://a.b.ts.net/?x=1', '', 'n’importe quoi'])
    assert.equal(normalizePrivateServer(bad), '', bad);
});

test('logos TCGdex : adresse …/logo.webp servie par TCGdex (pas …/logo/low.webp) pour toutes les extensions', () => {
  assert.equal(tcgdexLogo('https://assets.tcgdex.net/fr/sv/sv01/logo'), 'https://assets.tcgdex.net/fr/sv/sv01/logo.webp');
  assert.equal(tcgdexLogo('https://assets.tcgdex.net/en/tcgp/P-A/logo'), 'https://assets.tcgdex.net/en/tcgp/P-A/logo.webp');
  assert.equal(tcgdexLogo('https://assets.tcgdex.net/en/base/basep/logo/'), 'https://assets.tcgdex.net/en/base/basep/logo.webp');
  for (const url of [null, '', 'http://assets.tcgdex.net/fr/sv/sv01/logo', 'https://example.com/fr/sv/sv01/logo', 'https://assets.tcgdex.net/fr/sv/sv01/logo?x=1',
    'https://assets.tcgdex.net/fr/sv/sv01/logo.webp', 'https://assets.tcgdex.net/fr/sv/sv01/001', 'https://assets.tcgdex.net/fr/sv/../logo', 'pas une adresse'])
    assert.equal(tcgdexLogo(url), null, String(url));
  const sets = read('data/tcg-sets.json').sets;
  const logos = sets.map(s => s.localized?.fr?.logo || s.localized?.en?.logo).filter(Boolean);
  assert.ok(logos.length >= 150, `${logos.length} logos`);
  for (const u of logos) assert.equal(tcgdexLogo(u), `${u}.webp`, u);
});
