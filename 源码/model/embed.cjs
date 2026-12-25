const fs=require('node:fs');
const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8');
module.exports=read('net.js')
  .replace('/*FEATURES*/',()=>read('features.js').split('if(typeof module')[0])
  .replace('/*WEIGHTS*/',()=>JSON.stringify(JSON.parse(read('weights.json'))));
