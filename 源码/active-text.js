// Match-only annotations on supplied printed faces. All values are read from
// the owner or this copy. Never edit a catalogue entry or simulate a play.
const ActiveText=(()=>{
 const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const schools=p=>new Set((p.history||[]).map(id=>E.card(id)?.spellSchool).filter(Boolean)).size;
 const remaining=(n,measure)=>n<=0?'（已完成！）':'（还剩'+n+measure+'！）';
 const addSpellPower=(p,c,n,i)=>n+(i<0||!p?0:E.spellDamage(p,c));
 function text(s,p,c,index=-1,unit=null){
   if(!c||unit?.silenced)return '';
   if(c.aLevel||c.bLevel||c.handUpgrade)return c.text;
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
 function face(s,p,c,index=-1,unit=null){
   const t=text(s,p,c,index,unit);
   if(!t||t===c.text&&!c.payload&&!c.aLevel&&!c.bLevel&&!c.handUpgrade||c.tMech||c.xDonor)return '';
   return CardInk.rules(c,t)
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

// The original 512 by 776 print is the coordinate space for every live
// inscription. Reuse an empty vellum from the same set and the blank dice
// on the modular print. These are local references, not additional assets.
const CardInk=(()=>{
 const vellum=new Map();
 for(const c of E.library){
   if(c.type==='unit'&&!c.text&&!c.tribes?.length&&!c.adventureOnly&&c.code&&
      c.set&&!vellum.has(c.set))vellum.set(c.set,c.code);
 }
 const sprite=(code,polygon,transform='')=>{
   const c=E.byCode(code);
   if(!c)return '';
   return '<image width="512" height="776" href="'+fullFaceURL(c)+'" style="clip-path:polygon('+polygon+')"'+
     (transform?' transform="'+transform+'"':'')+'/>';
 };
 function plane(kind,body){
   return '<svg aria-hidden="true" focusable="false" class="inkPlate '+kind+'" viewBox="0 0 512 776">'+body+'</svg>'
 }
 function rules(c,text,kind=''){
   if(!text)return '';
   const spell=c.type==='spell',metal=c.type==='weapon';
   const substrate=c.set==='CORE'?'CS2_200':vellum.get(c.set)||'CS2_200';
   const paper=spell?'VAC_523t':metal?'CS2_091':substrate;
   // The small saddle in the upper edge keeps the original rarity gem.
   const region=spell?'104px 502px,163px 481px,230px 476px,247px 482px,265px 482px,280px 476px,350px 482px,407px 502px,407px 627px,105px 627px':
     metal?'113px 480px,398px 480px,398px 604px,113px 604px':
     '89px 492px,99px 469px,232px 469px,246px 475px,266px 475px,281px 469px,411px 469px,423px 488px,423px 567px,390px 624px,126px 624px,89px 579px';
   const base=c.extraFace?c:E.byCode(printCode(c))||c;
   const empty=!base.text||c.faceCode==='VAC_523t';
   const backdrop=empty?'':sprite(paper,region);
   const title=c.xHalf==='zombie'?sprite('ICC_828t','70px 385px,156px 374px,274px 367px,378px 364px,437px 381px,430px 445px,336px 425px,190px 440px,78px 452px'):'';
   const words=t=>t.match(/[（「“]?(?:[-+0-9./]+|[^（「“])[，。！？：、）」”]*/gu)||[];
   const width=str=>Array.from(str).reduce((n,ch)=>n+(/[ -~]/.test(ch)?.6:1),0);
   const usable=spell?284:metal?278:317;
   const height=spell?125:metal?116:133;
   let rows,size;
   for(size=spell?33:31;size>=10;size-=.5){
     rows=[];
     for(const para of text.split('\n')){
       let row='';
       for(const word of words(para)){
         if(row&&width(row+word)*size>usable){rows.push(row);row=''}
         row+=word;
       }
       if(row)rows.push(row)
     }
     if(rows.length*size*1.075<=height)break;
   }
   // Keep the print's light regular weight. Only rules keywords have
   // emphasis. Narrow counters use one baseline with their surrounding text.
   const letters=rows.map((line,i)=>{
     const note=line.startsWith('（')&&/已|还剩|当前|本局|每回合/.test(line);
     const html=line.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
       .replace(/古神|战吼|吸血|冻结|免疫|法术伤害|突袭|冲锋|圣盾|亡语|嘲讽|过载|连击|潜行|复生|法术迸发|发现|风怒|激励|可交易|剧毒|抉择|磁力/g,'<tspan font-weight="700">$&</tspan>');
     const y=(spell?555:metal?540:550)+(i-(rows.length-1)*.5)*size*1.075+size*.35;
     const stretch=width(line)*size>usable*.91?' textLength="'+Math.min(usable,width(line)*size)+'" lengthAdjust="spacingAndGlyphs"':'';
     return '<text text-anchor="middle" x="256" y="'+y+'"'+stretch+' font-size="'+size+'"'+(note?' class="ruleProgress"':'')+'>'+html+'</text>'
   }).join('');
   return plane('liveRules '+kind+(spell?' spellRules':metal?' weaponRules':' unitRules'),backdrop+title+letters)
 }
 const blank='TOY_330';
 const gem='54px 80px,107px 80px,134px 133px,109px 180px,55px 180px,27px 132px';
 const blade='35px 607px,83px 587px,132px 603px,138px 665px,130px 685px,39px 685px';
 const ruby='383px 612px,428px 571px,469px 612px,470px 673px,444px 693px,390px 685px';
 const pip=(x,y,num,shade='')=>{
   const value=String(showStat(num)),n=value.length;
   const size=n>2?55:n>1?72:82;
   const attr=n>1?' textLength="'+(n===2?96:113)+'" lengthAdjust="spacingAndGlyphs"':'';
   return '<text class="inkValue '+shade+'" text-anchor="middle" x="'+x+'" y="'+(y+size*.353)+'"'+attr+
     ' style="font-size:'+size+'px;stroke-width:'+(n>2?6:8.4)+'px">'+value+'</text>'
 };
 function cost(c,value=c.cost,resource='mana'){
   const base=C(c.originalId)||c;
   if(resource==='mana'&&value===base.cost&&!c.tMech)return '';
   const hero=c.type==='hero',wide=base.cost>9,large=base.cost>=100;
   const offset=hero?'translate(14 44)':'';
   let art='';
   if(!c.tMech){
     const cosmos=large&&printCode(c)==='GDB_142';
     const mask=cosmos?'0px 66px,186px 66px,186px 126px,168px 141px,147px 181px,0px 192px':
       wide?'0px 75px,145px 75px,148px 104px,149px 156px,138px 183px,0px 187px':gem;
     art=sprite(blank,mask,offset);
     if(wide&&!cosmos&&!hero&&c.type==='unit'&&c.rarity!==3)
       art+=sprite('CS2_200','111px 75px,151px 75px,151px 152px,129px 183px,113px 183px,138px 133px');
     if(wide&&c.type==='spell')art+=sprite('VAC_523t','108px 75px,151px 75px,151px 176px,109px 188px,137px 133px');
     // The 100-mana print protrudes into the oval. Recover that small
     // crescent from this card's own matching portrait.
     if(cosmos)art+='<g style="clip-path:polygon(70px 103px,81px 77px,100px 57px,113px 48px,113px 109px)"><image href="'+localPrint(c,'A')+'" x="75" y="74" width="357" height="360.5" preserveAspectRatio="none"/></g>'
   }
   const x=hero?96:81,y=hero?178:133;
   const shade=resource==='mana'?(value===base.cost?'':value<base.cost?'statUp':'statDown'):'';
   if(resource!=='mana'){
     const paint=resource==='corpses'?'wear':'ruby';
     art+='<foreignObject x="'+(x-61)+'" y="'+(y-64)+'" width="122" height="127"><div xmlns="http://www.w3.org/1999/xhtml" style="width:100%;height:100%;background:var(--metal-'+paint+') center/contain no-repeat"></div></foreignObject>'
   }
   return plane('mana inkCost '+resource+(wide?' overWide':'')+(hero?' heroCost':''),art+pip(x,y,value,shade))
 }
 function stats(c){
   if(c.type!=='unit'&&c.type!=='weapon'&&c.type!=='location')return '';
   const base=C(c.originalId)||c,weapon=c.type==='weapon'||c.type==='location';
   let body='',kinds='';
   for(const [key,x] of [['atk',88],['hp',427]]){
     if(c.type==='location'&&key==='atk')continue;
     const stat=weapon&&key==='hp'?'durability':key,old=base[stat],next=c[stat];
     if(old===next&&!c.tMech||next==null)continue;
     const big=old>=10,atk=key==='atk';
     const tone=old===next?'':next>old?'statUp':'statDown';
     const mask=atk?(big?'0px 594px,138px 594px,146px 699px,0px 699px':blade):
       big?'379px 591px,512px 591px,512px 697px,380px 697px':ruby;
     if(weapon){
       const texture=atk?'edge':'wear';
       const pos=atk?94:424;
       body+='<foreignObject x="'+(pos-68)+'" y="564" width="136" height="139"><div xmlns="http://www.w3.org/1999/xhtml" style="width:100%;height:100%;background:var(--metal-'+texture+') center/contain no-repeat"></div></foreignObject>'
     }else if(!c.tMech){
       if(big)body+=sprite('CS2_200',atk?'132px 600px,154px 600px,154px 681px,132px 681px':'372px 598px,387px 598px,387px 681px,372px 681px');
       body+=sprite(blank,mask);
     }
     body+=pip(weapon?(atk?94:424):x,641,next,tone);
     if(big)kinds+=atk?' cutSword':' cutLife'
   }
   return body?plane('inkStats'+kinds,body):''
 }
 return {rules,cost,stats}
})();
