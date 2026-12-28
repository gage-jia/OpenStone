// Storyboards are exclusive. An authored take never inherits a generated
// entrance, additive lighting or a second set of particles.
const StageScore=(()=>{
 'use strict';
 const film=/*ARTIST_CUES*/{};
 const {min,max}=Math,{sat,smooth,hash}=StageBrush;
 const strip=code=>code.replace(/^(CORE|VAN|LEG)_/,'');
 const roots=new Map(Object.keys(film).map(code=>[strip(code),code]));
 function cue(code,part='main'){
   if(!code)return;
   const source=film[code]||film[roots.get(strip(code))];
   return source?.[part]||(part==='enter'?source?.main:null);
 }
 const legend=new Map;
 function cast(){
   const occupied=new Set;
   const all=E.library.filter(c=>c.type==='unit'&&c.rarity===3).sort((a,b)=>a.dbfId-b.dbfId||a.code.localeCompare(b.code));
   for(const c of all){
     const art=cue(c.code);
     legend.set(c.code,art?{key:'film/'+art.clip,art}:StageTheatre.actor(c,hash(c.dbfId||c.id),occupied))
   }
 }
 function describe(code){
   if(!legend.size)cast();
   return legend.get(code)
 }
 function profile(code,channel,base){
   const art=cue(code,channel),c=E.byCode(code),unit=c?.type==='unit';
   const play=!art&&unit&&c.rarity===3&&(channel==='main'||channel==='enter')?describe(code):null;
   if(!play&&!art)return base;
   const style=StageFields.get(code),seed=play?.seed??hash(c?.dbfId||art.clip);
   const score={code,play,art,channel,tier:c?.rarity,local:style?.local,area:style?.area,seed};
   const d=art?.span||1650+seed%351;
   const hit=unit?(art?min(Math.round(.48*d),970):Math.round(.45*d)):min(d-1,base?.hit||Math.round(.34*d));
   return {...base,s:seed,tone:base?.tone||style?.tone||'bronze',kind:base?.kind||'spark',
     score,d,hit,...(unit?{actor:0,land:null,visible:0}:{})}
 }
 const seen=new Map;
 const directors=[StageTakeA,StageTakeB,StageTakeC];
 const director=index=>directors.find(a=>a.keys.includes(index));
 function castImages(code){
   const c=E.byCode(code);
   if(!c||c.secret)return [];
   return [c,...(c.links||[]).slice(0,4).map(k=>E.byCode(k))].map(link=>{
     if(!link||link.secret||!link.code)return null;
     const img=new Image;img.decoding='async';img.src=localPrint(link,'A');return img
   })
 }
 function paint(g,p,ms,hit,unit,side,detail,power,batch,view){
   const {score}=p,{art,play,tier}=score;
   const {x=0,y=0,scale=1,ratio=1,dose=1}=view||{};
   const local=batch?.local||score.local;
   const wide=batch?.wide??(unit?tier===3:!local&&(batch?.area??score.area));
   const directSize=[37,163,199].includes(art?.clip)?.68:.45;
   const radius=batch?.radius??(unit?[.17,.34,.63,1][tier]||.32:wide?1:local?.185:directSize);
   const energy=sat(dose*power);
   if(energy<.013||ms<=0||ms>=p.d)return;
   g.save();g.globalCompositeOperation='source-over';g.globalAlpha*=energy;
   if(wide){
     g.scale(ratio/scale,1/scale);g.translate(-x,-y);
   }
   const scene=unit&&tier===3&&['main','enter'].includes(score.channel);
   const omen=scene&&StageOmen.forCard(score.code,art?.clip);
   const direction=side?-1:1;
   const u=art?ms/p.d:ms<hit?.45*ms/hit:.45+.55*(ms-hit)/(p.d-hit);
   const frame=wide?{x:x/radius,y:y/radius}:{x:0,y:0};
   function draw(ctx){
     if(omen?.scripted){
       ctx.save();
       const z=wide?radius*min(1,ratio):radius;
       ctx.scale(wide?z/ratio:z,z);
       omen.draw(ctx,u,direction,detail,score.seed);
       ctx.restore();return
     }
     if(art){
       // Uniform scaling keeps the silhouette of the artist's take intact.
       if(wide)ctx.scale(1/ratio,1);
       const z=radius*(wide?min(1,ratio):1);
       ctx.scale(z,z);
       director(art.clip).paint(art.clip,ctx,u,direction,StageFields.palettes[p.tone]||StageFields.palettes.bronze,
         score.seed,detail,batch?.assets||[])
     }else{
       ctx.scale(radius,radius);
       StageTheatre.paint(ctx,play,u,direction,StageFields.palettes[p.tone]||StageFields.palettes.bronze,
         detail,frame,batch?.companions)
     }
   }
   if(scene&&wide&&energy>.23){
     StagePatina.scene(g,score,u,detail,{x,y},draw,omen)
   }else{
     draw(g)
   }
   g.restore()
 }
 function stage(k,code,point,p,opts){
   const {unit,side,delay,scale,power,hit,secondary,batch,opening,quiet,tier}=opts;
   const reduced=quiet||secondary&&!opening||batch?.local||!unit&&p.score.local&&!batch?.direct;
   const wide=!reduced&&(unit?tier===3&&scale>.72:!!(batch?.area??p.score.area));
   const z=reduced?(quiet?.16:.23):unit?[.17,.34,.63,1][tier]||.31:wide?1:[37,163,199].includes(p.score.art?.clip)?.68:.45;
   const radius=wide?z*Math.min(scale,1):z;
   const plan={...batch,wide,radius};
   if(!data.opt.motion||document.hidden)return;
   if(p.score.art){
     const variants=p.score.art.variants;
     if(variants?.length){
       // Repeated actions in a real match can use the other supplied take.
       // Never use gameplay RNG or write into the save.
       const k0=p.score.art.clip;
       const n=seen.get(k0)||0;
       seen.set(k0,(n+1)%(variants.length+1));
       if(n)p={...p,score:{...p.score,art:variants[n-1]}}
     }
     plan.assets=castImages(code)
   }
   else if(wide&&p.score.play)plan.companions=StageTheatre.witnesses(p.score.play);
   const w=k.width||shell.clientWidth,h=k.height||shell.clientHeight;
   const view={x:point.x*852/w-426,y:point.y*393/h-196.5,ratio:w*393/(852*h),scale,dose:1};
   const beat=reduced?min(hit,quiet?149:216):hit;
   const d=quiet?min(718,p.score.art?.span||beat+479):p.score.art?.span||(reduced?beat+479:max(beat+245,p.d));
   const timed={...p,d};
   ExpMotion.layer(k,timed,d,delay,(g,h,t,detail,dose=1)=>{
     view.dose=dose;
     const actual=h/393;
     g.save();g.translate(point.x,point.y);g.scale(actual*scale,actual*scale);
     paint(g,timed,d*t,beat,unit,side,detail,power,plan,view);
     g.restore()
   },wide?null:point,point,Math.ceil(523*scale*z+22),null,wide?5:0);
   return true
 }
 return {profile,describe,cue,paint,stage,director,castImages}
})();
