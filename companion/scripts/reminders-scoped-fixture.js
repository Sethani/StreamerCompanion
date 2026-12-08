'use strict';
const {fixture:base}=require('./test-browser-foundation'),{buildModules}=require('../../scripts/build-modules');
const manifest=require('../../modules/reminders/module.json');
async function fixture(root,Host){
 const f=await base(root,Host),extra=buildModules(['reminders'],{output:f.output});f.catalog.modules.push(...extra.modules);
 const inventory=require('../../modules/reminders/streamerbot/export.json').data.actions.map(a=>({id:a.id,name:a.name,enabled:true}));
 let actions=inventory.filter(a=>a.name!=='Reminders - Add'); // No chat sender/basic imports at all.
 f.setActions(actions);await f.host.installCatalogModule('reminders');let revision=1,hold=false;
 const payload={items:[{id:'one',targetKey:'synthetic',message:'Synthetic open reminder',status:'open'},{id:'history',targetKey:'synthetic',message:'Synthetic completed reminder',status:'completed'}],config:{maximumPerTarget:20,messageLength:240,retained:'private-limit'},retained:'private-field',phoneDeckVersion:1,phoneDeckResults:{}};
 function publish(){const open=payload.items.filter(i=>i.status!=='completed');payload.phoneDeck={openCount:open.length,unfinished:open.map(i=>({id:i.id,label:i.targetKey+' · '+i.message}))};f.globals.set('portable.reminders.private',JSON.stringify({schemaVersion:1,feature:'remindersPrivate',revision:revision++,payload}));}
 publish();const rpc=[];
 f.websocket.on('connection',s=>{s.send(JSON.stringify({info:{version:'fixture'}}));s.on('message',raw=>{
  const m=JSON.parse(raw);rpc.push(m);if(m.request!=='DoAction'||hold)return;
  const name=m.action.name||inventory.find(a=>a.id===m.action.id)?.name,args=m.args||{};
  if(!name?.startsWith('Reminders - '))return;
  if(name==='Reminders - Send Chat'||name==='Reminders - Basic Chat'||name==='Reminders - Add'||name==='Reminders - List Mine')throw Error('Fixture forbids chat command dispatch');
  if(name==='Reminders - Complete'||args.reminderMode==='phone-complete'){const item=payload.items.find(i=>i.id===args.id);if(item)item.status='completed';}
  if(name==='Reminders - Restore'){const item=payload.items.find(i=>i.id===args.id);if(item)item.status='open';}
  if(name==='Reminders - Delete')payload.items=payload.items.filter(i=>i.id!==args.id);
  if(args.requestId)payload.phoneDeckResults[args.requestId]={status:'completed'};
  publish();
 });});
 return{...f,payload,inventory,rpc,publish,hold:v=>{hold=v;},setReminderActions:value=>{actions=value;f.setActions(value);}};
}
module.exports={fixture,manifest};
