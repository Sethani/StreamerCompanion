'use strict';
const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const nonempty=value=>typeof value==='string'&&value.trim().length>0;
function validUser(value){
  if(Array.isArray(value))return value.length===0||(value.length===1&&validUser(value[0]));
  return record(value)&&typeof value.pronoun_id==='string'&&(value.alt_pronoun_id==null||typeof value.alt_pronoun_id==='string');
}
function validCatalog(value){
  if(Array.isArray(value))return value.every(p=>record(p)&&nonempty(p.name)&&nonempty(p.display));
  return record(value)&&Object.values(value).every(p=>record(p)&&nonempty(p.name)&&nonempty(p.subject)&&nonempty(p.object)&&typeof p.singular==='boolean');
}
function definition(catalog,id){
  if(!nonempty(id))return null;
  if(Array.isArray(catalog)){const p=catalog.find(p=>p.name===id);if(!p)return null;return {subject:p.display.split('/')[0].trim(),display:p.display,singular:false};}
  if(record(catalog)&&Object.hasOwn(catalog,id)){const p=catalog[id];return {subject:p.subject,display:p.singular?p.subject:p.subject+'/'+p.object,singular:p.singular};}
  return null;
}
function format(user,catalog){
  const profile=Array.isArray(user)?user[0]:user;if(!record(profile)||!nonempty(profile.pronoun_id))return '';
  const primary=definition(catalog,profile.pronoun_id);if(!primary)return profile.pronoun_id;
  const alternate=definition(catalog,profile.alt_pronoun_id);
  if(primary.singular||!alternate||primary.subject.toLowerCase()===alternate.subject.toLowerCase())return primary.display;
  return primary.subject+'/'+alternate.subject;
}
module.exports={validUser,validCatalog,format};
