'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto');
const {CompanionHost}=require('../src/companion-host'),{buildModules}=require('../../scripts/build-modules');
async function main(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'widgets-direct-'));let host;
 try{
  const reserve=http.createServer();await new Promise(r=>reserve.listen(0,'127.0.0.1',r));const port=reserve.address().port;await new Promise(r=>reserve.close(r));
  host=new CompanionHost({dataDirectory:path.join(root,'profile'),streamerBotUrl:'ws://127.0.0.1:0/'});
  const create=host.createInstalledService.bind(host);host.createInstalledService=(m,d)=>create({...m,service:{...m.service,port}},d);
  const output=path.join(root,'packages');buildModules(['embedded-widgets'],{output});await host.installModulePackage(path.join(output,'embedded-widgets-'+require('../../modules/embedded-widgets/module.json').version+'.streammodule'));
  assert.deepEqual(host.registry.manifests().map(m=>m.manifest.id),['embedded-widgets']);
  const service=host.services.get('embedded-widgets');assert.equal(host.services.dependencyState(service).ready,true);await service.start();
  const base='http://127.0.0.1:'+port,get=route=>fetch(base+route).then(r=>r.json());
  let boot=await get('/api/widgets/config');assert.equal(boot.config.displayMode,'aggregate');assert.equal(fs.existsSync(path.join(service.dataDirectory,'config.json')),false);
  const put=config=>fetch(base+'/api/widgets/config',{method:'PUT',headers:{Origin:base,'Content-Type':'application/json','X-Companion-CSRF':boot.csrf},body:JSON.stringify({revision:boot.config.revision,config})});
  const raceToken=(await get('/api/widgets/render/bootstrap')).csrf,raceOwner=crypto.randomUUID();
  const race=await Promise.all([put({...boot.config,displayMode:'direct'}),fetch(base+'/api/widgets/render/owner',{method:'POST',headers:{Origin:base,'Content-Type':'application/json','X-Widget-Render-CSRF':raceToken},body:JSON.stringify({command:'acquire',owner:raceOwner,revision:boot.config.revision,route:'aggregate'})})]);
  const raceAccepted=(await race[1].json()).accepted;
  assert.ok(!(race[0].ok&&raceAccepted),'Mode save and old-route acquisition must not both win');
  if(raceAccepted){assert.equal(race[0].status,423);await fetch(base+'/api/widgets/render/owner',{method:'POST',headers:{Origin:base,'Content-Type':'application/json','X-Widget-Render-CSRF':raceToken},body:JSON.stringify({command:'release',owner:raceOwner})});}
  boot=await get('/api/widgets/config');let r;if(boot.config.displayMode!=='direct'){r=await put({...boot.config,displayMode:'direct'});assert.equal(r.status,200);boot=await r.json();}boot.csrf=(await get('/api/widgets/config')).csrf;
  const oldClient={...boot.config};delete oldClient.displayMode;r=await put(oldClient);assert.equal(r.status,200);boot=await r.json();assert.equal(boot.config.displayMode,'direct','Old editor save cannot silently change route');boot.csrf=(await get('/api/widgets/config')).csrf;
  const widget={name:'Synthetic',group:'tangia',enabled:true,url:'https://example.invalid/widget?private=exact%2Fcase#fragment',x:0,y:0,width:800,height:600,scaleX:1,scaleY:1};
  r=await put({...boot.config,enabled:true,widgets:{synthetic:widget}});assert.equal(r.status,200);boot=await r.json();boot.csrf=(await get('/api/widgets/config')).csrf;
  let render=await get('/api/widgets/render/bootstrap');const a=crypto.randomUUID(),b=crypto.randomUUID();
  const lease=(command,owner,route)=>fetch(base+'/api/widgets/render/owner',{method:'POST',headers:{Origin:base,'Content-Type':'application/json','X-Widget-Render-CSRF':render.csrf},body:JSON.stringify({command,owner,revision:boot.config.revision,...(route?{route}:{})})});
  assert.equal((await(await lease('acquire',a)).json()).accepted,false,'Legacy aggregate route cannot acquire direct mode');
  assert.equal((await(await lease('acquire',a,'direct')).json()).accepted,true);assert.equal((await(await lease('acquire',b,'direct')).json()).accepted,false);
  const ownerFile=path.join(service.dataDirectory,'render-owner.json'),record=fs.readFileSync(ownerFile,'utf8');
  assert.equal((await put({...boot.config,displayMode:'aggregate'})).status,423);
  r=await put({...boot.config,enabled:false});assert.equal(r.status,200);boot=await r.json();boot.csrf=(await get('/api/widgets/config')).csrf;
  assert.equal((await put({...boot.config,displayMode:'aggregate'})).status,423,'Disabling alone does not clear ownership');
  const saved=fs.readFileSync(path.join(service.dataDirectory,'config.json'),'utf8');await service.stop();await service.start();
  assert.equal(fs.readFileSync(ownerFile,'utf8'),record);assert.equal(fs.readFileSync(path.join(service.dataDirectory,'config.json'),'utf8'),saved);
  render=await get('/api/widgets/render/bootstrap');boot=await get('/api/widgets/config');
  assert.equal((await get('/api/widgets/recovery')).owner.state,'unconfirmed');assert.equal((await(await lease('acquire',b,'direct')).json()).accepted,false,'Restart cannot transfer an unconfirmed owner');
  let recovery=await get('/api/widgets/recovery');const recover=async(command,extra={})=>{const response=await fetch(base+'/api/widgets/recovery',{method:'POST',headers:{Origin:base,'Content-Type':'application/json','X-Companion-CSRF':recovery.csrf},body:JSON.stringify({command,requestId:crypto.randomUUID(),scope:recovery.scope,configRevision:recovery.configRevision,offStream:true,...extra})});if(response.ok)recovery=await response.json();return response;};
  assert.equal((await recover('request-release')).status,200);assert.equal((await recover('confirm-closed')).status,400);
  assert.equal((await recover('confirm-closed',{viewsClosed:true,confirmation:'CLOSED'})).status,200);
  r=await put({...boot.config,displayMode:'aggregate'});assert.equal(r.status,200);assert.equal((await r.json()).config.widgets.synthetic.url,widget.url);
  assert.equal((await fetch(base+'/direct')).headers.get('content-security-policy').includes("frame-ancestors 'none'"),true);
  assert.equal((await(await fetch(base+'/settings')).text()).includes('<iframe'),false);
  const publicHealth=JSON.stringify(await get('/health'));assert.equal(publicHealth.includes('private=exact'),false);assert.equal(publicHealth.includes(a),false);
  console.log('Direct Widgets contracts passed: one package/no OBS/native/routing, explicit mode, legacy save preservation, one durable owner, disabled/unconfirmed handoff rejection, restart/no theft, existing CLOSED recovery and exact URL preservation.');
 }finally{await host?.services.stopAll();fs.rmSync(root,{recursive:true,force:true});}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
