'use strict';
// Install only the draft prior. Human offers, seed consumption and battle
// value network are independent. Rebuild the app using node assemble.cjs.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const file=path.resolve(process.argv[2],'engine.js');
const source=fs.readFileSync(file,'utf8'),{byCode,report}=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
const entries=Object.entries(byCode);
assert(entries.length>0);
const lines=[];
for(let i=0;i<entries.length;i+=8){
 const chunk=entries.slice(i,i+8);
 for(const [k,n] of chunk)assert(/^[a-zA-Z0-9_]+$/.test(k)&&Number.isInteger(n)&&Math.abs(n)<=120);
 lines.push('  '+chunk.map(([k,v])=>JSON.stringify(k)+':'+v).join(','));
}
const re=/\/\*RIVAL_PRIOR\*\/\{[^}]*\}/;
assert(re.test(source));
const updated=source.replace(re,'/*RIVAL_PRIOR*/{\n'+lines.join(',\n')+'\n }');
new Function(updated);fs.writeFileSync(file,updated);
console.log('Installed',entries.length,'card priors from',report.games,'synthetic games');
