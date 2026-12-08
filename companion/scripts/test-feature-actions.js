const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {once}=require('node:events'),{WebSocketServer}=require('ws');
const {CompanionHost}=require('../src/companion-host');
const {getActions}=require('../src/streamerbot-client');
const {validateFeatures}=require('../src/feature-availability');
async function main(){
 const temporary=fs.mkdtempSync(path.join(os.tmpdir(),'feature-actions-'));
 const server=new WebSocketServer({host:'127.0.0.1',port:0});await once(server,'listening');
 let inventory=[{name:'Fixture - Run',enabled:true},{name:'Fixture - Optional',enabled:false},{name:'Private unrelated action',enabled:true}],calls=[];
 server.on('connection',socket=>socket.on('message',raw=>{const message=JSON.parse(raw);calls.push(message.request);socket.send(JSON.stringify({id:message.id,status:'ok',actions:inventory}));}));
 const url='ws://127.0.0.1:'+server.address().port;
 const host=new CompanionHost({dataDirectory:temporary,streamerBotUrl:url});
 const manifest={schemaVersion:2,id:'fixture',name:'Fixture',version:'1.0.0',description:'Synthetic action availability.',streamerbot:{requiredActions:['Fixture - Run','Fixture - Unrelated'],optionalActions:['Fixture - Optional']},features:[
  {id:'configuration',name:'Configuration'},
  {id:'run',name:'Run',streamerbot:true,actions:{fixture:['Fixture - Run']}},
  {id:'optional',name:'Optional',streamerbot:true,actions:{fixture:['Fixture - Optional']}}
 ]};
 const directory=path.join(host.registry.dataDirectory,'fixture');fs.mkdirSync(directory);fs.writeFileSync(path.join(directory,'module.json'),JSON.stringify(manifest));
 const features=async()=>{const state=await host.listModules();assert.equal(JSON.stringify(state).includes('Private unrelated action'),false);return state.modules.find(m=>m.id==='fixture').features;};
 try{
  assert.deepEqual(await getActions(url),inventory.map(a=>a.name),'Legacy callers still receive names');
  let result=await features();assert.equal(result[0].available,true);assert.equal(result[1].available,true,'An unrelated missing action must not block this feature');assert.match(result[2].reasons.join(' '),/Enable action/);
  inventory=[];result=await features();assert.match(result[1].reasons.join(' '),/Import action/);assert.equal(result[0].available,true);
  inventory=[{name:'Fixture - Run'}];result=await features();assert.match(result[1].reasons.join(' '),/not verified/);
  inventory=[{name:'Fixture - Run',enabled:'true'}];assert.equal((await features())[1].available,false);
  inventory=[{name:'Fixture - Run',enabled:true},{name:'Fixture - Run',enabled:true}];assert.match((await features())[1].reasons.join(' '),/not verified/,'Duplicate names are ambiguous');
  inventory={malformed:true};assert.equal((await host.listModules()).streamerBot.connected,false,'Malformed inventories do not escape the socket callback');
  const player={schemaVersion:2,id:'player',name:'Player',version:'1.0.0',description:'Synthetic integration.',streamerbot:{requiredActions:['Player - Run','Player - Unrelated']}};
  const playerDirectory=path.join(host.registry.dataDirectory,'player');fs.mkdirSync(playerDirectory);fs.writeFileSync(path.join(playerDirectory,'module.json'),JSON.stringify(player));
  manifest.dependencies={optionalModules:{player:'^1.0.0'}};
  manifest.features.push({id:'player',name:'Player output',streamerbot:true,modules:{player:'^1.0.0'},actions:{player:['Player - Run']}});
  fs.writeFileSync(path.join(directory,'module.json'),JSON.stringify(manifest));
  inventory=[{name:'Fixture - Run',enabled:true},{name:'Player - Run',enabled:true}];assert.equal((await features())[3].available,true,'Missing unrelated integration action must not block scoped output');
  inventory[1].enabled=false;let scoped=await features();assert.equal(scoped[1].available,true);assert.match(scoped[3].reasons.join(' '),/Enable action: Player/);
  player.streamerbot.requiredActions=['Player - Other'];fs.writeFileSync(path.join(playerDirectory,'module.json'),JSON.stringify(player));assert.match((await features())[3].reasons.join(' '),/action contract unavailable/);
  const invalid=structuredClone(manifest);invalid.features[1].actions.fixture=['Unknown action'];assert.throws(()=>validateFeatures(invalid));
  invalid.features[1].actions={'undeclared-owner':['Fixture - Run']};assert.throws(()=>validateFeatures(invalid));
  assert.ok(calls.every(request=>request==='GetActions'),'No action dispatch, globals or service requests');
  console.log('Feature actions passed: scoped required/optional imports, enabled/disabled/unknown/ambiguous status, legacy name API, malformed input, strict ownership, private inventory exclusion and inert inspection.');
 }finally{for(const socket of server.clients)socket.terminate();await new Promise(resolve=>server.close(resolve));fs.rmSync(temporary,{recursive:true,force:true});}
}
main().catch(error=>{console.error(error);process.exitCode=1});
