'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http');
const {fixture}=require('./test-browser-foundation'),{buildModules}=require('../../scripts/build-modules');
async function port(){const s=http.createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const value=s.address().port;await new Promise(r=>s.close(r));return value;}
async function main(){const root=fs.mkdtempSync(path.join(os.tmpdir(),'chat-ai-installed-features-'));let f;
 try{
  f=await fixture(root);const ids=['chat-core','local-ai'],ports=Object.fromEntries(await Promise.all(ids.map(async id=>[id,await port()]))),extra=buildModules(ids,{output:f.output});f.catalog.modules.push(...extra.modules);
  const manifests=f.host.registry.manifests.bind(f.host.registry);f.host.registry.manifests=()=>manifests().map(i=>ports[i.manifest.id]?{...i,manifest:{...i.manifest,service:{...i.manifest.service,port:ports[i.manifest.id]}}}:i);
  const create=f.host.createInstalledService.bind(f.host);f.host.createInstalledService=(m,d)=>create({...m,service:{...m.service,port:ports[m.id]}},d);
  for(const id of ids)await f.host.installCatalogModule(id);
  const rows=async()=>{f.host.featureProbeAt=0;return(await f.host.listModules()).modules;},features=r=>Object.fromEntries(r.features.map(x=>[x.id,x.available]));
  for(const r of await rows())assert.ok(Object.values(features(r)).every(v=>v===false),'Stopped registrations must not borrow a service');
  const chatData=path.join(f.host.dataDirectory,'module-data/chat-core');fs.mkdirSync(chatData,{recursive:true});fs.writeFileSync(path.join(chatData,'config.json'),JSON.stringify({enabled:false,streamerBotUrl:f.host.registry.streamerBotUrl,pronouns:false,pluralmind:false}));
  for(const id of ids)assert.equal((await f.host.services.get(id).start()).status,'running');
  let observed=await rows();assert.deepEqual(features(observed.find(r=>r.id==='chat-core')),{settings:true,display:true,twitch:false,youtube:false});assert.deepEqual(features(observed.find(r=>r.id==='local-ai')),{settings:true,fallback:true,generation:false});
  const base='http://127.0.0.1:'+ports['chat-core'],html=await(await fetch(base+'/settings')).text(),csrf=/name="chat-csrf" content="([^"]+)"/.exec(html)[1];assert.equal((await fetch(base+'/api/chat-core/settings',{method:'POST',headers:{Origin:base,'Content-Type':'application/json','X-Companion-CSRF':csrf},body:JSON.stringify({enabled:true,twitch:true,youtube:false})})).status,200);
  const deadline=Date.now()+5000;do{observed=await rows();if(features(observed.find(r=>r.id==='chat-core')).twitch)break;await new Promise(r=>setTimeout(r,40));}while(Date.now()<deadline);
  assert.deepEqual(features(observed.find(r=>r.id==='chat-core')),{settings:true,display:true,twitch:true,youtube:false});assert.equal(f.calls.length,0); // No DoAction, only synthetic subscription.
  for(const id of ids)await f.host.services.get(id).stop();for(const r of await rows())assert.ok(Object.values(features(r)).every(v=>v===false),'Stopped PID cannot retain cached health readiness');
  console.log('Installed Chat/AI feature consumers passed: actual packaged child services/Host registry, stopped-owner fencing, settings without feed/backend, selected Twitch feed on synthetic socket, no native action or implicit AI request.');
 }finally{await f?.close();fs.rmSync(root,{recursive:true,force:true});}}
main().catch(e=>{console.error(e.stack);process.exitCode=1;});
