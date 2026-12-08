'use strict';
// Source-only inventory. Findings are evidence for review, not proof that an
// integration is safe to remove. Never connects to a running application.
const fs=require('node:fs'),path=require('node:path');
function audit(root=path.resolve(__dirname,'..')) {
 const base=path.join(root,'modules'),modules=fs.readdirSync(base,{withFileTypes:true}).filter(d=>d.isDirectory()&&fs.existsSync(path.join(base,d.name,'module.json'))).map(d=>({directory:d.name,manifest:JSON.parse(fs.readFileSync(path.join(base,d.name,'module.json'),'utf8'))}));
 const actions=new Map(),ports=new Map();
 for(const {directory,manifest:m} of modules){
  if(m.service?.port)ports.set(String(m.service.port),m.id);
  const file=path.join(base,directory,'streamerbot/export.json');
  if(fs.existsSync(file)){const e=JSON.parse(fs.readFileSync(file,'utf8'));if(m.streamerbot?.chatDelivery)require('./module-chat-delivery').augment(e,m);for(const a of e.data?.actions||[]){actions.set(a.name,m.id);actions.set(a.id,m.id);}}
 }
 const rows=modules.map(({directory,manifest:m})=>{
  const row={id:m.id,version:m.version,required:m.dependencies?.modules||{},optional:m.dependencies?.optionalModules||{},capabilities:m.dependencies?.capabilities||{},serviceDependencies:m.service?.dependencies||{},uiRequired:m.ui?.dependencies||[],uiOptional:m.ui?.optionalDependencies||[],externalSetup:m.ui?.externalSetup||[],phoneContribution:Boolean(m.ui?.phoneDeck),settings:m.ui?.dockPage||m.service?.settingsPath||null,overlay:m.web?.overlayPage||m.service?.overlayPath||null,evidence:[],crossActions:[],crossServices:[],crossReferences:[],crossAssets:[],requiredActions:m.streamerbot?.requiredActions||[],filesReviewed:0};
  function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){if(['vendor','node_modules','.git','third-party'].includes(e.name))continue;const file=path.join(dir,e.name);if(e.isDirectory()){walk(file);continue;}if(!/\.(js|cs|html|json|ps1|css)$/.test(e.name)||e.name==='module.json'||e.name==='reviewed-assets.json')continue;row.filesReviewed++;const text=fs.readFileSync(file,'utf8'),rel=path.relative(root,file).replaceAll('\\','/');
   text.split(/\r?\n/).forEach((line,index)=>{
    const at={file:rel,line:index+1};
    for(const hit of line.matchAll(/RunAction\(\s*"([^"]+)"|"actionId"\s*:\s*"([^"]+)"/g)){const name=hit[1]||hit[2],owner=actions.get(name);if(owner&&owner!==m.id)row.crossActions.push({...at,owner,action:name});}
    for(const hit of line.matchAll(/(?:127\.0\.0\.1|localhost):(\d+)/g)){const owner=ports.get(hit[1]);if(owner&&owner!==m.id)row.crossServices.push({...at,owner,port:Number(hit[1])});}
    for(const {manifest:other} of modules)if(other.id!==m.id&&line.includes(other.id+'/')){row.crossReferences.push({...at,owner:other.id});for(const asset of line.matchAll(/<(?:script|link)\b[^>]*(?:src|href)=["']([^"']+)["']/g))if(asset[1].includes(other.id+'/'))row.crossAssets.push({...at,owner:other.id,path:asset[1]});}
    if(/ActionExists\(|RunAction\(|Named Timers|GetGlobalVar|universal-dock\/shared|\/api\/public\/modules|\.\.\//.test(line))row.evidence.push({...at,text:line.trim().slice(0,220)});
   });
  }}walk(path.join(base,directory));return row;
 });
 const requiredCount=rows.reduce((n,r)=>n+Object.keys(r.required).length,0),optionalCount=rows.reduce((n,r)=>n+Object.keys(r.optional).length,0);
 return{schemaVersion:1,scope:'All first-party module manifests and first-party executable/assets sources; vendor trees excluded. Static evidence only; dynamic dispatch and absence behavior require manual review and tests.',moduleCount:rows.length,requiredCount,optionalCount,dockRequired:rows.filter(r=>r.required['universal-dock']).length,rows};
}
if(require.main===module){const result=audit();process.stdout.write(JSON.stringify(result,null,2)+'\n');}
module.exports={audit};
