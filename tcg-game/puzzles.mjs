import {albumIndex} from './album.mjs';
import {applyOpening, saveGame} from './engine/collection-store.mjs';

// Distribution windows, keyed by the expansion available at the time.
// Never infer a promo's release from its series launch or card number alone.
const windows = {
  'P-A': {
    A1:[1,2,3,4,5,6,7,9,10,11,12,23,24], A1a:[8,25,26,32,33],
    A2:[34,40,41], A2a:[42,48,49], A2b:[50,51,52,58,59],
    A3:[65,66,67,68], A3a:[74,82,83], A3b:[84,90,91,92],
    A4:[93,99,100], A4a:[101,107,108], A4b:[109,110,116,117]
  },
  'P-B': {
    B1:[1,7,8,9,10,11], B1a:[12,18,19], B2:[25,31,32], B2a:[33,39,40],
    B2b:[41,47,48], B3:[49,55,61,62], B3a:[63,69,70], B3b:[71,77,78],
    B4:[79,85,86], B4a:[87,93,94], B4b:[95,101,102,103]
  },
  'P-C': {C1:[1,10,11,12,13]},
  basep: {
    base2:[1], base3:[2,3,4,5,7,8], base4:[6,9,10,12,13,14,15],
    base5:[11,16,17,18,21,22,23], gym1:[19,20], gym2:[27,29],
    neo1:[24,30,31,32,34,35,36], neo2:[25,26,28,33,37,38,39],
    neo3:[40,41,42,43], neo4:[44,45,46], lc:[47,48,49], ecard1:[50,51,52], ecard2:[53]
  },
  miscp:{base5:[1]}
};
export const promoSets = {jcc:['basep','miscp'],pocket:['P-A','P-B','P-C']};
const targets = new Map();
for(const [setId,groups] of Object.entries(windows)) {
  for(const [required,numbers] of Object.entries(groups)) for(const n of numbers) {
    const id=setId+'-'+String(n).padStart(setId==='basep'?1:3,'0');
    targets.set(id,{id,setId,required,game:setId.startsWith('P-')?'pocket':'jcc'});
  }
}
export const puzzleFor=(game,id)=>targets.get(id)?.game===game?targets.get(id):null;
export const grids={50:[5,10],100:[10,10],200:[10,20],350:[14,25],500:[20,25],750:[25,30],1000:[25,40]};
const levels={Common:50,C:50,Uncommon:100,U:100,Rare:200,R:200,RR:350,SR:350,S:350,AR:500,SSR:750,SAR:750,UR:1000,IM:1000,Promo:200};
export function describe(card) {
  const target=targets.get(card.id);
  if(!target)return null;
  return {...target,title:card.name.fr||card.name.en||card.id,
    variant:card.finish||card.variants?.[0]?.type||'normal',size:levels[card.rarity]||200};
}
export function completion(def,collection) {
  const required=albumIndex(def).all;
  const owned=new Set(Object.keys(collection).filter(k=>collection[k].qty>0).map(k=>k.split('|')[0]));
  const count=[...required.keys()].filter(id=>owned.has(id)).length;
  return {count,total:required.size,ready:required.size>0 && count===required.size};
}
export function history(save,m) {
  const wins=save.openings.filter(o=>o.mode==='puzzle'&&o.seed===m.id);
  const best=wins.reduce((v,o)=>Math.min(v,o.durationMs??Infinity),Infinity);
  return {round:wins.length+1,best};
}
export function finish(save,m,state) {
  if(saveGame(save)!==m.game || state.round!==history(save,m).round ||
     state.placed.length!==m.size || new Set(state.placed).size!==m.size ||
     !state.placed.every(i=>Number.isInteger(i)&&i>=0&&i<m.size)) return false;
  const opId=['puzzle',m.game,m.id,state.round].join(':');
  const result=applyOpening(save,{opId,openedAt:new Date().toISOString(),durationMs:state.ms,
    setId:m.setId,edition:'promo',mode:'puzzle',basis:'puzzle',engine:'puzzle/1',
    dataVersion:'1',seed:m.id,cards:[{key:m.id+'|'+m.variant,slot:'promo',outcome:'puzzle'}]});
  return result.applied;
}
