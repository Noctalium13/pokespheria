#!/usr/bin/env node
// Assemble le paquet de synchronisation Dev Center : arbre du chantier + backlog alimenté automatiquement
// par les manques détectés (reports/next-actions.json) + résultats de validation + commits de la branche.
// N'envoie rien : Dev Center est protégé par Cloudflare Access et son protocole (docs/github-sync.md du dépôt
// privé dev-center) doit être appliqué par un agent autorisé. Produit aussi docs/tcg-game/CHANTIER.md.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { readJson, writeJsonIfChanged } from './lib/util.mjs';

const chantier = readJson('data/tcg-game/devcenter/chantier.json');
const next = readJson('data/tcg-game/reports/next-actions.json', { actions: [] });
const validation = readJson('data/tcg-game/reports/engine-validation.json', null)?.summary || null;
const coverage = readJson('data/tcg-game/reports/coverage.json', null);
let commits = [];
try { commits = execFileSync('git', ['log', '--format=%H %s', 'origin/main..HEAD']).toString().trim().split('\n').filter(Boolean); } catch {}

const backlog = next.actions.map(a => ({ ...a, parent: a.id.includes('-DATA-OBS-') ? 'PS-TCGV-P5.3' : a.id.includes('-DATA-VAR-') ? 'PS-TCGV-P4.3' : 'PS-TCGV-P3.3', status: 'à-faire', origin: 'rapport de couverture automatique' }));
const bundle = { ...chantier, backlog, results: { engineValidation: validation, coverage: coverage?.totals || null }, commits };
writeJsonIfChanged('data/tcg-game/devcenter/sync-bundle.json', bundle, { indent: 1 });

const line = s => `| ${s.id} | ${s.title} | ${s.status} | ${[s.evidence, s.blocker && `Blocage : ${s.blocker}`, s.humanAction && `Action humaine : ${s.humanAction}`, s.reason, s.note].filter(Boolean).join(' — ')} |`;
const md = `# Chantier ${chantier.id} — ${chantier.title}

${chantier.objective}

- Branche : \`${chantier.branch}\` (base ${chantier.base})
- **Synchronisation Dev Center : ${chantier.syncStatus}**
- ${chantier.syncStatus.startsWith('NON') ? 'Paquet à importer' : 'Paquet de synchronisation (archive)'} : \`data/tcg-game/devcenter/sync-bundle.json\` (régénéré par \`node scripts/tcg-game/devcenter-export.mjs\`)

## Arbre des phases

| ID | Étape | Statut | Preuve / blocage / suite |
|---|---|---|---|
${chantier.phases.flatMap(p => [`| **${p.id}** | **${p.title}** | **${p.status}** | |`, ...p.steps.map(line)]).join('\n')}

## Dépendances avec la refonte et risques de conflit

${chantier.dependencies.map(d => `- ${d.id} — \`${d.file}\` : ${d.note}`).join('\n')}

${chantier.conflictRisks.map(r => `- \`${r.file}\` — risque ${r.risk} : ${r.note}`).join('\n')}

## Résultats

${validation ? `- Validation du moteur : ${validation.totalPacks.toLocaleString('fr-FR')} boosters, ${validation.totalTests} tests, ${validation.flaggedTests} écart(s), ${validation.structuralErrors} erreur(s), verdict **${validation.verdict}**.` : '- Validation du moteur : non exécutée.'}
${coverage ? `- Couverture : ${coverage.totals.boosterSets} extensions jouables, ${coverage.totals.cards} cartes internationales, taux individuels ${JSON.stringify(coverage.totals.rates)}.` : ''}

${chantier.deliveries?.length ? `## Livraisons (fusionnées dans main avec l’accord de l’utilisateur)

${chantier.deliveries.map(d => `- PR #${d.pr} (${d.date}) — ${d.title}`).join('\n')}

` : ''}## Actions nécessitant une intervention humaine

${chantier.humanTasks.map(t => `- ${t}`).join('\n')}

## Backlog généré depuis les manques (${backlog.length})

${backlog.map(a => `- ${a.id} (${a.priority}) — ${a.title} : ${a.reason}`).join('\n')}

## Idées reportées

${chantier.deferredIdeas.map(i => `- ${i.id} — ${i.title} : ${i.status}, ${i.reason}`).join('\n')}

## Commits de la branche

${commits.length ? commits.map(c => `- ${c}`).join('\n') : chantier.branchCommits?.length ? `Branche \`${chantier.branch}\`, livrée par la PR #44 :\n\n${chantier.branchCommits.map(c => `- ${c}`).join('\n')}` : '- (aucun au moment de la génération)'}
`;
writeFileSync('docs/tcg-game/CHANTIER.md', md);
console.log(`paquet Dev Center : ${chantier.phases.length} phases, ${backlog.length} actions de backlog, ${commits.length} commits`);
