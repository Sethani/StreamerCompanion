'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{fixture}=require('./wheel-fixture'),{buildModules}=require('../../scripts/build-modules');
async function main(){const root=fs.mkdtempSync(path.join(os.tmpdir(),'wheel-availability-'));let f;try{
 f=await fixture(root);const rows=async()=>(await f.host.listModules()).modules.find(m=>m.id==='wheel').features;
 const get=(r,id)=>r.find(f=>f.id===id);let r=await rows();assert.equal(get(r,'selection').available,true);assert.equal(get(r,'text').available,true);
 for(const id of ['routing','checklist','sound'])assert.equal(get(r,id).available,false,id);
 const extra=buildModules(['sound-player'],{output:f.output});f.catalog.modules.push(...extra.modules);await f.host.installCatalogModule('sound-player');
 const inventory=f.host.registry.manifests().flatMap(({manifest:m})=>[...m.streamerbot.requiredActions,...(m.streamerbot.optionalActions||[])]).map(name=>({name,enabled:true}));
 for(const enabled of [false,undefined,'missing']){f.setActions(enabled==='missing'?inventory.filter(a=>a.name!=='Sound Player - Renderer'):inventory.map(a=>a.name==='Sound Player - Renderer'?{name:a.name,enabled}:a));r=await rows();assert.equal(get(r,'sound').available,false);assert.equal(get(r,'selection').available,true);assert.equal(get(r,'text').available,true);}
 f.setActions(inventory.map(a=>a.name==='Wheel - Result Sound'?{...a,enabled:false}:a));r=await rows();assert.equal(get(r,'sound').available,false);assert.equal(get(r,'selection').available,true,'Optional sound adapter must not block core selection');
 f.setActions(inventory);r=await rows();assert.equal(get(r,'sound').available,true,JSON.stringify(get(r,'sound')));assert.equal(f.calls.length,0);assert.equal(f.host.services.hasRunningServices(),false);
 console.log('Wheel availability passed: headless selection/Basic independent of Routing, checklist and sound; disabled/missing/unknown sound renderer and optional adapter leave core ready. No actions or service starts.');
 }finally{await f?.close();fs.rmSync(root,{recursive:true,force:true});}}
main().catch(e=>{console.error(e.stack);process.exitCode=1;});

