'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {fixture}=require('./walk-ons-fixture'),{buildModules}=require('../../scripts/build-modules');
async function main(){const root=fs.mkdtempSync(path.join(os.tmpdir(),'walk-availability-'));let f;
 try{
  f=await fixture(root);const rows=async()=>(await f.host.listModules()).modules.find(m=>m.id==='walk-ons').features;
  const get=(rows,id)=>rows.find(r=>r.id===id);let features=await rows();
  assert.equal(get(features,'entrance-sound').available,true);assert.equal(get(features,'rule-pool').available,true);
  assert.equal(get(features,'video').available,false);
  const extra=buildModules(['video'],{output:path.join(root,'packages')});f.catalog.modules.push(...extra.modules);await f.host.installCatalogModule('video');
  const inventory=f.catalog.modules.flatMap(m=>m.streamerbot.requiredActions).map(name=>({name,enabled:true}));
  for(const enabled of [false,undefined,'missing']){
   f.setActions(enabled==='missing'?inventory.filter(a=>a.name!=='Video - Renderer'):inventory.map(a=>a.name==='Video - Renderer'?{name:a.name,enabled}:a));
   features=await rows();assert.equal(get(features,'video').available,false);assert.equal(get(features,'entrance-sound').available,true);
   assert.ok(get(features,'video').reasons.some(r=>r.includes(enabled==='missing'?'Import action:':enabled===false?'Enable action:':'not verified:')));
  }
  f.setActions(inventory.map(a=>a.name==='Sound Player - Play Assigned'?{...a,enabled:false}:a));
  features=await rows();assert.equal(get(features,'entrance-sound').available,false);assert.equal(get(features,'rule-sound').available,true);assert.equal(get(features,'video').available,true);
  const file=path.join(f.host.registry.moduleDirectory('video'),'module.json'),saved=fs.readFileSync(file,'utf8'),manifest=JSON.parse(saved);
  manifest.version='2.5.0';fs.writeFileSync(file,JSON.stringify(manifest));features=await rows();
  assert.equal(get(features,'video').available,false);assert.equal(get(features,'rule-sound').available,true);assert.equal(get(features,'configuration').available,true);
  fs.writeFileSync(file,saved);assert.equal(f.calls.length,0);assert.equal(f.host.services.hasRunningServices(),false);
  console.log('Walk Ons availability passed: sound-only, absent/incompatible Video, missing/disabled/unknown renderer, independent assigned/rule playback and accessible settings. No native effects.');
 }finally{await f?.close();fs.rmSync(root,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e.stack);process.exitCode=1;});
