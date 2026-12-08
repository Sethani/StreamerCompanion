'use strict';
const {buildModules}=require('../../scripts/build-modules');
const assert=require('node:assert/strict'),path=require('node:path'),{app,BrowserWindow}=require('electron'),{fixture}=require('./wheel-fixture');
app.setPath('userData',path.resolve(process.argv[3]));app.commandLine.appendSwitch('disable-gpu');let f;const windows=[];
async function wait(fn,label){const end=Date.now()+12000;while(Date.now()<end){if(await fn())return;await new Promise(r=>setTimeout(r,40));}throw Error('Timed out: '+label);}
function open(){const w=new BrowserWindow({show:false,webPreferences:{contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}});windows.push(w);w.webContents.session.webRequest.onBeforeRequest((d,c)=>c({cancel:!d.url.startsWith(f.base+'/')&&!d.url.startsWith('ws://127.0.0.1:')}));return w;}
async function main(){await app.whenReady();f=await fixture(path.resolve(process.argv[3]));const editor=open(),a=open(),b=open();
 await editor.loadURL(f.base+'/api/public/assets/wheel/wheel/control.html');const edit=c=>editor.webContents.executeJavaScript(c);
 await wait(()=>edit("document.querySelectorAll('#profile-select option').length===2&&!document.getElementById('result-sound-enabled').disabled"),'current native sound protocol');
 await edit("document.getElementById('result-sound-id').append(new Option('Synthetic tone','tone'));document.getElementById('result-sound-id').value='tone';document.getElementById('result-sound-enabled').checked=true;document.getElementById('result-sound-enabled').dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('wheel-form').requestSubmit()");
 await wait(()=>f.config().resultSound?.enabled===true&&f.config().resultSound.id==='tone','explicit sound save');
 await wait(()=>edit("document.getElementById('effect-availability').textContent.includes('Requires sound-player')"),'missing optional sound module warning');
 for(const w of [a,b]){await w.loadURL(f.base+'/api/public/assets/wheel/overlay/index.html');await wait(()=>w.webContents.executeJavaScript("observedState && observedSpin===null"),'idle view');assert.equal(await w.webContents.executeJavaScript("document.querySelector('audio')===null"),true);}
 f.setActions([...f.allActions,'Wheel - Result Sound','Sound Player - Engine','Sound Player - Play','Sound Player - Renderer'].map(name=>({name,enabled:true})));f.command('Wheel - Spin',{profile:'synthetic',addToChecklist:false});await new Promise(r=>setTimeout(r,2600));assert.equal(f.calls.some(c=>c.name==='Wheel - Result Sound'),false,'Missing Sound package must not request playback even if native leftovers exist');
 const extra=buildModules(['sound-player'],{output:f.output});f.catalog.modules.push(...extra.modules);await f.host.installCatalogModule('sound-player');f.setActions(f.host.registry.manifests().flatMap(({manifest:m})=>[...m.streamerbot.requiredActions,...(m.streamerbot.optionalActions||[])]).map(name=>({name,enabled:true})));
 f.command('Wheel - Spin',{profile:'synthetic',addToChecklist:false});
 await wait(()=>f.calls.filter(c=>c.name==='Wheel - Result Sound').length===2,'both views delegate same result');
 const requests=f.calls.filter(c=>c.name==='Wheel - Result Sound');assert.equal(requests[0].args.spinId,requests[1].args.spinId);
 const count=requests.length;await a.reload();await new Promise(r=>setTimeout(r,600));assert.equal(f.calls.filter(c=>c.name==='Wheel - Result Sound').length,count,'Reload replayed sound');
 assert.equal(f.calls.some(c=>c.name.startsWith('Sound Player - ')),false,'Wheel renderer must not bypass native claim');
 f.setOptionalEffectsProtocol(0);await wait(()=>edit("document.getElementById('result-sound-id').disabled&&document.getElementById('result-sound-enabled').disabled"),'old import sound controls guard');
 await edit("document.getElementById('profile-name').value='Old import edit';document.getElementById('profile-name').dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('wheel-form').requestSubmit()");await wait(()=>f.config().profiles.synthetic.name==='Old import edit','old native ordinary profile save');assert.equal(Object.hasOwn(JSON.parse(f.calls.filter(c=>c.name==='Wheel - Configure').at(-1).args.config),'resultSound'),false,'Old native save must omit unsupported sound field');
 console.log('Wheel Sound browser passed: explicit registered selection, missing-plugin warning, no bundled audio, two views delegate identical result once each and reload stays silent. Native dedup tested separately.');
}
main().catch(e=>{console.error(e.stack);process.exitCode=1;}).finally(async()=>{for(const w of windows)w.destroy();await f?.close();app.exit(process.exitCode||0);});
