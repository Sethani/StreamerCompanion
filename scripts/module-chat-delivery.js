'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
function id(text){const hex=crypto.createHash('sha256').update('streamercompanion:chat-delivery:v1:'+text).digest('hex');return hex.slice(0,8)+'-'+hex.slice(8,12)+'-4'+hex.slice(13,16)+'-a'+hex.slice(17,20)+'-'+hex.slice(20,32);}
function source(manifest){const d=manifest.streamerbot.chatDelivery;let text=fs.readFileSync(path.join(__dirname,'templates/chat-delivery.cs'),'utf8');for(const[key,value]of Object.entries({ALIAS:d.messageAlias||"",POLICY:d.policyKey,STATE:d.stateKey,FEATURE:d.feature,ROUTE:d.routingAction,BASIC:d.basicAction}))text=text.replaceAll('{{'+key+'}}',JSON.stringify(value));text=text.replaceAll('{{ROUTE_REQUIREMENTS}}','new string[]{'+d.routingRequirements.map(v=>JSON.stringify(v)).join(',')+'}');return text;}
function augment(exported,manifest){const d=manifest.streamerbot.chatDelivery;if(!d)return;
 const native=JSON.parse(fs.readFileSync(path.join(__dirname,'../modules/chat-routing/streamerbot/export.json'),'utf8')).data.actions.find(a=>a.name==='Chat - Twitch Send');
 const basic=structuredClone(native),ids=new Map();
 function collect(value){if(!value||typeof value!=='object')return;if(value.id)ids.set(value.id,id(manifest.id+':'+value.id));for(const v of Object.values(value))if(v&&typeof v==='object')collect(v);}
 function rewrite(value){if(!value||typeof value!=='object')return;for(const[k,v]of Object.entries(value))if((k==='id'||k==='parentId')&&ids.has(v))value[k]=ids.get(v);else if(v&&typeof v==='object')rewrite(v);}
 collect(basic);rewrite(basic);basic.id=d.basicId;basic.name=d.basicAction;basic.group=d.group;basic.triggers=[];
 const old=exported.data.actions.find(a=>a.id===d.senderId),sender=old||{id:d.senderId,queue:null,enabled:true,excludeFromHistory:false,excludeFromPending:false,name:d.senderAction,group:d.group,alwaysRun:false,randomAction:false,concurrent:false,triggers:[],collapsedGroups:[]};
 sender.subActions=[{id:id(manifest.id+':sender-code'),weight:0,type:99999,parentId:null,enabled:true,index:0,name:'Module chat delivery',references:['C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319\\mscorlib.dll','C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319\\System.dll','C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319\\System.Core.dll','.\\Newtonsoft.Json.dll'],byteCode:Buffer.from(source(manifest)).toString('base64'),precompile:false,delayStart:false,saveResultToVariable:false,saveToVariable:''}];
 if(!old)exported.data.actions.push(sender);exported.data.actions.push(basic);
 // Existing exported command wrappers may reference routing by stable ID.
 const routes=new Set(['c783e11d-61c0-4586-90f3-d5baba254a35','dcac5dec-c796-4b8b-9cb6-4271ef4c2f53','5bf31166-2963-4689-b7b7-f17c93de6479']);
 function redirect(items){for(let i=0;i<(items||[]).length;i++){const s=items[i];if(s.type===4&&routes.has(s.actionId)){s.actionId=d.senderId;items.splice(i,0,{id:id(manifest.id+':mode:'+s.id),weight:0,type:123,parentId:s.parentId||null,enabled:true,index:s.index,variableName:'companionChatOperation',value:'send',autoType:false});i++;}redirect(s.subActions);}for(let i=0;i<(items||[]).length;i++)items[i].index=i;}
 for(const a of exported.data.actions)if(a.id!==d.basicId&&a.id!==d.senderId)redirect(a.subActions);
}
module.exports={id,source,augment};
