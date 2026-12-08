'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {fixture}=require('./audio-routing-fixture'),{providerFixture}=require('./phone-deck-provider-fixture'),schema=require('../../modules/phone-deck/service/provider-schema');
async function main(){const root=fs.mkdtempSync(path.join(os.tmpdir(),'phone-scoped-audio-'));let audio,f;
 try{
  audio=await fixture(path.join(root,'audio'),{minimal:true,hello:true});const inventory=require('../../modules/audio-routing/streamerbot/export.json').data.actions.map(a=>({id:a.id,name:a.name,enabled:true}));
  audio.setActions(inventory.filter(a=>a.name!=='Audio Routing - Apply Listener'));
  assert.equal((await audio.host.listModules()).modules.find(m=>m.id==='audio-routing').state,'streamerbot-required');
  f=await providerFixture(path.join(root,'deck'),{companionUrl:audio.base,nativeUrl:audio.host.registry.streamerBotUrl});await f.deck.connect();await f.enable();
  const d=require('../../modules/audio-routing/module.json').ui.phoneDeck,c=d.controls.find(c=>c.id==='toggle'),config=structuredClone(f.deck.service.config),before=structuredClone(config.pages[0].items);
  config.pages[0].items.push({id:'scoped-audio',type:'button',label:'VOD',size:'2x1',icon:'volume-2',color:'#315f78',hold:false,action:{type:'provider',packageId:'audio-routing',controlId:c.id,providerRevision:schema.revision(d,c),values:{}}});
  let r=await f.deck.api('config','PUT',config);assert.equal(r.status,200,await r.clone().text());const layout=structuredClone(f.deck.service.config);
  const request={itemId:'scoped-audio',revision:layout.revision,requestId:'scoped-real-audio'};
  r=await f.deck.api('execute','POST',request);assert.equal(r.status,200,await r.clone().text());assert.equal((await r.json()).result.status,'completed');assert.equal(audio.state.config.gameAudioVodSafe,false);assert.equal(audio.calls.filter(c=>c.name==='Audio Routing - Toggle').length,1);
  assert.equal((await f.deck.api('execute','POST',request)).status,200);assert.equal(audio.calls.filter(c=>c.name==='Audio Routing - Toggle').length,1);
  audio.setActions(inventory.filter(a=>a.name!=='Audio Routing - Apply Listener').map(a=>a.name==='Audio Routing - Engine'?{...a,enabled:false}:a));
  r=await f.deck.api('execute','POST',{...request,requestId:'scoped-engine-disabled'});assert.equal(r.status,502);assert.equal(audio.calls.filter(c=>c.name==='Audio Routing - Toggle').length,1,'Missing dependency dispatched a toggle');
  assert.deepEqual(f.deck.service.config,layout);assert.deepEqual(layout.pages[0].items.slice(0,before.length),before);
  console.log('Phone scoped Audio passed against actual Companion registry and shared native endpoint: partial listener import, exact real card/ID, confirmed VOD toggle, no duplicate replay, fresh Engine denial and preserved layout. Synthetic OBS only.');
 }finally{await f?.close();await audio?.close();fs.rmSync(root,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e.stack);process.exitCode=1;});
