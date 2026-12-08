"use strict";
const transport = StreamingTransport.create();
let config = { version: 1, modules: {} }, dirty = false, modules = [], connected=false,busy=false,readiness={},latest=null;
const saveButton=document.querySelector('#routing button[type=submit]');
function controls(){const scope=readiness['Module Routing - Save'];saveButton.disabled=!connected||busy||!dirty||scope?.available!==true;saveButton.title=!connected?'Connect Streamer.bot.':scope?.reasons?.join(' ')||(!scope?'Save readiness not verified.':'');for(const input of document.querySelectorAll('#rules select,#rules textarea'))input.disabled=busy;}
function routingRows(items, savedRules = {}) {
  const rows=new Map();
  for(const item of items.filter(m=>m.extensionOverlayUrl&&m.packageId!=="universal-overlay")){
    const p=item.overlayRouting;
    if(p){if(p.version!==1||p.retainOnSceneHide!==true||!Array.isArray(p.groups)||!p.groups.length||p.groups.length>16||new Set(p.groups).size!==p.groups.length||p.groups.some(id=>typeof id!=="string"||!/^[a-z][a-z0-9-]{0,63}$/.test(id)))continue;for(const id of p.groups)rows.set(id,{id,name:item.name+" · "+(typeof p.labels?.[id]==="string"?p.labels[id]:id)});}
    else rows.set(item.routingId || item.id,{...item,id:item.routingId || item.id});
  }
  for(const id of Object.keys(savedRules||{}))if(!rows.has(id))rows.set(id,{id,name:id+' · saved rule (overlay unavailable)'});
  return [...rows.values()];
}
const status = document.getElementById("status"), feedback = document.getElementById("feedback");
function render() {
  if (dirty) return;
  const root = document.getElementById("rules"); root.replaceChildren();
  for (const module of routingRows(modules,config.modules)) {
    const section = document.createElement("section"), heading = document.createElement("h2"), label = document.createElement("label"), select = document.createElement("select"), scenes = document.createElement("textarea");
    heading.textContent = module.name; label.textContent = "Visibility"; select.dataset.module = module.id;
    for (const [value, text] of [["disabled", "Hidden"], ["global", "All scenes"], ["scenes", "Selected scenes"]]) { const option = document.createElement("option"); option.value = value; option.textContent = text; select.append(option); }
    select.value = config.modules?.[module.id]?.mode || "disabled"; scenes.value = (config.modules?.[module.id]?.scenes || []).join("\n"); scenes.placeholder = "One OBS scene name per line"; scenes.setAttribute("aria-label", module.name + " scenes");
    select.onchange = scenes.oninput = () => { dirty = true; feedback.textContent = "Unsaved changes"; controls(); };
    label.append(select); section.append(heading, label, scenes); root.append(section);
  }
}
transport.subscribe("moduleRouting", (event) => { latest=event;if (!dirty&&!busy) config = structuredClone(event.payload); status.textContent = connected?"Current scene: " + (event.payload.currentScene || "unavailable; saved rules remain editable"):"Streamer.bot disconnected"; render();controls(); });
transport.subscribe("connection", (health) => {connected=health.connected;status.textContent = connected ? "Streamer.bot connected" : "Streamer.bot disconnected";controls(); });
document.getElementById("routing").onsubmit = async (event) => {
  event.preventDefault();
  if(busy||!dirty)return;busy=true;controls();
  try {
    await refresh();if(!connected||readiness['Module Routing - Save']?.available!==true)throw Error(readiness['Module Routing - Save']?.reasons?.join(' ')||'Save requirements are not verified.');
    const rules = structuredClone(config.modules || {});
    for (const select of document.querySelectorAll("select[data-module]")) rules[select.dataset.module] = { mode: select.value, scenes: select.closest("section").querySelector("textarea").value.split(/\r?\n/).map((value) => value.trim()).filter(Boolean) };
    const revision=Number(latest?.revision)||0;
    await transport.execute("moduleRouting", "Save", { moduleRoutingJson: JSON.stringify({ version: 1, modules: rules }) });
    let confirmed=false;
    for(let n=0;n<6;n++){await new Promise(r=>setTimeout(r,150));await transport.refresh('moduleRouting');const saved=latest?.payload?.modules||{};confirmed=Number(latest?.revision)>revision&&Object.entries(rules).every(([id,rule])=>saved[id]?.mode===rule.mode&&JSON.stringify(saved[id]?.scenes)===JSON.stringify(rule.scenes));if(confirmed)break;}
    if(!confirmed)throw Error('Save not confirmed. Inspect saved routing before trying again; no retry was sent.');
    config=structuredClone(latest.payload);dirty=false;render();feedback.textContent = "Routing saved.";
  } catch (error) { feedback.textContent = error.message+' Your draft is retained.'; }
  finally{busy=false;controls();}
};
async function refresh() {try{modules = (await StreamingModuleRegistry.load()).modules;const own=modules.find(m=>m.packageId==='source-modules');readiness=['ready','streamerbot-required','verification-unavailable'].includes(own?.state)?own.actionReadiness||{}:{};render();controls();}catch(error){readiness={};controls();throw error;}}
transport.connect(); refresh().catch((error) => { feedback.textContent = error.message; }); setInterval(() => refresh().catch(() => {}), 3000);
