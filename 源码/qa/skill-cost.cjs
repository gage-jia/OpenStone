// In-memory fixture for the additional 4 power cards. This does not change files.
module.exports = function withSkillCost(source){
  if(source.includes('p.nextSkillFree=false'))return source;
  return source.replace("const skillFor=p=>skills[typeof p==='string'?p:p.job]||skills.法师;",`const skillFor=p=>{
 const base=skills[typeof p==='string'?p:p.job]||skills.法师;
 if(typeof p!=='string'&&(p.nextSkillFree||(p.board&&(has(p,'TOY_381')||(p.hand?.length<=3&&has(p,'TIME_606'))))))return {...base,cost:0};
 return base;
};`).replace('p.used=true;p.mana-=skill.cost;', 'p.used=true;p.mana-=skill.cost;p.nextSkillFree=false;p.skillCount=(p.skillCount||0)+1;');
};
