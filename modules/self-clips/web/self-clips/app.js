(() => {
  'use strict';
  const $=id=>document.getElementById(id),transport=StreamingTransport.create();let state=null,pending=null,timer=null,playback=null,availabilityTimer=null,connected=false,readiness={};
  const modes={refresh:"Refresh",play:"Play Next",stop:"Stop",return:"Return Last",resolve:"Resolve Pending",skip:"Skip Pending",previous:"Show Clips",next:"Show Clips"};
  function scopeControls(){for(const id of buttons){const r=readiness["Self Clips - "+modes[id]];$(id).disabled||=!connected||!state||r?.available!==true;$(id).title=!connected?"Connect Streamer.bot.":r?.reasons?.join(" ")||(!r?"Action readiness not verified.":"");}}
  const buttons=['refresh','play','stop','return','resolve','skip','previous','next'];
  function feedback(text,error=false){$('feedback').textContent=text;$('feedback').className=error?'error':'';}
  function render(){
    for(const id of buttons)$(id).disabled=!!pending;
    $('play').disabled=!!pending||playback?.available!==true;
    if(!state){scopeControls();return;}
    $('summary').textContent=`${state.ownerLogin} · Cycle ${state.cycle} · ${state.usedCount} used / ${state.eligibleCount} available · ${state.remainingCount} unused`;
    $('last').textContent=state.lastTitle?`${state.lastTitle} · ${state.lastStatus}`:state.lastStatus;
    $('error').textContent=state.lastError||'';
    const page=state.view||{clips:[],offset:0,total:0};$('clips').replaceChildren();
    for(const clip of page.clips){const row=document.createElement('tr'),title=document.createElement('td'),status=document.createElement('td');title.textContent=clip.title||clip.id;status.textContent=clip.used?'Used':'Unused';row.append(title,status);$('clips').append(row);}
    $('page-status').textContent=page.total?`Clips ${page.offset+1}–${page.offset+page.clips.length} of ${page.total}`:'No clips loaded';
    $('previous').disabled=!!pending||page.offset===0;$('next').disabled=!!pending||page.offset+50>=page.total;
    $('play').disabled=!!pending||playback?.available!==true||!state.eligibleCount||!!state.pendingRequestId;$('skip').disabled=!!pending||!state.pendingRequestId;scopeControls();
  }
  async function command(mode,args={}){
    if(pending||!connected)return;if(mode==='Play Next'&&playback?.available!==true){feedback(playback?.reasons.join(' ')||'Playback availability has not been checked.',true);return;}const requestId=crypto.randomUUID();pending=requestId;render();feedback('Requesting…');
    timer=setTimeout(()=>{if(pending===requestId){pending=null;feedback('Outcome not confirmed. Check status before retrying; no automatic retry was sent.',true);render();}},30000);
    try{await checkAvailability();const scope=readiness['Self Clips - '+mode];if(!connected||scope?.available!==true)throw Error(scope?.reasons?.join(' ')||'Action requirements are not verified.');await transport.execute('selfClip',mode,{...args,requestId});if(pending===requestId)feedback('Requested; waiting for the module result.');}
    catch(error){if(pending===requestId){clearTimeout(timer);pending=null;feedback(error.message+' Check status before retrying.',true);render();}}
  }
  $('refresh').onclick=()=>command('Refresh');$('play').onclick=()=>command('Play Next');$('stop').onclick=()=>command('Stop');$('resolve').onclick=()=>command('Resolve Pending');
  $('return').onclick=()=>{if(confirm('Return the last accepted clip to this cycle’s unused pool? This does not replay or stop it.'))command('Return Last');};
  $('skip').onclick=()=>{if(confirm('Mark the unconfirmed selection used without retrying playback? It may already have played.'))command('Skip Pending');};
  $('previous').onclick=()=>command('Show Clips',{offset:Math.max(0,(state?.view?.offset||0)-50)});$('next').onclick=()=>command('Show Clips',{offset:(state?.view?.offset||0)+50});
  transport.subscribe('selfClip',event=>{state=event.payload;const result=pending&&state?.phoneDeckResults?.[pending];if(result){clearTimeout(timer);pending=null;feedback(result.status==='completed'?'Completed. Check the clip player and OBS output.':result.error||'Outcome unconfirmed.',result.status!=='completed');}render();});
  transport.subscribe('connection',health=>{connected=health.connected;$('connection').textContent=connected?'Streamer.bot connected':'Streamer.bot disconnected';render();});
  const availability=document.createElement('p');$('connection').after(availability);
  async function checkAvailability(){
    try{const response=await fetch('/api/public/modules',{cache:'no-store'});if(!response.ok)throw new Error();const data=await response.json();const m=data.modules?.find(item=>item.packageId==='self-clips');playback=m?.features?.find(item=>item.id==='playback')||null;readiness=['ready','streamerbot-required','verification-unavailable'].includes(m?.state)?m.actionReadiness||{}:{};}
    catch(_){playback=null;readiness={};}
    availability.textContent=playback?.available?'Playback requirements present; the player checks readiness when requested.':playback?.reasons.join(' ')||'Playback availability not checked. History and recovery controls remain accessible.';render();
  }
  checkAvailability();availabilityTimer=setInterval(checkAvailability,4000);
  transport.connect();window.addEventListener('beforeunload',()=>{clearTimeout(timer);clearInterval(availabilityTimer);transport.close();});
})();
