const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const code=fs.readFileSync(require('node:path').join(__dirname,'../src/browser-runtime/v1/media-owner.js'),'utf8');
function view(native,mode='direct'){
 const subscribers={},plays=[],completions=[];let owner,fail=false;
 const transport={subscribe:(name,fn)=>subscribers[name]=fn,execute:async(feature,command,args)=>{
  assert.equal(command,'Renderer');if(fail)throw Error('Synthetic lost reply');
  if(args.rendererOperation==='claim'){
   if(native.freeze){native.claimArgs=args;return;}
   if(!native.current.rendererId){native.current.rendererId=args.rendererId;native.broadcast();}
  }else completions.push(args);
 }};
 const context={window:{},crypto,Date:{now:()=>native.now??Date.now()},Set,Number,setTimeout,clearTimeout};vm.runInNewContext(code,context);
 owner=context.window.MediaRendererOwner.create({transport,feature:'video',field:'current',play:p=>plays.push(structuredClone(p)),silence:()=>{},update:()=>{}});
 native.views.push(p=>owner.accept(p));owner.accept({rendererProtocol:native.rendererProtocol,current:structuredClone(native.current)});
 return{owner,plays,completions,mode,disconnect:()=>subscribers.connection({connected:false}),fail:()=>{fail=true;}};
}
async function main(){
 for(const modes of [['direct','direct'],['aggregate','aggregate'],['direct','aggregate']]){
  const native={rendererProtocol:1,current:{visible:false},views:[],broadcast(){for(const fn of [...this.views])fn({rendererProtocol:this.rendererProtocol,current:structuredClone(this.current)});}};
  const first=view(native,modes[0]),second=view(native,modes[1]);
  native.current={visible:true,requestId:crypto.randomUUID(),startedAtMs:Date.now(),rendererId:''};native.broadcast();
  assert.equal(first.plays.length+second.plays.length,1,'Exactly one persisted owner plays');
  const winner=first.plays.length?first:second,loser=winner===first?second:first;
  native.broadcast();assert.equal(winner.plays.length,1);loser.owner.complete();assert.equal(loser.completions.length,0);
  const reload=view(native);assert.equal(reload.plays.length,0,'Opening/reloading must not replay current media');
  winner.disconnect();native.broadcast();assert.equal(winner.plays.length,1,'Reconnect snapshot cannot replay');
  native.current={visible:true,requestId:crypto.randomUUID(),startedAtMs:Date.now()+1,rendererId:''};native.broadcast();
  assert.equal(native.views.length,3);assert.equal(first.plays.length+second.plays.length+reload.plays.length,2,'Fresh request still has one winner');
 }
 const native={rendererProtocol:0,current:{visible:false},views:[],broadcast(){this.views.forEach(fn=>fn({rendererProtocol:this.rendererProtocol,current:structuredClone(this.current)}));}};
 const old=view(native);native.current={visible:true,requestId:crypto.randomUUID(),startedAtMs:Date.now(),rendererId:''};native.broadcast();assert.equal(old.plays.length,0,'Old protocol must fail silent');
 native.rendererProtocol=1;native.current={visible:true,requestId:crypto.randomUUID(),startedAtMs:Date.now(),rendererId:''};old.fail();native.broadcast();await Promise.resolve();native.broadcast();assert.equal(old.plays.length,0,'Unknown claim must not retry or play');
 const delayed={rendererProtocol:1,current:{visible:false},views:[],freeze:true,now:Date.now(),broadcast(){this.views.forEach(fn=>fn({rendererProtocol:1,current:structuredClone(this.current)}));}};
 const late=view(delayed);delayed.current={visible:true,requestId:crypto.randomUUID(),startedAtMs:Date.now(),rendererId:''};delayed.broadcast();assert.equal(late.plays.length,0,'RPC success without persisted owner is not playback permission');
 delayed.now+=6000;delayed.current.rendererId=delayed.claimArgs.rendererId;delayed.broadcast();assert.equal(late.plays.length,0,'Late claim acknowledgement must remain silent');late.owner.close();
 console.log('Media owner SDK passed: two direct/aggregate/mixed consumers, exactly one acknowledged play, no snapshot/reload/reconnect replay, loser isolation, old protocol and unknown-claim silence.');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
