'use strict';
const {isIP}=require('node:net');
const PORT=3148;
function normalize(input){
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!['version','revision','enabled','url','accessProtected'].includes(k)))throw Error('Invalid public connection settings.');
 if(input.version!==undefined&&input.version!==1)throw Error('Unsupported public connection settings.');
 if(input.url!==undefined&&(typeof input.url!=='string'||input.url.length>500))throw Error('Enter a public HTTPS address.');
 const enabled=input.enabled===true;if(input.enabled!==undefined&&typeof input.enabled!=='boolean')throw Error('Choose whether to use the public connection.');
 if(input.accessProtected!==undefined&&typeof input.accessProtected!=='boolean')throw Error('Confirm the Access protection.');
 const revision=input.revision??0;if(!Number.isSafeInteger(revision)||revision<0)throw Error('Invalid public connection revision.');
 let origin='';if(input.url){let u;try{u=new URL(input.url);}catch{throw Error('Enter a public HTTPS address.');}
  if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||!['/','/deck/'].includes(u.pathname)||isIP(u.hostname)||!u.hostname.includes('.')||u.hostname.endsWith('.')||u.hostname.endsWith('.localhost')||u.hostname.endsWith('.local')||!u.hostname.split('.').every(p=>/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(p)))throw Error('Use an HTTPS domain without credentials, query, or extra path.');origin=u.origin;
 }
 if(enabled&&!origin)throw Error('Enter the public HTTPS address first.');
 if(enabled&&input.accessProtected!==true)throw Error('Set up owner-only Cloudflare Access and Protect with Access, then confirm it here.');
 return{version:1,revision,enabled,url:origin,accessProtected:input.accessProtected===true};
}
function proxied(headers){return ['forwarded','x-forwarded-for','x-forwarded-host','x-forwarded-proto','cf-connecting-ip','cf-ray','cf-access-jwt-assertion'].some(k=>headers[k]!==undefined);}
function allowed(req,settings){if(!settings.enabled||!settings.url)return false;const u=new URL(settings.url),host=String(req.headers.host||'').toLowerCase();if(host!==u.host&&!(u.port===''&&host===u.hostname+':443'))return false;return !req.headers.origin||req.headers.origin===u.origin;}
module.exports={PORT,normalize,proxied,allowed};
