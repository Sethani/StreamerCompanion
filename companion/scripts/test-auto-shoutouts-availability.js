'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {fixture}=require('./auto-shoutouts-fixture'),{buildModules}=require('../../scripts/build-modules');
async function main(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'auto-availability-'));let f;
 try{
  f=await fixture(root);
  const rows=async()=> (await f.host.listModules()).modules.find(m=>m.id==='auto-shoutouts').features;
  const get=(rows,id)=>rows.find(r=>r.id===id);
  let features=await rows();
  assert.equal(get(features,'text').available,true);
  assert.equal(get(features,'clip').available,false);
  assert.equal(get(features,'routing').available,false);
  assert.equal(get(features,'ai').available,false);
  assert.equal(get(features,'configuration').available,true);
  const extra=buildModules(['shoutout-clips'],{output:f.output});f.catalog.modules.push(...extra.modules);
  await f.host.installCatalogModule('shoutout-clips');
  const inventory=f.catalog.modules.flatMap(m=>m.streamerbot.requiredActions).map(name=>({name,enabled:true}));
  f.setActions(inventory.filter(a=>a.name!=='Shoutout Clips - Renderer'));
  features=await rows();assert.ok(get(features,'clip').reasons.includes('Import action: Shoutout Clips - Renderer.'));
  for(const enabled of [false,undefined]){
   f.setActions(inventory.map(a=>a.name==='Shoutout Clips - Renderer'?{name:a.name,enabled}:a));
   features=await rows();assert.equal(get(features,'clip').available,false);
   assert.ok(get(features,'clip').reasons.some(r=>r.includes(enabled===false?'Enable action:':'not verified:')));
   assert.equal(get(features,'text').available,true,'Player action state must not block text');
  }
  f.setActions(inventory);assert.equal(get(await rows(),'clip').available,true);
  const file=path.join(f.host.registry.moduleDirectory('shoutout-clips'),'module.json');
  const saved=fs.readFileSync(file,'utf8'),manifest=JSON.parse(saved);manifest.version='2.2.1';fs.writeFileSync(file,JSON.stringify(manifest));
  features=await rows();assert.equal(get(features,'clip').available,false);assert.equal(get(features,'text').available,true);
  fs.writeFileSync(file,saved);
  f.setActions(inventory.map(a=>a.name==='Auto Shoutouts - Basic Chat'?{...a,enabled:false}:a));
  features=await rows();assert.equal(get(features,'text').available,false);assert.equal(get(features,'clip').available,true);
  assert.equal(get(features,'configuration').available,true);assert.equal(f.commands.length,0);assert.equal(f.calls.length,0);
  console.log('Auto Shoutouts availability passed: absent/incompatible player, missing/disabled/unverified renderer, independent text/clip action state and accessible settings. No actions or services started.');
 }finally{await f?.close();fs.rmSync(root,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e.stack);process.exitCode=1;});
