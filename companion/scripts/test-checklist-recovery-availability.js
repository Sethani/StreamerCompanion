'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
async function main(){const root=fs.mkdtempSync(path.join(os.tmpdir(),'checklist-recovery-'));let f;try{
 f=await require('./redeem-checklist-fixture').fixture(root);
 const inventory=f.host.registry.manifests().flatMap(({manifest:m})=>m.streamerbot.requiredActions).map(name=>({name,enabled:true}));
 const window={};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/browser-runtime/v1/streamerbot-transport.js'),'utf8'),{window,fetch:(route,options)=>fetch(f.base+route,options)});
 const transport=window.StreamingTransport.create(),calls=[];transport.request=async(name,args)=>{calls.push({name,args});return {status:'ok'};};
 const modes=['Initialize','Health','Resolve','Resolve Item','Add Local'];
 for(const unrelated of ['Redeems - Add','Redeems - Route Managed Redemption','Named Timers - Check Languages'])for(const enabled of [false,undefined,'missing']){
  f.setActions(enabled==='missing'?inventory.filter(a=>a.name!==unrelated):inventory.map(a=>a.name===unrelated?{name:a.name,enabled}:a));
  for(const mode of modes)await transport.execute('redeems',mode,{requestId:'synthetic'});
 }
 assert.equal(calls.length,45);
 for(const mode of modes)for(const target of ['Redeems - Engine','Redeems - '+mode])for(const enabled of [false,undefined,'missing']){
  f.setActions(enabled==='missing'?inventory.filter(a=>a.name!==target):inventory.map(a=>a.name===target?{name:a.name,enabled}:a));
  const count=calls.length;await assert.rejects(()=>transport.execute('redeems',mode));assert.equal(calls.length,count);
 }
 f.setActions(inventory.filter(a=>a.name!=='Redeems - Resolve'));await assert.rejects(()=>transport.execute('redeems','Resolve Requested'));
 f.setActions(inventory.filter(a=>a.name!=='Named Timers - Check Languages'));await assert.rejects(()=>transport.execute('redeems','Check Timers and Retry'));
 assert.equal(f.calls.length,0);
 console.log('Checklist recovery passed: actual Host/SDK permits independent operations with unrelated missing/disabled/unverified imports; own Engine/target, nested Resolve and real timer retry dependencies fail closed. Recording sink only.');
 }finally{await f?.close();fs.rmSync(root,{recursive:true,force:true});}}
main().catch(e=>{console.error(e.stack);process.exitCode=1;});
