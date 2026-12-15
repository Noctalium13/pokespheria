#!/usr/bin/env node
// Récupère le registre ouvert de Poké Life (CC BY 4.0) : taux par rareté, jeux d'ouvertures, preuves.
// Données brutes conservées telles quelles sous data/tcg-game/raw/poke-life/<date>/, avec SHA-256.
// Idempotent : un fichier déjà présent avec la même empreinte n'est pas retéléchargé
// (requête conditionnelle If-None-Match/If-Modified-Since), délai entre requêtes, nouvelles tentatives bornées.
// robots.txt du site (consulté le 2026-12-15) : Allow /, Disallow /api/ — ces fichiers sont hors /api/.
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { sha256, writeJsonIfChanged, readJson, parseArgs, log } from './lib/util.mjs';

const args = parseArgs(process.argv.slice(2), { out: 'data/tcg-game/raw/poke-life', delay: '1500' });
const BASE = 'https://www.poke-life.com';
const FILES = ['/data/pull-rates.csv', '/data/datasets.csv', '/data/evidence.json'];
const UA = 'PokeSpheria-private-collector/1.0 (non-commercial; respects robots.txt)';
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function fetchWithRetry(url, headers, attempts = 4) {
  let last;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': UA, ...headers }, redirect: 'follow', signal: AbortSignal.timeout(30000) });
      if (res.status === 429 || res.status >= 500) throw new Error(`HTTP ${res.status}`);
      return res;
    } catch (e) { last = e; await sleep(2000 * 2 ** i); }
  }
  throw last;
}

const statePath = join(args.out, 'state.json');
const state = readJson(statePath, { files: {} });
const today = new Date().toISOString().slice(0, 10);
let changed = 0;
for (const path of FILES) {
  const prev = state.files[path] || {};
  const headers = {};
  if (prev.etag) headers['if-none-match'] = prev.etag;
  if (prev.lastModified) headers['if-modified-since'] = prev.lastModified;
  const res = await fetchWithRetry(BASE + path, headers);
  if (res.status === 304) { log('info', 'inchangé (304)', { path }); await sleep(+args.delay); continue; }
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const hash = sha256(buf);
  if (hash === prev.sha256) { log('info', 'contenu identique', { path }); await sleep(+args.delay); continue; }
  const dir = join(args.out, today);
  mkdirSync(dir, { recursive: true });
  const name = path.split('/').pop();
  const file = join(dir, name);
  if (!existsSync(file) || sha256(readFileSync(file)) !== hash) writeFileSync(file, buf);
  state.files[path] = { sha256: hash, bytes: buf.length, etag: res.headers.get('etag'), lastModified: res.headers.get('last-modified'), retrieved: today, stored: `${today}/${name}`, url: BASE + path };
  changed++;
  log('info', 'téléchargé', { path, bytes: buf.length, sha256: hash });
  await sleep(+args.delay);
}
state.source = { name: 'Poké Life — Pokémon TCG pull-rate evidence registry', url: `${BASE}/data/`, license: 'CC BY 4.0', attribution: 'Poké Life (poke-life.com), CC BY 4.0' };
writeJsonIfChanged(statePath, state, { indent: 1 });
log('info', `terminé : ${changed} fichier(s) nouveaux`);
