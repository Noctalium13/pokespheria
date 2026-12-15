// Utilitaires communs aux scripts du jeu de collection (sans dépendance externe).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync, appendFileSync } from 'node:fs';
import { dirname } from 'node:path';

/** JSON stable (clés triées) pour des sorties reproductibles et comparables. */
export function stableStringify(value, indent = 0) {
  const sort = v => Array.isArray(v) ? v.map(sort) : (v && typeof v === 'object') ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sort(v[k])])) : v;
  return JSON.stringify(sort(value), null, indent) + '\n';
}

export function sha256(buf) { return createHash('sha256').update(buf).digest('hex'); }
export function sha256File(path) { return existsSync(path) ? sha256(readFileSync(path)) : null; }

/** Écriture atomique (fichier temporaire puis renommage) uniquement si le contenu change. */
export function writeJsonIfChanged(path, value, { indent = 0 } = {}) {
  const text = stableStringify(value, indent);
  if (existsSync(path) && readFileSync(path, 'utf8') === text) return false;
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.tmp-${process.pid}`;
  writeFileSync(tmp, text);
  renameSync(tmp, path);
  return true;
}

export function readJson(path, fallback = undefined) {
  if (!existsSync(path)) { if (fallback !== undefined) return fallback; throw new Error(`introuvable : ${path}`); }
  return JSON.parse(readFileSync(path, 'utf8'));
}

export function naturalCompare(a, b) { return a.localeCompare(b, 'en', { numeric: true, sensitivity: 'base' }); }

export function parseArgs(argv, defaults = {}) {
  const out = { ...defaults };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const key = a.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) out[key] = true; else { out[key] = next; i++; }
  }
  return out;
}

let logFile = process.env.TCG_GAME_LOG || null;
export function setLogFile(path) { logFile = path; mkdirSync(dirname(path), { recursive: true }); }
export function log(level, message, extra) {
  const line = JSON.stringify({ t: new Date().toISOString(), level, message, ...(extra || {}) });
  if (level !== 'debug') console.error(line);
  if (logFile) appendFileSync(logFile, line + '\n');
}
