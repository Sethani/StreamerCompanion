// Request-bound exclusive consumption. An RPC acknowledgement alone never starts media.
(()=>{'use strict';
 function create({transport,feature,field,play,silence,update=()=>{}}){
  const rendererId=crypto.randomUUID(),observed=new Set();
  let baseline=false,pending='',active=null,latest=null,closed=false,claimTimer=null,claimDeadline=0;
  function clearClaim(){pending='';clearTimeout(claimTimer);claimTimer=null;}
  const key=current=>current?.requestId&&Number.isSafeInteger(current.startedAtMs)&&current.startedAtMs>0?current.requestId+':'+current.startedAtMs:'';
  function remember(value){if(value)observed.add(value);if(observed.size>2048)observed.delete(observed.values().next().value);}
  function quiet(){active=null;silence();}
  function complete(error=''){
   const request=active;clearClaim();quiet();
   if(request)transport.execute(feature,'Renderer',{rendererOperation:'complete',rendererId,playbackRequestId:request.requestId,startedAtMs:request.startedAtMs,error}).catch(()=>{});
  }
  function accept(payload){
   if(closed)return;const current=payload?.[field],identity=key(current);latest=current;
   if(!baseline){baseline=true;remember(identity);quiet();return;}
   if(payload?.rendererProtocol!==1||!identity||current.visible!==true){remember(identity);clearClaim();quiet();return;}
   if(current.hideAtMs&&current.hideAtMs<=Date.now()){if(active&&key(active)===identity)complete();else quiet();return;}
   if(current.rendererId){
    remember(identity);
    if(current.rendererId===rendererId&&pending===identity&&Date.now()<=claimDeadline){clearClaim();active={...current};try{play(payload);}catch{complete('Browser playback failed.');}}
    else if(active&&key(active)===identity&&current.rendererId===rendererId)update(payload);
    else {clearClaim();quiet();}
    return;
   }
   if(pending===identity)return;
   if(observed.has(identity)){quiet();return;}
   remember(identity);quiet();clearClaim();pending=identity;claimDeadline=Date.now()+5000;
   claimTimer=setTimeout(()=>{if(pending===identity){clearClaim();quiet();}},5000);
   transport.execute(feature,'Renderer',{rendererOperation:'claim',rendererId,playbackRequestId:current.requestId,startedAtMs:current.startedAtMs}).catch(()=>{if(pending===identity){clearClaim();quiet();}});
  }
  transport.subscribe('connection',health=>{if(!health.connected){remember(key(latest));remember(pending);clearClaim();baseline=false;quiet();}});
  return {accept,complete,isOwner:current=>!!active&&key(active)===key(current)&&current.rendererId===rendererId,
   close(){if(closed)return;complete('Media renderer closed.');closed=true;}};
 }
 window.MediaRendererOwner={create};
})();
