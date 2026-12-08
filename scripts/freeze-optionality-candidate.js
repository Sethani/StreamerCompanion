'use strict';
// Local evidence only. Does not connect to, import into, or modify a running application.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib');
const root=path.resolve(__dirname,'..'),Zip=require('../companion/node_modules/adm-zip');
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
function freeze(cohortDirectory,destination,persistedActionsFile){
 if(fs.existsSync(destination))throw Error('Use a new freeze directory; existing evidence is immutable.');
 const cohort=JSON.parse(fs.readFileSync(path.join(cohortDirectory,'cohort.json')));
 if(cohort.checks.structuralProblems.length||cohort.checks.unresolvedActions!==0)throw Error('Candidate still has unresolved findings.');
 const baselineBytes=fs.readFileSync(persistedActionsFile);let baseline;
 try{baseline=JSON.parse(baselineBytes.toString('utf8').replace(/^\uFEFF/,''));}catch{throw Error('Persisted native inventory could not be parsed.');}
 if(!Array.isArray(baseline.actions))throw Error('Persisted native action inventory is missing.');
 if(hash(fs.readFileSync(path.join(cohort.host.directory,'resources/app.asar')))!==cohort.host.asarSha256)throw Error('Host changed.');
 const packages=[],native=[];
 // Complete validation before writing the immutable snapshot.
 for(const m of cohort.modules.filter(m=>m.distribution!=='development-only')){
  const file=path.join(cohortDirectory,m.package),bytes=fs.readFileSync(file);
  if(hash(bytes)!==m.sha256)throw Error('Package changed: '+m.id);
  packages.push({m,bytes});
  const zip=new Zip(bytes),manifest=JSON.parse(zip.readAsText('module.json'));
  if(!manifest.streamerbot.importFile)continue;
  const raw=Buffer.from(zip.readAsText(manifest.streamerbot.importFile),'base64'),exported=JSON.parse(zlib.gunzipSync(raw.subarray(4)));
  const actions=exported.data.actions.map(a=>{
   const matches=baseline.actions.filter(b=>b.id===a.id),b=matches[0];
   const code=value=>(value.subActions||[]).filter(s=>s.type===99999).map(s=>hash(Buffer.from(s.byteCode,'base64').toString('utf8').replaceAll('\r\n','\n')));
   // Wrapper semantics are compared without generated row IDs or editor metadata.
   const steps=value=>(value.subActions||[]).map(s=>Object.fromEntries(Object.entries(s).filter(([k])=>!['id','parentId','index','weight','name','description','byteCode','references'].includes(k)).sort(([a],[b])=>a.localeCompare(b))));
   const codeDiff=b&&JSON.stringify(code(a))!==JSON.stringify(code(b)),wrapperDiff=b&&JSON.stringify(steps(a))!==JSON.stringify(steps(b));
   return {id:a.id,name:a.name,status:matches.length!==1?'missing-or-ambiguous':b.name!==a.name?'identity-review':codeDiff||wrapperDiff?'update-required':'same-code-and-wrapper',codeChanged:!!codeDiff,wrapperChanged:!!wrapperDiff};
  });
  native.push({module:m.id,importFile:manifest.streamerbot.importFile,actions,importRequired:actions.some(a=>a.status!=='same-code-and-wrapper')});
 }
 const hostFiles=[];
 function inventory(directory,relative=''){for(const entry of fs.readdirSync(directory,{withFileTypes:true})){const next=path.join(relative,entry.name),file=path.join(directory,entry.name);if(entry.isDirectory())inventory(file,next);else if(entry.isFile())hostFiles.push({path:next.replaceAll('\\','/'),sha256:hash(fs.readFileSync(file))});else throw Error('Unsupported host entry.');}}
 inventory(cohort.host.directory);hostFiles.sort((a,b)=>a.path.localeCompare(b.path));
 fs.mkdirSync(path.join(destination,'modules'),{recursive:true});
 for(const {m,bytes}of packages)fs.writeFileSync(path.join(destination,m.package),bytes);
 const frozen={...cohort,status:'FROZEN LOCAL CANDIDATE — NOT INSTALLED OR PUBLISHED',modules:packages.map(p=>p.m),checks:{...cohort.checks,moduleCount:packages.length},host:{...cohort.host,payloadFiles:hostFiles}};
 fs.writeFileSync(path.join(destination,'cohort.json'),JSON.stringify(frozen,null,2)+'\n');
 fs.writeFileSync(path.join(destination,'native-import-review.json'),JSON.stringify({baseline:'Persisted on-disk action inventory; not proof of running in-memory imports.',baselineSha256:hash(baselineBytes),policy:'Apply reviewed module-owned updates only during backed-up adoption. Preserve custom wrappers, bindings, enabled flags, triggers, queues and private lifecycle ordering. Recheck baseline before any import; never bulk-replace actions.json.',modules:native},null,2)+'\n');
 return {modules:packages.length,hostFiles:hostFiles.length,nativeModulesRequiringReview:native.filter(m=>m.importRequired).map(m=>m.module)};
}
if(require.main===module){try{if(process.argv.length!==5)throw Error('Pass cohort directory, NEW destination and persisted actions path.');console.log(JSON.stringify(freeze(...process.argv.slice(2).map(p=>path.resolve(p))),null,2));}catch(e){console.error(e.message.slice(0,240));process.exitCode=1;}}
module.exports={freeze};
