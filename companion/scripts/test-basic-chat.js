'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),zlib=require('node:zlib'),http=require('node:http'),{once}=require('node:events'),Zip=require('adm-zip'),{WebSocketServer}=require('ws');
const {buildModules}=require('../../scripts/build-modules'),{CompanionHost}=require('../src/companion-host');
const ids=['auto-shoutouts','daily-checkin','named-raffles','named-timers','reminders','spotify','wheel'];
const {validateFeatures,featureAvailability,actionReadiness}=require('../src/feature-availability');
for(const id of ids){
 const m=require('../../modules/'+id+'/module.json'),d=m.streamerbot.chatDelivery;
 validateFeatures(m);
 const states=new Map([[id,{state:'streamerbot-required'}]]),manifests=new Map([[id,m]]);
 for(const routing of ['absent','missing','disabled','unknown','ready'])for(const basic of [undefined,false,null,true]){
  const actionStatus=new Map([[d.senderAction,true]]);if(basic!==undefined)actionStatus.set(d.basicAction,basic);
  if(routing!=='absent'){
   const route=require('../../modules/chat-routing/module.json');manifests.set(route.id,route);states.set(route.id,{state:'streamerbot-required'});
   for(const name of d.routingRequirements)actionStatus.set(name,true);
   if(routing==='missing')actionStatus.delete(d.routingAction);
   if(routing==='disabled')actionStatus.set(d.routingAction,false);
   if(routing==='unknown')actionStatus.set(d.routingAction,null);
  }else manifests.delete('chat-routing');
  const context={states,manifests,connected:true,actionStatus,services:new Map()};
  const rows=featureAvailability(m,context);
  assert.equal(rows.find(r=>r.id==='chat-settings').available,true,id+' settings independent of delivery/imports');
  assert.equal(actionReadiness(m,rows)[d.senderAction].available,true,id+' sender can load/configure');
  for(const sender of [undefined,false,null]){
   if(sender===undefined)actionStatus.delete(d.senderAction);else actionStatus.set(d.senderAction,sender);
   assert.equal(actionReadiness(m,featureAvailability(m,context))[d.senderAction].available,false,id+' sender must itself be verified');
  }
 }
}
async function main(){const root=fs.mkdtempSync(path.join(os.tmpdir(),'basic-chat-'));let host,ws;try{
 const output=path.join(root,'packages'),catalog=buildModules(ids,{output}),allActions=catalog.modules.flatMap(m=>m.streamerbot.requiredActions);let sends=0;
 ws=new WebSocketServer({host:'127.0.0.1',port:0});await once(ws,'listening');ws.on('connection',s=>s.on('message',raw=>{const m=JSON.parse(raw);if(m.request==='DoAction')sends++;s.send(JSON.stringify({id:m.id,status:'ok',...(m.request==='GetActions'?{actions:allActions.map(name=>({name}))}:{variables:[]})}));}));
 for(const entry of catalog.modules){const zip=new Zip(path.join(output,entry.id+'-'+entry.version+'.streammodule')),m=JSON.parse(zip.readAsText('module.json')),d=m.streamerbot.chatDelivery,e=JSON.parse(zlib.gunzipSync(Buffer.from(zip.readAsText(m.streamerbot.importFile),'base64').subarray(4))),actions=e.data.actions;
  assert.equal(m.dependencies.modules['chat-routing'],undefined);assert.ok(m.dependencies.optionalModules['chat-routing']);assert.deepEqual(actions.map(a=>a.name).sort(),[...m.streamerbot.requiredActions,...(m.streamerbot.optionalActions||[])].sort());assert.equal(new Set(actions.map(a=>a.id)).size,actions.length);
  const original=JSON.parse(fs.readFileSync(path.join(__dirname,'../../modules',entry.id,'streamerbot/export.json')));for(const key of ['commands','timers','queues','websocketServers','websocketClients'])assert.deepEqual(e.data[key],original.data[key],entry.id+' '+key);for(const old of original.data.actions){const next=actions.find(a=>a.id===old.id);assert.ok(next,old.name);assert.deepEqual(next.triggers,old.triggers,old.name);}
  const basic=actions.find(a=>a.id===d.basicId),sender=actions.find(a=>a.id===d.senderId);assert.ok(basic&&sender);assert.deepEqual(basic.triggers,[]);assert.deepEqual(sender.triggers,[]);assert.equal(e.meta.autoRunAction,null);
  const text=Buffer.from(sender.subActions[0].byteCode,'base64').toString();assert.ok(text.includes(d.policyKey));assert.equal(text.includes('{{POLICY}}'),false);
  const native=[];function walk(list){for(const s of list||[]){if([10,560].includes(s.type))native.push(s);if(s.type===4)assert.ok(actions.some(a=>a.id===s.actionId),'Generated export must not call an external routing ID');walk(s.subActions);}}for(const a of actions)walk(a.subActions);
  assert.equal(native.length,2);for(const s of native){assert.equal(s.useBot,true);assert.equal(s.fallback,true);assert.equal(s.text,'%chatMessage%');}assert.equal(native.find(s=>s.type===560).replyId,'%chatReplyId%');assert.equal(m.ui.actions.includes(d.basicAction),false,'Basic low-level action is internal');
 }
 const reservation=http.createServer();reservation.listen(0,'127.0.0.1');await once(reservation,'listening');const port=reservation.address().port;await new Promise(r=>reservation.close(r));
 host=new CompanionHost({version:require('../package.json').version,dataDirectory:path.join(root,'data'),controlApiPort:port,streamerBotUrl:'ws://127.0.0.1:'+ws.address().port+'/',catalogFetch:async url=>{const item=catalog.modules.find(m=>m.package.url===url);assert.ok(item);return new Response(fs.readFileSync(path.join(output,path.basename(new URL(url).pathname))));}});host.catalog.catalog=catalog;host.start();await once(host.controlApi.server,'listening');
 for(const entry of catalog.modules)await host.installCatalogModule(entry.id);
 assert.equal(host.registry.manifests().some(i=>i.manifest.id==='chat-routing'),false);
 const inventory=(await host.listModules()).modules;for(const id of ids){assert.equal(inventory.find(m=>m.id===id).state,'ready',id);const item=host.publicInstalledModules().modules.find(m=>m.packageId===id),link=item.links.find(l=>l.name==='Chat delivery');assert.ok(link);assert.equal((await fetch(link.url)).status,200);}
 assert.equal(sends,0);assert.equal(host.services.hasRunningServices(),false);
 console.log('All seven Basic chat packages passed: no required/installed Routing, complete local send/reply adapters, stable native command boundaries, no external action-ID calls, usable settings links and no installation/status side effects.');
 }finally{await host?.services.stopAll();await host?.controlApi.stop();if(ws){for(const s of ws.clients)s.terminate();await new Promise(r=>ws.close(r));}fs.rmSync(root,{recursive:true,force:true});}}
main().catch(error=>{console.error(error);process.exitCode=1;});
