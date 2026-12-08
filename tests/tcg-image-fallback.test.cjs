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
test('the page says when a picture is English',()=>{
 const b=fs.readFileSync('tcg-browser.js','utf8');
 assert.match(b,/if\(c\.imageFallback\)\{const note=make\('small','Image en anglais'\)/);
 assert.match(b,/if\(c\.imageFallback\)detail\.append\(make\('p','Image en anglais : aucune illustration disponible dans cette langue\.'\)\)/);
 assert.match(fs.readFileSync('index.html','utf8'),/match\?\.image&&match\.imageLanguage==='fr'/,'Pocket still requires a French picture');
});
