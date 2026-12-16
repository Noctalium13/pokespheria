// Références des visuels officiels de boosters et des logos manquants (ères, extensions) hébergés par Poképédia.
// Seules des métadonnées sont enregistrées dans le dépôt (titre, page de description, adresse, taille, SHA-1) : aucune
// image n'y est copiée. Les images restent la propriété de leurs ayants droit (© Pokémon / Nintendo / Creatures /
// GAME FREAK) ; Poképédia n'indique aucune licence pour ces fichiers. Le jeu ne les charge jamais depuis Poképédia :
// elles sont copiées pour un usage privé (scripts/tcg-game/fetch-private-visuals.py) sur le serveur d'images privé
// de l'utilisateur, d'où le jeu les affiche ; ailleurs, il garde le booster reconstitué.
// Usage (réseau requis, requêtes espacées, API publique autorisée par robots.txt) :
//   node scripts/tcg-game/build-pokepedia-visuals.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url).pathname;
const read = p => JSON.parse(readFileSync(root + p, 'utf8'));
const API = 'https://www.pokepedia.fr/api.php';
const UA = 'PokeSpheria-tcg-game/1.0 (projet privé non commercial)';
const sleep = ms => new Promise(r => setTimeout(r, ms));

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
async function members(cat) {
  const out = []; let cont = {};
  for (;;) {
    const d = await api({ action: 'query', list: 'categorymembers', cmtitle: cat, cmlimit: 500, cmnamespace: 6, ...cont });
    out.push(...d.query.categorymembers.map(m => m.title));
    if (!d.continue) return out;
    cont = d.continue; await sleep(1000);
  }
}
async function imageInfo(titles, width) {
  const info = new Map();
  for (let i = 0; i < titles.length; i += 50) {
    const d = await api({ action: 'query', titles: titles.slice(i, i + 50).join('|'), prop: 'imageinfo', iiprop: 'url|size|sha1|mime', ...(width ? { iiurlwidth: width } : {}) });
    for (const p of Object.values(d.query.pages)) if (p.imageinfo?.[0]) info.set(p.title, p.imageinfo[0]);
    await sleep(1000);
  }
  return info;
}

export const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, ' et ').replace(/[’']/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
// Préfixes de série utilisés par Poképédia devant le nom des extensions (« Écarlate et Violet Flammes Obsidiennes … »).
export const SERIES_PREFIXES = ['ecarlate et violet', 'epee et bouclier', 'soleil et lune', 'xy', 'noir et blanc', 'black et white', 'diamant et perle', 'platine', 'platinum', 'hs', 'heartgold et soulsilver', 'mega evolution', 'ex'];
/**
 * Trouve l'extension citée dans un nom de fichier « <série ?> <extension> <Pokémon> ». Le nom de l'extension doit
 * commencer le titre ou suivre directement un préfixe de série (un Pokémon nommé « Deoxys » ou « Arceus » ne désigne
 * donc pas l'extension du même nom) ; parmi les noms admis, celui qui se termine le plus loin, puis le plus long.
 * `otherSets` : noms d'extensions absentes du jeu ; un titre dont la suite commence par l'un d'eux est écarté.
 */
export function matchSet(rest, candidates, otherSets = []) {
  const r = norm(rest);
  const starts = new Set([0, ...SERIES_PREFIXES.filter(p => r.startsWith(`${p} `)).map(p => p.length + 1)]);
  let best = null;
  for (const c of candidates) {
    if (!c.n) continue;
    for (const at of starts) {
      if (!(r.startsWith(c.n, at) && (r.length === at + c.n.length || r[at + c.n.length] === ' '))) continue;
      const end = at + c.n.length;
      if (!best || end > best.end || (end === best.end && c.n.length > best.len)) best = { id: c.id, end, len: c.n.length, tail: r.slice(end).trim() };
    }
  }
  if (best && otherSets.some(n => n && (best.tail === n || best.tail.startsWith(`${n} `)))) return null;
  return best;
}
// Noms Poképédia qui diffèrent du catalogue.
const ALIASES = { dp4: ['Duels au sommet'], hgss1: ['HeartGold & SoulSilver'], hgss4: ['Triomphe'], ex7: ['EX Team Rocket Returns'] };
// Boosters qui ne sont pas des boosters de vente standard (contenu différent) : non proposés comme visuel.
const NOT_STANDARD = /^(echantillon|avant premiere)\b/;

if (process.argv[1]?.endsWith('build-pokepedia-visuals.mjs')) {
  const idx = read('data/tcg-game/boosters/index.json');
  const loc = new Map(read('data/tcg-sets.json').sets.map(s => [s.id, s.localized]));
  const candidates = idx.sets.flatMap(s => [s.name?.fr, s.name?.en, loc.get(s.id)?.fr?.name, loc.get(s.id)?.en?.name, ...(ALIASES[s.id] || [])].filter(Boolean).map(n => ({ id: s.id, n: norm(n) })));
  const ids = new Set(idx.sets.map(s => s.id));

  const logoFiles = await members("Catégorie:Logo d'extension du JCC");
  // Extensions connues de Poképédia mais absentes du jeu (d'après les logos) : évite de leur attribuer un autre booster.
  const known = new Set(candidates.map(c => c.n));
  const otherSets = logoFiles.map(t => t.match(/^Fichier:Logo (.+?) JCC\.(png|jpe?g|webp)$/i)?.[1]).filter(Boolean).map(n => { let x = norm(n); for (const p of SERIES_PREFIXES) if (x.startsWith(`${p} `)) { x = x.slice(p.length + 1); break; } return x; }).filter(n => !known.has(n));
  const boosterFiles = await members("Catégorie:Image de booster du JCC");
  const packs = {}; const unmatched = [];
  for (const t of boosterFiles) {
    const m = t.match(/^Fichier:Booster (.+)\.(png|jpe?g|webp)$/i);
    const hit = m && matchSet(m[1], candidates, otherSets);
    if (!hit || NOT_STANDARD.test(hit.tail)) { unmatched.push(t); continue; }
    // Libellé lisible : les derniers mots du titre d'origine (accents conservés), autant que dans la partie normalisée.
    const words = m[1].split(/\s+/).filter(w => norm(w));
    let need = hit.tail ? hit.tail.split(' ').length : 0, k = words.length;
    while (need > 0 && k > 0) need -= norm(words[--k]).split(' ').length;
    const label = words.slice(k).join(' ');
    (packs[hit.id] ||= []).push({ file: t, label, back: /^verso\b/.test(hit.tail) });
  }
  // Logos des extensions sans logo TCGdex utilisable (vérifié : aucun logo pour me06, 404 pour me05).
  const missingLogos = idx.sets.filter(s => { const l = loc.get(s.id); return !(l?.fr?.logo || l?.en?.logo) || s.id === 'me05'; }).map(s => s.id);
  const setLogos = {};
  for (const id of missingLogos) {
    const c = candidates.filter(x => x.id === id);
    const f = logoFiles.find(t => { const m = t.match(/^Fichier:Logo (.+?) JCC\.(png|jpe?g|webp)$/i); return m && c.some(x => norm(m[1]).endsWith(x.n)); });
    if (f) setLogos[id] = f;
  }
  // Logos des ères : logos de série seulement. Wizards, e-Card et EX n'ont pas de logo de série : ils gardent leur
  // présentation actuelle plutôt que d'afficher une extension comme si c'était l'ère (même règle que le module Cartes).
  const ERA_LOGOS = { lc: ['Logo Legendary Collection JCC.png'], dp: ['Logo Diamant & Perle JCC.png', 'Logo Platine JCC.png', 'Logo HeartGold & SoulSilver JCC.png'], bwxy: ['Logo Noir & Blanc JCC.png', 'Logo XY JCC.png'], sm: ['Logo Soleil et Lune JCC.png'], swsh: ['Logo Épée et Bouclier JCC.png'], sv: ['Logo Écarlate et Violet JCC.png', 'Logo Méga-Évolution JCC.png'] };
  const eraLogos = Object.fromEntries(Object.entries(ERA_LOGOS).map(([k, fs]) => [k, fs.map(f => `Fichier:${f}`).filter(f => logoFiles.includes(f))]).filter(([, fs]) => fs.length));

  const packInfo = await imageInfo(Object.values(packs).flat().map(p => p.file), 0);
  // Dos des cartes du JCC (identique depuis 1999 hors Japon), affiché à la révélation.
  const CARD_BACK = 'Fichier:Verso d\'une carte JCC.png';
  const logoInfo = await imageInfo([...Object.values(setLogos), ...Object.values(eraLogos).flat(), CARD_BACK], 0);
  // Page de description : https://www.pokepedia.fr/<file>. Champs réduits pour garder le fichier léger.
  const ref = (file, info) => info && { file, original: info.url, bytes: info.size, sha1: info.sha1 };
  const sets = {};
  for (const [id, list] of Object.entries(packs)) if (ids.has(id)) {
    const fronts = list.filter(p => !p.back).map(p => ({ ...ref(p.file, packInfo.get(p.file)), label: p.label })).filter(p => p.original);
    const back = list.find(p => p.back);
    sets[id] = { packs: fronts, back: back ? ref(back.file, packInfo.get(back.file)) : null };
  }
  for (const [id, f] of Object.entries(setLogos)) (sets[id] ||= { packs: [], back: null }).logo = ref(f, logoInfo.get(f));
  const eras = Object.fromEntries(Object.entries(eraLogos).map(([k, fs]) => [k, { logos: fs.map(f => ref(f, logoInfo.get(f))).filter(Boolean) }]));
  const out = {
    schema: 'pokespheria.tcg-game.pokepedia-visuals/1',
    source: 'https://www.pokepedia.fr (Catégorie:Image de booster du JCC, Catégorie:Logo d’extension du JCC, Fichier:Verso d’une carte JCC.png)',
    rights: 'Images © Pokémon / Nintendo / Creatures / GAME FREAK, sans licence indiquée par Poképédia : métadonnées seulement dans le dépôt ; copie privée sur le serveur de l’utilisateur, jamais de chargement depuis Poképédia.',
    retrieved: new Date().toISOString().slice(0, 10),
    sets, eras,
    cardBack: ref(CARD_BACK, logoInfo.get(CARD_BACK)),
    unmatched: unmatched.length,
  };
  writeFileSync(root + 'data/tcg-game/boosters/pokepedia-visuals.json', JSON.stringify(out).replace(/\{"file"/g, '\n{"file"') + '\n');
  const withPacks = Object.values(sets).filter(s => s.packs.length).length;
  console.log(`Boosters : ${withPacks}/${idx.sets.length} extensions, ${Object.values(sets).reduce((a, s) => a + s.packs.length, 0)} visuels ; logos d’extension : ${Object.keys(setLogos).length}/${missingLogos.length} ; ères avec logo : ${Object.keys(eras).length}/9 ; fichiers non rattachés (autres extensions, Japon…) : ${unmatched.length}`);
  console.log('Sans visuel :', idx.sets.filter(s => !sets[s.id]?.packs.length).map(s => s.id).join(' '));
}
