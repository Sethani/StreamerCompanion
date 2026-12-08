'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http'),{once}=require('node:events');
const {WebSocketServer}=require('ws'),{CompanionHost}=require('../src/companion-host'),{buildModules}=require('../../scripts/build-modules');
async function freePort(){const s=http.createServer();s.listen(0,'127.0.0.1');await once(s,'listening');const port=s.address().port;await new Promise(r=>s.close(r));return port;}
async function main(){const root=fs.mkdtempSync(path.join(os.tmpdir(),'dock-independence-')),output=path.join(root,'packages');let native,host;let mutations=0,assetCount=0;
 try{
  const catalog=buildModules(undefined,{output}),byId=new Map(catalog.modules.map(m=>[m.id,m]));
  native=new WebSocketServer({host:'127.0.0.1',port:0});await once(native,'listening');
  native.on('connection',s=>s.on('message',raw=>{const m=JSON.parse(raw);if(m.request==='DoAction')mutations++;s.send(JSON.stringify({id:m.id,status:'ok',...(m.request==='GetActions'?{actions:catalog.modules.flatMap(m=>m.streamerbot.requiredActions).map(name=>({name}))}:{variables:[]})}));}));
  for(const entry of catalog.modules){
   const port=await freePort(),base='http://127.0.0.1:'+port;
   host=new CompanionHost({version:require('../package.json').version,dataDirectory:path.join(root,entry.id),controlApiPort:port,streamerBotUrl:'ws://127.0.0.1:'+native.address().port+'/',catalogFetch:async url=>{const item=catalog.modules.find(m=>m.package.url===url);assert.ok(item,'No external network in matrix');return new Response(fs.readFileSync(path.join(output,path.basename(new URL(url).pathname))));}});
   // Inventory/asset tests simulate platform facilities, never hardware.
   for(const capability of ['windows','powershell','embedded-node'])host.services.systemCapabilities.add(capability);
   host.catalog.catalog=catalog;host.start();await once(host.controlApi.server,'listening');await host.installCatalogModule(entry.id);
   const installed=host.registry.manifests().map(i=>i.manifest.id).sort(),expected=new Set();
   function add(id){if(expected.has(id))return;expected.add(id);for(const dep of Object.keys(byId.get(id).dependencies.modules))add(dep);}add(entry.id);
   assert.deepEqual(installed,[...expected].sort(),entry.id+' must install only its genuine declared closure');
   if(entry.id!=='universal-dock')assert.equal(installed.includes('universal-dock'),false,entry.id);
   assert.equal((await host.moduleState()).states.get(entry.id).state,'ready',entry.id);
   const manifest=host.registry.readManifest(entry.id);
   for(const id of installed){const m=host.registry.readManifest(id);assert.equal(m.dependencies.modules['universal-dock'],undefined,id);}
   if(manifest.web){
    const web=path.join(host.registry.moduleDirectory(entry.id),manifest.web.root),pages=[];
    function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())walk(p);else if(e.name.endsWith('.html'))pages.push(p);}}walk(web);
    for(const page of pages){
     const url=base+'/api/public/assets/'+entry.id+'/'+path.relative(web,page).replaceAll('\\','/'),response=await fetch(url);assert.equal(response.status,200,url);const text=await response.text();
     for(const match of text.matchAll(/<(?:script|link)\b[^>]*(?:src|href)=["']([^"']+)["']/g)){
      const asset=new URL(match[1],url);if(asset.origin!==base)throw Error('Unexpected external code/style dependency: '+asset.href);
      assert.equal(asset.pathname.includes('/universal-dock/shared/'),false,'New packages must use the canonical host SDK');
      const r=await fetch(asset);assert.equal(r.status,200,asset.href);assetCount++;
     }
    }
   }
   assert.equal(host.services.hasRunningServices(),false,'Static inventory must not start child services');
   await host.services.stopAll();await host.controlApi.stop();host=null;
  }
  assert.equal(mutations,0);console.log('All '+catalog.modules.length+' root packages passed minimal required-closure installation with no implicit Dock, Ready inventory and '+assetCount+' packaged script/style loads. Platform/imports simulated; no native actions or service starts. Runtime behavior is covered separately.');
 }finally{await host?.services.stopAll();await host?.controlApi.stop();if(native){for(const s of native.clients)s.terminate();await new Promise(r=>native.close(r));}fs.rmSync(root,{recursive:true,force:true});}}
main().catch(e=>{console.error(e);process.exitCode=1;});
