'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{fixture}=require('./scene-links-fixture');
async function main(){const root=fs.mkdtempSync(path.join(os.tmpdir(),'scene-availability-'));let f;try{
 f=await fixture(root);const inventory=f.catalog.modules.flatMap(m=>m.streamerbot.requiredActions).map(name=>({name,enabled:true}));
 const rows=async()=>(await f.host.listModules()).modules.find(m=>m.id==='scene-bindings').features;
 const get=(rows,id)=>rows.find(f=>f.id===id);
 for(const enabled of [false,undefined,'missing']){
  f.setActions(enabled==='missing'?inventory.filter(a=>a.name!=='Scene Links - Test Focus'):inventory.map(a=>a.name==='Scene Links - Test Focus'?{name:a.name,enabled}:a));
  const r=await rows();assert.equal(get(r,'focus').available,false);assert.equal(get(r,'category').available,true);assert.equal(get(r,'settings').available,true);assert.equal(get(r,'automation').available,true);
 }
 f.setActions(inventory.map(a=>a.name==='Scene Links - Test Category'?{...a,enabled:false}:a));let r=await rows();assert.equal(get(r,'category').available,false);assert.equal(get(r,'focus').available,true);
 f.setActions(inventory.map(a=>a.name==='Scene Links - Scene Changed'?{...a,enabled:false}:a));r=await rows();assert.equal(get(r,'automation').available,false);assert.equal(get(r,'category').available,true);assert.equal(get(r,'focus').available,true);
 assert.deepEqual(f.host.registry.manifests().map(m=>m.manifest.id),['scene-bindings']);assert.equal(f.calls.length,0);assert.equal(f.host.services.hasRunningServices(),false);
 console.log('Scene Links availability passed: minimal install and independently missing/disabled/unverified focus, category and scene-change actions. No operations or services started.');
 }finally{await f?.close();fs.rmSync(root,{recursive:true,force:true});}}
main().catch(e=>{console.error(e.stack);process.exitCode=1;});
