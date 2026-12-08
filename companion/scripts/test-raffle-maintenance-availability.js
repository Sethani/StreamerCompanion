'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
async function main(){const root=fs.mkdtempSync(path.join(os.tmpdir(),'raffle-maintenance-'));let f;try{
 f=await require('./named-raffles-fixture').fixture(root);
 const inventory=f.host.registry.manifests().flatMap(({manifest:m})=>m.streamerbot.requiredActions).map(name=>({name,enabled:true}));
 const window={};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/browser-runtime/v1/streamerbot-transport.js'),'utf8'),{window,fetch:(route,options)=>fetch(f.base+route,options)});
 const transport=window.StreamingTransport.create(),calls=[];transport.request=async(name,args)=>{calls.push({name,args});return {status:'ok'};};
 for(const unrelated of ['Raffles - Open','Raffles - Tick','Raffles - Basic Chat'])for(const enabled of [false,undefined,'missing']){
  f.setActions(enabled==='missing'?inventory.filter(a=>a.name!==unrelated):inventory.map(a=>a.name===unrelated?{name:a.name,enabled}:a));
  for(const mode of ['Health','Review','Delete'])await transport.execute('raffles',mode,{confirmed:true});
 }
 for(const mode of ['Health','Review','Delete'])for(const target of ['Raffles - Engine','Raffles - '+mode])for(const enabled of [false,undefined,'missing']){
  f.setActions(enabled==='missing'?inventory.filter(a=>a.name!==target):inventory.map(a=>a.name===target?{name:a.name,enabled}:a));
  const count=calls.length;await assert.rejects(()=>transport.execute('raffles',mode));assert.equal(calls.length,count);
 }
 assert.equal(calls.length,27);assert.equal(f.commands.length,0);
 console.log('Raffle maintenance scopes passed against actual Host and browser SDK: unrelated missing/disabled/unknown imports permit Health/Review/Delete; own wrapper or Engine fails closed. Recording sink only.');
 }finally{await f?.close();fs.rmSync(root,{recursive:true,force:true});}}
main().catch(e=>{console.error(e.stack);process.exitCode=1;});
