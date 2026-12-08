const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {app,BrowserWindow,session}=require('electron'),{fixture}=require('./test-browser-foundation'),{buildModules}=require('../../scripts/build-modules');
const bundle=path.resolve(process.argv[2]),temporary=path.resolve(process.argv[3]);
const {CompanionHost}=require(path.join(bundle,'resources/app.asar/src/companion-host'));
app.on('window-all-closed',()=>{});app.setPath('userData',temporary);app.commandLine.appendSwitch('disable-gpu');let test;const windows=[];
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function wait(check,label){const end=Date.now()+15000;while(Date.now()<end){if(await check())return;await sleep(40);}throw Error('Timed out: '+label);}
async function main(){
 await app.whenReady();test=await fixture(path.join(temporary,'fixture'),CompanionHost);await test.host.installCatalogModule('video');
 const output=path.join(temporary,'clips');buildModules(['shoutout-clips'],{output});await test.host.installModulePackage(path.join(output,'shoutout-clips-'+require('../../modules/shoutout-clips/module.json').version+'.streammodule'));
 test.setActions([...test.allActions,...require('../../modules/shoutout-clips/module.json').streamerbot.requiredActions]);
 const payloads={video:{rendererProtocol:1,config:{},current:{visible:false}},shoutoutClip:{rendererProtocol:1,config:{clip:{playerMode:'twitch'},label:{}},clip:{visible:false}}},revisions={video:1,shoutoutClip:1},claims=[];
 function publish(feature){const value={schemaVersion:1,feature,revision:++revisions[feature],payload:structuredClone(payloads[feature])};test.globals.set(feature==='video'?'portable.video.state':'portable.shoutoutClip.state',JSON.stringify(value));for(const socket of test.websocket.clients)if(socket.readyState===1)socket.send(JSON.stringify({event:{source:'General',type:'Custom'},data:value}));}
 test.websocket.on('connection',socket=>socket.on('message',raw=>{
  const m=JSON.parse(raw);if(m.request!=='DoAction'||!m.action?.name?.endsWith(' - Renderer'))return;
  const feature=m.action.name.startsWith('Video')?'video':'shoutoutClip',field=feature==='video'?'current':'clip',current=payloads[feature][field],a=m.args;
  claims.push(m);if(current.visible!==true||current.requestId!==a.playbackRequestId||current.startedAtMs!==Number(a.startedAtMs))return;
  if(a.rendererOperation==='claim'&&!current.rendererId){current.rendererId=a.rendererId;publish(feature);}
  else if(a.rendererOperation==='complete'&&current.rendererId===a.rendererId){payloads[feature][field]={visible:false};publish(feature);}
 }));
 assert.deepEqual(test.host.registry.manifests().map(m=>m.manifest.id).sort(),['shoutout-clips','video']);publish('video');publish('shoutoutClip');test.broadcast({schemaVersion:1,feature:'moduleRouting',revision:1,payload:{version:1,currentScene:'Fixture',modules:{video:{mode:'global'},shoutoutclip:{mode:'global'}}}});
 session.defaultSession.webRequest.onBeforeRequest((details,callback)=>callback({cancel:!details.url.startsWith(test.base)&&!details.url.startsWith('ws://127.0.0.1:')}));
 const url=feature=>test.base+'/api/public/assets/'+(feature==='video'?'video/overlay/index.html':'shoutout-clips/overlay/index.html');
 async function open(mode,feature){const w=new BrowserWindow({show:false,webPreferences:{contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}});windows.push(w);w.webContents.on("console-message",(_e,level,message)=>{if(level>=3)console.log("renderer console",message)});await w.loadURL(mode==='aggregate'?test.base+'/api/public/assets/universal-overlay/overlay/index.html':url(feature));
  let frame;await wait(()=>{frame=mode==='aggregate'?w.webContents.mainFrame.frames.find(f=>f.url===url(feature)):w.webContents.mainFrame;return !!frame;},'renderer frame '+mode+' '+feature).catch(async error=>{console.log(await w.webContents.executeJavaScript("JSON.stringify({connected,routing,modules:modules.map(m=>({id:m.id,state:m.state,url:m.extensionOverlayUrl}))})"));throw error;});
  await frame.executeJavaScript("window.testPlays=0;HTMLMediaElement.prototype.play=function(){window.testPlays++;return Promise.resolve()};HTMLMediaElement.prototype.pause=function(){};HTMLMediaElement.prototype.load=function(){};Object.defineProperty(HTMLMediaElement.prototype,'src',{configurable:true,get(){return this.getAttribute('data-test-src')||''},set(value){this.setAttribute('data-test-src',value)}})");
  return{w,frame};}
 function request(feature){const current={visible:true,requestId:crypto.randomUUID(),rendererId:'',startedAtMs:Date.now(),src:test.base+'/synthetic.mp4',clipId:'SyntheticClip',hideAtMs:Date.now()+60000};payloads[feature][feature==='video'?'current':'clip']=current;publish(feature);return current;}
 for(const feature of ['video','shoutoutClip'])for(const modes of [['direct','direct'],['aggregate','aggregate'],['direct','aggregate']]){
  payloads.video.current={visible:false};payloads.shoutoutClip.clip={visible:false};publish('video');publish('shoutoutClip');
  if(modes[0]==='aggregate'&&!test.host.registry.readManifest('universal-overlay')){await test.host.installCatalogModule('source-modules');await test.host.installCatalogModule('universal-overlay');}console.log('Scenario',feature,modes.join('/'));const first=await open(modes[0],feature),second=await open(modes[1],feature);await sleep(350);publish(feature);await sleep(100);
  const before=claims.length;request(feature);
  const count=async view=>feature==='video'?view.frame.executeJavaScript('window.testPlays'):view.frame.executeJavaScript("document.getElementById('shoutoutclip-frame').hasAttribute('src')?1:0");
  await wait(async()=>await count(first)+await count(second)===1,'one player');assert.equal(await count(first)+await count(second),1);
  publish(feature);await sleep(100);assert.equal(await count(first)+await count(second),1,'Repeated state replayed media');
  const third=await open('direct',feature);await sleep(300);assert.equal(await count(third),0,'Opening current request replayed media');
  assert.ok(claims.slice(before).every(m=>m.action.name.endsWith(' - Renderer')));
  if(modes[0]==='direct'&&modes[1]==='direct'){
   const playCount=await count(first)+await count(second),claimCount=claims.length;
   for(const socket of test.websocket.clients)socket.close();await sleep(2600);publish(feature);await sleep(200);
   assert.equal(claims.length,claimCount,'Reconnect made a new claim');
   if(feature==='video')assert.equal(await count(first)+await count(second),playCount,'Reconnect replayed video');
   else assert.equal(await count(first)+await count(second)+await count(third),0,'Reconnect replayed clip iframe');
  }

  for(const view of [first,second,third])view.w.destroy();await sleep(50);
 }
 console.log('Packaged media rendering passed: real Video/Clips scripts, two direct/two aggregate/mixed views, one acknowledged source, inert repeated snapshots/new views, blocked remote embeds and synthetic media only.');
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{for(const w of windows)if(!w.isDestroyed())w.destroy();await test?.close();app.exit(process.exitCode||0);});
