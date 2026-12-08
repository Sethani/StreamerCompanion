'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {app,BrowserWindow,session}=require('electron'),{createService}=require('../../modules/embedded-widgets/service/runtime'),{sample}=require('./test-embedded-widgets');
const root=path.resolve(process.argv[3]);app.setPath('userData',root);app.commandLine.appendSwitch('disable-gpu');app.on('window-all-closed',()=>{});
let service,fixture;const windows=[],loads={tangia:0,generic:0};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function wait(check,label){const end=Date.now()+15000;while(Date.now()<end){if(await check())return;await sleep(40);}throw Error('Timed out: '+label);}
async function main(){
 await app.whenReady();let serviceBase;
 fixture=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost');res.setHeader('Content-Type','text/html');
  if(url.pathname==='/parent'){const source=serviceBase+'/overlay#parent='+encodeURIComponent('http://'+req.headers.host)+'&channel=synthetic';return res.end('<!doctype html><body><iframe id="child"></iframe><script>const frame=document.getElementById("child");frame.src='+JSON.stringify(source)+';setInterval(()=>frame.contentWindow.postMessage({type:"companion-widget-routing",version:1,channel:"synthetic",groups:{tangia:"visible",microlayer:"visible"}},'+JSON.stringify(serviceBase)+'),200);</script></body>');}
  const id=url.pathname.slice('/widget/'.length);if(Object.hasOwn(loads,id)){loads[id]++;return res.end('<!doctype html><body>synthetic widget</body>');}res.statusCode=404;res.end('not found');
 });await new Promise(r=>fixture.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+fixture.address().port;
 const directory=path.join(root,'data');fs.mkdirSync(directory);const legacy=sample();delete legacy.displayMode;legacy.widgets.tangia.url=base+'/widget/tangia?token=exact%2Fcase#fragment';legacy.widgets.notifications={...legacy.widgets.notifications,enabled:true,url:base+'/widget/generic'};
 const original=JSON.stringify(legacy);fs.writeFileSync(path.join(directory,'config.json'),original);
 service=createService({dataDirectory:directory,port:0});const port=await service.start();serviceBase='http://127.0.0.1:'+port;
 const blocked=[];session.defaultSession.webRequest.onBeforeRequest((d,cb)=>{const allowed=d.url.startsWith(base+'/')||d.url.startsWith(serviceBase+'/');if(!allowed)blocked.push(d.url);cb({cancel:!allowed});});
 async function open(url){const w=new BrowserWindow({show:false,width:1000,height:800,webPreferences:{contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}});windows.push(w);await w.loadURL(url);return{w,run:code=>w.webContents.executeJavaScript(code),child:()=>w.webContents.mainFrame.frames.find(f=>f.url.startsWith(serviceBase+'/overlay'))};}
 const editor=await open(serviceBase+'/settings'),wrongDirect=await open(serviceBase+'/direct');await wait(()=>editor.run("document.getElementById('displayMode').value==='aggregate'"),'legacy aggregate default');
 await sleep(500);assert.deepEqual(loads,{tangia:0,generic:0});assert.equal(fs.existsSync(path.join(directory,'render-owner.json')),false);assert.equal(fs.readFileSync(path.join(directory,'config.json'),'utf8'),original);
 const first=await open(base+'/parent');await wait(()=>loads.tangia===1&&loads.generic===1,'aggregate owner loads once');const child=first.child();assert.ok(child);
 const second=await open(base+'/parent');await sleep(700);assert.deepEqual(loads,{tangia:1,generic:1});assert.equal(await wrongDirect.run("document.querySelectorAll('iframe').length"),0);
 // Simulate an old renderer whose release cannot reach the service. It clears locally first.
 await child.executeJavaScript("window.realWidgetFetch=window.fetch;window.fetch=(url,options)=>options?.body&&JSON.parse(options.body).command==='release'?Promise.reject(Error('Synthetic lost release')):realWidgetFetch(url,options);void 0");
 await editor.run("document.getElementById('enabled').checked=false;document.getElementById('enabled').dispatchEvent(new Event('input'));document.getElementById('settings').requestSubmit()");
 await wait(()=>!service.state().enabled,'disable saved');await wait(()=>child.executeJavaScript("document.querySelectorAll('iframe').length===0"),'old frames cleared');
 const ownerFile=path.join(directory,'render-owner.json'),ownerBytes=fs.readFileSync(ownerFile,'utf8');first.w.destroy();second.w.destroy();wrongDirect.w.destroy();
 await service.stop();service=createService({dataDirectory:directory,port});await service.start();assert.equal(fs.readFileSync(ownerFile,'utf8'),ownerBytes);
 await editor.run("document.getElementById('reload').click()");await wait(()=>editor.run("document.getElementById('owner-status').textContent.includes('not confirmed')"),'unconfirmed owner after restart');
 await editor.run("document.getElementById('displayMode').value='direct';document.getElementById('displayMode').dispatchEvent(new Event('input'));document.getElementById('settings').requestSubmit()");
 await wait(()=>editor.run("document.getElementById('status').textContent.includes('release or recover')"),'mode cannot bypass old owner');assert.equal(service.state().displayMode,'aggregate');assert.deepEqual(loads,{tangia:1,generic:1});
 await editor.run("document.getElementById('off-stream').checked=true;document.getElementById('off-stream').dispatchEvent(new Event('input'));document.getElementById('request-release').click()");
 await wait(()=>editor.run("document.getElementById('owner-status').textContent.includes('Release requested')"),'release requested');
 await editor.run("document.getElementById('views-closed').checked=true;document.getElementById('closed-confirmation').value='CLOSED';document.getElementById('closed-confirmation').dispatchEvent(new Event('input'));document.getElementById('confirm-recovery').click()");
 await wait(()=>editor.run("document.getElementById('owner-status').textContent.includes('No renderer')"),'explicit CLOSED recovery');
 await editor.run("document.getElementById('settings').requestSubmit()");await wait(()=>service.state().displayMode==='direct','direct saved while disabled');
 assert.equal(service.state().widgets.tangia.url,legacy.widgets.tangia.url);assert.equal(service.state().widgets.tangia.group,'tangia');
 assert.equal(await editor.run("getComputedStyle(document.querySelector('[data-field=group]').closest('label')).display"),'none','Aggregate-only group choices are hidden in direct mode');
 await editor.run("document.getElementById('enabled').checked=true;document.getElementById('enabled').dispatchEvent(new Event('input'));document.getElementById('settings').requestSubmit()");await wait(()=>service.state().enabled,'explicit enable');
 const direct=await open(serviceBase+'/direct');await wait(()=>loads.tangia===2&&loads.generic===2,'direct owner loads once');const duplicate=await open(serviceBase+'/direct'),aggregate=await open(base+'/parent');await sleep(800);
 assert.deepEqual(loads,{tangia:2,generic:2});assert.equal(await duplicate.run("document.querySelectorAll('iframe').length"),0);assert.equal(await editor.run("document.querySelectorAll('iframe').length"),0);assert.equal(await direct.run("document.querySelectorAll('iframe').length"),2);assert.deepEqual(blocked,[]);
 assert.equal(service.state().widgets.tangia.url,legacy.widgets.tangia.url);assert.ok(aggregate.child());
 console.log('Direct Widgets browser passed: legacy aggregate preservation, inert editor/wrong route, two-view exclusion, lost-release restart without theft, explicit CLOSED recovery/mode switch, hidden irrelevant groups and mixed-route exclusion. Local synthetic embeds only.');
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{for(const w of windows)if(!w.isDestroyed())w.destroy();await sleep(100);await service?.stop();if(fixture){fixture.closeAllConnections();await new Promise(r=>fixture.close(r));}app.exit(process.exitCode||0);});
