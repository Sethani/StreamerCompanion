'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{fixture}=require('./guest-camera-fixture');
async function main(){const root=fs.mkdtempSync(path.join(os.tmpdir(),'guest-availability-'));let f;
 try{
  for(const id of ['reactive','cameras']){
   f=await fixture(path.join(root,id),{modules:[id]});const rows=(await f.host.listModules()).modules.find(m=>m.id===id).features;
   const get=name=>rows.find(f=>f.id===name);assert.equal(get(id==='reactive'?'settings':'controls').available,true);
   assert.equal(get(id==='reactive'?'camera-assignment':'reactive-input').available,false);
   if(id==='reactive'){assert.equal(get('direct').available,true);assert.equal(get('aggregate').available,false);}
   assert.equal(f.calls.length,0);await f.close();f=null;
  }
  f=await fixture(path.join(root,'both'));const inventory=f.catalog.modules.flatMap(m=>m.streamerbot.requiredActions).map(name=>({name,enabled:true}));
  for(const enabled of [false,undefined,'missing']){
   f.setActions(enabled==='missing'?inventory.filter(a=>a.name!=='Cameras - Assign Reactive'):inventory.map(a=>a.name==='Cameras - Assign Reactive'?{name:a.name,enabled}:a));
   const modules=(await f.host.listModules()).modules,get=(id,name)=>modules.find(m=>m.id===id).features.find(f=>f.id===name);
   assert.equal(get('reactive','camera-assignment').available,false);assert.equal(get('reactive','settings').available,true);assert.equal(get('reactive','direct').available,true);assert.equal(get('cameras','controls').available,true);
  }
  f.setActions(inventory.map(a=>a.name==='Reactive Guests - Engine'?{...a,enabled:false}:a));const rows=(await f.host.listModules()).modules.find(m=>m.id==='cameras').features;
  assert.equal(rows.find(f=>f.id==='reactive-input').available,false);assert.equal(rows.find(f=>f.id==='controls').available,true);assert.equal(rows.find(f=>f.id==='settings').available,true);
  assert.equal(f.calls.length,0);assert.equal(f.host.services.hasRunningServices(),false);
  console.log('Guest/Camera availability passed: separate minimal installs, direct guest display without aggregate/Cameras, ordinary OBS actions without Reactive and missing/disabled/unverified assignment isolation. No actions.');
 }finally{await f?.close();fs.rmSync(root,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e.stack);process.exitCode=1;});
