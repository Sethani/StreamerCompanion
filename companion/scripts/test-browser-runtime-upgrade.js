'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),Zip=require('adm-zip'),zlib=require('node:zlib');
const {fixture}=require('./test-browser-foundation'),{buildModules}=require('../../scripts/build-modules');
async function main(){const root=fs.mkdtempSync(path.join(os.tmpdir(),'runtime-upgrade-'));let f;try{
 f=await fixture(root);await f.host.installCatalogModule('universal-dock');
 const output=path.join(root,'pilot-packages'),catalog=buildModules(['audio-routing','countdown','local-ai'],{output});
 f.setActions([...f.allActions,...catalog.modules.flatMap(m=>m.streamerbot.requiredActions)]);
 const snapshots=[];
 for(const entry of catalog.modules){
  const file=path.join(output,entry.id+'-'+entry.version+'.streammodule'),zip=new Zip(file),manifest=JSON.parse(zip.readAsText('module.json'));
  // Simulate the previous dependency/URL layout with the same native engine.
  // This is an upgrade fixture, not a downloaded historical release.
  const previous=structuredClone(manifest);previous.version=({'audio-routing':'2.1.1',countdown:'1.1.2','local-ai':'1.0.2'})[entry.id];previous.dependencies.modules['universal-dock']='^1.0.0';delete previous.dependencies.optionalModules['universal-dock'];previous.dependencies.companion='>=1.3.1';zip.updateFile('module.json',Buffer.from(JSON.stringify(previous)));
  for(const asset of zip.getEntries().filter(e=>e.entryName.endsWith('.html')))zip.updateFile(asset.entryName,Buffer.from(zip.readAsText(asset).replaceAll('/api/public/runtime/v1/','../../universal-dock/shared/')));
  if(previous.streamerbot.importFile){const bytes=Buffer.from(zip.readAsText(previous.streamerbot.importFile),'base64'),native=JSON.parse(zlib.gunzipSync(bytes.subarray(4)));native.meta.version=previous.version;zip.updateFile(previous.streamerbot.importFile,Buffer.from(Buffer.concat([Buffer.from('SBAE'),zlib.gzipSync(Buffer.from(JSON.stringify(native)))]).toString('base64')));}
  const baseline=path.join(root,entry.id+'-baseline.streammodule');zip.writeZip(baseline);await f.host.installModulePackage(baseline);
  const data=path.join(f.host.dataDirectory,'module-data',entry.id);fs.mkdirSync(data,{recursive:true});const saved=JSON.stringify({fixture:'unchanged-'+entry.id,revision:7,enabled:false});fs.writeFileSync(path.join(data,'private-sentinel.json'),saved);f.host.uiPreferences.setFavorite(entry.id,true);if(entry.id==='local-ai')await f.host.services.setAutoStart(entry.id,false);
  await f.host.installModulePackage(file);assert.equal(fs.readFileSync(path.join(data,'private-sentinel.json'),'utf8'),saved);assert.ok(f.host.uiPreferences.read().favorites.includes(entry.id));
  const installed=f.host.registry.readManifest(entry.id);assert.deepEqual(installed.ui.phoneDeck,previous.ui.phoneDeck);assert.deepEqual(installed.streamerbot,previous.streamerbot);
  if(manifest.streamerbot.importFile){const decode=z=>JSON.parse(zlib.gunzipSync(Buffer.from(z.readAsText(manifest.streamerbot.importFile),'base64').subarray(4)));assert.deepEqual(decode(new Zip(file)).data,decode(zip).data,'Foundation upgrades must not change native action data');}
  snapshots.push(entry.id);
 }
 const dock=f.host.registry.moduleDirectory('universal-dock');fs.renameSync(dock,path.join(root,'old-dock-removed'));
 const states=await f.host.moduleState();for(const id of snapshots){assert.equal(states.states.get(id).state,'ready',id);const m=f.host.publicInstalledModules().modules.find(m=>m.packageId===id);if(id!=='local-ai')assert.equal((await fetch(m.nodeUrl)).status,200);}
 assert.equal(f.host.services.config.autoStart['local-ai'],false);assert.equal(f.host.services.hasRunningServices(),false);assert.equal(f.calls.length,0);
 console.log('Simulated old-to-new foundation upgrades passed: removed Dock after update, three Ready modules, identical native action data/import declarations/Phone controls, preserved private data/favorites/manual Stop and no native action or service starts.');
 }finally{await f?.close();fs.rmSync(root,{recursive:true,force:true});}}
main().catch(error=>{console.error(error);process.exitCode=1;});
