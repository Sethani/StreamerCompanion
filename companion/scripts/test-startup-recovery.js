'use strict';
const assert=require('node:assert/strict'),{moduleStates}=require('../src/module-state'),{ServiceRegistry}=require('../src/service-registry');
async function main(){
 const manifests=['chat-routing','named-timers','spotify','phone-deck'].map(id=>({manifest:require('../../modules/'+id+'/module.json')}));
 manifests.push({manifest:require('../../modules/universal-dock/module.json')},{manifest:require('../../modules/source-modules/module.json')},{manifest:require('../../modules/universal-overlay/module.json')});
 const offline=moduleStates(manifests,require('../package.json').version,[],[],false);
 for(const id of ['chat-routing','named-timers']){assert.notEqual(offline.states.get(id).state,'missing-dependency');assert.match(offline.states.get(id).problem,/Streamer.bot/);}
 assert.equal(offline.states.get('spotify').state,'ready','Spotify service no longer waits for optional native features');
 const actions=manifests.flatMap(m=>m.manifest.streamerbot.requiredActions);const online=moduleStates(manifests,require('../package.json').version,['streamerbot-websocket'],actions,true);assert.equal(online.states.get('named-timers').state,'ready');
 const actualMissing=moduleStates(manifests.filter(m=>m.manifest.id!=='chat-routing'),require('../package.json').version,['streamerbot-websocket'],actions,true);assert.equal(actualMissing.states.get('named-timers').state,'ready','Missing optional Routing must not block timers');
 const required=structuredClone(manifests);required.find(m=>m.manifest.id==='named-timers').manifest.dependencies.modules['fixture-core']='^1.0.0';assert.equal(moduleStates(required,require('../package.json').version,['streamerbot-websocket'],actions,true).states.get('named-timers').state,'missing-dependency','Genuine missing prerequisites must still block');
 const r=new ServiceRegistry(),calls=[];for(const id of ['fixture-native','phone-deck'])r.register({manifest:{schemaVersion:1,id,name:id,provides:[],dependencies:{requiredCapabilities:id==='fixture-native'?['streamerbot-websocket']:[]}},status:'stopped',async state(){return{status:this.status};},async start(){calls.push(id);await new Promise(r=>setTimeout(r,5));this.status='running';},async stop(){this.status='stopped';}});
 r.config.autoStart={'fixture-native':true,'phone-deck':true};await r.startAll({automaticOnly:true});assert.deepEqual(calls,['phone-deck']);assert.equal(r.dependencyState(r.get('fixture-native')).missingRequired.length,0);assert.deepEqual(r.dependencyState(r.get('fixture-native')).waitingRequired,['streamerbot-websocket']);
 r.systemCapabilities.add('streamerbot-websocket');await Promise.all([r.reconcileAutomatic(),r.reconcileAutomatic()]);assert.deepEqual(calls,['phone-deck','fixture-native']);await r.reconcileAutomatic();assert.equal(calls.length,2);
 await r.execute('fixture-native','stop');await r.reconcileAutomatic();assert.equal(r.get('fixture-native').status,'stopped','Manual stop must not be undone by polling');
 await r.setAutoStart('fixture-native',true);await r.reconcileAutomatic();assert.equal(calls.length,3);r.systemCapabilities.delete('streamerbot-websocket');await r.execute('fixture-native','stop');await r.setAutoStart('fixture-native',true);await r.stopAll();r.systemCapabilities.add('streamerbot-websocket');await r.reconcileAutomatic();assert.equal(calls.length,3,'Stop all clears deferred starts');
 console.log('Startup recovery passed: installed/offline vs missing dependencies, late Streamer.bot availability, independent Phone Deck start, serialized pending startup, no duplicate starts and preserved manual Stop/Stop all.');
}
main().catch(e=>{console.error(e.stack);process.exitCode=1;});
