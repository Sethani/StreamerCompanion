'use strict';
const {fixture:base}=require('./test-browser-foundation'),{buildModules}=require('../../scripts/build-modules');
async function fixture(root,Host){const f=await base(root,Host),extra=buildModules(['source-modules'],{output:f.output});f.catalog.modules.push(...extra.modules);const inventory=require('../../modules/source-modules/streamerbot/export.json').data.actions.map(a=>({id:a.id,name:a.name,enabled:true}));let actions=inventory.filter(a=>a.name!=='Module Routing - Scene Changed'),hold=false,revision=1;
 f.setActions(actions);await f.host.installCatalogModule('source-modules');let payload={version:1,currentScene:'',phoneDeckVersion:1,phoneDeckResults:{},retained:'private-field',modules:{absent:{mode:'scenes',scenes:['Starting Soon','Missing Scene']},other:{mode:'disabled',scenes:['Preserved Scene']}}};
 function publish(){f.broadcast({schemaVersion:1,feature:'moduleRouting',type:'state',revision:revision++,payload:structuredClone(payload)});}publish();
 f.websocket.on('connection',s=>{s.send(JSON.stringify({info:{version:'fixture'}}));s.on('message',raw=>{const m=JSON.parse(raw);if(m.request!=='DoAction'||hold)return;const name=m.action.name||inventory.find(a=>a.id===m.action.id)?.name,a=m.args||{};if(name==='Module Routing - Save')Object.assign(payload.modules,JSON.parse(a.moduleRoutingJson).modules);else if(name==='Module Routing - Engine'&&a.moduleRoutingMode==='set-mode'){payload.modules[a.moduleRoutingTarget].mode=a.moduleRoutingVisibility;payload.phoneDeckResults[a.requestId]={status:'completed'};}else throw Error('Unexpected routing action');publish();});});
 return{...f,inventory,get payload(){return payload;},publish,hold:v=>{hold=v;},setRoutingActions:value=>{actions=value;f.setActions(value);}};
}
module.exports={fixture};
