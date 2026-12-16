// Habillage des boosters : pour chaque extension, jusqu'à trois cartes Pokémon illustrées mises en avant sur le booster
// (même choix que le jeu : illustrations pleine carte d'abord). Produit uniquement des références (identifiants et
// adresses TCGdex déjà utilisées par le site), aucune image n'est copiée.
// Usage : node scripts/tcg-game/build-pack-art.mjs [--check]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { featuredCards, isFullArt } from '../../tcg-game/fx.mjs';

const root = new URL('../../', import.meta.url).pathname;
const read = p => JSON.parse(readFileSync(root + p, 'utf8'));
const hex = s => Buffer.from(s, 'utf8').toString('hex');

export function buildPackArt() {
  const idx = read('data/tcg-game/boosters/index.json');
  const sets = {};
  for (const s of idx.sets) {
    const catPath = `data/tcg-game/catalog/sets/intl/${s.id}.json`;
    if (!existsSync(root + catPath)) continue;
    const set = read(catPath);
    const imgPath = `data/tcg-cards/set-${hex(s.id)}.json`;
    const images = new Map();
    if (existsSync(root + imgPath)) {
      const d = read(imgPath);
      for (const lang of ['en', 'fr']) for (const c of d.languages?.[lang]?.cards || []) if (c.image) images.set(c.id, c.image); // fr prioritaire, comme le jeu
    }
    for (const c of set.cards) c._img = images.get(c.id) || null;
    const arts = featuredCards(set, 3).map(c => ({ card: c.id, img: c._img, full: isFullArt(c.rarity) }));
    if (arts.length) sets[s.id] = arts;
  }
  return { schema: 'pokespheria.tcg-game.pack-art/1', note: 'Références TCGdex (affichage uniquement, non copiées). Choix : scripts/tcg-game/build-pack-art.mjs', sets };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const out = JSON.stringify(buildPackArt(), null, 1) + '\n';
  const target = root + 'data/tcg-game/boosters/pack-art.json';
  if (process.argv.includes('--check')) {
    const same = existsSync(target) && readFileSync(target, 'utf8') === out;
    console.log(same ? 'pack-art.json à jour' : 'pack-art.json à régénérer');
    process.exit(same ? 0 : 1);
  }
  writeFileSync(target, out);
  console.log(`pack-art.json : ${Object.keys(JSON.parse(out).sets).length} extensions`);
}
