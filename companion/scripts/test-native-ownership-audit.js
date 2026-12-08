'use strict';
const assert=require('node:assert/strict'),{once}=require('node:events'),{WebSocketServer}=require('ws');
const {audit,analyzeCode,loopbackSurfaces,readLive}=require('../../scripts/audit-native-ownership');
const code=text=>({id:'inline',byteCode:Buffer.from(text).toString('base64')});
async function main(){
 const native={actions:[
  {id:'core',name:'Core - Engine',group:'Media',enabled:true,triggers:[],subActions:[{...code('CPH.GetGlobalVar<List<string>>("shared.followed",true); var value="synthetic-secret-never-output";'),id:'core-code'}]},
  {id:'wrapper',name:'Private caller',group:'Language Timers',enabled:true,triggers:[{type:401,enabled:true,commandId:'command'}],subActions:[{type:4,actionId:'core'},{type:99998,executeCodeId:'core-code',method:'Execute',enabled:true},{enabled:false,subActions:[{type:4,actionId:'missing-disabled'}]},code('CPH.RunAction("Core - Engine",true);')]},
  {id:'dynamic',name:'Untriggered helper',group:'Custom',enabled:true,triggers:[],subActions:[code('CPH.RunAction(variable,true);')]},
  {id:'parked',name:'Deferred',group:'Writing Challenge',enabled:true,triggers:[{type:706,enabled:true}],subActions:[]},
  {id:'old',name:'Dropped helper',group:'Stream Together',enabled:true,triggers:[],subActions:[]},
  {id:'a',name:'Duplicate',group:'Custom',enabled:true,triggers:[],subActions:[]},
  {id:'b',name:'Duplicate',group:'Custom',enabled:false,triggers:[],subActions:[]},
  {id:'unresolved',name:'Needs review',group:'Custom',enabled:true,triggers:[],subActions:[code('CPH.RunAction("Duplicate",true); CPH.RunAction("Missing",true);')]},
  {id:'list-owner',name:'Follow list',group:'Auto Shoutouts',enabled:true,triggers:[],subActions:[code('const string FollowedKey="shared.followed";')]}
 ]};
 const modules=[{id:'media',version:'1.0.0',actions:[{id:'core',name:'Core - Engine'},{id:'not-installed',name:'Missing import'}]}];
 const before=JSON.stringify(native),report=audit({native,modules,live:{actions:native.actions.map(a=>({id:a.id,enabled:a.enabled})),commands:[{id:'command',enabled:true,commands:['!example']}]},external:[{label:'Phone config',value:{actionId:'dynamic',privateValue:'private-not-copied'}},{label:'OBS docks',text:'http://127.0.0.1:7474/streaming/redeems/index.html?token=secret-query'}]});
 assert.equal(JSON.stringify(native),before,'Audit mutated its input');assert.equal(report.summary.moduleOwned,1);assert.equal(report.summary.outsideExports,8);assert.equal(report.actions.find(a=>a.id==='wrapper').disposition.kind,'supported-native-caller');assert.ok(report.actions.find(a=>a.id==='core').incoming.some(r=>r.id==='wrapper'));assert.equal(report.actions.find(a=>a.id==='dynamic').code.dynamicCalls,true);assert.equal(report.actions.find(a=>a.id==='dynamic').externalReferences.length,1);assert.equal(report.actions.find(a=>a.id==='parked').disposition.kind,'parked-feature');assert.equal(report.actions.find(a=>a.id==='old').disposition.kind,'retirement-candidate');assert.ok(report.actions.every(a=>a.retirementReady===false));
 assert.ok(report.unresolvedReferences.some(r=>r.status==='ambiguous'&&r.targetIds.length===2));assert.ok(report.unresolvedReferences.some(r=>r.status==='missing'));assert.equal(report.uninstalledExportActions.length,1);assert.deepEqual(report.summary.liveDifferences,{missingLive:[],extraLive:[],enabledMismatch:[]});assert.deepEqual(report.actions.find(a=>a.id==='list-owner').sharedStateConsumers,['media']);assert.deepEqual(report.actions.find(a=>a.id==='wrapper').commands[0].commands,['!example']);
 assert.ok(report.actions.find(a=>a.id==='wrapper').outgoing.some(r=>r.via==='inline-code-reference'&&r.status==='resolved'&&r.targetIds[0]==='core'&&r.method==='Execute'));assert.ok(report.unresolvedReferences.some(r=>r.reference==='missing-disabled'&&r.stepEnabled===false),'Disabled parent context was lost');
 const text=JSON.stringify(report);for(const secret of ['synthetic-secret-never-output','private-not-copied','secret-query','byteCode','webhookUrl'])assert.equal(text.includes(secret),false,'Private source/config copied: '+secret);
 assert.deepEqual(loopbackSurfaces('https://external.test/secret http://localhost:3124/api/state?secret=x','OBS'),[{source:'OBS',port:3124,path:'/api/state',kind:'saved-url-reference'}]);
 assert.deepEqual(analyzeCode('CPH.RunAction("Sound Player - " + mode,true);').calls,[],'Dynamic prefix falsely reported as a broken literal action');assert.equal(analyzeCode('CPH.RunAction("Sound Player - " + mode,true);').dynamicCalls,true);
 const changed=audit({native,modules,live:{actions:[{id:'core',enabled:false},{id:'extra',enabled:true}],commands:[]}});assert.deepEqual(changed.summary.liveDifferences.enabledMismatch,['core']);assert.deepEqual(changed.summary.liveDifferences.extraLive,['extra']);
 const server=new WebSocketServer({host:'127.0.0.1',port:0});await once(server,'listening');const requests=[];server.on('connection',socket=>socket.on('message',raw=>{const m=JSON.parse(raw);requests.push(m.request);assert.ok(['GetActions','GetCommands'].includes(m.request),'Side-effectful native request');socket.send(JSON.stringify({id:m.id,status:'ok',...(m.request==='GetActions'?{actions:[]}:{commands:[]})}));}));
 try{assert.deepEqual(await readLive('ws://127.0.0.1:'+server.address().port+'/'),{actions:[],commands:[]});assert.deepEqual(requests.sort(),['GetActions','GetCommands']);await assert.rejects(readLive('ws://example.com/'),/loopback/);}finally{for(const socket of server.clients)socket.terminate();await new Promise(r=>server.close(r));}
 console.log('Native ownership audit passed: immutable inputs, ID/name/inline ownership, unresolved/dynamic-call safeguards, client/shared-state references, live parity, private-content exclusion and read-only request allowlist.');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
