const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const E=require('../源码/exp-engine.cjs'),book=require('../源码/stage-design.json');
const intent=vm.runInNewContext(fs.readFileSync(require.resolve('../源码/stage-intent.js'),'utf8')+'\nStageIntent',{E,C:E.card});
const shapes=new Map,counts={},types={};
const rows=[['编号','名称','类型','基础表现（实战按结算调整）','限定小范围','传说轨迹参数']];
for(const c of E.library){
  const role=intent.role(c,book[c.code]),quiet=intent.quiet(c);
  assert.ok(role,c.code);counts[role]=(counts[role]||0)+1;
  types[c.type]=(types[c.type]||0)+1;
  if(['power','weapon','location'].includes(c.type))assert.ok(quiet,c.code);
  let key='';
  if(c.rarity===3){
    const {id,...motion}=intent.signature(c);
    key=Object.values(motion).join('/');
    assert.ok(!shapes.has(key),c.code+' vs '+shapes.get(key));
    shapes.set(key,c.code)
  }
  rows.push([c.code,c.name,c.type,role,quiet?'是':'',key])
}
const spell=E.byCode('CS2_062'),style=book[spell.code];
assert.equal(intent.role(E.byCode('TIME_020t1')),'equip');
assert.equal(intent.role(spell,style),'area');
for(const type of ['buff','draw','heal','armor'])
  assert.equal(intent.support(spell,style,[{side:0,type}],0),type);
assert.equal(intent.support(spell,style,[{side:1,type:'damage',value:3}],0),undefined);
if(process.argv[2])fs.writeFileSync(process.argv[2],'\ufeff'+rows.map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')).join('\n')+'\n');
console.log({cards:E.library.length,uniqueLegendMotion:shapes.size,types,counts})
