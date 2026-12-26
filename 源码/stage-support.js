// A cast belongs to the thing that changed. Work in the local coordinate
// space of one gem, stack, portrait or slot, never the camera of the board.
const StageSupport=(()=>{
 'use strict';
 const {sin,cos,PI,abs,min,max,exp}=Math,TAU=2*PI;
 const sat=x=>max(0,min(1,x)),smooth=x=>{x=sat(x);return x*x*(3-2*x)};
 const draws=new Set(['feast','draw','wisdom']);
 const resources=new Set(['coin','mana','grow','drain']);
 const multi=new Set(['buff','armor','heal','swap','break','mute','freeze','return','revive','charm']);
 function plan(ctx,design,{events,hits,gates,hero,hand,pile,slot,center,point,scale}){
   const {n,at,c,to}=ctx;
   const own=events.filter(e=>e.side==null||e.side===n);
   const cards=own.filter(e=>e.type==='draw'&&!e.cast).length;
   const mana=i=>point('.h'+i+' .fraction')||point('.h'+i+' .manaCount')||point('.h'+i+' .tideBank',at(i));
   const targets=new Map();
   for(const e of hits){
     if(e.type==='damage'||e.type==='shield'&&!e.value)continue;
     if(!targets.has(e.target))targets.set(e.target,e)
   }
   let local=design.local;
   const code=c.code.replace(/^CORE_/,'');
   // Only a chosen, non-attacking branch of a mixed card gets this path.
   if(!local){
     if(!/抉择|快枪|连击/.test(c.text||'')||hits.some(e=>e.type==='damage'||e.type==='shield'&&!e.value))return;
     local=gates.length?'portal':cards?'draw':targets.size?'buff':'split'
   }
   if(local==='split'){
     if(gates.length)local='portal';
     else if(cards)local='draw';
     else if(targets.size)local='buff';
     else if(code==='EX1_164'&&!ctx.s.choice)local='mana'
   }
   if(local==='portal'&&!gates.length&&targets.size)local='buff';
   if(local==='draw'&&!cards&&own.some(e=>e.type==='gain'))local='gain';
   const manaSide=local==='drain'||/对手|敌方/.test(c.text||'')&&local==='discount'?1-n:n;
   const places=[];
   function put(pt,style,amount=1){
     if(!pt||!Number.isFinite(pt.x+pt.y)||places.some(x=>x.pt===pt))return;
     places.push({pt,local:style,cards:amount})
   }
   if(resources.has(local))put(mana(manaSide),local);
   else if(local==='power')put(point('.h'+n+' .skill',hero),local);
   else if(local==='eclipse')put({x:hero.x,y:hero.y-(n?-1:1)*44*scale},local);
   else if(draws.has(local)||local==='deck')put(pile,local,cards);
   else if(local==='hand'||local==='discount'||local==='gain'){
     const dst=manaSide!==n?point(n?'.bottomhand':'.backs',at(manaSide)):hand;
     // The last resting card may be almost entirely below the board.
     put({x:dst.x,y:max(27*scale,min(center.y*2-27*scale,dst.y))},local,own.filter(e=>e.type==='gain').length)
   }else if(local==='vow'||local==='ward')put(slot,local);
   else if(local==='equip')put(point('.h'+n+' .blade',hero),local);
   else if(local==='discover'||local==='split')put({x:center.x,y:center.y+(n?-1:1)*28*scale},local);
   else if((local==='portal'||local==='revive')&&gates.length){
     for(const q of gates)put(q,local)
   }else if(multi.has(local)&&targets.size){
     for(const e of targets.values()){
       const style=e.type==='heal'?'heal':e.type==='armor'||e.type==='shield'?'armor':
         e.type==='freeze'?'freeze':e.type==='silence'?'mute':
         e.type==='buff'?e.value<0||e.hp<0?'weaken':'buff':local;
       put(at(e.target),style);
     }
   }
   if(!places.length)put(to||at(targets.keys().next().value)||hero,local);
   if(code==='BOT_054')put(mana(1-n),'mana');
   if(code==='BE_EVENT_100'||code==='BE_EVENT_101'||code==='WW_823'&&ctx.beforeFX?.quick)put(mana(n),'mana');
   if(cards&&!draws.has(local))put(pile,'draw',cards);
   return places
 }
 // The actual flip still belongs to Motion.draws. This is a small pulse
 // clocked from that very flip, including the second and later draws.
 function lift(k,event,pt,delay,span){
   if(!k||k.hidden||k.preview||k.countered||event.side!==k.n||event.type!=='draw'||event.cast)return;
   const code=k.c?.code||k.choiceEffect,s=StageFields.get(code);
   if(!s?.local)return;
   const p={d:min(463,span*.48),s:s.seed};
   CardStage.start(k,code,pt,p,{delay,hit:p.d*.37,power:.89,scale:.85,batch:{local:'lift',cards:1}})
 }
 function paint(g,p,code,ms,hit,side,detail,power,secondary,batch){
   const s=StageFields.get(code)||{},mode=batch?.local||s.local||'charm';
   const seed=(s.seed||p.s||1)>>>0,phase=seed%541/85.9;
   const tone=mode==='heal'&&s.tone==='fire'?'holy':mode==='freeze'?'frost':s.tone||p.tone;
   const [deep,ink,mid,hot]=StageFields.palettes[tone]||StageFields.palettes.arc;
   const sign=side?-1:1,age=ms-hit,tail=max(1,min(718,p.d-hit)),release=smooth(age/tail);
   const u=smooth(ms/max(1,hit)),arrive=smooth(1+age/min(300,max(1,hit))),pulse=exp(-((age/113)**2));
   const alpha=power*(secondary?.78:1)*smooth(ms/min(135,hit*.6))*(1-smooth((release-.12)/.88));
   if(alpha<.003)return;
   const t=ms/1000,turn=phase+(seed&1?1:-1)*(.8*t+u*.6);
   g.save();
   g.lineCap='round';g.lineJoin='round';
   const color=(a,c,blend='source-over')=>{
     g.globalCompositeOperation=blend;g.globalAlpha=sat(a*alpha);g.fillStyle=c;g.strokeStyle=c
   };
   function haze(x,y,rx,ry,c,a,r=0){
     if(a*alpha<.003||rx<=0||ry<=0)return;
     g.save();color(a,c,'lighter');g.translate(x,y);g.rotate(r);
     g.drawImage(StageFields.sprite(c),-rx,-ry,2*rx,2*ry);g.restore()
   }
   function line(c,w,a){color(a,c);g.lineWidth=w;g.stroke()}
   function fill(c,a){color(a,c);g.fill()}
   function curve(x,y,a,b,c,d,e,f){
     g.beginPath();g.moveTo(x,y);g.bezierCurveTo(a,b,c,d,e,f)
   }
   function oval(x,y,w,h,start=0,length=TAU,rot=0){
     g.beginPath();g.ellipse(x,y,w,h,rot,start,start+length)
   }
   function gleam(x,y,r,c=hot,a=1){
     haze(x,y,r*3,r*2,mid,.5*a);
     g.beginPath();g.moveTo(x,y-r);
     for(const [dx,dy] of [[.76,0],[0,1],[-.76,0],[0,-1]])g.quadraticCurveTo(x,y,x+r*dx,y+r*dy);
     fill(c,a)
   }
   function diamond(x,y,r,c,a,solid=true){
     g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r*.69,y);g.lineTo(x,y+r);g.lineTo(x-r*.69,y);g.closePath();
     if(solid)fill(deep,.75*a);
     line(c,max(.65,r*.096),a);
     if(solid){
       g.moveTo(x,y-r);g.lineTo(x-r*.17,y+r*.1);g.lineTo(x+r*.69,y);g.closePath();fill(c,a*.7);
       g.beginPath();g.moveTo(x-r*.69,y);g.lineTo(x-r*.17,y+r*.1);g.lineTo(x,y+r);g.closePath();fill(ink,a);
     }
   }
   function leaf(x,y,r,angle){
     g.save();g.translate(x,y);g.rotate(angle);
     curve(0,0,r*.1,-r*.62,r*.72,-r*.6,r,0);
     g.quadraticCurveTo(r*.5,r*.63,0,0);fill(ink,.9);line(mid,.85,.85);
     curve(0,0,r*.17,-1,r*.4,1,r*.92,0);line(hot,.9,.84);g.restore()
   }
   function sparkles(count,rx,ry){
     for(let j=0;j<count;j++){
       if(j%2&&detail<.56)continue;
       const v=(t*.82+j*.618+phase)%1,theta=turn*.51+j*2.3999;
       const x=rx*cos(theta),y=ry*sin(theta)-sign*(v-.5)*26;
       gleam(x,y,(2.2+3.4*(j%3===0))*sin(v*PI),j%2?mid:hot,.8*sin(v*PI))
     }
   }
   const focus=.32+.39*arrive+.21*pulse;
   if(draws.has(mode)||mode==='deck'||mode==='lift'){
     const count=batch?.cards??0,empty=!count&&mode!=='deck',lift=mode==='lift';
     const wind=mode==='deck'?-1:1,dir=wind*sign;
     // The stack rim catches light before the first page opens. An empty
     // condition dissipates underneath the stack and never depicts a card.
     haze(0,0,50,60,ink,empty?.25:focus);
     for(const h of [-1,1]){
       const x=h*(20+5*pulse);
       curve(x*.53,32,x*1.3,23,x*1.17,-20,x*.76,-33);
       line(ink,4,.42);line(mid,1.24,.95);
       gleam(x,dir*(27-55*u),4+4*pulse)
     }
     if(!empty){
       if(mode==='wisdom'){
         // An open grimoire. Split spine, gilt page edges and rising glyph.
         const x=-26,y=-sign*(5+8*release);
         g.save();g.translate(x,y);g.scale(.68+.32*arrive,1);
         for(const h of [-1,1]){
           g.save();g.scale(h,1);
           for(let j=0;j<3;j++){
             const b=j*2+3*sin(t*7+j*.67);
             curve(0,12-j*2,9,3-b,14,12-b,23,5-j*2);
             g.lineTo(22,-12-b);g.quadraticCurveTo(10,-16-b,0,-10);g.closePath();
             fill(deep,.67);line(j===2?hot:mid,1.25,.96)
           }
           for(let j=0;j<3;j++){curve(4,j*3-6,9,j*3-9,11,j*3-6,18,j*3-10);line(mid,.94,.81)}
           g.restore()
         }
         gleam(0,-10,6+4*pulse);diamond(0,-21-12*u,6,hot,.96,false);g.restore()
       }else if(mode==='feast'||lift&&s.local==='feast'){
         // Each counted soul curls inward, leaving a tapered comet tail.
         const total=min(5,count);
         for(let j=0;j<total;j++){
           const theta=j*2.4+phase,progress=.13+.87*smooth((ms-j*37)/max(1,hit+117));
           const pos=v=>{
             const r=9+(1-v)*47,z=theta+v*3.25;
             return [-r*.48+r*cos(z)*.63-8,r*sin(z)*.81*sign-6*release*sign]
           };
           const [x,y]=pos(progress);
           for(let k=0;k<10;k++){
             const [a,b]=pos(max(0,progress-k*.033)),[c,d]=pos(max(0,progress-(k+1)*.033));
             g.beginPath();g.moveTo(a,b);g.lineTo(c,d);line(k>4?ink:mid,7-k*.64,.86-k*.06)
           }
           haze(x,y,22,25,ink,1);oval(x,y,5,7,0,TAU,theta+progress*3);fill(hot,.97);
           gleam(x,y,7)
         }
       }else{
         const countVisible=lift?1:min(3,max(1,count));
         for(let j=0;j<countVisible;j++){
           const f=smooth((ms-40*j)/max(1,hit+136)),y=(1-2*j)*5-dir*(10+12*f);
           g.save();g.translate(-7-26*(wind>0?f:1-f),y);g.rotate(-dir*(.36-.15*j+.16*f));
           curve(-12,14,-3,8,4,14,14,11);g.lineTo(13,-14);g.quadraticCurveTo(1,-11,-12,-16);g.closePath();
           fill(deep,.28);line(mid,1.15,.9);gleam(-11,-14,5);
           if(tone==='leaf')leaf(-6,7,16,-.79);else diamond(0,0,7,hot,.92,false);
           g.restore()
         }
       }
     }
     sparkles(empty?3:11,31,34)
   }else if(resources.has(mode)){
     const drain=mode==='drain',growth=mode==='grow';
     const y=(drain?sign:-sign)*(36+7*sin(PI*u)-13*release);
     // Draw above or below the dial, leaving its numbers intact.
     if(mode==='coin'){
       g.save();g.translate(0,y);g.scale(.14+.86*abs(cos(PI*(1.52*u+.48*release+.5))),1);
       haze(0,0,37,38,ink,.97);oval(0,0,15,15);fill(deep,.97);line(mid,2.4,1);
       oval(0,0,11,11);fill(ink,.95);line(hot,1.6,.94);gleam(0,0,9);g.restore()
     }else if(drain){
       for(const h of [-1,1]){
         const x=h*(14+11*(1-arrive)),v=y+sin(t*9+h)*1.8;
         haze(x,v,28,33,ink,focus);
         diamond(x,v,13,arrive>.77?mid:'#8de9ff',1);
         // Two thorn-shaped seals close over the gems at contact.
         for(const m of [-1,1]){
           curve(x-11*m,v+15*m,x+19*m*arrive,v+4*m,x-11*m,v-6*m,x+12*m,v-21*m);
           line(deep,3.8,.82);line(mid,1.6,.99)
         }
         gleam(x+5*h,v-6,4+5*pulse)
       }
     }else{
       haze(0,y,37,38,ink,focus);diamond(0,y,11+3*arrive,'#96edff',1);
       if(growth||tone==='leaf'){
         for(const h of [-1,1]){
           curve(0,y+sign*14,12*h,y+sign*12,21*h,y+sign*6,26*h,y-sign*9);
           line(ink,2.6,.95);leaf(15*h,y+sign*7,12+5*arrive,h>0?-.65:PI+.65)
         }
       }else gleam(0,y,7+3*pulse)
     }
     for(const h of [-1,1]){
       const z=turn*.6+(h<0?PI:0);
       oval(0,0,32,25,z,2.24);line(ink,3,.65);line(hot,1,.91);
       gleam(cos(z)*32,sin(z)*25,5)
     }
     sparkles(8,36,27)
   }else if(['gain','discover','split','mirror','hand','discount','return'].includes(mode)){
     const num=mode==='split'||mode==='mirror'?2:mode==='gain'?max(1,min(3,batch?.cards||1)):3;
     for(let j=0;j<num;j++){
       const a=(j-(num-1)/2),f=(mode==='return'?1-u:u)*(1-release*.56);
       g.save();g.translate(a*(13+17*f),-sign*(8+9*f-5*abs(a)));g.rotate(a*(.14+.28*f));
       haze(0,0,31,38,ink,.51);
       g.beginPath();g.moveTo(-11,16);g.lineTo(-11,-9);g.quadraticCurveTo(0,-22,11,-9);g.lineTo(11,16);g.closePath();
       fill(deep,.49);line(mid,1.4,.91);
       if(mode==='discount')diamond(-6,-9,5,'#8adfff',1);
       if(mode==='hand'||mode==='discount'){
         g.beginPath();g.moveTo(-5,1);g.lineTo(0,mode==='discount'?6:-4);g.lineTo(5,1);line(hot,2,.96)
       }else if(mode==='mirror'){
         oval(0,0,6,11,turn,PI*1.72);line(hot,1.4,.91)
       }else gleam(0,0,7+2*sin(t*7+j));
       gleam(10,-9,4);g.restore()
     }
     sparkles(8,41,23)
   }else if(mode==='power'){
     // The two orbiting facets close around the skill that will change.
     const r=39-11*arrive+7*release;
     haze(0,0,58,58,ink,.32+.53*pulse);
     for(const sign of [-1,1]){
       const a=turn+sign*PI*.5+u*.8;
       oval(0,0,r,r,a-2.48,2.43);line(mid,3.1,.58);line(hot,1.04,.92);
       diamond(r*cos(a),r*sin(a),6+3*pulse,mid,.91)
     }
     sparkles(6,r+5,r+5)
   }else if(mode==='eclipse'){
     const sweep=arrive*.74+release*.26;
     haze(0,0,59,54,'#ff8626',focus);
     oval(0,0,19,19);fill('#ffad2a',1);line('#fff6c2',2.4,1);
     g.save();g.clip();
     oval(-35+48*sweep,0,18,18);fill('#382552',.99);g.restore();
     for(let j=0;j<11;j++){
       const a=turn+j*TAU/11;
       oval(0,0,22+j%3,22+j%3,a,.26);line(j%2?'#f59a2c':hot,1.2,.75)
     }
     gleam(21*cos(t*3),21*sin(t*3),8);sparkles(10,34,30)
   }else if(mode==='portal'||mode==='revive'){
     const w=14+25*arrive-17*release;
     haze(0,14,w*1.56,27,ink,focus);
     for(let i=0;i<3;i++){
       oval(0,14,w-i*3,12-i*2,turn*(i+1),4.9);line(i===0?mid:hot,2-i*.48,.97)
     }
     for(let j=0;j<7;j++){
       const a=turn+j*2.4,x=cos(a)*w,y=14+sin(a)*10;
       const r=10+20*(.5+.5*sin(a*5));
       if(tone==='leaf')leaf(x,y,10+6*u,a-1);
       else {curve(x,y,x-5,y-9,x+6,y-15,x,y-r);line(mid,1.16,.82);gleam(x,y-r,4)}
     }
     sparkles(7,38,20)
   }else{
     // Open silhouettes keep portraits, health, and attack values readable.
     const ice=mode==='freeze',cut=mode==='break'||mode==='mute'||mode==='weaken';
     const ry=42+5*pulse-6*release,rx=ry*.81;
     haze(0,0,63,70,ink,.19+.14*pulse);
     for(const h of [-1,1]){
       const z=h===1?-.73:PI-.73;
       oval(0,0,rx,ry,z,1.46);line(ink,5,.5);line(mid,1.6,.9);
       const y=h*(27-u*46);
       gleam(h*rx*.94,y,5+4*pulse);
       if(mode==='armor'||mode==='ward'||mode==='vow'){
         g.beginPath();g.moveTo(0,-ry+4);g.lineTo(h*rx,-ry*.65);
         g.quadraticCurveTo(h*rx,ry*.68,0,ry);line(deep,4,.89);line(hot,1.64,.97);
         diamond(h*rx,-ry*.65,5,mid,1)
       }else if(cut||mode==='equip'){
         const v=cut?1-u:u;
         curve(h*(rx+8),-ry*.7,h*24,-10,h*5,14,h*(v*24-8),ry*.67);
         line(deep,4,.7);line(hot,1.6,.92)
       }else if(mode==='heal'){
         for(let j=0;j<3;j++){
           const v=(t*1.31+j/3+.18*h)%1,x=h*(23+9*sin(v*PI)),y=33-68*v;
           const r=5*sin(v*PI);
           haze(x,y,19,19,mid,.7);g.beginPath();g.moveTo(x-r,y);g.lineTo(x+r,y);g.moveTo(x,y-r);g.lineTo(x,y+r);line(hot,2.45,.94)
         }
       }else if(mode==='buff'){
         for(let j=0;j<3;j++){
           const x=h*(14+8*j),y=34-j*8-11*arrive;
           if(tone==='leaf')leaf(x,y,12+3*pulse,-PI/2+h*.6);
           else {g.beginPath();g.moveTo(x-4,y+4);g.lineTo(x,y-2);g.lineTo(x+4,y+4);line(hot,1.86,1)}
         }
       }else if(ice){
         for(let j=-2;j<=2;j++)diamond(h*(rx-abs(j)*4),j*14,6+3*u,mid,.94)
       }else{
         oval(0,0,rx+3,ry-2,turn+z,1.92,mode==='swap'?.46:0);line(hot,1.42,.92);
         diamond(h*(rx+1)*cos(turn),h*(ry-2)*sin(turn),5,mid,.98,false)
       }
     }
     sparkles(12,43,39)
   }
   g.restore()
 }
 // A choice is a later action. Do not show its result while the player
 // is still deciding. Only public effect options may enter this path.
 function choice(k,id){
   const code=({2145:'VAC_907t1',2146:'VAC_907t2',2147:'VAC_907t3'})[id]||C(id)?.code;
   const design=StageFields.get(code);
   if(!design?.local||k.hidden||k.preview)return false;
   const n=k.n,hero=k.at(n);
   if(!hero)return false;
   const point=(sel,alt)=>{
     const el=$(sel);
     return el?.getClientRects().length?locate(el):alt
   };
   const center={x:k.width*.5,y:k.height*.5};
   const gates=k.events.filter(e=>e.type==='summon').map(e=>k.at(e.target)).filter(Boolean);
   const pile=point('.h'+n+' .pile',hero),hand=point(n?'.backs':'.bottomhand .handcard:last-child .handStock',hero);
   const hits=k.events.filter(e=>['buff','armor','heal','shield','freeze','silence'].includes(e.type)&&k.at(e.target));
   const targets=plan({...k,c:E.byCode(code)},design,{events:k.events,hits,gates,hero,hand,pile,slot:hero,center,point,scale:k.height/393});
   k.choiceEffect=code;
   for(const {pt,local,cards} of targets){
     const p={d:743,hit:212,s:design.seed};
     CardStage.start(k,code,pt,p,{scale:targets.length>2?.79:1,batch:{local,cards}})
   }
   return true
 }
 return {paint,plan,lift,choice}
})();
