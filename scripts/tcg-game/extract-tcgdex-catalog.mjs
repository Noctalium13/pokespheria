#!/usr/bin/env node
// Extraction du catalogue physique (séries, extensions, cartes, raretés, variantes, boosters)
// depuis un clone local de TCGdex/cards-database (MIT). Idempotent : un fichier n'est réécrit
// que si son contenu change ; le manifeste conserve la révision source et les SHA-256.
//
// Usage : node scripts/tcg-game/extract-tcgdex-catalog.mjs --source /chemin/cards-database [--out data/tcg-game/catalog]
import { readdirSync, statSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';
import { execFileSync } from 'node:child_process';
import { evaluateTsModule, normalizeVariants } from './lib/tcgdex-source.mjs';
import { writeJsonIfChanged, sha256File, naturalCompare, parseArgs, log } from './lib/util.mjs';

const args = parseArgs(process.argv.slice(2), { out: 'data/tcg-game/catalog' });
if (!args.source) { console.error('--source requis'); process.exit(2); }
const EXCLUDED_SERIES = new Set(['tcgp']); // Pokémon TCG Pocket : hors périmètre du jeu physique
const REGIONS = [['intl', 'data'], ['asia', 'data-asia']];

const commit = (() => { try { return execFileSync('git', ['-C', args.source, 'rev-parse', 'HEAD']).toString().trim(); } catch { return null; } })();
const isTs = f => f.endsWith('.ts');
const stripTs = f => f.slice(0, -3);

// La date peut être une chaîne ou un objet par langue (données asiatiques) : date la plus ancienne pour le tri.
function firstDate(d) { if (!d) return null; if (typeof d === 'string') return d; const v = Object.values(d).filter(x => typeof x === 'string').sort(); return v[0] || null; }

function pick(obj, keys) { const o = {}; for (const k of keys) if (obj[k] !== undefined && obj[k] !== null) o[k] = obj[k]; return o; }

function cardRecord(setId, localId, c) {
  const rec = { id: `${setId}-${localId}`, localId, name: c.name, category: c.category, rarity: c.rarity ?? null };
  Object.assign(rec, pick(c, ['illustrator', 'dexId', 'stage', 'suffix', 'trainerType', 'energyType', 'regulationMark', 'hp', 'types']));
  const variants = normalizeVariants(c.variants);
  rec.variants = variants; // null = non renseigné par la source (inconnu, pas « aucune »)
  if (c.boosters) rec.boosters = [...c.boosters].sort();
  if (c.thirdParty) rec.thirdParty = c.thirdParty;
  return rec;
}

const summary = { source: 'TCGdex/cards-database', license: 'MIT', commit, regions: {} };
const seriesOut = [];
const errors = [];
const anomalies = [];
const seenSetIds = new Map(); // `${region}/${id}` -> nombre d'occurrences
let written = 0, unchanged = 0;

for (const [region, dir] of REGIONS) {
  const root = join(args.source, dir);
  if (!existsSync(root)) { log('warn', `absent : ${root}`); continue; }
  const regionStats = { series: 0, sets: 0, cards: 0, cardsWithoutRarity: 0, cardsWithoutVariants: 0 };
  for (const serieFile of readdirSync(root).filter(isTs).sort()) {
    const serieName = stripTs(serieFile);
    let serie;
    try { serie = evaluateTsModule(join(root, serieFile)); } catch (e) { errors.push(String(e.message)); continue; }
    if (!serie?.id || EXCLUDED_SERIES.has(serie.id)) continue;
    const serieDir = join(root, serieName);
    if (!existsSync(serieDir)) continue;
    const setsMeta = [];
    for (const setFile of readdirSync(serieDir).filter(isTs).sort()) {
      const setName = stripTs(setFile);
      let set;
      try { set = evaluateTsModule(join(serieDir, setFile)); } catch (e) { errors.push(String(e.message)); continue; }
      if (!set?.id) continue;
      const cardDir = join(serieDir, setName);
      const cards = [];
      if (existsSync(cardDir) && statSync(cardDir).isDirectory()) {
        for (const cf of readdirSync(cardDir).filter(isTs).sort((a, b) => naturalCompare(a, b))) {
          try {
            const c = evaluateTsModule(join(cardDir, cf));
            const rec = cardRecord(set.id, stripTs(cf), c);
            if (!rec.rarity || rec.rarity === 'None') regionStats.cardsWithoutRarity++;
            if (!rec.variants) regionStats.cardsWithoutVariants++;
            cards.push(rec);
          } catch (e) { errors.push(String(e.message)); }
        }
      }
      const setRec = {
        id: set.id, region, serie: serie.id, name: set.name,
        ...pick(set, ['releaseDate', 'cardCount', 'abbreviations', 'tcgOnline', 'boosters', 'thirdParty', 'languages']),
        cards,
      };
      // Deux fichiers sources peuvent partager un identifiant (ex. variantes SET A/B asiatiques) :
      // on ne les écrase jamais, le second reçoit un suffixe stable et l'anomalie est consignée.
      const seenKey = `${region}/${set.id}`;
      const occurrence = (seenSetIds.get(seenKey) || 0) + 1;
      seenSetIds.set(seenKey, occurrence);
      const fileId = occurrence === 1 ? set.id : `${set.id}~${occurrence}`;
      if (occurrence > 1) anomalies.push({ type: 'duplicate-set-id', region, id: set.id, sourceFile: `${serieName}/${setFile}`, storedAs: fileId });
      const path = join(args.out, 'sets', region, `${fileId}.json`);
      if (writeJsonIfChanged(path, setRec)) written++; else unchanged++;
      setsMeta.push({ id: set.id, name: set.name, releaseDate: firstDate(set.releaseDate), cardCount: set.cardCount ?? null, cards: cards.length, boosters: set.boosters ? Object.keys(set.boosters) : [], file: `sets/${region}/${fileId}.json` });
      regionStats.sets++; regionStats.cards += cards.length;
    }
    setsMeta.sort((a, b) => (a.releaseDate || '9999').localeCompare(b.releaseDate || '9999') || a.id.localeCompare(b.id));
    seriesOut.push({ id: serie.id, region, name: serie.name, folder: basename(serieDir), sets: setsMeta });
    regionStats.series++;
  }
  summary.regions[region] = regionStats;
}

seriesOut.sort((a, b) => a.region.localeCompare(b.region) || (a.sets[0]?.releaseDate || '9999').localeCompare(b.sets[0]?.releaseDate || '9999'));
writeJsonIfChanged(join(args.out, 'series.json'), { source: summary.source, commit, series: seriesOut });
summary.errors = errors.slice(0, 50);
summary.errorCount = errors.length;
summary.anomalies = anomalies;
summary.files = { series: sha256File(join(args.out, 'series.json')) };
writeJsonIfChanged(join(args.out, 'manifest.json'), summary);
log('info', `séries/extensions écrites : ${written} modifiées, ${unchanged} inchangées, ${errors.length} erreurs`);
console.log(JSON.stringify(summary.regions));
if (errors.length) { console.error(errors.slice(0, 10).join('\n')); process.exitCode = 1; }
