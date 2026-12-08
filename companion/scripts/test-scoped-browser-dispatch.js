'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
const {fixture}=require('./audio-routing-fixture');
async function main(){const root=fs.mkdtempSync(path.join(os.tmpdir(),'scoped-dispatch-'));let f;try{
 f=await fixture(root,{minimal:true});const inventory=f.catalog.modules.flatMap(m=>m.streamerbot.requiredActions).map(name=>({name,enabled:true}));
 const window={};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/browser-runtime/v1/streamerbot-transport.js'),'utf8'),{window,fetch:(route,options)=>fetch(f.base+route,options)});
 const transport=window.StreamingTransport.create(),calls=[];transport.request=async(name,args)=>{calls.push({name,args});return {status:'ok'};};
 f.setActions(inventory.filter(a=>a.name!=='Audio Routing - Apply Listener'));
 assert.equal((await f.host.listModules()).modules.find(m=>m.id==='audio-routing').state,'streamerbot-required');
 await transport.execute('audioRouting','Apply',{requestId:'fixture'});assert.equal(calls.length,1);assert.equal(calls[0].args.action.name,'Audio Routing - Apply');
 await assert.rejects(()=>transport.execute('audioRouting','Apply Listener'),/Import action/);assert.equal(calls.length,1);
 for(const enabled of [false,undefined]){f.setActions(inventory.map(a=>a.name==='Audio Routing - Apply'?{name:a.name,enabled}:a));await assert.rejects(()=>transport.execute('audioRouting','Apply'),/Enable action|not verified/);assert.equal(calls.length,1);}
 f.setActions(inventory.filter(a=>a.name!=='Audio Routing - Engine'));await assert.rejects(()=>transport.execute('audioRouting','Apply'),/Import action/);
 await assert.rejects(()=>transport.execute('audioRouting','Private unrelated action'),/not registered/);
 f.setActions(inventory);await transport.execute('audioRouting','Save',{});assert.equal(calls.length,2);assert.equal(f.calls.length,0);
 const registration=f.host.publicInstalledModules().modules.find(m=>m.packageId==='audio-routing');assert.ok(Object.keys(registration.actionReadiness).every(name=>registration.actions.includes(name)));assert.equal(registration.actionReadiness['Audio Routing - Initialize'].available,true);const manifestFile=path.join(f.host.registry.moduleDirectory('audio-routing'),'module.json'),saved=fs.readFileSync(manifestFile,'utf8'),manifest=JSON.parse(saved);manifest.dependencies.companion='>=1000.0.0';fs.writeFileSync(manifestFile,JSON.stringify(manifest));await assert.rejects(()=>transport.execute('audioRouting','Apply'));assert.equal(calls.length,2);fs.writeFileSync(manifestFile,saved);const legacy=JSON.parse(saved);delete legacy.features;fs.writeFileSync(manifestFile,JSON.stringify(legacy));f.setActions(inventory.filter(a=>a.name!=='Audio Routing - Apply Listener'));await assert.rejects(()=>transport.execute('audioRouting','Apply'));assert.equal(calls.length,2,'Unscoped legacy packages must retain the whole-module gate');fs.writeFileSync(manifestFile,saved);
 console.log('Shared browser dispatch passed: actual host registry, partial import permits verified independent action; fresh missing/disabled/unknown action or Engine denies; registration boundary retained. Recorded sinks only.');
 }finally{await f?.close();fs.rmSync(root,{recursive:true,force:true});}}
main().catch(e=>{console.error(e.stack);process.exitCode=1;});
