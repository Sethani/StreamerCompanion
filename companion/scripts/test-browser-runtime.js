'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http'),{once}=require('node:events');
const {CompanionHost}=require('../src/companion-host'),{moduleStates}=require('../src/module-state');
async function main(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'browser-runtime-'));let host;
 try{
  const server=http.createServer();server.listen(0,'127.0.0.1');await once(server,'listening');const port=server.address().port;await new Promise(r=>server.close(r));
  host=new CompanionHost({version:require('../package.json').version,dataDirectory:root,controlApiPort:port,streamerBotUrl:'ws://127.0.0.1:1/'});host.start();await once(host.controlApi.server,'listening');
  const base='http://127.0.0.1:'+port;assert.deepEqual(host.registry.manifests(),[]);
  assert.equal((await fetch(base+'/api/public/runtime/v1/media-owner.js')).status,200);assert.equal((await fetch(base+'/api/public/runtime/v1/media-owner.js',{method:'POST'})).status,405);assert.equal((await fetch(base+'/api/public/assets/universal-dock/shared/media-owner.js')).status,404);
  for(const name of ['streamerbot-transport.js','registry.js','styles.css']){
   const route='/api/public/runtime/v1/'+name,legacy='/api/public/assets/universal-dock/shared/'+name,bytes=fs.readFileSync(path.join(__dirname,'../src/browser-runtime/v1',name));
   const current=await fetch(base+route),old=await fetch(base+legacy+'?v=legacy');assert.equal(current.status,200);assert.equal(old.status,200);assert.deepEqual(Buffer.from(await current.arrayBuffer()),bytes);assert.deepEqual(Buffer.from(await old.arrayBuffer()),bytes);assert.equal(current.headers.get('x-content-type-options'),'nosniff');
   const head=await fetch(base+route,{method:'HEAD'});assert.equal(head.status,200);assert.equal(head.headers.get('content-length'),String(bytes.length));assert.equal((await head.text()).length,0);
   const range=await fetch(base+legacy,{headers:{Range:'bytes=0-9'}});assert.equal(range.status,206);assert.deepEqual(Buffer.from(await range.arrayBuffer()),bytes.subarray(0,10));
   assert.equal((await fetch(base+route,{method:'POST'})).status,405);
   // Styles/registry remain byte-identical to the original SDK. Current and
   // legacy URLs serve identical host bytes; transport legacy behaviour is tested separately.
   if(name!=='streamerbot-transport.js')assert.deepEqual(bytes,fs.readFileSync(path.join(__dirname,'../../modules/universal-dock/web/shared',name))); // Transport's 1.10 scoped opt-in is behaviour-tested in test-scoped-browser-dispatch; legacy import gating is retained.
  }
  for(const route of ['/api/public/runtime/v2/registry.js','/api/public/runtime/v1/constructor','/api/public/runtime/v1/%2e%2e%2fpackage.json','/api/public/assets/universal-dock/shared/%2e%2e%2fmodule.json'])assert.ok((await fetch(base+route)).status>=400,route);
  assert.deepEqual(host.registry.manifests(),[],'Serving runtime assets must not install Dock');
  for(const id of ['audio-routing','countdown','local-ai']){
   const manifest=require('../../modules/'+id+'/module.json');assert.equal(manifest.dependencies.modules['universal-dock'],undefined);assert.ok(manifest.dependencies.optionalModules['universal-dock']);
   const actions=manifest.streamerbot.requiredActions,items=[{manifest}],capabilities=new Set(['embedded-node']);
   assert.equal(moduleStates(items,'1.4.1',capabilities,actions,true).states.get(id).state,'incompatible','Current candidates declare newer host contracts, including Local AI feature diagnostics from 1.8');
   assert.equal(moduleStates(items,require('../package.json').version,capabilities,actions,true).states.get(id).state,'ready');
  }
  console.log('Host browser SDK passed: empty installed set, old Dock aliases, exact v1 bytes, GET/HEAD/ranges, write/traversal/version rejection, no install effects, and three no-Dock/old-host dependency contracts.');
 }finally{await host?.services.stopAll();await host?.controlApi.stop();fs.rmSync(root,{recursive:true,force:true});}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
