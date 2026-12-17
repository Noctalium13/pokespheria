#!/usr/bin/env node
// 1) Registre des taux individuels par couple carte|variante et par édition (data/tcg-game/rates/<set>.json).
// 2) Rapport de couverture (data/tcg-game/reports/coverage.json + docs/tcg-game/coverage.md) avec dénominateurs explicites.
// 3) Liste des prochaines actions déduites des manques (data/tcg-game/reports/next-actions.json), destinée à Dev Center.
// Aucune valeur inventée : un taux sans base documentée est classé « unknown » (valeur de simulation hypothétique à part).
import { join } from 'node:path';
import { existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { readJson, writeJsonIfChanged, parseArgs, log } from './lib/util.mjs';
import { expectedRates } from '../../tcg-game/engine/booster-engine.mjs';

const args = parseArgs(process.argv.slice(2), { asOf: '2026-12-15' });
// Version du modèle de taux du JCC physique : inchangé par le moteur 1.1 (variantes de booster, utilisées par Pocket seulement).
const MODEL = 'uniform-within-outcome/1.0.0';
const series = readJson('data/tcg-game/catalog/series.json');
const manifest = readJson('data/tcg-game/catalog/manifest.json');
const boosters = readJson('data/tcg-game/boosters/index.json');
const existingIndex = readJson('data/tcg-cards/index.json');
const research = readJson('data/tcg-game/research/booster-compositions.research.json', { eras: [] });

// --- Taux individuels ---
const rateCounts = { official: 0, reconstructed: 0, observed: 0, statistical: 0, market: 0, unknown: 0 };
const bySet = {};
for (const s of boosters.sets) {
  const def = readJson(join('data/tcg-game/boosters/sets', `${s.id}.json`));
  const out = { schema: 'pokespheria.tcg-game.card-rates/1', setId: s.id, model: MODEL, asOf: args.asOf, boosterType: 'standard-booster', language: 'en (composition supposée identique pour fr)', editions: {} };
  out.method = 'taux de l’issue / taille du lot (répartition uniforme supposée dans l’issue), emplacements indépendants';
  out.columns = ['category', 'meanPerPack', 'pAtLeastOnePerPack', 'packsForOne', 'outcomes'];
  for (const ed of Object.keys(def.editions)) {
    const rates = expectedRates(def, { edition: ed });
    const outcomes = {};
    for (const sl of def.editions[ed].slots) for (const o of sl.outcomes) outcomes[`${sl.id}/${o.id}`] = { basis: o.basis, reliability: o.reliability, weight: o.weight, poolSize: o.pool.length, packs: o.packs ?? null, hits: o.hits ?? null, ci95Group: o.ci95 ?? null, confidence: o.confidence ?? null };
    const member = new Map();
    for (const sl of def.editions[ed].slots) for (const o of sl.outcomes) for (const k of o.pool) (member.get(k) || member.set(k, []).get(k)).push(`${sl.id}/${o.id}`);
    const rows = {};
    for (const [key, e] of [...rates.entries()].sort()) {
      // Catégorie du taux individuel : jamais « official » (la répartition dans une issue est une estimation).
      rows[key] = [e.category, +e.mean.toPrecision(5), +e.pAtLeastOne.toPrecision(5), e.packsForOne ? +e.packsForOne.toPrecision(4) : null, member.get(key)];
      if (ed === Object.keys(def.editions)[0]) rateCounts[e.category] = (rateCounts[e.category] || 0) + 1;
    }
    out.editions[ed] = { outcomes, rows };
  }
  out.sources = def.sources;
  writeJsonIfChanged(join('data/tcg-game/rates', `${s.id}.json`), out);
  bySet[s.id] = def;
}

// --- Couverture ---
const intl = series.series.filter(x => x.region === 'intl');
const asia = series.series.filter(x => x.region === 'asia');
const allIntlSets = intl.flatMap(x => x.sets);
let cardsTotal = 0, cardsWithRarity = 0, cardsWithVariants = 0, variants = 0, reachable = 0, inPlayable = 0;
const perSerie = [];
for (const serie of intl) {
  let c = 0, r = 0, v = 0, reach = 0, playableSets = 0, observedSets = 0;
  for (const st of serie.sets) {
    const set = readJson(join('data/tcg-game/catalog', st.file));
    c += set.cards.length;
    for (const card of set.cards) { if (card.rarity && card.rarity !== 'None') r++; if (card.variants) { v++; variants += card.variants.length; } }
    const def = bySet[set.id];
    if (def) { playableSets++; reach += def.coverage.reachable; inPlayable += def.coverage.cards; if (boosters.sets.find(b => b.id === set.id)?.observed) observedSets++; }
  }
  cardsTotal += c; cardsWithRarity += r; cardsWithVariants += v; reachable += reach;
  perSerie.push({ serie: serie.id, sets: serie.sets.length, boosterSets: playableSets, observedSets, cards: c, withRarity: r, withVariants: v, reachableInBoosters: reach });
}
// Illustrations : catalogue existant de PokéSpheria (data/tcg-cards), réutilisé sans re-téléchargement.
let imgExpected = 0, imgMissing = 0;
const langCoverage = {};
for (const s of existingIndex.sets) for (const [lang, l] of Object.entries(s.languages || {})) {
  imgExpected += l.actual || 0; imgMissing += l.missingImages || 0;
  const lc = (langCoverage[lang] ||= { sets: 0, cards: 0, missingImages: 0 }); lc.sets++; lc.cards += l.actual || 0; lc.missingImages += l.missingImages || 0;
}
const pct = (a, b) => (b ? +(100 * a / b).toFixed(2) : null);
const coverage = {
  asOf: args.asOf,
  definitions: {
    'catalogue.cards': 'cartes du catalogue international TCGdex (révision ' + (manifest.commit || '?').slice(0, 10) + '), Pocket exclu. Ce n’est PAS le périmètre total réel : TCGdex lui-même n’est pas garanti exhaustif.',
    'boosterSets': 'extensions dotées d’une définition de booster standard (hors promos, kits, sous-ensembles)',
    'reachable': 'cartes atteignables par au moins une issue du booster de leur extension',
    'rates.*': 'couples carte|variante de l’édition par défaut des extensions jouables, par catégorie de taux individuel',
    'images.*': 'entrées du catalogue multilingue existant data/tcg-cards (par langue), images manquantes déclarées par ce catalogue',
  },
  totals: {
    erasIdentified: intl.length, erasAsiaIdentified: asia.length,
    setsInternational: allIntlSets.length, setsAsia: asia.flatMap(x => x.sets).length,
    boosterSets: boosters.sets.length, boosterSetsObserved: boosters.sets.filter(s => s.observed).length,
    boosterCompositionsDocumented: research.eras.length, setsExcludedFromBoosters: boosters.excluded.length,
    cards: cardsTotal, cardsWithRarity, cardsWithVariants, variantsIdentified: variants,
    cardsInBoosterSets: inPlayable, cardsReachable: reachable,
    rates: rateCounts,
    imagesExpected: imgExpected, imagesMissing: imgMissing, languagesInExistingCatalogue: Object.keys(langCoverage).length,
    anomaliesBoosters: boosters.sets.reduce((a, s) => a + s.anomalies, 0), duplicateSetIds: (manifest.anomalies || []).length,
    sourcesVerified: 3,
  },
  percentages: {
    cardsWithRarity: pct(cardsWithRarity, cardsTotal), cardsWithVariants: pct(cardsWithVariants, cardsTotal),
    reachableInBoosterSets: pct(reachable, inPlayable), imagesPresent: pct(imgExpected - imgMissing, imgExpected),
    ratesKnownIndividually: pct(rateCounts.statistical + rateCounts.observed + rateCounts.official + rateCounts.reconstructed, Object.values(rateCounts).reduce((a, b) => a + b, 0)),
  },
  perSerie, perLanguage: langCoverage,
  warnings: ['Aucun pourcentage ne représente une couverture du TCG réel : le périmètre total est inconnu.', 'Aucun taux individuel n’est officiel : les taux officiels publiés portent sur des raretés/emplacements, la répartition carte par carte est estimée.'],
};
writeJsonIfChanged('data/tcg-game/reports/coverage.json', coverage, { indent: 1 });

// --- Prochaines actions issues des manques ---
const actions = [];
for (const s of perSerie) {
  if (s.boosterSets && s.observedSets === 0) actions.push({ id: `TCGV-DATA-OBS-${s.serie}`, priority: 'high', title: `Trouver des comptages d'ouvertures réels pour l'ère ${s.serie}`, reason: `${s.boosterSets} extensions jouables, 0 observée : taux hypothétiques` });
  if (s.cards - s.withVariants > 0) actions.push({ id: `TCGV-DATA-VAR-${s.serie}`, priority: 'medium', title: `Compléter les variantes de ${s.cards - s.withVariants} cartes (${s.serie})`, reason: 'variantes non renseignées par la source : déduites par règle' });
}
for (const s of boosters.sets) if (s.coverage.unreachable) actions.push({ id: `TCGV-BOOST-UNREACH-${s.id}`, priority: 'medium', title: `${s.coverage.unreachable} carte(s) de ${s.id} hors de tout emplacement`, reason: 'méthode d’obtention à documenter (produit spécial, sous-ensemble, rareté non modélisée)' });
writeJsonIfChanged('data/tcg-game/reports/next-actions.json', { asOf: args.asOf, generatedBy: 'scripts/tcg-game/build-rates-and-coverage.mjs', actions }, { indent: 1 });

// --- Rapport lisible ---
const t = coverage.totals, p = coverage.percentages;
const md = `# Couverture du référentiel — jeu de collection virtuelle

État au ${args.asOf}, généré par \`scripts/tcg-game/build-rates-and-coverage.mjs\`. Le périmètre réel total est inconnu : aucun 100 % n'est annoncé.

| Indicateur | Valeur | Dénominateur |
|---|---|---|
| Ères (séries) internationales / asiatiques | ${t.erasIdentified} / ${t.erasAsiaIdentified} | catalogue TCGdex |
| Extensions internationales / asiatiques | ${t.setsInternational} / ${t.setsAsia} | catalogue TCGdex |
| Extensions avec booster simulé | ${t.boosterSets} (dont ${t.boosterSetsObserved} avec comptages observés) | extensions internationales |
| Compositions d'ère documentées | ${t.boosterCompositionsDocumented} | recherche du 2026-12-15 |
| Cartes (international) | ${t.cards} | catalogue |
| Avec rareté | ${t.cardsWithRarity} (${p.cardsWithRarity} %) | cartes |
| Avec variantes renseignées | ${t.cardsWithVariants} (${p.cardsWithVariants} %) | cartes |
| Variantes identifiées | ${t.variantsIdentified} | cartes avec variantes |
| Cartes atteignables par booster | ${t.cardsReachable} (${p.reachableInBoosterSets} %) | cartes des extensions jouables |
| Taux individuels officiels / reconstitués / observés | ${t.rates.official} / ${t.rates.reconstructed} / ${t.rates.observed} | couples carte-variante |
| Taux estimés statistiquement | ${t.rates.statistical} | couples carte-variante |
| Taux estimés par le marché | ${t.rates.market} | modèle non encore calibré |
| Taux inconnus (simulation hypothétique) | ${t.rates.unknown} | couples carte-variante |
| Images présentes (catalogue existant) | ${t.imagesExpected - t.imagesMissing} / ${t.imagesExpected} (${p.imagesPresent} %) | entrées par langue de data/tcg-cards |
| Anomalies de définitions / doublons d'identifiants | ${t.anomaliesBoosters} / ${t.duplicateSetIds} | — |

## Par série

| Série | Extensions | Avec booster | Observées | Cartes | Atteignables |
|---|---|---|---|---|---|
${perSerie.map(s => `| ${s.serie} | ${s.sets} | ${s.boosterSets} | ${s.observedSets} | ${s.cards} | ${s.reachableInBoosters} |`).join('\n')}

## Par langue (catalogue existant)

| Langue | Extensions | Cartes | Images manquantes |
|---|---|---|---|
${Object.entries(langCoverage).map(([l, v]) => `| ${l} | ${v.sets} | ${v.cards} | ${v.missingImages} |`).join('\n')}

Prochaines actions générées : ${actions.length} (data/tcg-game/reports/next-actions.json).
`;
mkdirSync('docs/tcg-game', { recursive: true });
writeFileSync('docs/tcg-game/coverage.md', md);
log('info', 'taux et couverture', { rates: rateCounts, actions: actions.length });
