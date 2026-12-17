// Sauvegarde en ligne de la collection virtuelle (demande de l'utilisateur du 17/12/2026), avec le compte PokéSpheria :
// même service (Supabase) et même session que le reste de l'application, ouverte dans PokéSpheria › Paramètres ›
// Sauvegarde en ligne. Aucune connexion propre au jeu, aucun secret : l'adresse et la clé publiable sont celles de
// index.html. Table public.tcg_game_saves (supabase/tcg-game/0002_tcg_game_saves.sql), une ligne par utilisateur et
// par jeu, protégée par RLS ; la révision empêche d'écraser une version plus récente (même règle que tcg-sync.js).
import { emptySave, saveGame, syncMerge, syncSignature, STORE_SCHEMA } from './engine/collection-store.mjs';

const CLOUD_URL = 'https://vsnyiqbragjqyusrgqwo.supabase.co';
const CLOUD_KEY = 'sb_publishable_9nfB-t4auKk0zTnhWh2Dyg_XXh6lWbZ';
const SESSION_KEY = 'sb-vsnyiqbragjqyusrgqwo-auth-token'; // clé où la bibliothèque garde la session de PokéSpheria
const SDK = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
const OWNER_KEY = 'pokespheria.tcgGame.cloudOwner.v1';
/** Champ du compte (métadonnées) qui garde l'adresse du serveur d'images : jamais dans le dépôt. */
export const IMAGE_SERVER_FIELD = 'pokespheria_image_server';

let client = null, loading = null;
/** Une session PokéSpheria existe sur cet appareil (sans charger la bibliothèque). */
export function hasSession() {
  try { return !!localStorage.getItem(SESSION_KEY); } catch { return false; }
}
async function getClient() {
  if (client) return client;
  loading ??= import(SDK).then(sdk => (client = sdk.createClient(CLOUD_URL, CLOUD_KEY))).finally(() => { loading = null; });
  return loading;
}
/** Utilisateur connecté, ou null (aucune session, ou service injoignable). */
export async function currentUser() {
  if (!hasSession()) return null;
  const c = await getClient();
  const { data, error } = await c.auth.getSession();
  if (error) throw error;
  return data.session?.user || null;
}

// Ce qui part en ligne : l'historique et ce qui ne se recalcule pas ; la collection se reconstruit à l'arrivée.
const forCloud = save => { const { inProgress, ...rest } = save; return { ...rest, collection: {}, appliedOps: {}, pending: [] }; };
function fromCloud(data, game) {
  if (!data || typeof data !== 'object' || Array.isArray(data) || data.schema !== STORE_SCHEMA || saveGame(data) !== game) throw new Error('Sauvegarde en ligne illisible : rien n’a été modifié');
  const base = emptySave(game);
  return { ...base, ...data, collection: {}, appliedOps: {}, pending: [], openings: Array.isArray(data.openings) ? data.openings : [], binders: Array.isArray(data.binders) ? data.binders : [], favorites: data.favorites || {}, achievements: data.achievements || {}, settings: { ...base.settings, ...data.settings } };
}
const missingTable = e => e?.code === '42P01' || e?.code === 'PGRST205' || /tcg_game_saves/.test(e?.message || '') && /exist|schema cache/i.test(e?.message || '');

/**
 * Synchronise un jeu : lit la copie en ligne, fusionne sans perte (syncMerge), envoie si quelque chose manque en ligne.
 * Renvoie {save, status} ; status : 'ok', 'signed-out', 'other-account' ou 'not-ready' (table pas encore créée).
 * `local()` donne la sauvegarde locale actuelle (relue après chaque attente : une ouverture faite entre-temps est gardée).
 */
export async function syncGame(game, local) {
  const user = await currentUser();
  if (!user) return { status: 'signed-out' };
  let owners = {};
  try { owners = JSON.parse(localStorage.getItem(OWNER_KEY) || '{}'); } catch {}
  if (owners[game] && owners[game] !== user.id) return { status: 'other-account', email: user.email };
  const table = client.from('tcg_game_saves');
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data: row, error } = await table.select('save,revision').eq('user_id', user.id).eq('game', game).maybeSingle();
    if (error) { if (missingTable(error)) return { status: 'not-ready', email: user.email }; throw error; }
    const cloud = row ? fromCloud(row.save, game) : null;
    const merged = cloud ? syncMerge(local(), cloud) : local();
    if (cloud && syncSignature(merged) === syncSignature(cloud)) return done(game, user, owners, merged);
    const revision = crypto.randomUUID();
    const query = row
      ? table.update({ save: forCloud(merged), revision, updated_at: new Date().toISOString() }).eq('user_id', user.id).eq('game', game).eq('revision', row.revision)
      : table.insert({ user_id: user.id, game, save: forCloud(merged), revision });
    const { data: out, error: e2 } = await query.select('revision').maybeSingle();
    if (e2 && e2.code !== '23505') { if (missingTable(e2)) return { status: 'not-ready', email: user.email }; throw e2; }
    if (out) return done(game, user, owners, merged);
    // Un autre appareil a écrit entre la lecture et l'envoi : on relit et on refusionne.
  }
  throw new Error('Sauvegarde en ligne modifiée en même temps sur un autre appareil : réessayez');
}
function done(game, user, owners, merged) {
  try { localStorage.setItem(OWNER_KEY, JSON.stringify({ ...owners, [game]: user.id })); } catch {}
  return { status: 'ok', save: { ...merged, pending: [] }, email: user.email };
}

/** Adresse du serveur d'images gardée dans le compte, ou ''. */
export const accountImageServer = user => String(user?.user_metadata?.[IMAGE_SERVER_FIELD] || '');
/** Garde l'adresse du serveur d'images dans le compte (vide : la retire), pour la retrouver sur chaque appareil. */
export async function rememberImageServer(base) {
  const user = await currentUser();
  if (!user || accountImageServer(user) === (base || '')) return false;
  const { error } = await client.auth.updateUser({ data: { [IMAGE_SERVER_FIELD]: base || '' } });
  if (error) throw error;
  return true;
}
