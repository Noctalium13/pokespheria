import { packVariants } from './engine/booster-engine.mjs';

// Each printing is identified by its existing save key, never by its translated name.
export function albumIndex(def) {
  const all = new Map(), editions = new Map(), owners = new Map();
  function add(map, id, key) {
    if (!map.has(id)) map.set(id, new Set());
    map.get(id).add(key);
  }
  for (const [ed, spec] of Object.entries(def.editions)) {
    const byId = new Map();
    editions.set(ed, byId);
    for (const v of packVariants(spec)) for (const s of v.slots)
      for (const o of s.outcomes) for (const key of o.pool) {
        const id = key.split('|')[0];
        add(all, id, key);
        add(byId, id, key);
        add(owners, key, ed);
      }
  }
  return {all, editions, owners};
}

export function albumRows(cards, index, mode, collection) {
  const byId = index.editions.get(mode) || index.all;
  const rows = [];
  // Some promo cards have no booster pool. Index only the keys actually owned.
  const extras = new Map();
  if (mode === 'all') for (const [key, entry] of Object.entries(collection)) {
    const id = key.split('|')[0];
    if (entry.qty > 0 && !byId.has(id)) {
      if (!extras.has(id)) extras.set(id, []);
      extras.get(id).push(key);
    }
  }
  function add(card, keys) {
    const qty = k => collection[k]?.qty || 0;
    const copies = keys.reduce((n,k) => n + qty(k), 0);
    rows.push({card, keys, copies, duplicate: keys.some(k => qty(k)>1),
      selected: keys.find(k => qty(k)>1) || keys.find(qty) || keys[0] || card.id+'|normal'});
  }
  for (const card of cards) {
    const keys = [...(byId.get(card.id) || extras.get(card.id) || [])];
    if (mode === 'complete') {
      for (const key of keys) add(card, [key]);
    } else if (keys.length || mode === 'all') add(card, keys);
  }
  return rows;
}
