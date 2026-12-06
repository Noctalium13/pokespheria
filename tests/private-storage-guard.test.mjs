import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
const script='scripts/test-private-storage.mjs';
const valid={SUPABASE_URL:'https://example.supabase.co',SUPABASE_ANON_KEY:'test',PS_OWNER_TOKEN:'owner',PS_OTHER_TOKEN:'other',PS_PROBE_PATH:'12345678-1234-1234-1234-123456789abc/probe-test.png',PS_PROBE_SHA256:'a'.repeat(64)};
for(const [name,env,message] of [
 ['missing credentials',{},'Missing probe environment variables'],
 ['invalid digest',{...valid,PS_PROBE_SHA256:'bad'},'Expected probe SHA256'],
 ['untrusted host',{...valid,SUPABASE_URL:'https://example.com'},'Expected HTTPS Supabase project'],
 ['unsafe path',{...valid,PS_PROBE_PATH:'real-image.png'},'Synthetic probe path required'],
 ['same tokens',{...valid,PS_OTHER_TOKEN:'owner'},'Distinct user tokens required']
]){
 test(name,()=>{
  const result=spawnSync(process.execPath,[script],{env,encoding:'utf8',timeout:5000});
  assert.equal(result.status,1);
  assert.match(result.stderr,new RegExp(message));
 });
}
