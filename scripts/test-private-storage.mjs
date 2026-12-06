import { createHash, randomUUID } from 'node:crypto';
// HTTP authorization probe: reads fixture and attempts isolated synthetic writes. Requires a synthetic object uploaded by an administrator.
const { SUPABASE_URL, SUPABASE_ANON_KEY, PS_OWNER_TOKEN, PS_OTHER_TOKEN, PS_PROBE_PATH, PS_PROBE_SHA256 } = process.env;
if (![SUPABASE_URL,SUPABASE_ANON_KEY,PS_OWNER_TOKEN,PS_OTHER_TOKEN,PS_PROBE_PATH,PS_PROBE_SHA256].every(Boolean)) throw Error('Missing probe environment variables');
if (!/^[a-f0-9]{64}$/.test(PS_PROBE_SHA256)) throw Error('Expected probe SHA256');
const base = new URL(SUPABASE_URL);
if (base.protocol !== 'https:' || !base.hostname.endsWith('.supabase.co')) throw Error('Expected HTTPS Supabase project');
if (!/^[0-9a-f-]{36}\/probe-[a-z0-9-]+\.png$/i.test(PS_PROBE_PATH)) throw Error('Synthetic probe path required');
if (PS_OWNER_TOKEN === PS_OTHER_TOKEN) throw Error('Distinct user tokens required');
for (const bucket of ['pokespheria-originals','pokespheria-optimized']) {
 const path = PS_PROBE_PATH.split('/').map(encodeURIComponent).join('/');
 const url = new URL('/storage/v1/object/authenticated/'+bucket+'/'+path,base);
 for (const [label,token,allowed] of [['owner',PS_OWNER_TOKEN,true],['other',PS_OTHER_TOKEN,false],['anon',null,false]]) {
  const headers = {apikey:SUPABASE_ANON_KEY};
  if(token) headers.Authorization='Bearer '+token;
  const response=await fetch(url,{headers,redirect:'error',signal:AbortSignal.timeout(15000)});
  if(allowed ? !response.ok : ![400,401,403,404].includes(response.status)) throw Error(bucket+' '+label+' unexpected HTTP '+response.status);
  if (allowed) {
   const digest=createHash('sha256').update(Buffer.from(await response.arrayBuffer())).digest('hex');
   if(digest!==PS_PROBE_SHA256) throw Error(bucket+' probe integrity mismatch');
  } else if(response.body) await response.body.cancel();
  console.log(bucket+' '+label+' HTTP '+response.status);
 }
 // Attempt creation only at a distinct synthetic path, never overwrite the fixture.
 const writePath=path.replace(/\.png$/, '-write-'+randomUUID()+'.png');
 for (const [label,token] of [['owner',PS_OWNER_TOKEN],['other',PS_OTHER_TOKEN],['anon',null]]) {
  const headers={apikey:SUPABASE_ANON_KEY,'Content-Type':'image/png','x-upsert':'false'};
  if(token) headers.Authorization='Bearer '+token;
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64');
  const response=await fetch(new URL('/storage/v1/object/'+bucket+'/'+writePath,base),{method:'POST',headers,body:png,redirect:'error',signal:AbortSignal.timeout(15000)});
  if(response.body) await response.body.cancel();
  if(![401,403].includes(response.status)) throw Error(bucket+' '+label+' write unexpected HTTP '+response.status+'; inspect synthetic path '+writePath);
  console.log(bucket+' '+label+' write denied HTTP '+response.status);
 }
 // Only the explicitly designated synthetic fixture may be modified or removed.
 for (const [label,token] of [['owner',PS_OWNER_TOKEN],['other',PS_OTHER_TOKEN],['anon',null]]) {
  const headers={apikey:SUPABASE_ANON_KEY};
  if(token) headers.Authorization='Bearer '+token;
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64');
  const update=await fetch(new URL('/storage/v1/object/'+bucket+'/'+path,base),{method:'PUT',headers:{...headers,'Content-Type':'image/png'},body:png,redirect:'error',signal:AbortSignal.timeout(15000)});
  if(update.body) await update.body.cancel();
  if(![401,403,404].includes(update.status)) throw Error(bucket+' '+label+' update unexpected HTTP '+update.status);
  const removal=await fetch(new URL('/storage/v1/object/'+bucket,base),{method:'DELETE',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({prefixes:[PS_PROBE_PATH]}),redirect:'error',signal:AbortSignal.timeout(15000)});
  if(removal.ok) {
   const removed=await removal.json();
   if(!Array.isArray(removed)||removed.length!==0) throw Error(bucket+' '+label+' unexpected removal result');
  } else {
   if(removal.body) await removal.body.cancel();
   if(![401,403,404].includes(removal.status)) throw Error(bucket+' '+label+' delete unexpected HTTP '+removal.status);
  }
  const check=await fetch(url,{headers:{apikey:SUPABASE_ANON_KEY,Authorization:'Bearer '+PS_OWNER_TOKEN},redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!check.ok || createHash('sha256').update(Buffer.from(await check.arrayBuffer())).digest('hex')!==PS_PROBE_SHA256) throw Error(bucket+' fixture changed or missing');
  console.log(bucket+' '+label+' update/delete denied; fixture intact');
 }
 const publicResponse=await fetch(new URL('/storage/v1/object/public/'+bucket+'/'+path,base),{redirect:'error',signal:AbortSignal.timeout(15000)});
 if(![400,401,403,404].includes(publicResponse.status)) throw Error(bucket+' public endpoint unexpected HTTP '+publicResponse.status);
 if(publicResponse.body) await publicResponse.body.cancel();
 console.log(bucket+' public endpoint HTTP '+publicResponse.status);
}
