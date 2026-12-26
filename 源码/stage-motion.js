// The personal build supplies event timings, never device paths or executable scripts.
// Effects use the compositor's clock. Only contact, not the last spark, gates play.
const CardStage=(()=>{
 'use strict';
 const library=/*STAGE_DATA*/{};
 const {cards={},scenes=[]}=library;
 const sat=t=>Math.max(0,Math.min(1,t));
 const smooth=t=>{t=sat(t);return t*t*(3-2*t)};
 const generic=[
   {d:1350,hit:333,s:11,kind:'dust',tone:'sun'},
   {d:1650,hit:665,s:259,kind:'dust',tone:'sun'}
 ];
 function codeOf(id){
   if(typeof id==='string')return id;
   if(id==null)return;
   const c=typeof id==='object'?id:C(id);
   return c?.code||(c?.originalId!=null?C(c.originalId)?.code:undefined);
 }
 function get(k,id,channel='main'){
   const code=codeOf(id);
   if(!code||k.preview)return;
   const mode=k.s?.constructed||'竞技场';
   // A token from another pool can share the exact same ID. Never guess by name.
   const spec=StageFields.get(code);
   if(spec?.motif==='hellfire')return channel==='main'?spec.extra:undefined;
   const track=part=>scenes[cards[mode]?.[code]?.[part]??cards.竞技场?.[code]?.[part]??
     cards.标准?.[code]?.[part]??cards.狂野?.[code]?.[part]];
   const scene=track(channel);
   if(scene)return scene;
   if(channel==='main')return spec?.extra;
   // A featured minion may have only a play track. Use the same artwork
   // on a scaled arrival without firing its actual battlecry on summons.
   if(channel==='enter'&&(spec?.legend||spec?.featured))return track('main')??spec.extra;
 }
 function contact(p,unit=false){
   if(unit&&p.actor&&(!p.hit||p.hit<=p.actor))return Math.min(p.d,p.actor+665);
   return p.hit||Math.min(p.d*.45,unit?665:p.kind==='ray'?427:319);
 }
 const kernels=new Map();
 function kernel(color){
   if(kernels.has(color))return kernels.get(color);
   const c=document.createElement('canvas');c.width=c.height=64;
   const g=c.getContext('2d'),f=g.createRadialGradient(32,32,0,32,32,31);
   for(const [s,a] of [[0,'ff'],[.19,'bb'],[.5,'43'],[.81,'09'],[1,'00']])f.addColorStop(s,color+a);
   g.fillStyle=f;g.fillRect(0,0,64,64);kernels.set(color,c);return c
 }
 // Local space is anchored on the real card. Board space has a fixed camera
 // in the middle of the viewport. Neither placement nor DPI can crop the latter.
 function paint(g,p,code,ms,hit,unit,side,detail=1,power=1,secondary=false,spread=1,batch,view){
   if(ms<=0||ms>=p.d)return;
   const kind=StagePanorama.role(code,p,unit,secondary,batch);
   if(kind==='local')return StageSupport.paint(g,p,code,ms,hit,side,detail,power,secondary,batch);
   if(kind==='basic')return StageFields.draw(g,p,code,ms,hit,unit,side,detail,power,secondary,spread,batch);
   const frame=view||{x:0,y:0,ratio:1,scale:1,dose:1};
   const {x,y,ratio,scale,dose}=frame;
   const field=kind==='field',special=kind==='special',impact=kind==='impact',age=ms-hit;
   const energy=(.44+.56*power)*dose;
   g.save();g.scale(ratio/scale,1/scale);g.translate(-x,-y);
   StagePanorama.paint(g,p,code,ms,hit,side,detail,energy,kind,frame);
   g.restore();
   // Primary silhouettes emerge across the table before resolving at the
   // token. Single shots leave the destination dark until the hit.
   const focus=unit&&!secondary&&!special;
   const size=focus?1.22+.22*(1-smooth((age+149)/395)):impact?1.29:secondary?1.35:field?1:1.1;
   const strength=impact?smooth((age+21)/77)*.65:field?.48:special?.44:focus?.93:.8;
   g.save();
   const drift=focus?(1-smooth((age+Math.min(hit*.47,512))/Math.min(hit*.66,712)))*.71:0;
   if(drift)g.translate(-x*ratio*drift/scale,-(y-(side?-41:41))*drift/scale);
   g.scale(size,size);
   StageFields.draw(g,p,code,ms,hit,unit,side,detail,power*strength,secondary,spread,batch);
   g.restore();
   if(special){
     g.save();g.scale(ratio/scale,1/scale);g.translate(-x,-y);
     g.globalAlpha=energy;
     if(['CORE_EX1_559','EX1_559','LOE_077'].includes(code)){
       StageSpecial(g,code,ms,p.d,hit,side,detail,{x,y})
     }else{
       const travel=smooth((age+minSpan(hit))/(minSpan(hit)+168));
       const offset=side?-42:42;
       g.translate(x*travel,offset+(y-offset)*travel);
       const size=1.1+.11*(1-travel);
       g.scale(size,size);
       StageSpecial(g,code,ms,p.d,hit,side,detail)
     }
     g.restore()
   }
 }
 function minSpan(hit){return Math.min(546,hit*.46)}
 function start(k,id,point,p,{unit=false,side=k.n,delay=0,scale=1,power=1,hit=contact(p,unit),secondary=false,batch}={}){
   if(!point||!p||k.preview||k.hidden||!Number.isFinite(point.x+point.y))return;
   const code=codeOf(id);
   const style=StageFields.get(code);
   const custom=unit&&style?.motif==='special';
   const kind=StagePanorama.role(code,p,unit,secondary,batch);
   const local=kind==='local',full=!local&&kind!=='basic';
   const priority=!full?0:secondary?4:kind==='special'?6:kind==='field'||style?.legend?5:unit||kind==='impact'?4:3;
   const w=k.width||shell.clientWidth,h=k.height||shell.clientHeight;
   const ratio=w*393/(852*h);
   const view={x:point.x*852/w-426,y:point.y*393/h-196.5,ratio,scale,dose:1};
   const expansion=kind==='field'?Math.max(.81,Math.min(1.24,ratio)):1;
   const exposure=!local&&StageFields.veil(code,p,side,unit,secondary,hit);
   const accent=!local&&!custom&&!secondary&&style?.motif!=='hellfire'&&p.kind!=='dust'&&p===get(k,id)&&ExpMotion.accent(code,unit);
   // Long source tails beyond the last visible glint need no surface.
   const duration=local?Math.min(p.d,hit+718):p.d;
   ExpMotion.layer(k,p,duration,delay,(g,h,t,detail,dose=1)=>{
     view.dose=dose;
     const z=h/393*scale;
     g.save();g.translate(point.x,point.y);g.scale(z,z);
     if(accent){
       const time=(t*p.d-hit+Math.min(hit,520))/(Math.min(hit,520)+Math.min(800,p.d-hit));
       if(time>0&&time<1&&(kind!=='impact'||t*p.d>=hit))accent(g,time,.31*power,side)
     }
     paint(g,p,code,t*duration,hit,unit,side,detail,power,secondary,expansion,batch,view);
     // Keep the portrait and both stat gems legible during the landing.
     // This affects only the transparent light plane, never card artwork.
     if(unit){
       const t0=t*p.d-hit,cut=smooth((t0+120)/120)*(1-smooth((t0-300)/1200));
       if(cut>0){
         g.globalCompositeOperation='destination-out';g.globalAlpha=cut*.95;
         const r=1/scale;
         g.scale(r,r);
         const soft=kernel('#ffffff');
         g.drawImage(soft,-65,-77,130,154);
         for(const x of [-20,20])g.drawImage(soft,x-30,27-29,60,58)
       }
     }
     g.restore();
   },full?null:point,point,Math.ceil((local?107:165)*scale),exposure,priority);
   return true
 }
 function arrive(k,id,point,played,side,delay){
   if(k.preview||k.hidden)return;
   const c=C(id);
   const p=(played?get(k,id):get(k,id,'spawn')||get(k,id,'enter'))||
     (c?.type==='unit'?generic[+!!played]:null);
   if(!p)return;
   const hit=contact(p,true);
   // Reveal the actual token on its own track. A late appearance cue
   // can hide the portrait, never the contact shadow or the play surface.
   const span=p.land?.[1]>0?p.land[1]:Math.min(played?365:235,hit*.62);
   const begin=p.actor>0&&p.actor<hit?p.actor:Math.max(0,hit-span),rebound=Math.min(223,Math.max(109,span*.63));
   const count=k.events?.filter(e=>e.type==='summon').length||1;
   const scale=played?1:count>=3?.65:.87;
   // Summoned tokens of a utility spell share its small landing portal.
   // A played minion or a legendary still owns its full entrance.
   const local=!played&&(k.choiceEffect||k.c?.type==='spell'&&StageFields.get(k.c.code)?.local)&&!StageFields.get(codeOf(id))?.legend;
   const scene=local&&p.kind!=='dust'?{...p,kind:'dust',spread:null,bursts:null}:p;
   start(k,id,point,scene,{hit,unit:true,delay,side,scale,power:played?1:count>=3?.65:.87});
   return {ms:hit+rebound,stage:{begin,hit,visible:p.visible},big:played&&p.kind!=='dust'&&hit>=900}
 }
 // An existing entrance theme can answer a public board effect without
 // replaying its entire entrance, delaying a turn or leaking a hidden card.
 function react(k,id,point,opts={}){
   if(!point||!id||k.hidden||k.preview)return;
   const recorded=get(k,id,'trigger');
   const main=get(k,id);
   if(!recorded&&!main)return;
   if(main&&['EX1_559','CORE_EX1_559','LOE_077'].includes(codeOf(id))){
     return start(k,id,point,{...main,d:1080,hit:522},{...opts,unit:true,power:.84,secondary:true})
   }
   const p=recorded&&recorded!==main?recorded:{
     tone:main.tone,s:main.s,kind:'spark',d:820,hit:241
   };
   return start(k,id,point,p,{side:k.n,power:.82,...opts,secondary:true})
 }
 function event(k,id,channel,point,opts={}){
   const p=get(k,id,channel);
   return !!p&&start(k,id,point,p,{...opts,secondary:channel!=='main'})
 }
 return {arrive,contact,get,event,start,paint,react};
})();
