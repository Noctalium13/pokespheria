// Lecture sans dépendance des fichiers TypeScript de TCGdex/cards-database (licence MIT).
// Chaque fichier est transformé (suppression des types par Node), puis évalué dans un bac à sable
// où les imports relatifs deviennent des références {__ref: chemin} : aucune exécution de code tiers
// hors du contexte isolé, aucun accès réseau ou disque depuis le bac à sable.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';

const IMPORT_DEFAULT = /^\s*import\s+(\w+)\s+from\s+(['"])((?:\\.|(?!\2).)*)\2;?\s*$/gm;
const IMPORT_NAMED = /^\s*import\s*(type\s*)?\{[^}]*\}\s*from\s+(['"])(?:\\.|(?!\2).)*\2;?\s*$/gm;
const EXPORT_DEFAULT = /^\s*export\s+default\s+/m;

export function evaluateTsModule(file) {
  const src = readFileSync(file, 'utf8');
  let js;
  try {
    js = stripTypeScriptTypes(src, { mode: 'strip' });
  } catch (error) {
    throw new Error(`TS non supporté (${file}) : ${error.message}`);
  }
  const refs = {};
  js = js.replace(IMPORT_NAMED, '').replace(IMPORT_DEFAULT, (_m, name, _q, rawSpec) => {
    const spec = rawSpec.replace(/\\(.)/g, '$1');
    refs[name] = spec.startsWith('.') ? resolve(dirname(file), spec) : spec;
    return '';
  }).replace(EXPORT_DEFAULT, '__exports.default = ');
  const sandbox = { __exports: {} };
  for (const [name, path] of Object.entries(refs)) sandbox[name] = { __ref: path };
  try { vm.runInNewContext(js, sandbox, { filename: file, timeout: 1000 }); } catch (error) { throw new Error(`${file}: ${error.message}`); }
  return sandbox.__exports.default;
}

/** Normalise les variantes TCGdex (objet booléen historique ou liste détaillée). */
export function normalizeVariants(raw) {
  if (!raw) return null;
  if (Array.isArray(raw)) {
    return raw.map(v => {
      const out = { type: v.type };
      if (v.subtype) out.subtype = v.subtype;
      if (v.stamp?.length) out.stamps = [...v.stamp].sort();
      if (v.foil) out.foil = v.foil;
      if (v.size && v.size !== 'standard') out.size = v.size;
      return out;
    });
  }
  const out = [];
  if (raw.normal) out.push({ type: 'normal' });
  if (raw.holo) out.push({ type: 'holo' });
  if (raw.reverse) out.push({ type: 'reverse' });
  if (raw.firstEdition) {
    const base = raw.holo ? 'holo' : 'normal';
    out.push({ type: base, stamps: ['1st-edition'] });
  }
  if (raw.preRelease) out.push({ type: raw.holo ? 'holo' : 'normal', stamps: ['pre-release'] });
  if (raw.wPromo) out.push({ type: raw.holo ? 'holo' : 'normal', stamps: ['w-promo'] });
  if (raw.jumbo) out.push({ type: raw.holo ? 'holo' : 'normal', size: 'jumbo' });
  return out;
}

// Clé lisible et sans « | » (réservé au séparateur carte|variante) : type~sous-type+tampons@finition#format.
export function variantKey(v) {
  return v.type + (v.subtype ? `~${v.subtype}` : '') + ((v.stamps || []).length ? `+${v.stamps.join('+')}` : '') + (v.foil ? `@${v.foil}` : '') + (v.size ? `#${v.size}` : '');
}
