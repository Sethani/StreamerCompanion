(() => {
  'use strict';
  const $=id=>document.getElementById(id),transport=StreamingTransport.create();
  let state=null,dirty=false,pending=null,timer=null,editVersion=0,expectedConfig='',connected=false,readiness={},features=[];
  const commandNames={start:'Start',stop:'Stop',toggle:'Toggle',save:'Configure',refresh:'Refresh',clear:'Clear Pending',scenes:'Health'};
  async function readinessRefresh(){try{const r=await fetch('/api/public/modules',{cache:'no-store'});if(!r.ok)throw Error();const m=(await r.json()).modules.find(m=>m.packageId==='brb-rotation');readiness=['ready','streamerbot-required','verification-unavailable'].includes(m?.state)?m.actionReadiness||{}:{};features=m?.features||[];}catch{readiness={};features=[];}render();}
  const sourceStatus=document.createElement('p');$('cache').after(sourceStatus);
  const buttons=['start','stop','toggle','save','refresh','clear','scenes'];
  function feedback(text,error=false){$('feedback').textContent=text;$('feedback').className=error?'error':'';}
  function render(){
    for(const id of buttons)$(id).disabled=!state||!!pending;
    if(!state)return;
    $('status').textContent=`${state.active?'On':'Off'} · ${state.status}${state.currentSource?' · '+state.currentSource:''}`;
    $('error').textContent=state.error||'';
    const missing=Object.entries(state.sourceAvailability||{}).filter(([kind,value])=>state.config[kind]>0&&!value.available).map(([,value])=>value.reason);
    sourceStatus.textContent=(missing.length?missing.join(' '):state.sourceAvailabilityProtocol===1?'Selected source requirements are present.':'Import updated BRB actions to check each selected source separately.')+(state.recoveryProtocol!==1?' Import current BRB actions for verified Stop recovery.':'');
    const c=state.counts||{};$('counts').textContent=`Accepted selections: ${c.videoAccepted||0} videos · ${c.followedAccepted||0} followed clips · ${c.selfAccepted||0} self clips. Player cleared: ${c.playerCleared||0}; failed/timeouts: ${c.failed||0}. Acceptance does not confirm audible output.`;
    $('cache').textContent=`${state.followedCached} channels cached. ${state.refreshRemaining?state.refreshRemaining+' channels left to refresh.':'No refresh running.'}`;
    $('start').disabled=!!pending||state.active||state.pending||state.sceneReturnPending||!!state.refreshRemaining||missing.length>0;
    $('toggle').disabled=!!pending||(!state.active&&!state.sceneReturnPending&&missing.length>0);
    for(const id of ['save','refresh'])$(id).disabled=!!pending||state.active||!!state.refreshRemaining;
    $('clear').disabled=!!pending||state.active||!state.pending;
    for(const id of ['video','followed','self'])$(id).disabled=!!pending||state.active;
    $('brbScene').disabled=!!pending||state.active||state.sceneProtocol!==1;
    $('scene-status').textContent=state.sceneProtocol!==1?'Import the updated BRB actions for scene switching.':state.sceneInventory?.available?'Scene list ready.':state.sceneInventory?.error||'Refresh scenes after connecting OBS.';
    if(state.sceneReturnPending&&!state.active)$('scene-status').textContent+=' Saved scene return pending: use Stop / Back to resolve it.';
    if(!dirty){expectedConfig=JSON.stringify(state.config);const select=$('brbScene'),saved=state.config.brbScene||'',names=[...new Set([...(state.sceneInventory?.scenes||[]),...(saved?[saved]:[])])];select.replaceChildren(new Option('Do not switch scenes',''),...names.map(name=>new Option(name,name)));select.value=saved;for(const id of ['video','followed','self'])$(id).value=state.config[id];
      $('videos').replaceChildren();for(const item of state.videos||[]){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.value=item.id;input.checked=state.config.videos.includes(item.id);input.onchange=()=>{dirty=true;editVersion++;};label.append(input,document.createTextNode(' '+item.label));$('videos').append(label);}
      if(!(state.videos||[]).length)$('videos').textContent='No enabled registered videos. Add media in Video Player first.';
    }
    for(const input of $('videos').querySelectorAll('input'))input.disabled=!!pending||state.active;
    const selectedMissing=['video','followed','self'].some(kind=>state.config[kind]>0&&!features.find(f=>f.id===(kind==='video'?'videos':kind))?.available);
    if(selectedMissing){$('start').disabled=true;if(!state.active&&!state.sceneReturnPending)$('toggle').disabled=true;}
    for(const id of buttons){const scope=readiness['BRB - '+commandNames[id]];$(id).disabled||=!connected||scope?.available!==true;$(id).title=!connected?'Connect Streamer.bot.':scope?.reasons?.join(' ')||(!scope?'Action readiness not verified.':'');}
  }
  async function command(mode,args={}){
    if(pending||!state||!connected)return;pending={id:crypto.randomUUID(),mode,editVersion};const requestId=pending.id;render();feedback('Requesting…');
    timer=setTimeout(()=>{if(pending?.id===requestId){pending=null;feedback('Outcome not confirmed. Check session status before retrying; no automatic retry was sent.',true);render();}},30000);
    try{await readinessRefresh();if(readiness['BRB - '+mode]?.available!==true)throw Error(readiness['BRB - '+mode]?.reasons?.join(' ')||'Action requirements are not verified.');await transport.execute('brb',mode,{...args,requestId});}catch(error){if(pending?.id===requestId){clearTimeout(timer);pending=null;feedback(error.message,true);render();}}
  }
  for(const [id,mode] of Object.entries({start:'Start',stop:'Stop',toggle:'Toggle',refresh:'Refresh'}))$(id).onclick=()=>command(mode);
  $('scenes').onclick=()=>command('Health');
  $('brbScene').onchange=()=>{dirty=true;editVersion++;};
  $('clear').onclick=()=>{if(confirm('Clear unconfirmed ownership without replaying or stopping media? Check both players first; the request may already have played.'))command('Clear Pending');};
  for(const id of ['video','followed','self'])$(id).oninput=()=>{dirty=true;editVersion++;};
  $('mix').onsubmit=event=>{event.preventDefault();const config=Object.fromEntries(['video','followed','self'].map(id=>[id,Number($(id).value)]));if(Object.values(config).some(v=>!Number.isInteger(v)||v<0||v>100)||config.video+config.followed+config.self!==100){feedback('Use whole percentages totaling 100.',true);return;}config.videos=[...$('videos').querySelectorAll('input:checked')].map(input=>input.value);config.brbScene=$('brbScene').value;command('Configure',{config:JSON.stringify(config),expectedConfig});};
  transport.subscribe('brb',event=>{state=event.payload;const result=pending&&state.phoneDeckResults?.[pending.id];if(result&&result.status!=='running'){clearTimeout(timer);if(result.status==='completed'&&pending.mode==='Configure'){if(pending.editVersion===editVersion)dirty=false;else expectedConfig=JSON.stringify(state.config);}pending=null;feedback(result.status==='completed'?'Completed.':result.error||'Outcome unconfirmed.',result.status!=='completed');}render();});
  transport.subscribe('connection',health=>{connected=health.connected;$('connection').textContent=connected?'Streamer.bot connected':'Streamer.bot disconnected';render();});
  const scopeTimer=setInterval(readinessRefresh,3000);readinessRefresh();render();transport.connect();window.addEventListener('beforeunload',()=>{clearTimeout(timer);clearInterval(scopeTimer);transport.close();});
})();
