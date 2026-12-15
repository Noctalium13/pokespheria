#!/usr/bin/env node
// Validation statistique massive du moteur : pour chaque extension jouable, N boosters à graine fixe.
// Contrôles : taille et composition, compatibilité des cartes, unicité par emplacement,
// fréquence de chaque issue (test binomial), fréquence de chaque carte (khi-deux par issue).
// Seuil global α = 1e-3 corrigé de Bonferroni sur le nombre total de tests : un écart aléatoire
// normal n'est pas signalé comme anomalie. Résultats : data/tcg-game/reports/engine-validation.json.
import { join } from 'node:path';
import { readJson, writeJsonIfChanged, parseArgs, log } from './lib/util.mjs';
import { openPack, createRng, validateDefinition, ENGINE_VERSION } from '../../tcg-game/engine/booster-engine.mjs';
import { binomialZ, chiSquareSurvival, normalQuantile } from '../../tcg-game/engine/stats.mjs';

const args = parseArgs(process.argv.slice(2), { packs: '20000', seed: 'validation-2026-12-15', out: 'data/tcg-game/reports/engine-validation.json', only: '' });
const N = +args.packs;
const index = readJson('data/tcg-game/boosters/index.json');
const sets = index.sets.filter(s => !args.only || args.only.split(',').includes(s.id));
const started = Date.now();
const results = [];
let totalTests = 0;
const pending = [];

for (const s of sets) {
  const def = readJson(join('data/tcg-game/boosters/sets', `${s.id}.json`));
  const problems = validateDefinition(def);
  for (const edition of Object.keys(def.editions)) {
    const spec = def.editions[edition];
    const rng = createRng(`${args.seed}/${s.id}/${edition}`);
    const outcomeCounts = new Map(), cardCounts = new Map();
    const allowed = new Set(spec.slots.flatMap(sl => sl.outcomes.flatMap(o => o.pool)));
    let structural = 0;
    const expectedSize = spec.slots.reduce((a, sl) => a + sl.count, 0);
    const t0 = performance.now();
    for (let i = 0; i < N; i++) {
      const pack = openPack(def, { edition, rng });
      if (pack.cards.length !== expectedSize) structural++;
      const perSlot = new Map();
      for (const c of pack.cards) {
        if (!allowed.has(c.key)) structural++;
        const k = `${c.slot}/${c.outcome}`;
        outcomeCounts.set(k, (outcomeCounts.get(k) || 0) + 1);
        const ck = `${k}#${c.key}`;
        cardCounts.set(ck, (cardCounts.get(ck) || 0) + 1);
        const set = perSlot.get(c.slot) || new Set();
        if (set.has(c.key) && spec.slots.find(x => x.id === c.slot).unique) structural++;
        set.add(c.key); perSlot.set(c.slot, set);
      }
    }
    const ms = performance.now() - t0;
    const tests = [];
    for (const slot of spec.slots) {
      const draws = N * slot.count;
      for (const o of slot.outcomes) {
        const k = outcomeCounts.get(`${slot.id}/${o.id}`) || 0;
        tests.push({ kind: 'outcome', slot: slot.id, outcome: o.id, expected: o.weight, observed: k / draws, z: binomialZ(k, draws, o.weight) });
        // Khi-deux d'uniformité des cartes dans l'issue, seulement si l'effectif attendu par carte ≥ 5.
        const exp = k / o.pool.length;
        if (o.pool.length >= 3 && exp >= 5) {
          let chi = 0;
          for (const key of o.pool) { const c = cardCounts.get(`${slot.id}/${o.id}#${key}`) || 0; chi += (c - exp) ** 2 / exp; }
          tests.push({ kind: 'cards', slot: slot.id, outcome: o.id, df: o.pool.length - 1, chi2: +chi.toFixed(2), p: chiSquareSurvival(chi, o.pool.length - 1) });
        } else if (o.pool.length >= 3) tests.push({ kind: 'cards-skipped', slot: slot.id, outcome: o.id, reason: `effectif attendu ${exp.toFixed(2)} < 5` });
      }
    }
    totalTests += tests.filter(t => t.kind !== 'cards-skipped').length;
    pending.push({ set: s.id, edition, reliability: def.reliability, structural, problems, packsPerSecond: Math.round(N / (ms / 1000)), tests });
  }
}

// Seuils de Bonferroni sur l'ensemble des tests de l'exécution.
const alpha = 1e-3 / Math.max(1, totalTests);
const zCrit = -normalQuantile(alpha / 2);
let flagged = 0, structuralTotal = 0;
for (const r of pending) {
  const bad = r.tests.filter(t => (t.kind === 'outcome' && Math.abs(t.z) > zCrit) || (t.kind === 'cards' && t.p < alpha));
  flagged += bad.length; structuralTotal += r.structural + r.problems.length;
  results.push({ set: r.set, edition: r.edition, reliability: r.reliability, structuralErrors: r.structural, definitionProblems: r.problems, packsPerSecond: r.packsPerSecond, tests: r.tests.length, flagged: bad, maxAbsZ: +Math.max(0, ...r.tests.filter(t => t.kind === 'outcome').map(t => Math.abs(t.z))).toFixed(3) });
}
const summary = {
  engine: ENGINE_VERSION, seed: args.seed, packsPerEdition: N, definitions: results.length, totalPacks: N * results.length, totalTests,
  alphaFamilyWise: 1e-3, alphaPerTest: alpha, zCritical: +zCrit.toFixed(3), flaggedTests: flagged, structuralErrors: structuralTotal,
  verdict: structuralTotal === 0 && flagged === 0 ? 'pass' : 'fail',
  durationSeconds: Math.round((Date.now() - started) / 1000),
};
writeJsonIfChanged(args.out, { summary, results: results.map(({ packsPerSecond, ...r }) => r), performance: results.map(r => ({ set: r.set, edition: r.edition, packsPerSecond: r.packsPerSecond })) }, { indent: 1 });
log('info', 'validation du moteur', summary);
process.exitCode = summary.verdict === 'pass' ? 0 : 1;
