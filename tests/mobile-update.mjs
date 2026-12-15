import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {chromium} from 'playwright';

const root=resolve('.');
let previous=true;
const types={html:'text/html',js:'application/javascript',webmanifest:'application/manifest+json',png:'image/png',svg:'image/svg+xml',webp:'image/webp',json:'application/json'};
const legacyWorker=`self.addEventListener('install',e=>e.waitUntil(caches.open('living-dex-shell-v114').then(c=>c.addAll(['./index.html','./tcg-browser.js'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.mode!=='navigate')e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))})`;
const legacy={
 'index.html':"<script src='tcg-browser.js'></script><script>navigator.serviceWorker.register('./sw.js')</script>",
 'sw.js':legacyWorker,'tcg-browser.js':'window.oldVersion=true'
};
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://localhost').pathname;
  if(!path.startsWith('/pokespheria/'))throw Error();
  const file=path.slice('/pokespheria/'.length)||'index.html';
  if(!resolve(file).startsWith(root+sep))throw Error();
  const body=previous&&Object.hasOwn(legacy,file)?legacy[file]:await readFile(file);
  res.writeHead(200,{'Content-Type':types[file.split('.').pop()]||'application/octet-stream',
   'Cache-Control':file==='index.html'||file==='sw.js'?'no-cache':'public, max-age=3600'});
  res.end(body);
 }catch{res.writeHead(404);res.end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/pokespheria/';
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const page=await ctx.newPage();page.setDefaultTimeout(10000);
 await page.goto(url);
 await page.waitForFunction(()=>navigator.serviceWorker.controller);
 const keys=['livingDex.v1','livingDex.pocket.v1','livingdex.tcg.physical.v1'];
 const read=()=>page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),keys);
 await page.evaluate(keys=>{
  keys.forEach((k,i)=>localStorage.setItem(k,['{"25":{"level":"42"}}','{"A1:2":3}','{"test":2}'][i]));
 },keys);
 const before=await read();
 assert.ok(await page.evaluate(()=>caches.has('living-dex-shell-v114')));
 previous=false;
 await page.goto(url+'?update=1#cartes');
 await page.locator('#cartes .foil-choice').first().waitFor();
 const upgraded=()=>page.evaluate(async()=>navigator.serviceWorker.controller?.state==='activated'&&!await caches.has('living-dex-shell-v114')&&await caches.has('living-dex-shell-v115'));
 for(let i=0;i<100&&!await upgraded();i++)await new Promise(r=>setTimeout(r,100));
 assert.ok(await upgraded(),'New worker did not activate automatically');
 assert.deepEqual(await read(),before);
 await ctx.setOffline(true);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#cartes .foil-choice').first().waitFor();
 await page.locator('#explorerBottomNav [data-target=dex]').click();
 await page.waitForURL('**#dex');
 assert.deepEqual(await read(),before);
 console.log('Mobile upgrade from v114, offline start and saved collections OK');
}finally{await browser?.close();server.close()}
