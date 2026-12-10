// A card with no picture in the chosen language shows the English picture of the same card, marked as such; Pocket keeps
// requiring a French picture (index.html checks imageLanguage).
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
function load(){
 const fetch=async u=>{const f=path.join(process.cwd(),String(u).replace(/^\.?\//,'').split('?')[0]);if(!fs.existsSync(f))return {ok:false,status:404,json:async()=>{throw Error('404 '+u)}};const t=fs.readFileSync(f,'utf8');return {ok:true,status:200,json:async()=>JSON.parse(t)}};
 const context=vm.createContext({fetch,URL,setTimeout,clearTimeout,localStorage:{getItem:()=>null}});
 vm.runInContext(fs.readFileSync('tcg-catalog.js','utf8'),context);return context.LivingDexTCGCatalog;
}
test('French cards without a French picture show the English one, marked; French pictures stay first',async()=>{
 const C=load();let fallback=0,french=0,none=0,sample=null;
 for(const s of await C.sets('physical','fr',false)){
  let fr,en;try{fr=await C.cards(s.id,'fr','physical')}catch{continue}
  for(const c of fr.cards){
   if(!c.image){none++;assert.equal(c.imageFallback,false);continue}
   if(c.imageFallback){fallback++;assert.equal(c.imageLanguage,'en');if(!sample)sample=[s.id,c]}
   else{french++;assert.equal(c.imageLanguage,'fr')}
  }
 }
 assert.ok(fallback>1500,'English pictures fill the gaps: '+fallback);assert.ok(french>15000,'French pictures kept: '+french);
 const en=await C.cards(sample[0],'en','physical');
 assert.equal(sample[1].image,en.cards.find(c=>c.id===sample[1].id).image,'same card, English picture');
 for(const s of (await C.sets('physical','en',false)).slice(0,40)){let d;try{d=await C.cards(s.id,'en','physical')}catch{continue}for(const c of d.cards)assert.notEqual(c.imageFallback,true,'English cards never fall back')}
});
test('the page says when a picture is English or the normal-size promo picture of a Jumbo card',()=>{
 const b=fs.readFileSync('tcg-browser.js','utf8');
 assert.match(b,/if\(c\.imageFallback\|\|c\.imageBaseCard\)\{const note=make\('small',c\.imageBaseCard\?\(c\.imageFallback\?'Format normal, en anglais':'Image au format normal'\):'Image en anglais'\)/);
 assert.match(b,/if\(c\.imageBaseCard\)detail\.append\(make\('p','Image de la carte promo au format normal/);
 assert.match(b,/if\(c\.imageFallback\)detail\.append\(make\('p','Image en anglais : aucune illustration disponible dans cette langue\.'\)\)/);
 assert.match(fs.readFileSync('index.html','utf8'),/match\?\.image&&match\.imageLanguage==='fr'/,'Pocket still requires a French picture');
});
// Cards with no picture anywhere else: data/tcg-private-image-overlay.json (Limitless pictures copied to Oracle, pokemontcg.io Unown).
test('the private overlay gives a picture to cards that had none, in the card language first, and wins over a TCGdex 404',async()=>{
 const C=load(),find=async(set,lang,id)=>(await C.cards(set,lang,'physical')).cards.find(c=>c.id===id);
 const mepFr=await find('mep','fr','mep-001');
 assert.deepEqual([mepFr.image,mepFr.imageLanguage,mepFr.imageFallback],['https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_001_R_FR_LG.png','fr',undefined]);
 const mepEn=await find('mep','en','mep-001');assert.equal(mepEn.image,'https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_001_R_EN_LG.png');
 const unownFr=await find('exu','fr','exu-!');
 assert.deepEqual([unownFr.image,unownFr.imageLanguage,unownFr.imageFallback],['https://images.pokemontcg.io/ex10/!_hires.png','en',true],'English picture, marked');
 const mew=await find('30th','fr','30th-B');assert.equal(mew.image,'https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/30C/30C_B_R_FR_LG.png','TCGdex has no file for it (404)');
 const overlay=JSON.parse(fs.readFileSync('data/tcg-private-image-overlay.json','utf8'));
 for(const [set,cards] of Object.entries(overlay.sets))for(const [id,byLang] of Object.entries(cards))for(const [lang,url] of Object.entries(byLang)){
  assert.ok(['fr','en'].includes(lang),set+' '+id);
  assert.match(url,/^https:\/\/(limitlesstcg\.nyc3\.cdn\.digitaloceanspaces\.com\/tpci\/[A-Z0-9]+\/[A-Za-z0-9_]+_(EN|FR)_LG\.png|images\.pokemontcg\.io\/ex10\/[A-Za-z!]+_hires\.png)$/,url);
  if(url.includes('limitless'))assert.equal(url.includes('_'+lang.toUpperCase()+'_LG'),true,'picture language = card language: '+url);
 }
});
test('a Jumbo card with no picture of its own shows its promo card picture, marked, in the card language when possible',async()=>{
 const C=load(),jumbo=(await C.cards('jumbo','fr','physical')).cards;
 const shown=jumbo.filter(c=>c.imageBaseCard);
 assert.ok(shown.length>=150,'nearly every French Jumbo card now has a picture: '+shown.length);
 for(const c of shown){
  const base=[...(await C.cards(c.baseSet,'fr','physical',true)).cards].find(x=>x.id===c.baseId)||(await C.cards(c.baseSet,'fr','physical',true)).candidates.find(x=>x.id===c.baseId);
  assert.equal(c.image,base.image,c.id);assert.equal(c.imageLanguage,base.imageLanguage,c.id);assert.equal(c.imageFallback,!!base.imageFallback,c.id);
 }
 const darkrai=jumbo.find(c=>c.id==='jumbo-fr-dpp-DP24');assert.equal(darkrai.imageBaseCard,true);
 for(const c of jumbo.filter(c=>!c.imageBaseCard))assert.equal(c.image,null,c.id+': no promo picture either, placeholder');
});
