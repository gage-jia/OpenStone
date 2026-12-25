// Resolve the *active* power once. A temporary power can expire in act(),
// before its animation reads the captured skill. Do not consult the current
// hero, class or override id again during the reveal.
const powerIcon=(()=>{
 // Reuse the app's local illustrations. For square art with uneven margins,
 // the last three numbers specify the centre and side of a crop out of 512.
 const blessings={
   法师:['EDR_519',328,368,198],
   猎人:['BGS_018',254,227,388],
   德鲁伊:['BG32_HERO_001p',254,231,427],
   圣骑士:['EDR_260',244,137,240],
   萨满祭司:['BG20_HERO_202p'],
   牧师:['EDR_461',154,135,164]
 };
 const heroSkills={
   TOY_829:['TOY_829',118,330,190],
   SC_754:['TB_BaconShop_HP_001'],
   SC_400:['BG32_HERO_002p',256,256,446]
 };
 // The rules return the same "custom" tag for both Sulfuras effects,
 // Tracking, Murloc recruitment and the quest hero.
 const custom={
   '死吧，虫子！':['TB_BaconShop_HP_087t'],
   '地狱火！':['EX1_tk33'],
   '坍缩之星':['JAIL_EVENT_101hp'],
   '阳炎耀光':['BE_004p'],
   '追踪术':['TB_BaconShop_HP_048',248,274,436],
   '鱼人动员':['TB_BaconShop_HP_041c'],
   '隐甲之道':['TLC_513',419,295,174]
 };
 return sk=>{
   const spec=sk.imbued?blessings[sk.job]:sk.hero==='custom'?custom[sk.name]:heroSkills[sk.hero];
   if(!spec)return heroImage(sk.job,'Power');
   const [id,x,y,width]=spec;
   const icon=globalThis.BG?.card(id)?.img;
   if(!icon&&!E.byCode(id))return heroImage(sk.job,'Power');
   const file=icon?'bg/'+icon:'A'+id;
   const pct=n=>100*n/(512-width)+'%';
   const crop=width?'background-size:'+51200/width+'%;background-position:'+pct(x-width/2)+' '+pct(y-width/2)+';':'';
   return '<span class="art heroart" aria-hidden="true" style="background-image:url(Cards/'+file+'.webp);'+crop+'filter:none"></span>';
 };
})();
