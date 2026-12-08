'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
const review=require('../../docs/remaining-action-scope-review.json');
async function main(){const root=fs.mkdtempSync(path.join(os.tmpdir(),'remaining-scopes-'));let f;try{
 const ids=[...new Set(review.operations.map(x=>x.module))];
 f=await require('./test-browser-foundation').fixture(root,undefined,ids);
 for(const id of ids)await f.host.installCatalogModule(id);
 const inventory=f.catalog.modules.flatMap(m=>[...m.streamerbot.requiredActions,...m.streamerbot.optionalActions||[]]).map(name=>({name,enabled:true}));
 const window={};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/browser-runtime/v1/streamerbot-transport.js'),'utf8'),{window,fetch:(route,options)=>fetch(f.base+route,options)});
 const transport=window.StreamingTransport.create(),calls=[];transport.request=async(name,args)=>{calls.push({name,args});return {status:'ok'};};
 for(const row of review.operations){
  const m=require('../../modules/'+row.module+'/module.json'),scope=m.features.find(x=>x.id===row.scope);
  assert.ok(scope?.actions?.[m.id]?.includes(row.action));
  const required=Object.values(scope.actions).flat(),wrapper=JSON.parse(fs.readFileSync(path.join(__dirname,'../../modules',m.id,'streamerbot/export.json'))).data.actions;
  const action=wrapper.find(a=>a.name===row.action);for(const step of action.subActions.filter(a=>a.type===4&&a.enabled))assert.ok(required.includes(wrapper.find(a=>a.id===step.actionId).name),'Scope must include actual nested owner');
  const registration=[m.ui.transport,...m.ui.transports||[]].find(t=>row.action.startsWith(t.actionPrefix+' - '));assert.ok(registration,row.action);
  const mode=row.action.slice(registration.actionPrefix.length+3);
  // Only the reviewed operation's actual imports are present; every unrelated native is absent.
  f.setActions(inventory.filter(a=>required.includes(a.name)));await transport.execute(registration.feature,mode,{requestId:'synthetic'});
  assert.equal(calls.at(-1).args.action.name,row.action);
  for(const name of required)for(const enabled of [false,undefined,'missing']){
   f.setActions(enabled==='missing'?inventory.filter(a=>a.name!==name):inventory.map(a=>a.name===name?{name:a.name,enabled}:a));
   const count=calls.length;await assert.rejects(()=>transport.execute(registration.feature,mode));assert.equal(calls.length,count,row.action+' must fail closed for '+name);
  }
 }
 assert.equal(calls.length,review.operations.length);assert.equal(f.calls.length,0);assert.equal(f.host.services.hasRunningServices(),false);
 // Do not silently hide future audit findings behind these three native-only dispositions.
 const all=require('../../scripts/audit-module-optionality').audit(path.join(__dirname,'../..'));
 for(const row of all.rows){const m=require('../../modules/'+row.id+'/module.json');for(const action of m.ui?.actions||[]){
  if(!(m.features||[]).some(s=>s.streamerbot===true&&s.actions?.[m.id]?.includes(action)))assert.ok(review.retainedLegacyGates.some(r=>r.module===m.id&&r.action===action),'Unreviewed action: '+action);
 }}
 console.log('Final action scope matrix passed: '+calls.length+' operations, actual Host/browser SDK, only own imports present; missing/disabled/unverified actual dependencies fail closed. Three explicit native-only legacy gates retained. Recording sinks only.');
 }finally{await f?.close();fs.rmSync(root,{recursive:true,force:true});}}
main().catch(e=>{console.error(e.stack);process.exitCode=1;});
