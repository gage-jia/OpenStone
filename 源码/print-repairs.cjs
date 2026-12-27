'use strict';
const fs=require('node:fs');
const path=require('node:path');

// Only these prints in the supplied local pack had an opaque black matte.
// Pair the observed ALPH length with an intact frame of the same silhouette.
// Do not transplant RGB, recode the art or overwrite the user's files.
const mattes={
 SW_446:[172,'UNG_034'], ICC_466:[171,'AV_309'],
 NEW1_022:[232,'AV_309'], VAN_NEW1_022:[232,'AV_309'],
 TOY_528:[109,'TLC_109'], MIS_918:[109,'GDB_721'],
 BAR_552:[41,'DMF_071'], EDR_445p:[81,'HERO_04bp'],
 MAW_016:[101,'VAN_EX1_354'], CORE_MAW_016:[101,'VAN_EX1_354'],
 SCH_623:[114,'MIS_916a']
};

// Both source and reference are simple VP8X + ALPH + VP8 WebP frames.
// Ignore newer encodings and already-repaired sources.
function plane(b){
 if(!b||b.length<50||b.toString('ascii',0,4)!=='RIFF'||
    b.toString('ascii',8,16)!=='WEBPVP8X'||b.readUInt32LE(16)!==10||
    b.toString('ascii',30,34)!=='ALPH'||!(b[20]&16))return null;
 const size=b.readUInt32LE(34),end=38+size+(size&1);
 if(end+8>b.length||b.toString('ascii',end,end+4)!=='VP8 ')return null;
 return {size,end,dimensions:b.subarray(24,30)};
}

module.exports=function printRepairs(dir=path.join(__dirname,'../App/Cards')){
 const file=k=>path.join(dir,'F'+k+'.webp');
 const read=k=>fs.existsSync(file(k))?fs.readFileSync(file(k)):null;
 const alpha={},aliases={},gems={};
 for(const [id,[size,ref]] of Object.entries(mattes)){
   const src=read(id),mask=read(ref),a=plane(src),b=plane(mask);
   if(a?.size!==size||!b||b.size<=size||!a.dimensions.equals(b.dimensions))continue;
   const texture=Buffer.concat([src.subarray(0,30),mask.subarray(30,b.end),src.subarray(a.end)]);
   texture.writeUInt32LE(texture.length-8,4);
   alpha[id]=texture.toString('base64');
 }
 // Keep the card ID and deck code intact. Several older prints predate
 // balance changes, but their CORE versions have all three correct dice.
 const catalog=JSON.parse(fs.readFileSync(path.join(__dirname,'catalog.json'),'utf8'));
 for(const id of ['EX1_190','EX1_335','GVG_109','CS2_076']){
   const ref='CORE_'+id;
   if(fs.existsSync(file(ref))&&catalog[id]&&catalog[ref]&&
      ['name','cost','attack','health','type'].every(k=>catalog[id][k]===catalog[ref][k]))aliases[id]=ref;
 }
 // No duplicate print. Reuse just the mana crystal of the same print layout.
 for(const id of ['BAR_880','BAR_880t','BAR_880t2','EX1_573a','EX1_573b']){
   const ref=id.startsWith('BAR_')?'UNG_960':'ULD_716';
   if(fs.existsSync(file(ref))&&catalog[id]&&catalog[ref]&&catalog[id].cost===catalog[ref].cost)gems[id]=ref;
 }
 return {alpha,aliases,gems};
};
