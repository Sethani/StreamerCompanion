'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {fixture,manifest}=require('./reminders-scoped-fixture'),{providerFixture}=require('./phone-deck-provider-fixture'),schema=require('../../modules/phone-deck/service/provider-schema');
async function main(){const root=fs.mkdtempSync(path.join(os.tmpdir(),'reminders-scopes-'));let f,phone;
 try{
  f=await fixture(path.join(root,'native'));const row=async()=>(await f.host.listModules()).modules.find(m=>m.id==='reminders');
  let r=await row();assert.equal(r.state,'streamerbot-required');for(const id of ['initialize','complete','restore','delete','storage'])assert.equal(r.features.find(x=>x.id===id).available,true,id);for(const id of ['text','routing','chat-settings','add'])assert.equal(r.features.find(x=>x.id===id).available,false,id);
  const original=JSON.stringify(f.payload),baseline=f.inventory.filter(a=>a.name!=='Reminders - Add');
  for(const name of ['Reminders - Complete','Reminders - Engine'])for(const enabled of [false,null,'missing']){
   f.setReminderActions(enabled==='missing'?baseline.filter(a=>a.name!==name):baseline.map(a=>a.name===name?{...a,enabled}:a));r=await row();assert.equal(r.features.find(x=>x.id==='complete').available,false);assert.equal(r.features.find(x=>x.id==='restore').available,name!=='Reminders - Engine');
  }
  f.setReminderActions(baseline);await row();assert.equal(f.calls.length,0);assert.equal(JSON.stringify(f.payload),original);
  const d=manifest.ui.phoneDeck,c=d.controls.find(c=>c.id==='complete');phone=await providerFixture(path.join(root,'phone'),{companionUrl:f.base,nativeUrl:f.host.registry.streamerBotUrl});await phone.deck.connect();await phone.enable();
  const config=structuredClone(phone.deck.service.config);config.pages[0].items.push({id:'reminder-complete',type:'form',mode:'provider',label:'Complete',size:'full',packageId:'reminders',controlId:c.id,providerRevision:schema.revision(d,c),values:{}});let response=await phone.deck.api('config','PUT',config);assert.equal(response.status,200,await response.clone().text());const layout=structuredClone(phone.deck.service.config);
  const request={itemId:'reminder-complete',revision:layout.revision,requestId:'reminder-scope-one',value:{reminder:'one'}};
  response=await phone.deck.api('execute','POST',request);assert.equal(response.status,200,await response.clone().text());assert.equal(f.payload.items.find(i=>i.id==='one').status,'completed');const count=f.calls.length;assert.equal((await phone.deck.api('execute','POST',request)).status,200);assert.equal(f.calls.length,count);
  f.payload.items.push({id:'two',targetKey:'synthetic',message:'Second',status:'open'});f.publish();await phone.deck.service.providers.refresh();f.setReminderActions(baseline.map(a=>a.name==='Reminders - Engine'?{...a,enabled:false}:a));response=await phone.deck.api('execute','POST',{...request,requestId:'reminder-disabled',value:{reminder:'two'}});assert.equal(response.status,502);assert.equal(f.calls.length,count);assert.deepEqual(phone.deck.service.config,layout);assert.ok(f.payload.items.some(i=>i.id==='history'));assert.equal(f.payload.retained,'private-field');
  console.log('Reminders scopes passed: backlog independent of missing chat/Add, disabled/missing/unknown own actions, actual Host/Phone partial-import completion, duplicate suppression, fresh Engine denial and preserved history/layout. Synthetic only.');
 }finally{await phone?.close();await f?.close();fs.rmSync(root,{recursive:true,force:true});}}
main().catch(e=>{console.error(e.stack);process.exitCode=1;});
