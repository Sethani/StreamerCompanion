'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http');
const {WebSocketServer}=require('ws'),{InstalledService}=require('../src/installed-service');
async function main(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'spotify-snapshot-')),calls=[];
 const native=new WebSocketServer({host:'127.0.0.1',port:0});
 await new Promise(resolve=>native.once('listening',resolve));
 native.on('connection',socket=>socket.on('message',raw=>{const message=JSON.parse(raw);calls.push(message);socket.send(JSON.stringify({id:message.id,status:'ok'}));}));
 const reservation=http.createServer();await new Promise(r=>reservation.listen(0,'127.0.0.1',r));const port=reservation.address().port;await new Promise(r=>reservation.close(r));
 fs.writeFileSync(path.join(root,'config.json'),JSON.stringify({sceneAutomation:{enabled:true},announcements:{nowPlayingEnabled:false}}));
 const directory=path.resolve(__dirname,'../../modules/spotify'),manifest=JSON.parse(fs.readFileSync(path.join(directory,'module.json')));
 const service=new InstalledService({app:{},moduleDirectory:directory,dataDirectory:root,manifest:{...manifest,service:{...manifest.service,port}}});
 const previous=process.env.STREAMERBOT_WEBSOCKET_URL,mode=process.env.SPOTIFY_TEST_MODE;
 process.env.STREAMERBOT_WEBSOCKET_URL='ws://127.0.0.1:'+native.address().port;delete process.env.SPOTIFY_TEST_MODE;
 try{
  await service.start();const until=Date.now()+5000;while(!calls.length&&Date.now()<until)await new Promise(r=>setTimeout(r,20));
  assert.equal(calls.length,1);assert.equal(calls[0].request,'DoAction');assert.deepEqual(calls[0].action,{name:'Spotify - Scene Changed'});assert.deepEqual(calls[0].args,{});
  for(let i=0;i<3;i++)assert.ok((await fetch('http://127.0.0.1:'+port+'/health')).ok);
  assert.equal(calls.length,1,'Health reads must not request new scene effects');
  console.log('Spotify service startup requests exactly one current-scene snapshot through the native bridge; no launch, countdown, chat or real playback request.');
 }finally{
  await service.stop();for(const socket of native.clients)socket.terminate();await new Promise(r=>native.close(r));
  if(previous===undefined)delete process.env.STREAMERBOT_WEBSOCKET_URL;else process.env.STREAMERBOT_WEBSOCKET_URL=previous;
  if(mode===undefined)delete process.env.SPOTIFY_TEST_MODE;else process.env.SPOTIFY_TEST_MODE=mode;
  fs.rmSync(root,{recursive:true,force:true});
 }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
