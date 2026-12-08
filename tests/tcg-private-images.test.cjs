// PS-TCG-API-2027: card pictures from images.pokemontcg.io load from the private Oracle copy when the private server is set,
// with the public address as fallback (unreachable server, missing copy, any other error).
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync('tcg-catalog.js','utf8');
const BASE='https://oracle.tail123.ts.net';
function load(server,{reachable=true}={}){
 const probes=[];
 const context=vm.createContext({URL,setTimeout,clearTimeout,localStorage:{getItem:()=>server},fetch:(url,opts)=>{probes.push([url,opts]);return reachable?Promise.resolve({type:'opaque'}):Promise.reject(new TypeError('Failed to fetch'))}});
 vm.runInContext(code,context);
 return {catalog:context.LivingDexTCGCatalog,probes};
}
const img=()=>({src:'',onerror:null,referrerPolicy:''});
test('every runtime pokemontcg.io URL maps to the Oracle copy path, other hosts never do',()=>{
 const {catalog}=load(BASE);
 const urls=new Set();
 for(const f of ['data/tcg-enrichment-consolidated.json','data/tcg-supplemental-consolidated.json'])for(const m of fs.readFileSync(f,'utf8').matchAll(/https:\/\/images\.pokemontcg\.io\/[^"]+/g))urls.add(m[0]);
 assert.ok(urls.size>800,'runtime data still references the public CDN');
 for(const u of urls)assert.equal(catalog.privateCopy(u),BASE+'/images/tcg/pokemontcg-cdn'+new URL(u).pathname,u);
 assert.equal(catalog.privateCopy('https://images.pokemontcg.io/ex10/!.png'),BASE+'/images/tcg/pokemontcg-cdn/ex10/!.png');
 for(const u of ['https://assets.tcgdex.net/en/base/base1/1/low.webp','http://images.pokemontcg.io/base4/102.png','https://images.pokemontcg.io/../etc/passwd','https://images.pokemontcg.io/base4/../../x.png','https://images.pokemontcg.io/base4/102.png?size=big'])
  assert.equal(catalog.privateCopy(u),null,u);
});
test('no private server, or an invalid address: the public URL is used and nothing is probed',async()=>{
 for(const server of ['','http://oracle.tail123.ts.net','https://evil.example','https://oracle.tail123.ts.net/path']){
  const {catalog,probes}=load(server);const i=img();
  await catalog.setCardImage(i,'https://images.pokemontcg.io/base4/102.png');
  assert.equal(i.src,'https://images.pokemontcg.io/base4/102.png');assert.equal(probes.length,0);
 }
});
test('reachable server: the Oracle copy is used, one probe per page, and an error falls back to the public URL then to the placeholder',async()=>{
 const {catalog,probes}=load(BASE);
 const a=img(),placeholder=()=>{a.placeholder=true};a.onerror=placeholder;
 await catalog.setCardImage(a,'https://images.pokemontcg.io/mcd14/9_hires.png');
 assert.equal(a.src,BASE+'/images/tcg/pokemontcg-cdn/mcd14/9_hires.png');assert.equal(a.referrerPolicy,'no-referrer');
 a.onerror();assert.equal(a.src,'https://images.pokemontcg.io/mcd14/9_hires.png','missing copy: public address');
 a.onerror();assert.equal(a.placeholder,true,'public address missing too: the card placeholder');
 const b=img();await catalog.setCardImage(b,'https://images.pokemontcg.io/base4/102.png');
 assert.equal(probes.length,1);assert.equal(probes[0][1].mode,'no-cors');
 const c=img();await catalog.setCardImage(c,'https://assets.tcgdex.net/fr/base/base1/1/low.webp');
 assert.equal(c.src,'https://assets.tcgdex.net/fr/base/base1/1/low.webp','other sources are untouched');
});
test('unreachable server (off Tailscale): every card goes straight to the public address',async()=>{
 const {catalog}=load(BASE,{reachable:false});
 for(const u of ['https://images.pokemontcg.io/base4/102.png','https://images.pokemontcg.io/sm35/1_hires.png']){const i=img();await catalog.setCardImage(i,u);assert.equal(i.src,u)}
});
test('the private image server setting is reachable everywhere: mobile region view and the card screens',()=>{
 const {catalog}=load(BASE);assert.equal(catalog.privateServer(),BASE);
 assert.equal(load('https://evil.example').catalog.privateServer(),'');
 const html=fs.readFileSync('index.html','utf8');
 assert.match(html,/class="regional-server-btn" onclick="configureRegionalServer\(\)"/);
 const narrow=html.match(/@media\(max-width:999px\)\{([^}]*\}){3}/);assert.ok(narrow,'narrow-screen rule present');
 assert.match(narrow[0],/#explorerMapActions\{display:block/);assert.match(narrow[0],/button:not\(\.regional-server-btn\)\{display:none\}/);
 const browser=fs.readFileSync('tcg-browser.js','utf8');
 assert.match(browser,/tcg-image-server/);assert.match(browser,/globalThis\.configureRegionalServer\(\{reload:false\}\)/,'the card screens have no URL route: saving must not reload back to the home page');assert.match(browser,/addEventListener\('pokespheria:regional-server'/);
 assert.match(html,/options&&options\.reload===false\)\{window\.dispatchEvent\(new CustomEvent\('pokespheria:regional-server'/);assert.match(browser,/LivingDexTCGCatalog\.privateServer\(\)/);
});
