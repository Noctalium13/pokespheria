#!/usr/bin/env node
// Construit les définitions des boosters TCG Pocket du jeu de collection virtuelle (tcg-game).
// Usage : node scripts/tcg-game/build-pocket-boosters.mjs <copie de Vociferix/ptcgp-data> <cache TCGdex> <paquet flibustier>
//
// Sources :
// - Vociferix/ptcgp-data (MIT), révision figée ci-dessous : extensions, cartes (rareté, finition), taux par booster.
//   Ce sont les taux affichés dans le jeu, retranscrits par la communauté (RaenonX) : jamais présentés comme officiels.
// - TCGdex (MIT), API publique /v2/{fr,en}/sets/{id} mise en cache : noms français et anglais, images des cartes.
// - data/tcg-cards (dépôt) : noms français déjà validés, utilisés quand l'API ne les donne pas.
// - pokemon-tcg-pocket-database 2.14.0 (flibustier, npm, MIT pour le code et les données) : dist/cards.json seulement,
//   pour relier une carte sans image TCGdex à son image `images/cards-by-set/<extension>/<numéro>.webp`. Ces images
//   (issues de l'application) ne sont ni dans le dépôt ni chargées depuis un site tiers : copie privée servie par le
//   serveur d'images de l'utilisateur (`/images/tcg/pocket/…`), sur sa décision du 17/12/2026. Lien retenu seulement si
//   extension, numéro et nom anglais concordent (au suffixe « ex » et à l'apostrophe près).
// Aucune carte, aucun nom ni aucun taux n'est inventé : une donnée absente reste absente (nom anglais, pas d'image).
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

export const REVISION = 'eb6ce58efd9495c534fc6727a121ac23689f90be';
const OUT = 'data/tcg-game/pocket';
const TCGDEX_SETS = ['A1', 'P-A', 'A1a', 'A2', 'A2a', 'A2b', 'A3', 'A3a', 'A3b', 'A4', 'A4a', 'B1', 'B1a', 'B2', 'B2a'];
// Rangs d'affichage des raretés Pocket (du plus courant au plus rare, ordre de data/rarities.json).
const RARITY_ORDER = ['C', 'U', 'R', 'RR', 'AR', 'SR', 'SAR', 'IM', 'S', 'SSR', 'UR'];
// Illustration du booster reconstitué : de préférence une carte pleine illustration.
const ART_RANK = { SAR: 9, IM: 8, SR: 7, AR: 6, SSR: 5, S: 4, UR: 3, RR: 2, R: 1 };
const FULL_ART = new Set(['AR', 'SR', 'SAR', 'IM', 'S', 'SSR', 'UR']);
const VARIANT_ORDER = ['normal', 'plus1', 'rare', 'themed'];

export const FLIBUSTIER_VERSION = '2.14.0';
const [src, cacheDir, flibDir] = process.argv.slice(2);
if (!src || !cacheDir || !flibDir) { console.error('Usage : build-pocket-boosters.mjs <ptcgp-data> <cache TCGdex> <paquet pokemon-tcg-pocket-database>'); process.exit(2); }
try {
  const head = execFileSync('git', ['-C', src, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  if (head !== REVISION) { console.error(`Révision ${head} ≠ ${REVISION} : contrôler la nouvelle révision avant de changer REVISION.`); process.exit(1); }
} catch { console.error('Copie Git de ptcgp-data requise (révision vérifiée).'); process.exit(1); }

const D = join(src, 'data');
const readJson = p => JSON.parse(readFileSync(p, 'utf8'));
const flibPkg = readJson(join(flibDir, 'package.json'));
if (flibPkg.name !== 'pokemon-tcg-pocket-database' || flibPkg.version !== FLIBUSTIER_VERSION) { console.error(`Paquet ${flibPkg.name}@${flibPkg.version} ≠ pokemon-tcg-pocket-database@${FLIBUSTIER_VERSION}`); process.exit(1); }
// Extensions flibustier : promos nommées PROMO-A… au lieu de P-A…
const FLIB_SET = id => id.replace(/^P-([A-Z])$/, 'PROMO-$1');
const flib = new Map(readJson(join(flibDir, 'dist', 'cards.json')).map(c => [`${c.set}|${c.number}`, c]));
const sameName = (a, b) => { const n = x => String(x || '').replace(/[’']/g, "'").replace(/ ex$/, '').trim().toLowerCase(); return !!a && n(a) === n(b); };
const pad = n => String(n).padStart(3, '0');
const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const frac = r => (r ? r.numerator / r.denominator : 0);
const fracText = r => `${r.numerator}/${r.denominator}`;

async function tcgdex(lang, id) {
  mkdirSync(cacheDir, { recursive: true });
  const file = join(cacheDir, `${lang}-${id}.json`);
  if (!existsSync(file)) {
    const r = await fetch(`https://api.tcgdex.net/v2/${lang}/sets/${encodeURIComponent(id)}`);
    if (!r.ok) throw new Error(`TCGdex ${lang} ${id} : HTTP ${r.status}`);
    writeFileSync(file, await r.text());
  }
  return readJson(file);
}
const hex = s => Buffer.from(s).toString('hex');
function repoCards(id) {
  const f = `data/tcg-cards/set-${hex(id)}.json`;
  return existsSync(f) ? readJson(f).languages || {} : {};
}

const sets = readJson(join(D, 'sets.json'));
const rarities = readJson(join(D, 'rarities.json'));
const variantNames = Object.fromEntries(readJson(join(D, 'pack_variant_names.json')).map(v => [v.code, v.name]));
const localized = new Map(readJson('data/tcg-sets.json').sets.map(s => [s.id, s.localized]));
const abstract = new Map();
const cardName = id => { if (!abstract.has(id)) abstract.set(id, readJson(join(D, 'cards', `${pad(id).padStart(5, '0')}.json`)).name); return abstract.get(id); };

const index = { schema: 'pokespheria.tcg-game.pocket-index/1', game: 'pocket', source: sourceInfo(), sets: [] };
const profiles = {
  schema: 'pokespheria.tcg-game.pocket-series/1',
  profiles: {
    'pocket-A': { label: 'Série A', packSize: 5, reliability: 'community' },
    'pocket-B': { label: 'Série B', packSize: 5, reliability: 'community' },
    'pocket-C': { label: 'Série C', packSize: 5, reliability: 'community' },
    'pocket-P': { label: 'Promos', packSize: 1, reliability: 'community' },
  },
};
function sourceInfo() {
  return {
    rates: { name: 'Vociferix/ptcgp-data', revision: REVISION, license: 'MIT', origin: 'Taux affichés dans le jeu, retranscrits par la communauté (RaenonX) ; non officiels.' },
    names: { name: 'TCGdex', license: 'MIT', note: 'Noms français quand ils existent ; sinon nom anglais de ptcgp-data.' },
    privateImages: { name: 'pokemon-tcg-pocket-database (flibustier)', version: FLIBUSTIER_VERSION, note: 'Cartes sans image TCGdex : image de la copie privée du serveur d’images uniquement (usage privé, décision de l’utilisateur du 17/12/2026) ; jamais dans le dépôt ni chargée depuis un site tiers.' },
  };
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, 'sets'), { recursive: true });
mkdirSync(join(OUT, 'catalog'), { recursive: true });
const report = { sets: 0, packs: 0, cards: 0, inPacks: 0, frNames: 0, images: 0, privateImages: 0, privateMismatch: [], maxSlotDeviation: 0, unreachable: 0 };

for (const s of [...sets].reverse()) {
  const id = s.code;
  // Catalogue : toutes les versions de cartes de l'extension (ptcgp-data), noms et images TCGdex.
  const versions = readdirSync(join(D, 'card_versions', id)).sort().map(f => readJson(join(D, 'card_versions', id, f)));
  const api = TCGDEX_SETS.includes(id) ? { fr: await tcgdex('fr', id), en: await tcgdex('en', id) } : null;
  const repo = repoCards(id);
  const byLocal = (list = []) => new Map(list.map(c => [String(c.localId).padStart(3, '0'), c]));
  const apiFr = byLocal(api?.fr.cards), apiEn = byLocal(api?.en.cards), repoFr = byLocal(repo.fr?.cards), repoEn = byLocal(repo.en?.cards);
  const cards = versions.map(v => {
    const local = pad(v.number);
    const fr = apiFr.get(local)?.name || repoFr.get(local)?.name || null;
    const en = apiEn.get(local)?.name || repoEn.get(local)?.name || cardName(v.card_id);
    // Image : française d'abord, sinon anglaise ; aucune quand TCGdex n'en a pas (jamais d'image inventée).
    const img = apiFr.get(local)?.image || repoFr.get(local)?.image?.replace(/\/low\.webp$/, '') || apiEn.get(local)?.image || repoEn.get(local)?.image?.replace(/\/low\.webp$/, '') || null;
    if (fr) report.frNames++;
    if (img) report.images++;
    // Sans image TCGdex : image flibustier de la copie privée, si la carte concorde.
    let priv = null;
    if (!img) {
      const f = flib.get(`${FLIB_SET(id)}|${v.number}`);
      if (f && sameName(f.name, en)) { priv = `pocket/${FLIB_SET(id)}/${v.number}`; report.privateImages++; }
      else report.privateMismatch.push(`${id}-${local}`);
    }
    return { id: `${id}-${local}`, localId: local, name: fr ? { fr, en } : { en }, rarity: v.rarity, finish: v.is_foil ? 'foil' : 'normal', illustrator: v.illustrator || null, source: v.source, ...(img ? { _img: img } : {}), ...(priv ? { _priv: priv } : {}) };
  });
  const byNumber = new Map(cards.map(c => [c.localId, c]));
  const keyOf = c => `${c.id}|${c.finish}`;
  const loc = localized.get(id);
  const setName = { ...(loc?.fr?.name || api?.fr.name ? { fr: loc?.fr?.name || api.fr.name } : {}), en: s.name };
  const series = s.is_promo ? 'P' : s.series;
  const def = {
    schema: 'pokespheria.tcg-game.pocket-set/1', game: 'pocket', setId: id, name: setName, series, profile: `pocket-${series}`,
    releaseDate: s.availability?.start || api?.en.releaseDate || null, promo: !!s.is_promo, packSize: 0, fillers: [], editions: {}, unreachable: [],
    source: { rates: 'Vociferix/ptcgp-data', revision: REVISION, license: 'MIT' },
  };
  // Boosters de l'extension, dans l'ordre de ptcgp-data (volumes de promos dans l'ordre numérique).
  const rateDir = join(D, 'pull_rates', id);
  const files = existsSync(rateDir) ? readdirSync(rateDir).filter(f => f.endsWith('.json')) : [];
  const packs = files.map(f => ({ f, d: readJson(join(rateDir, f)) }));
  const packOrder = s.packs.length ? s.packs : packs.map(p => p.d.subtitle);
  packs.sort((a, b) => packOrder.indexOf(a.d.subtitle) - packOrder.indexOf(b.d.subtitle) || a.d.subtitle.localeCompare(b.d.subtitle, 'en', { numeric: true }));
  const frBoosters = new Map((api?.fr.boosters || []).map(b => [b.id, b.name]));
  const reached = new Set();
  for (const { f, d } of packs) {
    const key = slug(d.subtitle);
    const boosterId = `boo_${id}-${key.replace(/^vol-/, 'vol')}`;
    const frName = frBoosters.get(boosterId) || (packs.length === 1 && !s.is_promo ? setName.fr : null) || (d.subtitle.startsWith('Vol ') ? `Vol. ${d.subtitle.slice(4)}` : null);
    const variants = Object.entries(d.variants).sort(([a], [b]) => VARIANT_ORDER.indexOf(a) - VARIANT_ORDER.indexOf(b)).map(([vid, v]) => {
      const slots = Array.from({ length: v.slot_count }, (_, i) => {
        const groups = new Map();
        for (const [num, rates] of Object.entries(v.card_rates)) {
          const r = rates[i];
          if (!r || !r.numerator) continue;
          const card = byNumber.get(pad(Number(num)));
          if (!card) throw new Error(`${id}/${f} : carte ${num} absente du catalogue`);
          const g = `${card.rarity}|${fracText(r)}`;
          (groups.get(g) || groups.set(g, { rarity: card.rarity, rate: r, keys: [] }).get(g)).keys.push(keyOf(card));
          reached.add(card.id);
        }
        const list = [...groups.values()].sort((a, b) => RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity) || frac(b.rate) - frac(a.rate));
        const seen = {};
        const outcomes = list.map(g => {
          seen[g.rarity] = (seen[g.rarity] || 0) + 1;
          const many = list.filter(x => x.rarity === g.rarity).length > 1;
          return { id: many ? `${g.rarity}-${seen[g.rarity]}` : g.rarity, rarity: g.rarity, weight: +(frac(g.rate) * g.keys.length).toPrecision(12), cardRate: fracText(g.rate), pool: g.keys, reliability: 'community' };
        });
        const sum = outcomes.reduce((a, o) => a + o.weight, 0);
        report.maxSlotDeviation = Math.max(report.maxSlotDeviation, Math.abs(sum - 1));
        return { id: `s${i + 1}`, count: 1, outcomes };
      });
      def.packSize = Math.max(def.packSize, v.slot_count);
      return { id: vid, label: variantNames[vid] || vid, rate: fracText(v.rate), weight: frac(v.rate), size: v.slot_count, slots };
    });
    // Visuel du booster reconstitué : la carte la plus marquante du booster (de préférence le Pokémon qui lui donne son nom).
    const pool = new Set(variants.flatMap(v => v.slots.flatMap(sl => sl.outcomes.flatMap(o => o.pool.map(k => k.split('|')[0])))));
    const core = d.subtitle.replace(/^Mega /, '').toLowerCase();
    const cands = cards.filter(c => pool.has(c.id) && (c._img || c._priv)).sort((a, b) =>
      Number(!!b._img) - Number(!!a._img) ||
      Number(b.name.en.toLowerCase().includes(core)) - Number(a.name.en.toLowerCase().includes(core)) || (ART_RANK[b.rarity] || 0) - (ART_RANK[a.rarity] || 0) || a.localId.localeCompare(b.localId));
    const art = cands[0] ? { card: cands[0].id, ...(cands[0]._img ? { img: cands[0]._img } : { priv: cands[0]._priv }), full: FULL_ART.has(cands[0].rarity) } : null;
    def.editions[key] = { label: { ...(frName ? { fr: frName } : {}), en: d.subtitle }, file: `${id}/${f}`, art, variants };
    report.packs++;
  }
  // Promos sans booster : extension consultable, mais aucune carte ne peut être tirée.
  def.normalSize = Math.min(...Object.values(def.editions).map(e => e.variants[0]?.size || Infinity));
  if (!Number.isFinite(def.normalSize)) def.normalSize = 0;
  def.unreachable = cards.filter(c => !reached.has(c.id)).map(c => c.id);
  report.unreachable += def.unreachable.length;
  report.sets++; report.cards += cards.length; report.inPacks += reached.size;
  writeFileSync(join(OUT, 'catalog', `${id}.json`), `${JSON.stringify({ schema: 'pokespheria.tcg-game.pocket-catalog/1', id, name: setName, cards })}\n`);
  if (Object.keys(def.editions).length) writeFileSync(join(OUT, 'sets', `${id}.json`), `${JSON.stringify(def)}\n`);
  index.sets.push({
    id, name: setName, profile: def.profile, series, promo: def.promo, releaseDate: def.releaseDate, reliability: 'community',
    playable: Object.keys(def.editions).length > 0, packSize: def.normalSize,
    packs: Object.entries(def.editions).map(([k, e]) => ({ id: k, label: e.label, art: e.art })),
    coverage: { cards: cards.length, inPacks: reached.size },
  });
}
index.rarities = rarities.map(r => ({ code: r.code, name: r.name, group: r.group, symbols: r.group_symbol_count }));
writeFileSync(join(OUT, 'index.json'), `${JSON.stringify(index)}\n`);
writeFileSync(join(OUT, 'series.json'), `${JSON.stringify(profiles, null, 1)}\n`);
writeFileSync(join(OUT, 'build-report.json'), `${JSON.stringify(report, null, 1)}\n`);
console.log(report);
