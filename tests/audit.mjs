import {chromium} from 'playwright';
import fs from 'node:fs';
const start=Number(process.env.START),end=Math.min(start+124,1025);
const browser=await chromium.launch();
const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
const rows=[];let id=0,form='',checked=0,processed=0;
const add=(severity,category,detail)=>rows.push({id,form,severity,category,detail:String(detail)});
page.on('pageerror',e=>add('error','javascript',e.message));
// The Dex lives behind the PokéSpheria landing page since 2026-11-30 (e7d4ce1): open its route directly.
await page.goto('http://127.0.0.1:8765/#dex');
await page.waitForSelector('#list .entry');
async function check(){
 checked++;
 await page.evaluate(()=>setSheetTab('info'));
 try{await page.waitForFunction(()=>!document.querySelector('#generalInfo').textContent.startsWith('Chargement'),null,{timeout:25000})}catch{add('error','information','Délai dépassé')}
 if(!await page.locator('#generalInfo .generalCard').count())add('error','information',await page.locator('#generalInfo').innerText());
 await page.evaluate(()=>setSheetTab('obtain'));
 try{await page.waitForFunction(()=>!document.querySelector('#encResults').textContent.startsWith('Recherche'),null,{timeout:25000})}catch{add('error','obtention','Délai dépassé')}
 const enc=await page.locator('#encResults').textContent();
 const covers=await page.locator('#encGame img').evaluateAll(async imgs=>Promise.all(imgs.map(async img=>{try{await Promise.race([img.decode(),new Promise((_,reject)=>setTimeout(()=>reject(Error()),10000))]);return {loaded:img.naturalWidth>0,lang:img.dataset.coverLanguage||'unknown',game:img.closest('button')?.textContent}}catch{return {loaded:false,game:img.closest('button')?.textContent}}})));
 for(const c of covers)if(!c.loaded)add('warning','jaquette',c.game+' : image non chargée');else if(c.lang!=='fr')add('review','jaquette',c.game+' : langue non certifiée');
 if(/Impossible de charger/.test(enc))add('error','obtention',enc);
 else if(/Aucune méthode vérifiée|Aucune rencontre/.test(enc))add('review','obtention',enc.slice(0,400));
 await page.evaluate(()=>setSheetTab('shiny'));
 if(!await page.locator('#shinyGuide h3').count())add('error','shiny','Guide absent');
 const ok=await page.locator('#editArt').evaluate(async img=>{try{await Promise.race([img.decode(),new Promise((_,r)=>setTimeout(()=>r(Error()),8000))]);return img.naturalWidth>0}catch{return false}});
 if(!ok)add('warning','illustration','Image non chargée');
}
function save(){fs.writeFileSync('audit-'+start+'.json',JSON.stringify({start,end,processed,checked,rows},null,2))}
for(id=start;id<=end;id++){
 form='principale';
 try{
 const s=await page.evaluate(async n=>{try{return await guideFetch('https://pokeapi.co/api/v2/pokemon-species/'+n)}catch{return null}},id);
 if(!s){add('error','source','Espèce inaccessible');continue}
 if(!s.names.some(x=>x.language.name==='fr'))add('warning','nom','Nom français absent');
 const missing=await page.evaluate(s=>{
 const known=new Set(s.flavor_text_entries.map(e=>e.version?.name).filter(Boolean));
 return versionGroups.flat().filter(v=>versionGroups.findIndex(g=>g.includes(v))+1>=genOf(s.id)&&!s.flavor_text_entries.some(e=>e.language.name==='fr'&&e.version.name===v&&e.flavor_text.trim())).map(v=>({v,expected:known.has(v)}));
 },s);
 const historical=await page.evaluate(async ({s,missing})=>{const name=s.names.find(x=>x.language.name==='fr')?.name;if(!name)return [];return Promise.all(missing.map(async ({v,expected})=>{const g=versionGroups.findIndex(x=>x.includes(v))+1;try{return {v,expected,found:!!await historicalDescription(name+'/Génération '+g,v)}}catch{return {v,expected,found:false,unreachable:true}}}))},{s,missing});
 for(const h of historical)if(!h.found){
 if(h.unreachable)add('warning','description-source',h.v+' : source historique inaccessible');
 else if(h.expected)add('review','description',h.v+' : entrée attestée mais texte français non confirmé');
 else add('info','description-perimetre',h.v+' : existence de l’entrée non attestée');
 }
 await page.evaluate(async n=>{edit(n);await loadForms(n)},id);
 await check();
 const forms=await page.evaluate(()=>formList.map(f=>({id:f.id,label:f.label})));
 for(const v of s.varieties.filter(v=>!v.is_default)){const fid=Number(v.pokemon.url.split('/').filter(Boolean).pop());if(!forms.some(f=>f.id===fid))add('review','forme','Variante source non exposée : '+v.pokemon.name)}
 for(const f of forms.filter(f=>f.id!==0)){
 form=f.label+' ('+f.id+')';
 try{await page.evaluate(fid=>{activeForm=fid;showFormFields();refreshTransformTabs();loadGeneral(current);loadEncounters(current)},f.id);await check()}catch(e){add('error','forme',e.message)}
 }
 }catch(e){add('error','fiche',e.message)}finally{processed++;save()}
 if(id%10===0)console.log('Progression',id,'/',end,'anomalies',rows.length);
}
await browser.close();
save();
if(rows.some(r=>r.severity==='error'))process.exitCode=1;
