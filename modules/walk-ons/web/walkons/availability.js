(()=>{'use strict';
 let features=null,problems=null,protocol=false,checking=false,timer;
 const featureId=(type,named)=>type==='video'?'video':named?'entrance-sound':type==='soundpool'?'rule-pool':'rule-sound';
 function describe(type,named){
  const id=featureId(type,named),row=features?.find(f=>f.id===id);
  const status=row?(row.available?'Player action requirements present.':row.reasons.join(' ')):'Player availability not verified.';
  const native=protocol?(problems?.[id]||'The player checks media and ownership when requested.'):'Import current Walk Ons actions for native player checks.';
  return status+' '+native;
 }
 function update(){
  document.getElementById('entrance-availability').textContent=describe(document.getElementById('type').value,true);
  document.getElementById('rule-availability').textContent=describe(document.getElementById('rule-type').value,false);
 }
 async function refresh(){if(checking)return;checking=true;try{const r=await fetch('/api/public/modules',{cache:'no-store'});if(!r.ok)throw Error();features=(await r.json()).modules?.find(m=>m.packageId==='walk-ons')?.features||null;}catch{features=null;}finally{checking=false;update();}}
 window.WalkOnAvailability={mount(transport){
  transport.subscribe('walkOns',event=>{protocol=event.payload?.playerAvailabilityProtocol===1;problems=event.payload?.playerProblems;update();});
  for(const id of ['walkon-form','rule-form'])document.getElementById(id).addEventListener('input',update);
  document.getElementById('type').addEventListener('change',update);
  document.getElementById('refresh').addEventListener('click',refresh);
  refresh();timer=setInterval(refresh,4000);window.addEventListener('beforeunload',()=>clearInterval(timer));
 },update};
})();
