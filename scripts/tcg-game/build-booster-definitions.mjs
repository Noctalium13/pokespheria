#!/usr/bin/env node
// Construit, pour chaque extension internationale jouable, une définition de booster entièrement résolue :
// emplacements, issues pondérées, lots de couples carte|variante compatibles, fiabilité et sources.
// Entrées : catalogue extrait (data/tcg-game/catalog), profils d'ère (data/tcg-game/boosters/era-profiles.json),
// groupes observés existants (data/physical-odds.json, Poké Life CC BY 4.0), registre brut Poké Life.
// Sortie : data/tcg-game/boosters/sets/<setId>.json + index.json. Idempotent et déterministe.
import { join } from 'node:path';
import { readdirSync, readFileSync } from 'node:fs';
import { readJson, writeJsonIfChanged, sha256File, parseArgs, log } from './lib/util.mjs';
import { variantKey } from './lib/tcgdex-source.mjs';

const args = parseArgs(process.argv.slice(2), { catalog: 'data/tcg-game/catalog', out: 'data/tcg-game/boosters' });
const profiles = readJson('data/tcg-game/boosters/era-profiles.json');
const odds = readJson('data/physical-odds.json');
const plMap = readJson('data/tcg-game/boosters/poke-life-set-map.json').map;
const RANK = ['official', 'reconstructed', 'observed', 'statistical', 'market', 'hypothesis', 'unknown'];
const worst = (...levels) => levels.reduce((a, b) => (RANK.indexOf(b) > RANK.indexOf(a) ? b : a), 'official');

// Registre brut : taux par groupe Poké Life, y compris les groupes sans correspondance de numéros.
function loadRawRates() {
  const dir = 'data/tcg-game/raw/poke-life';
  const state = readJson(join(dir, 'state.json'), null);
  const rel = state?.files?.['/data/pull-rates.csv']?.stored;
  if (!rel) return {};
  const lines = readFileSync(join(dir, rel), 'utf8').trim().split('\n');
  const head = lines.shift().split(',');
  const out = {};
  for (const line of lines) {
    const cells = line.split(','); // pas de virgule dans les valeurs de ce registre (vérifié par le test de cohérence)
    const row = Object.fromEntries(head.map((h, i) => [h, cells[i]]));
    const setId = plMap[row.set_id];
    if (!setId) continue;
    (out[setId] ||= {})[row.rarity_id] = { rate: +row.rate, hits: +row.hits, packs: +row.packs, cards: +row.cards_in_rarity, ci: [+row.ci95_lower, +row.ci95_upper], confidence: row.confidence, datasets: row.datasets };
  }
  return out;
}
const raw = loadRawRates();

const profileBySerie = new Map();
for (const [pid, p] of Object.entries(profiles.profiles)) for (const s of p.series) profileBySerie.set(s, pid);

const readSerieOf = id => id.replace(/[0-9].*$/, '');
// Médianes des groupes observés par profil (repli « statistical » pour les extensions sans comptage).
const groupMedians = {};
for (const [setId, s] of Object.entries(odds.sets)) {
  const serie = readSerieOf(setId);
  const pid = profileBySerie.get(serie);
  if (!pid) continue;
  for (const [g, v] of Object.entries(s.groups)) ((groupMedians[pid] ||= {})[g] ||= []).push(v.rate);
}
const median = a => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

const ERA_HAS_REVERSE = pid => pid !== 'wotc';
function inferredVariants(card, pid) {
  const r = card.rarity || '';
  const holoish = /Holo|Ultra|Secret|Shiny|Double|Illustration|Hyper|ACE|Radiant|Amazing|LEGEND|PRIME|LV\.X|Mega|Pikachu|RGB|Futuristic|Black White|Star/i.test(r);
  const base = holoish || (r === 'Rare' && (pid === 'sv')) ? 'holo' : 'normal';
  const out = [{ type: base }];
  if (ERA_HAS_REVERSE(pid) && /^(Common|Uncommon|Rare|Holo Rare|Rare Holo)$/.test(r)) out.push({ type: 'reverse' });
  return out;
}

/** Variantes vendues en booster pour une édition : sans tampon promotionnel, sans sous-type d'erreur. */
function boosterVariants(card, pid, edition) {
  const inferred = !card.variants || card.variants.length === 0;
  const list = inferred ? inferredVariants(card, pid) : card.variants;
  const ok = list.filter(v => {
    if (v.size) return false;
    const stamps = (v.stamps || []).filter(s => s !== 'set-logo' || pid !== 'ex');
    if (edition === '1st-edition') return stamps.length === 1 && stamps[0] === '1st-edition';
    if (stamps.length) return false;
    if (v.subtype && !['unlimited', 'shadowless'].includes(v.subtype)) return false;
    return true;
  });
  // Base Set : ne garder qu'un tirage illimité (sous-type 'unlimited' prioritaire sur 'shadowless').
  const byType = new Map();
  for (const v of ok) { const prev = byType.get(v.type); if (!prev || (prev.subtype === 'shadowless' && v.subtype !== 'shadowless')) byType.set(v.type, v); }
  return { variants: [...byType.values()], inferred };
}

function matchVariant(card, want, pid, edition) {
  const { variants, inferred } = boosterVariants(card, pid, edition);
  if (want === 'any-booster') return variants.filter(v => v.type !== 'reverse').map(v => ({ v, inferred }));
  let v = variants.find(x => x.type === want);
  // Écarlate & Violet : rares holographiques parfois décrites 'normal' par la source ; on accepte la finition disponible (signalée).
  // Jamais pour les ères anciennes, où holo et non-holo sont deux tirages distincts.
  if (!v && want === 'holo' && pid === 'sv') { v = variants.find(x => x.type === 'normal'); if (v) return [{ v, inferred, finishMismatch: true }]; }
  return v ? [{ v, inferred }] : [];
}

const setFiles = readdirSync(join(args.catalog, 'sets', 'intl')).filter(f => f.endsWith('.json') && !f.includes('~'));
const index = [];
const report = { generated: 'deterministic', sets: 0, playable: 0, excluded: [], anomalies: 0 };

for (const file of setFiles.sort()) {
  const set = readJson(join(args.catalog, 'sets', 'intl', file));
  const pid = profileBySerie.get(set.serie);
  if (!pid) { report.excluded.push({ id: set.id, reason: `aucun profil pour la série ${set.serie}` }); continue; }
  report.sets++;
  const profile = profiles.profiles[pid];
  const hasCommons = set.cards.some(c => c.rarity === 'Common');
  const hasUncommons = set.cards.some(c => c.rarity === 'Uncommon');
  if (/p$/.test(set.id)) { report.excluded.push({ id: set.id, reason: 'série promotionnelle (identifiant en -p) : jamais vendue en booster' }); continue; }
  if (!hasCommons || !hasUncommons) { report.excluded.push({ id: set.id, reason: 'pas de communes/peu communes : produit non vendu en booster standard (promo, kit, sous-ensemble)' }); continue; }
  const editions = (profile.editions || ['unlimited']).filter(ed => ed === 'unlimited' || set.cards.some(c => (c.variants || []).some(v => (v.stamps || []).includes(ed))));
  const observed = odds.sets[set.id]?.groups || {};
  const rawSet = raw[set.id] || {};
  const def = { schema: 'pokespheria.tcg-game.booster/1', setId: set.id, serie: set.serie, name: set.name, releaseDate: set.releaseDate ?? null, profile: pid, packSize: profile.packSize, fillers: profile.fillers || [], packArts: set.boosters ? Object.keys(set.boosters).sort() : [], editions: {}, anomalies: [], sources: [] };
  if (Object.keys(observed).length) def.sources.push({ id: 'poke-life', title: 'Poké Life pull-rate registry 2026-11-27 (via data/physical-odds.json)', license: 'CC BY 4.0', url: 'https://www.poke-life.com/data/' });
  def.sources.push({ id: 'tcgdex', title: 'TCGdex cards-database', license: 'MIT', url: 'https://github.com/tcgdex/cards-database' });
  def.sources.push({ id: 'composition', title: 'Recherche de composition par ère', file: 'data/tcg-game/research/booster-compositions.research.json' });

  for (const edition of editions) {
    const slots = [];
    for (const slot of profile.slots) {
      const outcomes = [];
      const taken = new Set(); // couples déjà attribués à une issue observée de cet emplacement
      const expandGroups = o => {
        if (o.group) return [o.group];
        if (o.groupsExcept) {
          const fromObs = Object.keys(observed).filter(g => !o.groupsExcept.includes(g));
          if (fromObs.length) return fromObs;
          return Object.keys(profile.groupFallbackRarity || {}).filter(g => !o.groupsExcept.includes(g));
        }
        return null;
      };
      for (const o of slot.outcomes) {
        if (o.remainder || o.catchAll) continue;
        const groups = expandGroups(o);
        if (!groups) {
          const pool = [];
          for (const c of set.cards) if (o.pick.rarities.includes(c.rarity)) for (const m of matchVariant(c, o.pick.variant, pid, edition)) pool.push(`${c.id}|${variantKey(m.v)}`);
          if (pool.length) outcomes.push({ id: o.id, weight: o.weight, reliability: o.reliability, basis: 'profile', note: o.note, pool });
          continue;
        }
        for (const g of groups) {
          const obs = observed[g];
          let weight, reliability, basis, pool = [], extra = {}, siblingSum = 0;
          if (obs) {
            const nums = new Set(obs.numbers);
            for (const c of set.cards) if (/^\d+$/.test(c.localId) && nums.has(+c.localId)) {
              const ms = matchVariant(c, o.pick.variant, pid, edition);
              if (ms.length) pool.push(`${c.id}|${variantKey(ms[0].v)}`); else def.anomalies.push({ type: 'group-card-without-booster-variant', group: g, card: c.id });
            }
            if (pool.length !== obs.count) def.anomalies.push({ type: 'group-size-mismatch', group: g, expected: obs.count, found: pool.length });
            weight = obs.rate; reliability = 'observed'; basis = 'observed-group';
            extra = { packs: obs.packs, confidence: obs.confidence, ci95: rawSet[g]?.ci || null, hits: rawSet[g]?.hits ?? null };
          } else {
            const rarity = profile.groupFallbackRarity?.[g];
            const meds = groupMedians[pid]?.[g];
            if (!rarity || !meds?.length) continue;
            for (const c of set.cards) if (c.rarity === rarity) for (const m of matchVariant(c, o.pick.variant, pid, edition)) { const k = `${c.id}|${variantKey(m.v)}`; if (!taken.has(k)) pool.push(k); }
            // Plusieurs groupes peuvent partager une rareté (arc-en-ciel et or → Secret Rare) : leurs médianes s'additionnent.
            const siblings = Object.entries(profile.groupFallbackRarity).filter(([g2, r2]) => r2 === rarity && g2 !== g && !observed[g2]).map(([g2]) => groupMedians[pid]?.[g2]).filter(Boolean);
            if (!pool.length) continue;
            siblingSum = siblings.reduce((acc, m2) => acc + median(m2), 0);
            if (!pool.length) continue;
            weight = +(median(meds) + siblingSum).toFixed(6); reliability = 'statistical'; basis = 'median-of-observed-sets';
            extra = { medianOf: meds.length };
          }
          if (!pool.length) continue;
          pool.forEach(k => taken.add(k));
          outcomes.push({ id: `group:${g}`, group: g, weight, reliability, basis, note: o.note, pool, ...extra });
        }
      }
      for (const o of slot.outcomes.filter(x => x.catchAll)) {
        const sumFor = (rs, obsGroups) => Object.entries(rs || {}).filter(([g]) => !o.rawGroupsExcept.includes(g) && !obsGroups.includes(g)).reduce((s, [, v]) => s + v.rate, 0);
        let weight, basis;
        if (Object.keys(rawSet).length) { weight = sumFor(rawSet, Object.keys(observed)); basis = 'unmatched-observed-groups'; }
        else {
          const sums = Object.keys(raw).filter(id => profileBySerie.get(readSerieOf(id)) === pid).map(id => sumFor(raw[id], Object.keys(odds.sets[id]?.groups || {})));
          if (!sums.length) continue; weight = median(sums); basis = 'median-of-observed-sets';
        }
        const pool = [];
        for (const c of set.cards) if (o.pick.rarities.includes(c.rarity)) for (const m of matchVariant(c, o.pick.variant, pid, edition)) { const k = `${c.id}|${variantKey(m.v)}`; if (!taken.has(k) && !['Rare Holo', 'Holo Rare'].includes(c.rarity)) pool.push(k); }
        if (!pool.length || weight <= 0) continue;
        pool.forEach(k => taken.add(k));
        outcomes.push({ id: o.id, weight: +weight.toFixed(6), reliability: 'statistical', basis, note: o.note, pool });
      }
      const rem = slot.outcomes.find(o => o.remainder);
      if (rem) {
        const used = outcomes.reduce((s, o) => s + o.weight, 0);
        if (used > 1 + 1e-9) def.anomalies.push({ type: 'slot-overflow', slot: slot.id, sum: used });
        const pool = [];
        for (const c of set.cards) if (rem.pick.rarities.includes(c.rarity)) for (const m of matchVariant(c, rem.pick.variant, pid, edition)) { const k = `${c.id}|${variantKey(m.v)}`; if (!taken.has(k)) pool.push(k); }
        if (pool.length) outcomes.push({ id: rem.id, weight: +Math.max(0, 1 - used).toFixed(6), reliability: rem.reliability, basis: 'remainder', note: rem.note, pool });
      }
      // Issues sans carte (ex. aucune Prime dans l'extension) : retirées et poids renormalisés, consigné.
      const total = outcomes.reduce((s, o) => s + o.weight, 0);
      if (!outcomes.length) { def.anomalies.push({ type: 'empty-slot', slot: slot.id, edition }); continue; }
      const declared = slot.outcomes.filter(o => !o.remainder && !o.group && !o.groupsExcept).reduce((s, o) => s + o.weight, 0) + (rem ? 0 : 0);
      if (Math.abs(total - 1) > 1e-6) {
        def.anomalies.push({ type: 'renormalized', slot: slot.id, edition, from: +total.toFixed(6), declaredProfileWeight: +declared.toFixed(6) });
        for (const o of outcomes) { o.weight = +(o.weight / total).toFixed(6); if (o.basis === 'profile') o.reliability = worst(o.reliability, 'hypothesis'); }
      }
      slots.push({ id: slot.id, count: slot.count, unique: !!slot.unique, outcomes });
    }
    def.editions[edition] = { slots };
  }
  if (!Object.keys(def.editions).length || !def.editions[editions[0]].slots.length) { report.excluded.push({ id: set.id, reason: 'aucun emplacement résolu' }); continue; }

  // Fiabilité globale = la plus faible parmi les issues de l'édition par défaut ; cartes non atteignables listées.
  const first = def.editions[editions[0]];
  def.reliability = first.slots.flatMap(s => s.outcomes.map(o => o.reliability)).reduce((a, b) => worst(a, b), 'official');
  const reachable = new Set(Object.values(def.editions).flatMap(e => e.slots.flatMap(s => s.outcomes.flatMap(o => o.pool.map(k => k.split('|')[0])))));
  def.unreachable = set.cards.filter(c => !reachable.has(c.id)).map(c => c.id);
  def.coverage = { cards: set.cards.length, reachable: reachable.size, unreachable: def.unreachable.length };
  report.anomalies += def.anomalies.length;
  writeJsonIfChanged(join(args.out, 'sets', `${set.id}.json`), def);
  report.playable++;
  index.push({ id: set.id, serie: set.serie, profile: pid, name: set.name, releaseDate: set.releaseDate ?? null, editions: Object.keys(def.editions), reliability: def.reliability, observed: Object.keys(observed).length > 0, coverage: def.coverage, anomalies: def.anomalies.length, packArts: def.packArts });
}
index.sort((a, b) => (a.releaseDate || '').localeCompare(b.releaseDate || '') || a.id.localeCompare(b.id));
writeJsonIfChanged(join(args.out, 'index.json'), { schema: 'pokespheria.tcg-game.booster-index/1', inputs: { profiles: sha256File('data/tcg-game/boosters/era-profiles.json'), physicalOdds: sha256File('data/physical-odds.json'), catalogManifest: sha256File(join(args.catalog, 'manifest.json')) }, sets: index, excluded: report.excluded });
log('info', 'définitions générées', { sets: report.sets, playable: report.playable, excluded: report.excluded.length, anomalies: report.anomalies });
