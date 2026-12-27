// Art direction only. Look at public results, never at hidden hands, target
// priorities or a random roll. These functions must not consume the game RNG.
const StageIntent=(()=>{
 const {sin,cos,PI,min,max}=Math,tau=PI*2;
 const sat=x=>max(0,min(1,x)),smooth=x=>{x=sat(x);return x*x*(3-2*x)};
 const root=c=>c?.originalId!=null?C(c.originalId)||c:c;
 const damage=e=>e.type==='damage'||e.type==='shield'&&!e.value;
 function role(c,design){
   if(!c)return 'charm';
   if(c.type==='weapon')return 'equip';
   if(c.type==='location')return 'power';
   if(c.type==='hero')return 'armor';
   const t=c.text||c.desc||'';
   if(c.secret)return 'ward';
   if(c.quest||c.questline)return 'vow';
   if(design?.local)return design.local;
   if(design?.area)return 'area';
   if(/对(?:手|方).{0,12}英雄造成|对(?:一个|目标).{0,9}造成/.test(t)&&!/所有|全部/.test(t))return 'strike';
   if(/造成.{0,13}伤害|消灭所有/.test(t)&&!/受到.{0,7}伤害时|造成伤害后|造成伤害时/.test(t)){
     if(/所有|全体|每个敌|全部敌|相邻/.test(t))return 'area';
     if(/随机分配|随机.{1,6}次/.test(t))return 'barrage';
     return 'strike'
   }
   if(/消灭|摧毁|移除/.test(t)&&!/被消灭|被摧毁/.test(t))return 'break';
   if(/恢复|治疗/.test(t))return 'heal';
   if(/获得.{0,8}护甲|圣盾/.test(t))return 'armor';
   if(/获得.{0,8}\+|获得.{0,8}攻击力|使.{0,18}获得|翻倍|提高/.test(t))return 'buff';
   if(/沉默/.test(t))return 'mute';
   if(/冻结/.test(t))return 'freeze';
   if(/复活|重新召唤/.test(t))return 'revive';
   if(/召唤/.test(t))return 'portal';
   if(/发现|选择|抉择|探底/.test(t))return 'discover';
   if(/洗入|置入.*牌库/.test(t))return 'deck';
   if(/抽|从牌库/.test(t))return 'draw';
   if(/返回|移回/.test(t))return 'return';
   if(/装备/.test(t))return 'equip';
   if(/法力水晶/.test(t))return 'mana';
   if(/法力值消耗/.test(t))return 'discount';
   if(/手牌|置入手/.test(t))return 'gain';
   if(/复制|变形|变为/.test(t))return 'mirror';
   if(/技能/.test(t))return 'power';
   if(c.guard||c.shield)return 'armor';
   if(c.rush||c.haste||c.windfury)return 'equip';
   return 'charm'
 }
 function typeOf(e){
   if(damage(e))return 'strike';
   switch(e.type){
     case 'buff':return e.value<0||e.hp<0?'weaken':'buff';
     case 'armor':case 'shield':return 'armor';
     case 'heal':case 'freeze':case 'draw':case 'gain':case 'return':return e.type;
     case 'death':case 'remove':case 'banish':return 'break';
     case 'silence':return 'mute';
     case 'weapon':return 'equip';
     case 'summon':return 'portal';
     case 'deckIn':return 'deck'
   }
 }
 function local(role){
   return ({strike:'break',barrage:'break',area:'break'})[role]||role
 }
 // A conditional fire spell may have actually drawn, buffed, or done
 // nothing. Incidental damage from drawing a plague is not an area cast.
 function support(c,s,events,n){
   if(!s)return;
   const own=e=>e.side===n||e.side==null;
   const poses=events.filter(e=>!e.fatigueLevel&&!e.autoCast&&e.type!=='play'&&e.type!=='cast');
   const hurt=poses.filter(e=>damage(e)&&e.side!==n);
   if(s.local&&s.local!=='split')return s.local;
   if(hurt.length)return;
   if(poses.some(e=>e.type==='heal'))return 'heal';
   if(poses.some(e=>e.type==='buff'))return 'buff';
   if(poses.some(e=>e.type==='armor'||e.type==='shield'))return 'armor';
   if(poses.some(e=>e.type==='freeze'))return 'freeze';
   if(poses.some(e=>e.type==='silence'))return 'mute';
   if(poses.some(e=>e.type==='summon'&&own(e)))return 'portal';
   if(poses.some(e=>e.type==='draw'&&own(e)))return 'draw';
   if(poses.some(e=>e.type==='gain'&&own(e)))return 'gain';
   if(poses.some(e=>e.type==='weapon'))return 'equip';
   if(poses.some(e=>e.type==='deckIn'))return 'deck';
   if(poses.some(e=>e.type==='banish'||e.type==='remove'||e.type==='death'))return 'break';
   if(poses.some(damage))return;
   return s.local||'charm'
 }
 const quiet=c=>c&&['power','location','weapon'].includes(c.type);
 // Every legendary print has a different constellation. Use an injective
 // tuple for the disc, wing and orbit parameters, not just an RGB swap.
 // Consecutive dbfIDs are dispersed, so related cards do not look alike.
 function signature(card){
   const c=root(card);
   if(!c||c.rarity!==3)return;
   const id=c.dbfId||c.id;
   const z=Math.imul(id,0x9e3779b1)>>>0;
   return {id,shape:z&7,count:3+(z>>>3&7),sweep:(z>>>6&1)?1:-1,bow:16+(z>>>7&63),
     offset:(z>>>13&255)*tau/256,phase:(z>>>21&63)/64,spin:(z>>>27)/31}
 }
 // Four opposed surfaces describe a shield, a falling blade, an unfolding
 // book, or a living frond. Their outlines survive at low particle detail.
 const shapes=[
   [0,-1,.45,-.46,.36,.24,0,1,-.36,.24,-.45,-.46],
   [0,-1,.16,.27,.43,.4,.14,.48,0,.98,-.14,.48,-.43,.4,-.16,.27],
   [-.5,-.7,0,-1,.5,-.7,.38,.36,0,.88,-.38,.36],
   [-.54,-.83,.54,-.83,.56,.8,-.52,.8],
   [-.26,-.74,.26,-.74,.26,-.26,.78,-.26,.78,.26,.26,.26,.26,.77,-.26,.77,-.26,.26,-.78,.26,-.78,-.26,-.26,-.26],
   [0,-1,.7,-.24,.32,-.29,.52,.16,.19,.06,0,1,-.19,.06,-.52,.16,-.32,-.29,-.7,-.24],
   [0,-1,.4,-.5,.4,.39,0,.97,-.4,.39,-.4,-.5],
   [0,-.99,.23,-.27,.9,0,.23,.26,0,.97,-.23,.26,-.9,0,-.23,-.27]
 ];
 function glyph(g,i,x,y,w,h,a,first,second,shine){
   g.save();g.translate(x,y);g.rotate(a);g.scale(w,h);
   const shape=shapes[i];
   g.beginPath();g.moveTo(shape[0],shape[1]);
   for(let j=2;j<shape.length;j+=2)g.lineTo(shape[j],shape[j+1]);
   g.closePath();g.fillStyle=first;g.fill();g.strokeStyle=second;g.lineWidth=1.4/h;g.stroke();
   g.clip();g.beginPath();g.moveTo(0,-1);g.lineTo(0,1);g.lineTo(.63,-.2);g.closePath();
   g.fillStyle=second;g.fill();g.beginPath();g.moveTo(-.51,-.71);g.lineTo(.51,-.59);
   g.strokeStyle=shine;g.lineWidth=1.25/h;g.stroke();g.restore()
 }
 const emblems={area:0,strike:1,barrage:1,equip:1,armor:2,vow:2,ward:2,draw:3,gain:3,deck:3,discover:3,
   return:3,heal:4,buff:5,portal:6,revive:6,freeze:0,power:7,break:1};
 const tints={armor:'steel',ward:'holy',heal:'holy',buff:'leaf',draw:'arc',gain:'arc',freeze:'frost',equip:'steel',revive:'soul'};
 // A legend's entrance is distinct from its event. Only destructive spells
 // paint fire fronts across the board. Announcing an ally never does.
 function legend(g,c,p,ms,hit,side,detail,power,view){
   const a=signature(c),s=StageFields.get(c.code),mode=role(c,s);
   if(!a)return;
   const tone=tints[mode]||s?.tone||p.tone;
   const [deep,ink,mid,hot]=StageFields.palettes[tone]||StageFields.palettes.sun;
   const t=ms/1000,u=smooth(ms/max(1,hit)),v=smooth((ms-hit)/min(690,max(1,p.d-hit)));
   const shine=Math.exp(-(((ms-hit)/170)**2)),energy=smooth(ms/min(210,max(1,hit*.63)))*(1-v)*sat(power);
   if(energy<.006)return;
   const {x,y}=view,sign=side?-1:1,icon=emblems[mode]??a.shape;
   const book=icon===3,uplift=icon===4||icon===5,steel=icon===1;
   const wind=a.sweep*(a.offset+t*(.39+a.spin*1.24));
   g.save();g.lineJoin='round';g.lineCap='round';
   const sprite=StageFields.sprite(ink);
   function halo(px,py,w,h,intensity){
     g.globalCompositeOperation='lighter';g.globalAlpha=sat(intensity*energy);
     g.drawImage(sprite,px-w,py-h,2*w,2*h)
   }
   // Push outward on attacks. Gather and rise on friendly effects. A draw
   // turns pages towards the hand, a summon opens an arch at the landing.
   const centerX=x*(.63*u+.37*v),centerY=y+sign*(uplift?39-91*u-29*v:book?30-40*u:-31*(1-u));
   const high=91+a.bow*.51,shift=sin(a.offset)*29;
   for(const dir of [-1,1]){
     const start=dir*(430+67*(1-u)),end=centerX+dir*22,tail=centerY-sign*shift;
     const Y=sign*(shift+44*cos(a.offset+u*1.6)),turn=dir*sign*a.sweep;
     halo(dir*344,Y,146,80,.5+.25*shine);
     // Book leaves, a pair of shield wings, or a bow made of lightning.
     // The span folds onto the named entity instead of detonating.
     const strands=2+a.shape%3;
     g.save();
     g.globalAlpha=energy*(.15+.12*shine);g.globalCompositeOperation='lighter';
     g.fillStyle=ink;g.strokeStyle=hot;g.lineWidth=1.2;
     const tip=dir*(357+40*sin(wind)),tipY=Y-sign*(high*.9+19*shine);
     g.beginPath();g.moveTo(end,tail);
     if(book){
       for(let i=0;i<4;i++){
         const f=i/4,k=dir*(242+114*f),base=tail+sign*f*17;
         g.moveTo(end,base);g.quadraticCurveTo(end+dir*91,base-sign*132,k,tipY+f*48);
         g.lineTo(k,tipY+f*48+82*sign);
         g.quadraticCurveTo(end+dir*81,base-72*sign,end,base);g.closePath();
       }
     }else if(uplift||icon===2){
       const count=4+a.shape%4;
       for(let i=0;i<count;i++){
         const f=i/count,dx=dir*(313-166*f),dy=sign*(42+81*f)*(u*.7+.3);
         g.moveTo(end,tail);g.quadraticCurveTo(end+dx*.61,tail+23*sign,end+dx,tail-dy);
         g.quadraticCurveTo(end+dx*.82,tail+11*sign,end,tail);g.closePath()
       }
     }else if(steel||icon===0){
       g.lineTo(tip,tipY);g.lineTo(tip-dir*106,tipY+12*sign);
       g.lineTo(tip-dir*164,tipY+52*sign);g.lineTo(end,tail+17*sign);g.closePath()
     }else{
       g.ellipse(end+dir*111,tail,133+29*a.phase,68+a.bow*.65,dir*(a.phase-.5),0,tau)
     }
     g.fill();g.stroke();g.restore();
     for(let j=0;j<strands;j++){
       const top=Y-sign*(high-j*29)*(.42+u*.58),bottom=tail+sign*(a.bow+j*17);
       g.beginPath();g.moveTo(start,Y+j*7);
       g.bezierCurveTo(dir*(325-a.bow),top,centerX+dir*(94+a.bow+12*j),bottom,end,tail);
       g.globalCompositeOperation='source-over';g.globalAlpha=energy*.66;g.strokeStyle=deep;g.lineWidth=9-j;g.stroke();
       g.globalCompositeOperation='lighter';g.globalAlpha=energy*.8;g.strokeStyle=ink;g.lineWidth=6-j;g.stroke();
       g.lineWidth=1.8;g.strokeStyle=j?mid:hot;g.stroke()
     }
     for(let i=0;i<a.count;i++){
       const f=(i+.35)/a.count,sway=sin(wind+dir*i*2);
       const pt=steel?1-u:book?u*.72:u;
       const X=dir*(405-298*f)+centerX*f*.62+dir*(pt-.5)*39;
       const height=high*4*f*(1-f);
       const Y=sign*(shift+height*(steel?.72-u:uplift?.64-u*1.6:book?.12-u*.83:-.4-.38*u)+sway*18)+v*(centerY-18);
       const size=(14+(1-f)*9+a.shape+8*shine)*(.71+.29*detail);
       halo(X,Y,size*2,size*1.6,.7);
       g.globalAlpha=energy;g.globalCompositeOperation='source-over';
       glyph(g,icon,X,Y,size*(book?.14+.79*Math.abs(sway):.93),size,steel?PI+dir*.39:turn*(.25+sway*.53),ink,mid,hot)
     }
   }
   halo(centerX,centerY,128,83,.68+shine*.25);
   const radius=46+a.bow*.35+28*(1-u)+9*shine;
   g.save();g.translate(centerX,centerY);g.rotate(.23*sin(wind));
   for(let j=0;j<3;j++){
     const rx=radius*(1+j*.16),ry=rx*(.42+(a.shape%4)*.11+j*.06);
     g.globalCompositeOperation='lighter';g.globalAlpha=energy*(j?.65:.95);
     g.beginPath();g.ellipse(0,0,rx,ry,wind*.17*(j-1),wind+j*1.9,wind+j*1.9+4+a.phase);
     g.strokeStyle=j===1?hot:mid;g.lineWidth=j===1?2:1;g.stroke()
   }
   const n=4+a.shape;
   for(let i=0;i<n;i++){
     const angle=wind+i*tau/n,k=(1+.35*sin(wind+i*3));
     glyph(g,a.shape,cos(angle)*radius,sin(angle)*radius*.68,6*k,12*k,angle+PI*.5,deep,mid,hot)
   }
   g.restore();
   if(detail>.34)for(let i=0;i<16;i++){
     const phase=(t*.81+a.phase+i*.618)%1,angle=i*2.4+wind*.62;
     const X=centerX+cos(angle)*(66+144*phase),Y=centerY+sin(angle)*phase*66-sign*phase*68;
     halo(X,Y,6,10,.86*sin(PI*phase))
   }
   g.restore()
 }
 // Legendary weapons, spells, hero changes and bespoke entrances retain
 // their own footprint. Sweep a short constellation along the outer rim.
 function sign(g,c,ms,hit,side,power,scale=1){
   const a=signature(c);
   if(!a)return;
   const life=sat((ms-hit+165)/506),alpha=sin(PI*life)*sat(power);
   if(alpha<.01)return;
   const spin=a.offset+a.sweep*(1.4+a.spin*1.14)*life;
   const width=27+.14*a.bow+8*life,count=a.count;
   const [deep,ink,mid,hot]=StageFields.palettes[StageFields.get(c.code)?.tone]||StageFields.palettes.sun;
   g.save();g.scale(scale,side?-scale:scale);g.globalCompositeOperation='lighter';
   g.globalAlpha=alpha;g.lineWidth=1.1;g.strokeStyle=mid;
   for(let j=0;j<count;j++){
     const r=spin+tau*j/count,amp=sin(r*2+a.phase)*4;
     g.beginPath();g.ellipse(0,0,width,width*.83,0,r,r+PI/count);g.stroke();
     glyph(g,a.shape,cos(r)*(amp+width),sin(r)*(amp+width*.83),3+a.spin*2,6+a.phase*4,r+1.57,deep,ink,hot)
   }
   g.restore()
 }
 return {role,local,support,typeOf,quiet,signature,legend,sign}
})();
