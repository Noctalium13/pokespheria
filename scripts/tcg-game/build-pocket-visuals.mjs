// Références des visuels français de TCG Pocket hébergés par Poképédia : boosters (recto), logos des extensions et
// dos des cartes. Seules des métadonnées sont enregistrées dans le dépôt (titre, adresse, taille, SHA-1) : aucune
// image n'y est copiée. Les images restent la propriété de leurs ayants droit (© Pokémon / Nintendo / Creatures /
// GAME FREAK / DeNA) ; Poképédia n'indique aucune licence pour ces fichiers. Le jeu ne les charge jamais depuis
// Poképédia : copie privée (scripts/tcg-game/fetch-private-visuals.py --pocket) sur le serveur d'images de
// l'utilisateur, d'où le jeu les affiche ; ailleurs, il garde le booster reconstitué.
// Usage (réseau requis, requêtes espacées, API publique) : node scripts/tcg-game/build-pocket-visuals.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url).pathname;
const read = p => JSON.parse(readFileSync(root + p, 'utf8'));
const API = 'https://www.pokepedia.fr/api.php';
const UA = 'PokeSpheria-tcg-game/1.0 (projet privé non commercial)';
const sleep = ms => new Promise(r => setTimeout(r, ms));

/**
 * Nom français Poképédia de chaque extension du jeu et nom du booster (Pokémon mis en avant) quand l'extension en a
 * plusieurs. Correspondances vérifiées le 17/12/2026 sur les pages Poképédia des extensions (champ « nomen »).
 * Promos : un booster par volume (« Promo-A, vol. 1 »).
 */
export const POCKET_SETS = {
  A1: { name: 'Puissance Génétique', packs: { mewtwo: 'Mewtwo', charizard: 'Dracaufeu', pikachu: 'Pikachu' } },
  A1a: { name: 'L\'Île Fabuleuse' },
  A2: { name: 'Choc Spatio-Temporel', packs: { dialga: 'Dialga', palkia: 'Palkia' } },
  A2a: { name: 'Lumière Triomphale' },
  A2b: { name: 'Réjouissances Rayonnantes' },
  A3: { name: 'Gardiens Astraux', packs: { solgaleo: 'Solgaleo', lunala: 'Lunala' } },
  A3a: { name: 'Crise Interdimensionnelle' },
  A3b: { name: 'La Clairière d\'Évoli' },
  A4: { name: 'Sagesse entre Ciel et Mer', packs: { 'ho-oh': 'Ho-Oh', lugia: 'Lugia' } },
  A4a: { name: 'Source Secrète' },
  A4b: { name: 'Booster de Luxe ex' },
  B1: { name: 'Méga-Ascension', packs: { 'mega-blaziken': 'Méga-Braségali', 'mega-gyarados': 'Méga-Léviator', 'mega-altaria': 'Méga-Altaria' } },
  B1a: { name: 'Embrasement Écarlate' },
  B2: { name: 'Parade Onirique' },
  B2a: { name: 'Merveilles de Paldea' },
  B2b: { name: 'Méga-Rayonnement' },
  B3: { name: 'Aura Palpitante' },
  B3a: { name: 'Propulsion Paradoxe' },
  B3b: { name: 'Jours Heureux' },
  B4: { name: 'Domination Céleste' },
  B4a: { name: 'L\'Ambition de la Team Rocket' },
  B4b: { name: 'Booster de Luxe Méga' },
  C1: { name: 'Fusion Double', packs: { 'mega-mewtwo-x': 'Méga-Mewtwo X', pikachu: 'Pikachu' } },
  'P-A': { name: 'Promo-A', promo: true },
  'P-B': { name: 'Promo-B', promo: true },
  'P-C': { name: 'Promo-C', promo: true },
};
const CARD_BACK = 'Fichier:Verso d\'une carte JCCP.png';

/** Fichiers Poképédia attendus pour un booster du jeu (recto seulement). */
export function boosterFile(setId, packId, packCount) {
  const s = POCKET_SETS[setId];
  if (!s) return null;
  if (s.promo) { const n = /^vol-(\d+)$/.exec(packId)?.[1]; return n ? `Fichier:Booster ${s.name}, vol. ${n}.png` : null; }
  if (packCount > 1) return s.packs?.[packId] ? `Fichier:Booster ${s.name} ${s.packs[packId]}.png` : null;
  return `Fichier:Booster ${s.name}.png`;
}
export const logoFile = setId => (POCKET_SETS[setId] && !POCKET_SETS[setId].promo ? `Fichier:Logo ${POCKET_SETS[setId].name} JCCP.png` : null);

async function api(params) {
  const u = new URL(API);
  for (const [k, v] of Object.entries({ ...params, format: 'json' })) u.searchParams.set(k, v);
  for (let i = 0; i < 4; i++) {
    const r = await fetch(u, { headers: { 'User-Agent': UA } });
    if (r.ok) return r.json();
    await sleep(2000 * (i + 1));
  }
  throw new Error(`Poképédia indisponible : ${u}`);
}
async function imageInfo(titles) {
  const info = new Map();
  for (let i = 0; i < titles.length; i += 50) {
    const d = await api({ action: 'query', titles: titles.slice(i, i + 50).join('|'), prop: 'imageinfo', iiprop: 'url|size|sha1|mime' });
    for (const p of Object.values(d.query.pages)) if (p.imageinfo?.[0]) info.set(p.title, p.imageinfo[0]);
    await sleep(1000);
  }
  return info;
}

if (process.argv[1]?.endsWith('build-pocket-visuals.mjs')) {
  const idx = read('data/tcg-game/pocket/index.json');
  const wanted = [];
  for (const s of idx.sets) {
    for (const p of s.packs) { const f = boosterFile(s.id, p.id, s.packs.length); if (f) wanted.push(f); }
    const l = logoFile(s.id); if (l) wanted.push(l);
  }
  const info = await imageInfo([...new Set([...wanted, CARD_BACK])]);
  const ref = file => { const i = info.get(file); return i && { file, original: i.url, bytes: i.size, sha1: i.sha1, width: i.width, height: i.height }; };
  const sets = {}; const missing = [];
  for (const s of idx.sets) {
    const meta = POCKET_SETS[s.id];
    if (!meta) { missing.push(`${s.id} (extension sans correspondance)`); continue; }
    const out = { name: meta.name, packs: {} };
    for (const p of s.packs) {
      const f = boosterFile(s.id, p.id, s.packs.length), r = f && ref(f);
      if (r) out.packs[p.id] = { ...r, label: meta.packs?.[p.id] || (meta.promo ? `Vol. ${p.id.slice(4)}` : meta.name) }; else missing.push(f || `${s.id}/${p.id}`);
    }
    const lf = logoFile(s.id), lr = lf && ref(lf);
    if (lr) out.logo = lr; else if (lf) missing.push(lf);
    sets[s.id] = out;
  }
  const out = {
    schema: 'pokespheria.tcg-game.pocket-visuals/1',
    source: 'https://www.pokepedia.fr (Catégorie:Image de Booster du JCC Pokémon Pocket, Catégorie:Logo d’extension du JCC Pokémon Pocket, Fichier:Verso d’une carte JCCP.png)',
    rights: 'Images © Pokémon / Nintendo / Creatures / GAME FREAK / DeNA, sans licence indiquée par Poképédia : métadonnées seulement dans le dépôt ; copie privée sur le serveur de l’utilisateur, jamais de chargement depuis Poképédia.',
    retrieved: new Date().toISOString().slice(0, 10),
    serve: 'pocket-boosters/<extension>/<booster>, pocket-logos/<extension>, backs/pocket (sous /images/tcg/ du serveur d’images)',
    sets,
    cardBack: ref(CARD_BACK),
    missing,
  };
  writeFileSync(root + 'data/tcg-game/pocket/pokepedia-visuals.json', JSON.stringify(out, null, 1) + '\n');
  const nPacks = Object.values(sets).reduce((a, s) => a + Object.keys(s.packs).length, 0);
  console.log(`Boosters : ${nPacks}/${idx.sets.reduce((a, s) => a + s.packs.length, 0)} ; logos : ${Object.values(sets).filter(s => s.logo).length} ; dos : ${out.cardBack ? 'oui' : 'non'}`);
  console.log('Sans visuel :', missing.join(' · ') || 'aucun');
}
