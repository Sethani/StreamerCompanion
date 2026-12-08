'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const cases=[['daily-checkin','./daily-checkin-fixture','Daily Check-in - Chat','first-chat','command'],['named-raffles','./named-raffles-fixture','Raffles - Tick','deadlines','rounds'],['named-timers','./named-timers-fixture','Named Timers - Queue Language','language','controls']];
async function main(){const root=fs.mkdtempSync(path.join(os.tmpdir(),'participation-availability-'));let f;
 try{for(const [id,file,action,dependent,independent]of cases){
  f=await require(file).fixture(path.join(root,id));
  const inventory=f.host.registry.manifests().flatMap(({manifest:m})=>m.streamerbot.requiredActions).map(name=>({name,enabled:true}));
  const rows=async()=>(await f.host.listModules()).modules.find(m=>m.id===id).features;
  const get=(r,id)=>r.find(f=>f.id===id);
  for(const enabled of [false,undefined,'missing']){
   f.setActions(enabled==='missing'?inventory.filter(a=>a.name!==action):inventory.map(a=>a.name===action?{name:a.name,enabled}:a));
   const r=await rows();assert.equal(get(r,dependent).available,false);assert.equal(get(r,independent).available,true);
  }
  const sender=require('../../modules/'+id+'/module.json').streamerbot.chatDelivery;
  f.setActions(inventory.filter(a=>a.name!==sender.basicAction));let r=await rows();assert.equal(get(r,'text').available,false);assert.equal(get(r,independent).available,true);
  if(id==='named-raffles'){assert.equal(get(r,'timer-display').available,false,'Display owner must be installed, not inferred from old state');f.setActions(inventory.filter(a=>a.name!=='Raffles - Open'));await f.host.listModules();const registered=f.host.publicInstalledModules().modules.find(m=>m.packageId===id);assert.equal(registered.actionReadiness['Raffles - Open'].available,false);for(const name of ['Raffles - Close','Raffles - Cancel','Raffles - Draw'])assert.equal(registered.actionReadiness[name].available,true,'Recovery must not require Open');}
  assert.equal((f.commands||f.calls).length,0);assert.equal(f.host.services.hasRunningServices(),false);await f.close();f=null;
 }
 console.log('Participation availability passed: independent Check-in inputs, raffle deadlines/manual rounds and language/plain timers; missing/disabled/unknown optional actions and missing Basic replies never block independent features. No actions.');
 }finally{await f?.close();fs.rmSync(root,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e.stack);process.exitCode=1;});
