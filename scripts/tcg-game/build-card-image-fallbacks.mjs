// Images de secours de Booster Club (JCC) pour les cartes sans image TCGdex (18/12/2026).
// Le module Cartes du site en a déjà une pour la plupart (data/tcg-*-image-overlay.json, copies privées sur Oracle) :
// ce script lui demande, via tcg-catalog.js, l'image qu'il affiche, sans recopier ses règles.
// Une carte listée par TCGdex sous l'identifiant d'une autre extension (ex. pl3-AR1 = pl4-AR1, même carte)
// reprend l'image de cette carte. Aucune image n'est inventée : une carte sans image ailleurs reste dans `unresolved`.
// Scans choisis à la main (card-image-private.json, 19/12/2026, ex. Dedenne GX 195a français) : copie privée seulement (`priv`).
// Usage : node scripts/tcg-game/build-card-image-fallbacks.mjs [--check]
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { albumIndex } from '../../tcg-game/album.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const OUT = 'data/tcg-game/boosters/card-image-fallbacks.json';
const PRIVATE = 'data/tcg-game/boosters/card-image-private.json';
const json = p => JSON.parse(readFileSync(ROOT + p, 'utf8'));
const hex = s => Buffer.from(s).toString('hex');
// Adresse TCGdex sans taille : Booster Club choisit low ou high selon l'affichage.
const tcgdexBase = url => url.replace(/^(https:\/\/assets\.tcgdex\.net\/.*)\/(?:low|high)\.webp$/, '$1');

function catalog() {
  const read = p => { try { return { ok: true, json: async () => json(p) }; } catch { return { ok: false, status: 404 }; } };
  const root = { fetch: async p => read(p), localStorage: { getItem: () => null } };
  const ctx = vm.createContext({ ...root, globalThis: root, self: root, window: root, URL, console, setTimeout, clearTimeout, Promise, Map, Set });
  vm.runInContext(readFileSync(ROOT + 'tcg-catalog.js', 'utf8'), ctx);
  return root.LivingDexTCGCatalog || ctx.LivingDexTCGCatalog;
}

export async function build() {
  const C = catalog(), cards = {}, unresolved = {}, manual = json(PRIVATE).cards;
  for (const f of readdirSync(ROOT + 'data/tcg-game/boosters/sets').sort()) {
    const set = f.replace(/\.json$/, '');
    let data;
    try { data = json(`data/tcg-cards/set-${hex(set)}.json`); } catch { continue; }
    const own = new Set(), byLocal = new Map();
    for (const lang of ['en', 'fr']) for (const c of data.languages?.[lang]?.cards || []) {
      if (c.image && c.id.startsWith(set + '-')) own.add(c.id);
      if (c.image && !c.id.startsWith(set + '-') && !byLocal.has(c.localId)) byLocal.set(c.localId, c);
    }
    const missing = [...albumIndex(json(`data/tcg-game/boosters/sets/${f}`)).all.keys()].filter(id => !own.has(id)).sort();
    if (!missing.length) continue;
    const shown = new Map();
    for (const lang of ['fr', 'en']) {
      let r; try { r = await C.cards(set, lang, 'physical'); } catch { continue; }
      for (const c of r.cards) if (c.image && !shown.has(c.id)) shown.set(c.id, { lang, c });
    }
    for (const id of missing) {
      const s = shown.get(id), other = byLocal.get(id.slice(set.length + 1));
      if (manual[id]) cards[id] = { priv: manual[id].priv, language: manual[id].language };
      else if (s) {
        const e = { img: tcgdexBase(s.c.image), language: s.c.imageFallback ? 'en' : s.lang };
        if (s.c.imageBaseCard || s.c.imageOriginCard) e.sameArt = true; // image d'une autre carte à la même illustration
        cards[id] = e;
      } else if (other) {
        cards[id] = { img: other.image, language: other.imageLanguage || 'fr', sameCardAs: other.id };
      } else (unresolved[set] ||= []).push(id);
    }
  }
  return {
    date: '2026-12-18',
    source: 'Images déjà affichées par le module Cartes (tcg-catalog.js) ; carte listée sous une autre extension : image de cette carte.',
    rights: 'Consultation privée. Droits réservés aux titulaires. Aucune image dans Git : adresses seulement, copie privée sur le serveur d’images quand elle existe.',
    cards, unresolved,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = JSON.stringify(await build(), null, 1) + '\n';
  if (process.argv.includes('--check')) {
    if (readFileSync(ROOT + OUT, 'utf8') !== text) { console.error(OUT + ' n’est pas à jour'); process.exit(1); }
  } else writeFileSync(ROOT + OUT, text);
  const d = JSON.parse(text);
  console.log(Object.keys(d.cards).length, 'images de secours ;', Object.values(d.unresolved).flat().length, 'cartes sans image :', JSON.stringify(d.unresolved));
}
