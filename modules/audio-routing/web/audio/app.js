const gameVodSafeInput = document.getElementById("game-vod-safe");
const obsStatus = document.getElementById("obs-status");
const obsError = document.getElementById("obs-error");
const liveTrack = document.getElementById("live-track");
const vodTrack = document.getElementById("vod-track");
const planList = document.getElementById("plan-list");
const sourceList = document.getElementById("source-list");
const missingPanel = document.getElementById("missing-panel");
const missingList = document.getElementById("missing-list");
const feedback = document.getElementById("feedback");
const saveButton = document.getElementById("save-button");
const applyButton = document.getElementById("apply-button");

const portable=StreamingTransport.create();
let connected=false,featureRows=null,featureTimer,dirty=false,sourceRouting={},lastState=null,mutationBusy=false,uncertainId='',closed=false,listenerDraft={enabled:false,deviceId:'',volume:60,sources:[]};
function available(id){return connected&&featureRows?.find(f=>f.id===id)?.available===true;}
function listenerReady(){return available('listener-apply')&&lastState?.obsAvailable===true&&lastState.listenerProtocol===1&&lastState.listenerSafeSetup===1&&lastState.listener?.available===true&&(!listenerDraft.enabled||lastState.listener.devices?.some(d=>d.id===listenerDraft.deviceId));}
function renderReadiness(){const blocked=!lastState||mutationBusy||!!uncertainId||lastState?.operation?.status==='running';saveButton.disabled=blocked||!available('settings');applyButton.disabled=blocked||!available('tracks')||lastState?.obsAvailable!==true;document.getElementById('listener-apply').disabled=blocked||!listenerReady();document.getElementById('refresh-button').disabled=mutationBusy||!available('inventory');obsStatus.textContent=!connected?'Streamer.bot disconnected':lastState?.obsAvailable?'connected':'not connected';document.getElementById('feature-availability').textContent=['settings','tracks','listener-apply'].map(id=>{const row=featureRows?.find(f=>f.id===id);return (row?.name||id)+': '+(row?(row.available?'action requirements present':row.reasons.join(' ')):'not verified');}).join(' ')+(listenerDraft.enabled&&!lastState?.listener?.devices?.some(d=>d.id===listenerDraft.deviceId)?' Listener device unavailable; no default will be substituted. Turning listener off remains possible when its plugin inventory is available.':'')+' Track routing does not require the listener plugin or playback device.';}
async function checkAvailability(){try{const r=await fetch('/api/public/modules',{cache:'no-store'});if(!r.ok)throw Error();featureRows=(await r.json()).modules?.find(m=>m.packageId==='audio-routing')?.features||null;}catch{featureRows=null;}renderReadiness();}
function showFeedback(message,isError=false){feedback.textContent=message;feedback.className=isError?'feedback error':'feedback';}
function terminal(p,id){return p?.lastRequestId===id&&p.operation?.requestId===id&&['ok','partial','error'].includes(p.operation.status);}
function execute(command,args={}){const requestId=crypto.randomUUID(),mutating=['Save','Apply','Toggle','Apply Listener','Toggle Listener'].includes(command);return new Promise((resolve,reject)=>{let timer,poll,done=false;const finish=(error,p)=>{if(done)return;done=true;clearTimeout(timer);clearInterval(poll);unsubscribe();error?reject(error):resolve(p);};const unsubscribe=portable.subscribe('audioRouting',event=>{const p=event.payload;if(!terminal(p,requestId))return;finish(p.operation.status==='error'?new Error(p.operation.error||'Operation failed.'):null,p);});timer=setTimeout(()=>{if(mutating)uncertainId=requestId;finish(new Error('Completion was not confirmed. Refresh before retrying; this action was not retried.'));},20000);poll=setInterval(()=>portable.refresh().catch(()=>{}),300);portable.execute('audioRouting',command,{...args,requestId}).catch(error=>finish(error));});}

function formatTracks(tracks) {
  return Array.isArray(tracks) && tracks.length ? tracks.join(", ") : "none";
}

function groupLabel(group) {
  if (group === "liveOnly") return "live-only";
  if (group === "vodSafe") return "VOD-safe";
  if (group === "game") return "game toggle";
  return "other";
}

function routingGroup(name) {
  return sourceRouting[name] || "unmanaged";
}

function routingSelect(name) {
  const select = document.createElement("select");
  select.dataset.sourceName = name;
  [
    ["unmanaged", "Unmanaged"],
    ["liveOnly", "Live only"],
    ["vodSafe", "Live + VOD"],
    ["game", "Game toggle"],
  ].forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    select.append(option);
  });
  select.value = routingGroup(name);
  return select;
}

function sourceRow(entry, missing = false) {
  const group = routingGroup(entry.name);
  const item = document.createElement("li");
  item.className = `source source-${group}${missing ? " source-missing" : ""}`;
  const main = document.createElement("div");
  main.className = "source-main";
  const title = document.createElement("strong");
  title.textContent = entry.name;
  const meta = document.createElement("span");
  meta.textContent = missing ? "Not currently exposed as an OBS audio source" : `tracks ${formatTracks(entry.tracks)}`;
  main.append(title, meta);
  if (entry.target) {
    const target = document.createElement("code");
    target.textContent = entry.target;
    main.append(target);
  }
  const actions = document.createElement("div");
  actions.className = "source-actions";
  actions.append(routingSelect(entry.name));
  if (missing) {
    const remove = document.createElement("button");
    remove.type = "button";
    remove.dataset.removeSource = entry.name;
    remove.textContent = "Remove";
    actions.append(remove);
  }
  item.append(main, actions);
  return item;
}

function renderSourceList(list,items,emptyText,missing=false){const wanted=new Set(items.map(entry=>entry.name));for(const row of [...list.children])if(!row.dataset.sourceKey||!wanted.has(row.dataset.sourceKey))row.remove();items.forEach((entry,index)=>{let row=[...list.children].find(row=>row.dataset.sourceKey===entry.name);if(!row){row=sourceRow(entry,missing);row.dataset.sourceKey=entry.name;}else{row.className='source source-'+routingGroup(entry.name)+(missing?' source-missing':'');row.querySelector('.source-main span').textContent=missing?'Not currently exposed as an OBS audio source':'tracks '+formatTracks(entry.tracks);row.querySelector('select').value=routingGroup(entry.name);const target=row.querySelector('code');if(target)target.textContent=entry.target||'';}if(list.children[index]!==row)list.insertBefore(row,list.children[index]||null);});if(!items.length){const item=document.createElement('li');item.className='empty';item.textContent=emptyText;list.append(item);}}

function renderPlan(items) {
  planList.innerHTML = "";
  const managed = items.filter((entry) => routingGroup(entry.name) !== "unmanaged");
  if (!managed.length) {
    planList.innerHTML = '<li class="empty">No managed audio sources.</li>';
    return;
  }
  managed.forEach((entry) => {
    const group = routingGroup(entry.name);
    const tracks = group === "liveOnly" ? [1] : group === "vodSafe" ? [1, 2] : gameVodSafeInput.checked ? [1, 2] : [1];
    const item = document.createElement("li");
    item.className = `source source-${group}`;
    item.innerHTML = `<div class="source-main"><strong></strong><span></span></div>`;
    item.querySelector("strong").textContent = entry.name;
    item.querySelector("span").textContent = `${groupLabel(group)} - tracks ${formatTracks(tracks)}${entry.available === false ? " - unavailable" : ""}`;
    planList.append(item);
  });
}

function renderState(state) {
  lastState = state;
  if(!dirty)listenerDraft=structuredClone(state.config?.listener||{enabled:false,deviceId:"",volume:60,sources:[]});
  renderListener(state);
  obsStatus.textContent = state.obsAvailable ? "connected" : "not connected";
  obsError.textContent = state.obsError || "";
  liveTrack.textContent = state.liveTrack || 1;
  vodTrack.textContent = state.vodTrack || 2;
  applyButton.disabled = !state.obsAvailable || mutationBusy || Boolean(uncertainId) || state.operation?.status === "running";
  saveButton.disabled = mutationBusy || Boolean(uncertainId) || state.operation?.status === "running";
  if (!dirty) {
    gameVodSafeInput.checked = Boolean(state.config && state.config.gameAudioVodSafe);
    sourceRouting = { ...(state.config?.sourceRouting || {}) };
  }
  const missing = (state.missingSources || []).filter((entry) => sourceRouting[entry.name]);
  const allConfigured = [...(state.sources || []), ...missing];
  renderPlan(allConfigured);
  renderSourceList(sourceList, state.sources || [], "No audio sources found.");
  missingPanel.hidden = !missing.length;
  renderSourceList(missingList, missing, "No unavailable sources.", true);
  renderReadiness();
}


function renderListener(state){
 const old=state.listenerProtocol!==1||state.listenerSafeSetup!==1,available=state.listener?.available===true;const select=document.getElementById('listener-device');const devices=[...(state.listener?.devices||[])];if(listenerDraft.deviceId&&!devices.some(d=>d.id===listenerDraft.deviceId))devices.push({id:listenerDraft.deviceId,name:'Saved device (unavailable)'});const deviceSignature=JSON.stringify(devices);if(select.dataset.devices!==deviceSignature){select.dataset.devices=deviceSignature;select.replaceChildren();const blank=document.createElement('option');blank.value='';blank.textContent='Choose a device';select.append(blank);for(const d of devices){const o=document.createElement('option');o.value=d.id;o.textContent=d.name;select.append(o);}}select.value=listenerDraft.deviceId;document.getElementById('listener-enabled').checked=listenerDraft.enabled;document.getElementById('listener-volume').value=listenerDraft.volume;
 document.getElementById('listener-status').textContent=old?'Import Audio Routing 2.1.1 actions and run Initialize to use listener mixes safely.':state.listener?.error||((state.listener?.activeSources||0)+' source(s) routed to the listener.')+((state.operation?.mode||'').startsWith('listener-')?' '+(state.results||[]).filter(r=>r.error).map(r=>r.name+': '+r.error).join(' '):'');
 document.getElementById('listener-apply').disabled=old||!available||!state.obsAvailable||mutationBusy||!!uncertainId||state.operation?.status==='running';
 for(const id of ['listener-enabled','listener-device','listener-volume'])document.getElementById(id).disabled=old||mutationBusy;
 const root=document.getElementById('listener-sources'),names=[...new Set([...(state.sources||[]).map(s=>s.name),...listenerDraft.sources])];for(const row of [...root.children])if(!names.includes(row.dataset.listenerSource))row.remove();for(const name of names){let label=[...root.children].find(row=>row.dataset.listenerSource===name);if(label){label.querySelector('input').disabled=old||mutationBusy;label.querySelector('input').checked=listenerDraft.sources.includes(name);continue;}label=document.createElement('label');label.dataset.listenerSource=name;label.className='toggle-row';const input=document.createElement('input');input.type='checkbox';input.checked=listenerDraft.sources.includes(name);input.disabled=old||mutationBusy;input.onchange=()=>{listenerDraft.sources=input.checked?[...new Set([...listenerDraft.sources,name])]:listenerDraft.sources.filter(n=>n!==name);dirty=true;};const text=document.createElement('span');text.textContent=name+((state.sources||[]).some(s=>s.name===name)?'':' (unavailable)');label.append(input,text);root.append(label);}
}
for(const id of ['listener-enabled','listener-device','listener-volume'])document.getElementById(id).addEventListener(id==='listener-volume'?'input':'change',()=>{listenerDraft.enabled=document.getElementById('listener-enabled').checked;listenerDraft.deviceId=document.getElementById('listener-device').value;listenerDraft.volume=Number(document.getElementById('listener-volume').value);dirty=true;renderReadiness();});
function draft(){return{version:2,gameAudioVodSafe:gameVodSafeInput.checked,sourceRouting:{...sourceRouting},listener:structuredClone(listenerDraft)};}
async function mutate(command){if(mutationBusy||uncertainId||!lastState||!connected||command==='Save'&&!available('settings')||command==='Apply'&&(!available('tracks')||!lastState.obsAvailable)||command==='Apply Listener'&&!listenerReady())return;mutationBusy=true;if(lastState)renderState(lastState);try{const state=await execute(command,{configJson:JSON.stringify(draft())});dirty=false;renderState(state);const failed=(state.results||[]).filter(r=>r.status==='failed').length,skipped=(state.results||[]).filter(r=>r.status==='skipped').length;showFeedback(command==='Apply Listener'?(failed?'Listener mix applied with issues. Check the source results.':'Listener mix applied to OBS.'):command==='Save'?'Audio routing preference saved in Streamer.bot.':failed?'Applied with '+failed+' issue(s).':skipped?'Routing applied; '+skipped+' unavailable source(s) skipped.':'Audio routing applied to OBS.',failed>0);}catch(error){showFeedback(error.message,true);}finally{mutationBusy=false;if(lastState)renderState(lastState);}}
saveButton.onclick=()=>mutate('Save');document.getElementById('listener-apply').onclick=()=>mutate('Apply Listener');applyButton.onclick=()=>mutate('Apply');
const refreshButton=document.getElementById('refresh-button');
async function refreshInventory(){try{const p=await execute('Refresh');uncertainId='';renderState(p);}catch(error){showFeedback(error.message,true);}}
refreshButton.onclick=refreshInventory;
portable.subscribe('audioRouting',event=>{if(uncertainId&&terminal(event.payload,uncertainId))uncertainId='';renderState(event.payload);});
portable.subscribe('connection',health=>{connected=health.connected;renderReadiness();if(!health.connected){obsStatus.textContent='Streamer.bot disconnected';applyButton.disabled=true;saveButton.disabled=true;document.getElementById('listener-apply').disabled=true;showFeedback('Streamer.bot is unavailable. No Node fallback was used.',true);}});
gameVodSafeInput.addEventListener('input',()=>{dirty=true;if(lastState)renderPlan([...(lastState.sources||[]),...(lastState.missingSources||[]).filter(entry=>sourceRouting[entry.name])]);});
document.body.addEventListener('change',event=>{const select=event.target.closest('select[data-source-name]');if(!select)return;const name=select.dataset.sourceName;if(select.value==='unmanaged')delete sourceRouting[name];else sourceRouting[name]=select.value;dirty=true;select.closest('.source').className='source source-'+select.value+(select.closest('#missing-list')?' source-missing':'');if(lastState)renderPlan([...(lastState.sources||[]),...(lastState.missingSources||[]).filter(entry=>sourceRouting[entry.name])]);});
missingList.addEventListener('click',event=>{const name=event.target.dataset.removeSource;if(!name)return;delete sourceRouting[name];dirty=true;event.target.closest('.source').remove();if(!missingList.children.length)missingPanel.hidden=true;if(lastState)renderPlan([...(lastState.sources||[]),...(lastState.missingSources||[]).filter(entry=>sourceRouting[entry.name])]);});
checkAvailability();featureTimer=setInterval(checkAvailability,4000);portable.connect();setTimeout(()=>refreshInventory(),300);const stateTimer=setInterval(()=>portable.refresh().catch(()=>{}),2500),inventoryTimer=setInterval(()=>{if(!mutationBusy&&!closed)refreshInventory();},15000);window.addEventListener('beforeunload',()=>{closed=true;clearInterval(stateTimer);clearInterval(inventoryTimer);clearInterval(featureTimer);portable.close();});
