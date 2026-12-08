'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {providerFixture}=require('./phone-deck-provider-fixture');
async function main(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'phone-brb-optional-'));let f;
 try{
  f=await providerFixture(root);const manifest=require('../../modules/brb-rotation/module.json');
  f.modules.splice(0,f.modules.length,{packageId:manifest.id,name:manifest.name,state:'ready',category:'Media',phoneDeck:manifest.ui.phoneDeck});
  for(const action of require('../../modules/brb-rotation/streamerbot/export.json').data.actions)f.actions.push({id:action.id,name:action.name,enabled:true});
  const payload={phoneDeckVersion:1,active:false,status:'Stopped',error:'',sourceRequirementsMet:false,canToggle:false,phoneDeckResults:{}};
  f.globals['portable.brb.state']={payload};const config=structuredClone(f.deck.service.config);
  await f.enable();
  const controls=()=>f.deck.service.providers.catalog().find(g=>g.packageId==='brb-rotation').controls;
  const control=id=>controls().find(c=>c.id===id);
  assert.ok(control('start').reason);assert.ok(control('toggle').reason);assert.equal(control('stop').reason,'');
  payload.active=true;payload.canToggle=true;await f.deck.service.providers.refresh();
  assert.equal(control('toggle').reason,'','A running session must remain stoppable when an integration disappears');
  payload.active=false;payload.sourceRequirementsMet=true;await f.deck.service.providers.refresh();
  assert.equal(control('start').reason,'');assert.equal(f.deck.service.obs.state.connected,false,'Module-only controls need no OBS connection');
  assert.equal(f.writes.length,0);assert.deepEqual(f.deck.service.config,config);
  console.log('Phone BRB optionality passed: unavailable selected sources block Start, Stop/Back remain usable, provider-only readiness without OBS, unchanged cards and no action dispatch.');
 }finally{await f?.close();fs.rmSync(root,{recursive:true,force:true});}
}
main().catch(error=>{console.error(error);process.exitCode=1});
