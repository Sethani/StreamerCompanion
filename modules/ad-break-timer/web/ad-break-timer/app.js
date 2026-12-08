(() => {
'use strict';
const $=id=>document.getElementById(id),transport=StreamingTransport.create();
let state,expected='',dirty=false,connected=false,pending=null,timer,version=0,sentVersion=0,sentMode='',readiness={},scopeTimer;
function scopeControls(){for(const [id,mode]of [['save','Configure'],['disable','Disable'],['preview','Preview'],['clear','Clear Preview'],['health','Health']]){$(id).disabled||=readiness['Ad Break Timer - '+mode]?.available!==true;}}
async function checkScopes(){try{const r=await fetch('/api/public/modules',{cache:'no-store'});if(!r.ok)throw Error();const m=(await r.json()).modules.find(m=>m.packageId==='ad-break-timer');readiness=['ready','streamerbot-required','verification-unavailable'].includes(m?.state)?m.actionReadiness||{}:{};}catch{readiness={};}render();}
function feedback(text,error=false){$('feedback').textContent=text;$('feedback').className=error?'error':'';}
function hydrate(){if(!state)return;$('enabled').checked=state.config.enabled;$('title').value=state.config.title;expected=state.expected;dirty=false;}
function render(){for(const id of ['save','disable','preview','clear'])$(id).disabled=!connected||!state||!!pending;$('save').disabled||=!dirty;$('preview').disabled||=!state?.timerAvailable;$('health').disabled=!connected||!!pending;$('reload').disabled=!state||!!pending;scopeControls();if(state)$('summary').textContent=(state.enabled?'Automatic ad display on':'Automatic ad display off')+' · '+state.lastStatus;}
async function command(mode,args={}){if(pending||!connected)return;pending=crypto.randomUUID();sentMode=mode;sentVersion=version;const id=pending;feedback('Requesting…');render();timer=setTimeout(()=>{if(pending===id){pending=null;render();feedback('Outcome unconfirmed. Check status before trying again.',true);}},15000);try{await checkScopes();if(!connected||readiness['Ad Break Timer - '+mode]?.available!==true)throw Error('Action requirements are not verified.');await transport.execute('adBreakTimer',mode,{...args,requestId:id});}catch(e){if(pending===id){clearTimeout(timer);pending=null;render();feedback(e.message,true);}}}
for(const id of ['enabled','title'])$(id).addEventListener('input',()=>{dirty=true;version++;render();});
$('settings').onsubmit=e=>{e.preventDefault();command('Configure',{expected,config:JSON.stringify({enabled:$('enabled').checked,title:$('title').value.trim()})});};
$('reload').onclick=()=>{hydrate();render();feedback('Loaded saved settings.');};
$('disable').onclick=()=>command('Disable');
$('preview').onclick=()=>command('Preview');$('clear').onclick=()=>command('Clear Preview');$('health').onclick=()=>command('Health');
transport.subscribe('adBreakTimer',e=>{state=e.payload;const result=pending&&state.phoneDeckResults?.[pending];if(result&&result.status!=='running'){clearTimeout(timer);pending=null;if(result.status==='completed'){if(sentMode==='Configure'){if(version===sentVersion)hydrate();else expected=state.expected;}feedback(sentMode==='Configure'?'Settings saved.':state.lastStatus);}else feedback(result.error||'Check status before trying again.',true);}if(!dirty)hydrate();render();});
transport.subscribe('connection',h=>{connected=h.connected;$('connection').textContent=connected?'Streamer.bot connected':'Streamer.bot disconnected';render();});
render();checkScopes();scopeTimer=setInterval(checkScopes,3000);transport.connect();window.addEventListener('beforeunload',()=>{clearTimeout(timer);clearInterval(scopeTimer);transport.close();});
})();
