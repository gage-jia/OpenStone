// Match-only annotations on supplied printed faces. All values are read from
// the owner or this copy. Never edit a catalogue entry or simulate a play.
const ActiveText=(()=>{
 const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const schools=p=>new Set((p.history||[]).map(id=>E.card(id)?.spellSchool).filter(Boolean)).size;
 const remaining=(n,measure)=>n<=0?'（已完成！）':'（还剩'+n+measure+'！）';
 const addSpellPower=(p,c,n,i)=>n+(i<0||!p?0:E.spellDamage(p,c));
 function text(s,p,c,index=-1,unit=null){
   if(!c||unit?.silenced)return '';
   // History, card flight and the book can render without a live owner.
   // Only read the private payload of this copy in those views.
   if(c.payloadKind==='craft'&&c.components)return c.components.map(x=>x.text).join('\n');
   if(c.payloadKind==='aura'&&c.payload)return c.text.replace(/持续(\d+)回合/,(_,n)=>'持续'+(+n+c.payload)+'回合');
   if(c.payload&&['student','dial','music','cheese','moon','bones','spellBonus','portal','zTrial','zNature','zShadow','zPotion','zSear'].includes(c.payloadKind)){
     const base=E.card(E.originalId(c));
     if(c.payloadKind==='student'&&E.card(c.payload))return '战吼：施放「'+E.card(c.payload).name+'」。';
     if(c.text!==base?.text)return c.text
   }
   if((!s||!p)&&c.payloadKind!=='bottle')return '';
   if(s?.constructed&&p){
     const marked=key=>(p.follow||[]).find(f=>f.slot===index&&f.kind?.[key]&&E.sameCard(f.id,c))?.kind[key];
     const signs=p.zSigns||0;
     switch(c.code){
       case 'TLC_460':case 'TLC_817':return c.desc||'';
       case 'CATA_190h':return '战吼：选择并释放'+Math.min(4,1+Math.floor(signs/2))+'项灾变！\n（已兆示'+signs+'次）';
       case 'CATA_497':return '战吼：兆示。使死亡之翼的法力值消耗减少（'+(signs+1)+'）点。';
       case 'CATA_131':case 'CATA_140':{
         const n=(c.code==='CATA_131'?4:25)-(marked('zSpent')||0);
         return c.text.replace(/（还剩.*?）/,'\n'+remaining(n,'点'))
       }
       case 'JAIL_801':case 'JAIL_803':case 'JAIL_805':
         return c.text.replace(/（施放3个法术/,'（再施放'+Math.max(1,3-(marked('zMorph')||0))+'个法术');
       case 'JAIL_432':case 'JAIL_433':
         if(marked('zCopied'))return c.text+'\n（已满足条件）';break;
       case 'JAIL_504t':{
         const n=Math.min(30,1+(p.zJade||0));
         return '在本回合中，获得一个法力水晶。召唤一个'+n+'/'+n+'的青玉魔像。'
       }
       case 'CAP_805t':{
         const list=marked('zRevive');if(list)return '重新召唤'+list.length+'个被灵质处决消灭的友方随从。';break
       }
       case 'TIME_005':{
         const n=new Set((p.history||[]).map(i=>E.card(i)?.code).filter(k=>/^TIME_005t[1-9]$/.test(k))).size;
         return c.text+'\n（已使用'+n+'/9）'
       }
     }
   }
   // Only the source minion benefits from its own upgrades. For example,
   // a Deacon borrowing the same skill has no actor and deals base damage.
   const menu=s?.choice;
   if(menu?.xGod&&menu.actor!=null&&menu.side===p?.side&&menu.ids.includes(c.id)){
     const actor=E.entity(s,menu.actor);
     if(actor&&E.expAbilities(actor).includes(c.code))return abilityText(E.card(actor.id),c.code,p,actor.xSpent||[])
   }
   switch(c.code||c.faceCode){
    case 'BE_784':{
      const spent=p.xUnitMana||0;
      return '古神\n战吼：如果你在本局对战中消耗了30点法力值用于随从牌上，获得免疫1回合。\n'+
        (spent>=30?'（已消耗'+spent+'点，已完成！）':'（已消耗'+spent+'点，还剩'+(30-spent)+'点）')
    }
    case 'BE_565':{
      const n=p.xDeadTurn===s.turn?p.xDead||0:0;
      return c.text.replace(/（还剩.*?）/,'\n'+remaining(5-n,'个'))
    }
    case 'BE_254':
      if(unit?.xThaw==null)return '';
      return c.text.replace(/（还剩.*?）/,'\n'+(unit.xThaw?remaining(unit.xThaw,'点'):'（已解冻！）'));
    case 'BE_013':
      return '古神\n在本局对战中触发克苏恩的全部4个技能后，本随从的技能效果变为四倍。\n（已触发'+(p.xEye?.length||0)+'/4）';
    case 'BE_009':
      return p.xYoggDone?c.text.replace('每局对战限一次','本局已触发'):'';
    case 'WW_393t':{
      if(!c.payload)return '';
      const n=addSpellPower(p,c,c.payload,index);
      return '对一个敌方随从造成'+n+'点伤害。'+(n!==c.payload?'\n（瓶中存有'+c.payload+'点）':'')
    }
    case 'WW_395t':return c.payload?'恢复'+c.payload+'点生命值。':'';
    case 'WW_052t2':return c.payload?'召唤'+c.payload+'个1/1并具有吸血的萤光虫。':'';
    case 'YOG_514':{
      const count=c.faceCode?p.tentacles:p.xTentacle;
      return c.text.replace('（1）','（'+Math.min(10,1+(count||0))+'）')
    }
    case 'BE_142':{
      if(index<0)return '';
      const n=E.cost(s,p,index)||1;
      return c.text.replace('1/1',n+'/'+n)
    }
    case 'TTN_071':return c.text.replace('+1','+'+(unit?.spellPower??1+schools(p)));
    case 'TTN_478':return c.text.replace('1点伤害',1+schools(p)+'点伤害');
    case 'TTN_480':return c.text+'\n（当前'+schools(p)+'个）';
    case 'VAC_442':return c.text.replace('1点伤害',1+(p.aElementRun||0)+'点伤害');
    case 'WW_026':return c.text.replace('1点伤害',1+(p.xElementChain||0)+'点伤害');
    case 'RLK_825':return c.text.replace('1点伤害',1+(p.xAttacks||0)+'点伤害');
    case 'BE_287':
      return c.text.replace('6点生命值',6+(p.history||[]).reduce((n,id)=>n+(E.card(id)?.runes?.[0]||0),0)+'点生命值');
   }
   return ''
 }
 // Render complete Chinese lines in the original rules box. Digit groups
 // (including costs and stats) stay intact even if a counter gains a digit.
 const measure=s=>Array.from(s).reduce((n,ch)=>n+(/[ -~]/.test(ch)?.61:1),0);
 const words=t=>t.match(/[0-9+./]+|[（「“]?[^（「“][，。！？：）」”]*/gu)||[];
 function wrap(t,max){
   const lines=[];
   for(const paragraph of t.split('\n')){
     let line='';
     for(const word of words(paragraph)){
       if(line&&measure(line+word)>max){lines.push(line);line=''}
       line+=word
     }
     if(line)lines.push(line)
   }
   return lines
 }
 function face(s,p,c,index=-1,unit=null){
   const t=text(s,p,c,index,unit);
   if(!t||t===c.text&&!c.payload)return '';
   const spell=c.type==='spell';
   let lines,size;
   for(let scale=spell?11:9.5;scale>=3;scale-=.25){
     size=scale;lines=wrap(t,95/scale);
     if(lines.length*size*1.08<=(spell?42:40))break
   }
   const line=str=>{
     const note=str.startsWith('（');
     const html=escape(str).replace(/古神|战吼|吸血|冻结|免疫|法术伤害|突袭|冲锋|圣盾|亡语/g,'<strong>$&</strong>');
     return '<span'+(note?' class="ruleProgress"':'')+'>'+html+'</span>'
   };
   const paper=c.faceCode==='VAC_523t'?' emptySheet':'';
   return '<span class="liveRules '+(spell?'spellRules':'unitRules')+paper+'"><span style="font-size:'+size+'cqw">'+lines.map(line).join('')+'</span></span>'
 }
 // Compute the effect which this slot can perform now. The order of the
 // consumed slots matters for Norgannon's doubling, not the layout order.
 function abilityText(c,key,p,spent){
   const skill=E.byCode(key),base=skill.text;
   if(c.code==='TTN_075'){
     const order=spent.indexOf(key),n=2**(order<0?spent.length:order);
     if(key==='TTN_075t')return base.replace('5点',5*n+'点');
     return base.replace('1',String(n))
   }
   if(c.code==='BE_013'&&p.xEye?.length===4&&!spent.includes(key)){
     if(key==='BE_013t1')return base.replace('6点','24点');
     if(key==='BE_013t2')return base.replace('两个','8个').replace('+2/+2','+8/+8');
     if(key==='BE_013t3')return base.replace('5点','20点');
     if(key==='BE_013t4')return base.replace('两个','8个')
   }
   return base
 }
 const explanations={
   BE_017:['亡语','在其死亡时会产生一些效果。'],
   BE_784:['免疫','免疫的角色不会受到伤害。'],
   BE_009:['战吼','从手牌打出时产生效果。'],
   BE_013:['吸血','造成的伤害会为你的英雄恢复生命值。'],
   TTN_903:['嘲讽','敌方随从和英雄必须优先攻击具有嘲讽的随从。'],
   TTN_415:['免疫','免疫的角色不会受到伤害。'],
   TTN_092:['战吼','从手牌打出时产生效果。'],
   TTN_800:['过载','下个回合有相应数量的法力水晶被锁定。'],
   TTN_858:['嘲讽','敌方随从和英雄必须优先攻击具有嘲讽的随从。'],
   TTN_862:['突袭','可在召唤的回合攻击随从。'],
   TTN_075:['奥秘','在对手的回合中，满足条件时自动触发。']
 };
 function panel(s,p,c,unit=null){
   if(!s||!p||!c)return '';
   // A pristine virtual copy exposes the complete list, including spent
   // skills. The live unit alone determines availability and targets.
   const all=E.expAbilities({id:c.id});
   if(!all.length)return '';
   const old=all.length===4,spent=unit?.xSpent||[];
   const tile=(title,body,status='',code='')=>{
     const badge=status?'<small>'+status+'</small>':'';
     const state=status==='已用'||status==='沉默'?' spent':status==='无目标'?' noTarget':'';
     return '<div class="powerTile'+state+'"'+(code?' data-ability="'+code+'"':'')+'><div><strong>'+escape(title)+'</strong>'+badge+'</div><p>'+escape(body)+'</p></div>'
   };
   const names=c.code==='BE_017'?[all[2],all[1],all[0],all[3]]:all;
   const skills=names.map(key=>{
     const status=spent.includes(key)?'已用':unit?.silenced?'沉默':
       unit&&E.expTargets(s,p,key,unit)?.length===0?'无目标':'未用';
     return tile(E.byCode(key).name,abilityText(c,key,p,spent),status,key)
   });
   const split=old?3:2;
   const left=skills.slice(0,split),right=skills.slice(split);
   right.push(old?tile('古神','攻击会改为从4个技能中使用2个。每副套牌只能有一位古神。'):
     tile('泰坦','以技能代替攻击。3个技能各可使用一次，用完后可正常攻击。'));
   if(explanations[c.code])right.push(tile(...explanations[c.code]));
   return '<aside class="powerGrid" aria-label="'+(old?'古神':'泰坦')+'技能"><div>'+left.join('')+'</div><div>'+right.join('')+'</div></aside>'
 }
 return {text,face,panel}
})();
