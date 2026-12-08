'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),http=require('node:http');
const {CompanionHost}=require('../src/companion-host'),{buildModules}=require('../../scripts/build-modules');
async function main(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'spotify-optional-'));let host;
 const previous=process.env.SPOTIFY_TEST_MODE;process.env.SPOTIFY_TEST_MODE='1';
 try{
  const reserve=http.createServer();await new Promise(r=>reserve.listen(0,'127.0.0.1',r));const port=reserve.address().port;await new Promise(r=>reserve.close(r));
  // A refused local socket proves actual disconnection, rather than an empty simulated inventory.
  host=new CompanionHost({dataDirectory:path.join(root,'profile'),streamerBotUrl:'ws://127.0.0.1:'+port});
  const create=host.createInstalledService.bind(host);host.createInstalledService=(manifest,directory)=>create({...manifest,service:{...manifest.service,port}},directory);
  const output=path.join(root,'packages');buildModules(['spotify'],{output});
  await host.installModulePackage(path.join(output,'spotify-'+require('../../modules/spotify/module.json').version+'.streammodule'));
  let inventory=await host.listModules();assert.equal(inventory.streamerBot.connected,false);assert.equal(inventory.modules[0].state,'ready');
  assert.deepEqual(host.registry.manifests().map(m=>m.manifest.id),['spotify']);
  const service=host.services.get('spotify');assert.equal(host.services.dependencyState(service).ready,true);
  await service.start();const base='http://127.0.0.1:'+port;
  assert.equal((await fetch(base+'/spotify/settings')).status,200);
  const health=await(await fetch(base+'/health')).json();assert.equal(health.testPlayback.startCount,0);assert.equal(health.configured,false);
  host.featureProbeAt=0;inventory=await host.listModules();let features=new Map(inventory.modules[0].features.map(f=>[f.id,f]));
  assert.equal(features.get('settings').available,true);assert.equal(features.get('manual-playback').available,false);assert.equal(features.get('scene-automation').available,false);
  const directory=service.dataDirectory;
  const config={clientId:'synthetic-client',clientSecret:'synthetic-secret',sceneAutomation:{enabled:false},announcements:{songCommandEnabled:true,playlistCommandEnabled:true,nowPlayingEnabled:false}};
  fs.writeFileSync(path.join(directory,'config.json'),JSON.stringify(config));fs.writeFileSync(path.join(directory,'spotify-auth.json'),JSON.stringify({refreshToken:'synthetic-refresh'}));
  host.featureProbeAt=0;inventory=await host.listModules();features=new Map(inventory.modules[0].features.map(f=>[f.id,f]));
  assert.equal(features.get('manual-playback').available,true);assert.equal(features.get('song-command').available,false);assert.equal(features.get('countdown-integration').available,false);
  const owner=await(await fetch(base+'/api/spotify/phone-deck/state')).json();
  const response=await fetch(base+'/api/spotify/phone-deck/control',{method:'POST',headers:{Origin:base,'X-Companion-CSRF':owner.csrf},body:JSON.stringify({command:'resume',requestId:'isolated-resume'})});assert.equal(response.status,200);
  assert.equal((await(await fetch(base+'/health')).json()).testPlayback.startCount,1);
  const publicFeatures=JSON.stringify(inventory.modules[0].features);for(const secret of ['synthetic-secret','synthetic-refresh'])assert.equal(publicFeatures.includes(secret),false);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(directory,'config.json'))),config,'Independent playback preserves automation/chat settings');
  console.log('Spotify optionality passed: actual isolated service starts without native imports/connection, settings without account, configured synthetic playback without chat/scenes/Countdown, independent feature states and unchanged settings.');
 }finally{await host?.services.stopAll();if(previous===undefined)delete process.env.SPOTIFY_TEST_MODE;else process.env.SPOTIFY_TEST_MODE=previous;fs.rmSync(root,{recursive:true,force:true});}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
