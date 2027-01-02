import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {albumIndex} from '../tcg-game/album.mjs';
import {completion,describe,promoSets,finish,history,grids} from '../tcg-game/puzzles.mjs';
import {emptySave,verifyIntegrity,syncMerge,syncSignature,exportSave,importSave,adoptSynced,resetSave} from '../tcg-game/engine/collection-store.mjs';
const get=path=>JSON.parse(readFileSync('data/tcg-game/'+path+'.json'));
for(const game of ['pocket','jcc']){
  const pocket=game==='pocket',path=pocket?'pocket/':'boosters/';
  const save=emptySave(game);
  let count=0;
  for(const set of promoSets[game]){
    const cards=get((pocket?'pocket/catalog/':'catalog/sets/intl/')+set).cards;
    const packs=pocket?albumIndex(get(path+'sets/'+set)).all:new Map();
    for(const card of cards){
      const m=describe(card);
      assert.equal(!!m,!packs.has(card.id),card.id);
      if(!m)continue;
      count++;
      const def=get(path+'sets/'+m.required),ids=[...albumIndex(def).all.keys()];
      const entries=Object.fromEntries(ids.map(id=>[id+'|foil',{qty:5}]));
      assert(completion(def,entries).ready);
      delete entries[ids.at(-1)+'|foil'];
      assert(!completion(def,entries).ready);
      assert.equal(grids[m.size].reduce((a,b)=>a*b),m.size);
      const run={round:1,placed:[],ms:2200};
      assert(!finish(save,m,run));
      run.placed=Array.from({length:m.size},(_,i)=>i);
      assert(finish(save,m,run));assert(!finish(save,m,run));
      const remote=structuredClone(save);
      assert(finish(save,m,{...run,round:2,ms:1900}));
      assert(finish(remote,m,{...run,round:2}));
      const merged=syncMerge(save,remote);
      assert.equal(merged.collection[m.id+'|'+m.variant].qty,2);
      assert.equal(history(merged,m).best,1900);
    }
  }
  assert.equal(count,pocket?93:54);
  assert(verifyIntegrity(save).ok);assert.equal(save.stats.packs,0);
  const a=emptySave(game),b=emptySave(game);
  a.puzzles={one:{round:1,placed:[1],ms:20,at:1}};
  b.puzzles={one:{round:1,placed:[0],ms:40,at:2}};
  assert.notEqual(syncSignature(a),syncSignature(b));
  const result=adoptSynced(a,b);
  assert(result.again);assert.deepEqual(result.save.puzzles.one.placed,[0,1]);
  assert(!syncMerge(resetSave(a),b).puzzles);
  const restored=await importSave(await exportSave(save),{game});
  assert.deepEqual(restored.collection,save.collection);
  console.log(game,count,'OK');
}
