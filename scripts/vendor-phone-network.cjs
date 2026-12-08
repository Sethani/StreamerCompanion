'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),base=process.argv[2]?path.resolve(process.argv[2]):path.join(__dirname,'phone-network-vendor'),esbuild=require(path.join(base,'node_modules/esbuild'));
process.chdir(root);
fs.writeFileSync(base+'/cert-entry.cjs',"require('reflect-metadata');module.exports=require('@peculiar/x509');\n");
fs.writeFileSync(base+'/qr-entry.cjs',"window.PhoneQR=require('qrcode/lib/browser');\n");
fs.mkdirSync('modules/phone-deck/service/vendor',{recursive:true});
const a=esbuild.buildSync({entryPoints:[base+'/cert-entry.cjs'],outfile:'modules/phone-deck/service/vendor/certificates.cjs',bundle:true,platform:'node',format:'cjs',target:'node22',minify:true,legalComments:'eof',metafile:true}),b=esbuild.buildSync({entryPoints:[base+'/qr-entry.cjs'],outfile:'modules/phone-deck/service/public/vendor/qr.js',bundle:true,platform:'browser',format:'iife',target:'es2020',minify:true,legalComments:'eof',metafile:true});
const packages=new Map();
for(const input of [...Object.keys(a.metafile.inputs),...Object.keys(b.metafile.inputs)]){let dir=path.dirname(path.resolve(input));while(!fs.existsSync(path.join(dir,'package.json'))&&dir!==path.dirname(dir))dir=path.dirname(dir);if(!dir.includes('node_modules'))continue;const p=JSON.parse(fs.readFileSync(path.join(dir,'package.json')));if(packages.has(p.name))continue;const license=fs.readdirSync(dir).find(n=>/^licen[sc]e(?:\.md|\.txt)?$/i.test(n));if(!license)throw Error('Missing license '+p.name);packages.set(p.name,{name:p.name,version:p.version,license:p.license,text:fs.readFileSync(path.join(dir,license),'utf8')});}
fs.writeFileSync('modules/phone-deck/third-party/phone-network.txt',[...packages.values()].map(p=>p.name+' '+p.version+' ('+p.license+')\n'+p.text).join('\n\n'));
const files=['service/vendor/certificates.cjs','service/public/vendor/qr.js'].map(p=>({path:p,sha256:crypto.createHash('sha256').update(fs.readFileSync('modules/phone-deck/'+p)).digest('hex')}));
fs.writeFileSync('modules/phone-deck/reviewed-assets.json',JSON.stringify({notice:'third-party/phone-network.txt',sources:[{url:'https://github.com/PeculiarVentures/x509',version:'3.1.0'},{url:'https://github.com/soldair/node-qrcode',version:'1.5.4'}],dependencies:[...packages.values()].map(({text,...p})=>p),files},null,2)+'\n');
console.log('Bundled '+packages.size+' licensed runtime dependencies for offline certificate/QR support.');

