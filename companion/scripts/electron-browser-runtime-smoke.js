'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{once}=require('node:events');
const {app,BrowserWindow}=require('electron'),{buildModules}=require('../../scripts/build-modules');
const {fixture:audioFixture}=require('./audio-routing-fixture'),{fixture:timerFixture}=require('./countdown-fixture');
const bundle=path.resolve(process.argv[2]),root=path.resolve(process.argv[3]);
const {CompanionHost}=require(path.join(bundle,'resources/app.asar/src/companion-host'));
app.setPath('userData',root);app.commandLine.appendSwitch('disable-gpu');
const windows=[];let audio,timer,ai,failed=false;
function window(){const w=new BrowserWindow({show:false,width:1100,height:900,webPreferences:{contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}});windows.push(w);return w;}
async function wait(check,label){const until=Date.now()+12000;while(Date.now()<until){if(await check())return;await new Promise(r=>setTimeout(r,50));}throw Error('Timed out: '+label);}
async function freePort(){const s=http.createServer();s.listen(0,'127.0.0.1');await once(s,'listening');const port=s.address().port;await new Promise(r=>s.close(r));return port;}
async function main(){
 await app.whenReady();
 audio=await audioFixture(path.join(root,'audio'),{minimal:true,Host:CompanionHost});
 assert.deepEqual(audio.host.registry.manifests().map(i=>i.manifest.id),['audio-routing']);
 const a=window(),av=code=>a.webContents.executeJavaScript(code);
 await a.loadURL(audio.host.publicInstalledModules().modules[0].nodeUrl);
 await wait(()=>av("document.querySelectorAll('#source-list select').length===2"),'standalone Audio Routing inventory');
 assert.equal(audio.calls.filter(c=>!/ - Refresh$/.test(c.name)).length,0);
 await av("document.querySelector('#source-list select').value='vodSafe';document.querySelector('#source-list select').dispatchEvent(new Event('change',{bubbles:true}));document.getElementById('save-button').click()");
 await wait(()=>audio.calls.some(c=>c.name==='Audio Routing - Save'),'standalone Audio Routing save');
 await wait(()=>av("!document.getElementById('save-button').disabled"),'Audio Routing save acknowledgement');
 assert.equal(audio.calls.some(c=>/Apply/.test(c.name)),false);
 timer=await timerFixture(path.join(root,'timer'),CompanionHost,{minimal:true});
 assert.deepEqual(timer.host.registry.manifests().map(i=>i.manifest.id),['countdown']);
 const c=window(),o=window(),cv=code=>c.webContents.executeJavaScript(code),ov=code=>o.webContents.executeJavaScript(code),registration=timer.host.publicInstalledModules().modules[0];
 await c.loadURL(registration.nodeUrl);await o.loadURL(registration.extensionOverlayUrl);
 await wait(()=>cv("document.getElementById('connection').textContent==='Streamer.bot connected'"),'standalone Countdown connected');
 assert.equal(timer.calls.length,0,'Opening direct controls/renderer must not start timer');
 await cv("document.getElementById('seconds').value='30';document.getElementById('minutes').value='0';document.getElementById('hours').value='0';document.getElementById('timer-form').requestSubmit()");
 await wait(()=>ov("!document.getElementById('countdown-layer').hidden"),'direct Countdown output');
 await cv("document.getElementById('pause').click()");await wait(()=>timer.payload().status==='paused','standalone Countdown pause');
 await cv("document.getElementById('resume').click()");await wait(()=>timer.payload().status==='running','standalone Countdown resume');
 const end=timer.payload().endTimeMs,starts=timer.calls.filter(c=>c.name==='Countdown - Start').length;
 await new Promise(resolve=>{c.webContents.once('did-finish-load',resolve);c.reload();});await wait(()=>cv("document.getElementById('connection').textContent==='Streamer.bot connected'"),'Countdown reload');
 assert.equal(timer.payload().endTimeMs,end);assert.equal(timer.calls.filter(c=>c.name==='Countdown - Start').length,starts);
 const apiPort=await freePort(),servicePort=await freePort();
 ai=new CompanionHost({version:require('../package.json').version,dataDirectory:path.join(root,'ai'),controlApiPort:apiPort,streamerBotUrl:'ws://127.0.0.1:1/'});
 const manifests=ai.registry.manifests.bind(ai.registry);ai.registry.manifests=()=>manifests().map(i=>({...i,manifest:{...i.manifest,service:{...i.manifest.service,port:servicePort}}}));
 const create=ai.createInstalledService.bind(ai);ai.createInstalledService=(m,d)=>create({...m,service:{...m.service,port:servicePort}},d);
 ai.start();await once(ai.controlApi.server,'listening');
 const output=path.join(root,'ai-packages');buildModules(['local-ai'],{output});
 await ai.installModulePackage(path.join(output,'local-ai-'+require('../../modules/local-ai/module.json').version+'.streammodule'));
 assert.deepEqual(ai.registry.manifests().map(i=>i.manifest.id),['local-ai']);await ai.moduleState();await ai.services.execute('local-ai','start');
 const l=window(),lv=code=>l.webContents.executeJavaScript(code);
 await l.loadURL(ai.publicInstalledModules().modules[0].nodeUrl);await wait(()=>lv("!document.getElementById('model').disabled"),'standalone Local AI settings');
 await lv("document.getElementById('model').value='fixture:latest';document.getElementById('model').dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('save').click()");
 await wait(()=>{try{return JSON.parse(fs.readFileSync(path.join(root,'ai/module-data/local-ai/config.json'))).model==='fixture:latest';}catch{return false;}},'standalone Local AI save');
 const saved=JSON.parse(fs.readFileSync(path.join(root,'ai/module-data/local-ai/config.json')));assert.equal(saved.enabled,false);assert.equal(saved.model,'fixture:latest');
 console.log('Packaged host, one module at a time, no Dock/Phone/aggregate: Audio Routing direct settings/Save without Apply; Countdown direct rendering/start/pause/resume/reload without restart; Local AI settings/save with no native connection or backend.');
}
main().catch(error=>{console.error(error.stack);failed=true;}).finally(async()=>{for(const w of windows)if(!w.isDestroyed())w.destroy();await audio?.close();await timer?.close();await ai?.services.stopAll();await ai?.controlApi.stop();app.exit(failed?1:0);});

