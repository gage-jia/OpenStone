// Local recordings M124–J052 and the supplementary takes. No footage or HUD is sampled at runtime.
const StageTakeC=(()=>{
 const keys=Array.from({length:104},(_,i)=>i+180).filter(i=>i!==194);
 const {PI,sin,cos,min,max,abs,exp,hypot,atan2,floor,sqrt}=Math,T=PI*2,S=[-1,1];
 const W='#fffef0',Y='#fff8b7',A='#ffcd61',F='#ff8224',R='#d53515',B='#86e6ff',C='#41b9f1',L='#bbff4b',V='#ee90ff',M='#ac28f2',K='#251124',N='#38203b';
 const mix=(a,b,t)=>a+(b-a)*t, cap=x=>min(1,max(0,x)), ease=x=>cap(x)**2*(3-2*cap(x)), frac=x=>x-floor(x);
 function paint(index,g,u,s,P,seed=37,detail=1,assets=[]){
  const id=+index;if(!(u>0&&u<1)||!keys.includes(id))return;
  const q=(a,b,t=u)=>cap((t-a)/(b-a)),z=(a,b,t=u)=>ease((t-a)/(b-a)),bell=(t,a,b)=>sin(PI*q(a,b,t));
  const pulse=(t,c,w)=>exp(-((t-c)**2)/(w*w));
  const r=i=>frac(sin(1.71*i+((seed|0)%193)*.763+1.019)*83071.321);
  const each=(n,fn)=>{for(let i=0;i<n;i++)fn(i,T*i/n)};
  const quality=detail<.7?.6:1;
  function at(x,y,a,fn,w=1,h=w){if(abs(w)<.00001||abs(h)<.00001)return;g.save();g.translate(x,y);if(a)g.rotate(a);if(w!==1||h!==1)g.scale(w,h);fn();g.restore()}
  function fade(alpha,fn){if(alpha>.002){g.save();g.globalAlpha*=min(1,alpha);fn();g.restore()}}
  function grad(v,cols){cols.forEach((c,i)=>v.addColorStop(i/(cols.length-1),c));return v}
  function lin(x,y,X,Y,...cols){return grad(g.createLinearGradient(x,y,X,Y),cols)}
  const vert=(y,h,...cols)=>lin(0,y,0,h,...cols);
  function sphere(x,y,r,...cols){return grad(g.createRadialGradient(x,y,0,x,y,r),cols)}
  function ink(c,b,v){if(c){g.fillStyle=c;g.fill()}if(b){g.strokeStyle=b;g.lineWidth=v;g.stroke()}}
  function p(c,b,v,...d){g.beginPath();g.moveTo(d[0],d[1]);for(let i=2;i<d.length;){let k=d[i++];if(Array.isArray(k)){if(k.length===4)g.quadraticCurveTo(...k);else g.bezierCurveTo(...k)}else g.lineTo(k,d[i++])}if(c)g.closePath();ink(c,b,v)}
  const line=(c,v,...d)=>p(null,c,v,...d),shape=(c,...d)=>p(c,null,0,...d);
  function o(x,y,a,b,c,k,w=1){if(a<=0||b<=0)return;g.beginPath();g.ellipse(x,y,a,b,0,0,T);ink(c,k,w)}
  function box(x,y,w,h,c,b,v=2,d=4){d=min(d,h*.5,w*.5);g.beginPath();g.moveTo(x+d,y);g.arcTo(x+w,y,x+w,y+h,d);g.arcTo(x+w,y+h,x,y+h,d);g.arcTo(x,y+h,x,y,d);g.arcTo(x,y,x+w,y,d);g.closePath();ink(c,b,v)}
  function haze(x,y,a,b,c,alpha=.85){
   if(!c||alpha<.002||a<.01||b<.01)return;
   at(x,y,0,()=>{g.globalAlpha*=min(1,alpha);o(0,0,1,1,sphere(0,0,1,c,c+'bc',c+'45',c+'00'))},a,b)
  }
  // Uneven rolls of sand, frost, sparks or smoke. All particle trajectories are deterministic.
  function mist(x,y,w,h,c,d,t,amount=1,offset=0){
   fade(amount,()=>{
    haze(x,y,w*1.1,h*1.1,c,.55);
    each(Math.round(17*quality),(i,a)=>{
     let k=i+offset,b=a+.43*sin(7*t+k),j=.21+.72*r(k+12),v=.23+.26*r(k+47),X=x+cos(b)*w*j,Y=y+sin(b)*h*j;
     haze(X,Y,w*v,h*v*(1+r(k+9)*.5),i%3?c:d,.42+.35*r(k+22))
    })
   })
  }
  function flecks(x,y,w,h,t,c,n=40,size=2,offset=0,fall=0){
   if(t<=0||t>=1)return;
   each(Math.round(n*quality),(i,a)=>{
    const k=i+offset,f=cap(t*1.45-.45*r(k+87)),z=(1-(1-f)**2)*(.24+.76*r(k+16)),v=size*(.26+r(k+9))*bell(f,0,1);
    if(v>.05){let X=x+w*cos(a)*z,Y=y+h*sin(a)*z+fall*f*f;
     g.fillStyle=Array.isArray(c)?c[i%c.length]:c;g.fillRect(X-v*.5,Y-v*.5,v*1.2,v)}
   })
  }
  function wind(x,y,w,h,t,c,a,b,v,n=24){
   if(v<=0)return;
   let L=[],R=[];
   for(let i=0;i<=n;i++){
    let z=i/n,d=t+mix(a,b,z),q=v*sin(z*PI)**.75,j=cos(d),k=sin(d);
    L.push(x+j*w+q*j,y+k*h+q*k);R.unshift(x+j*w-q*j,y+k*h-q*k)
   }shape(c,...L,...R)
  }
  function sparkle(x,y,w,c,h=w){
   shape(c,x-w,y,[x,y-1,x,y-h],[x+1,y,x+w,y],[x,y+1,x,y+h],[x-1,y,x-w,y])
  }
  function embers(x,y,w,h,t,c,n=36,z=3,offset=0){
   each(Math.round(n*quality),i=>{
    let k=i+offset,d=frac(r(k)+t*(.6+r(k+17))),v=z*(.2+r(k+8))*sin(d*PI),X=x+(2*r(k+67)-1)*w+sin(7*d+i)*6,Y=y-h*d;
    if(i%6===0)sparkle(X,Y,v*2,c);else o(X,Y,v*.55,v,c)
   })
  }
  function arcBolt(x,y,X,Y,t,c,w=4,bend=16,salt=0){
   const len=hypot(X-x,Y-y);if(len<2)return;
   const dx=(Y-y)/len,dy=(x-X)/len,n=Math.ceil(len/13),points=[x,y];
   for(let i=1;i<n;i++){let f=i/n,d=sin(f*PI)*bend*(.56*sin(13*f+t)+r(salt+i+Math.round(t*32)*53)-.5);
    points.push(mix(x,X,f)+dx*d,mix(y,Y,f)+dy*d)}
   points.push(X,Y);
   line(c+'31',w*4,...points);line(c+'92',w*2,...points);line(c,w,...points);line(W,w*.45,...points)
  }
  function imageAt(i,w,h){
   const a=assets&&assets[i];if(!a||!a.naturalWidth||!a.naturalHeight)return false;
   let sw=a.naturalWidth,sh=a.naturalHeight;
   if(Math.abs(sw/sh-1)<.03)sw*=.72;
   const rw=min(sw,sh*w/h),rh=min(sh,sw*h/w);
   g.drawImage(a,(a.naturalWidth-rw)/2,(a.naturalHeight-rh)*.25,rw,rh,-w/2,-h/2,w,h);return true
  }
  function cameo(x,y,r,i=0,color=A,a=0,lit=false){
   if(r<1)return;
   at(x,y,a,()=>{
    if(lit)haze(0,0,1.75*r,2.12*r,color,.68);
    const w=r,h=r*1.29;
    o(0,0,w+3,h+3,vert(-h,h,W,color,'#643122',color),K,1.4);
    o(0,0,w,h,sphere(0,-h*.3,h,W,color,N),K,2);
    g.save();g.clip();imageAt(i,w*2,h*2);g.restore();
    o(0,0,w-1,h-1,null,color+'b4',1.5);
    if(lit)wind(0,0,w+4,h+4,T*u,W,.1,3.4,1.7)
   })
  }
  function runeBack(x,y,a,size,color='#3988aa'){
   at(x,y,a,()=>{
    box(-34,-51,68,102,vert(-52,51,'#ffdf9d','#95542d','#4f2117'),K,1.8,5);
    box(-30,-47,60,94,vert(-45,45,'#854222','#bc6528','#6e3218'),A,1.4);
    S.forEach(d=>at(0,0,d>0?0:PI,()=>{
     shape('#294e6b',-26,-42,26,-42,27,-22,0,-9,-27,-22);line(A,2,-27,-31,-18,-37,0,-20,18,-37,27,-31);
     line('#f1bc73',2,-30,-4,-16,-23,0,-30,16,-23,30,-4);o(0,-40,4,4,color,K)
    }));
    o(0,0,22,26,vert(-25,27,A,'#623215',A),K,2);o(0,0,16,20,vert(-18,19,B,color,'#153352'),K,1.5);
    line('#b1eff9',2,-4,14,[-24,-12,9,-21,10,-6],[12,10,-6,10,-6,-1],2,-5)
   },size)
  }
  function card(x,y,a,size,i=0,gold=false,outline=false){
   if(size<=0)return;
   if(!assets?.[i]?.naturalWidth){
    // Choices in the supplied clip do not all have linked cards. Keep the visible motifs.
    if(![180,209,246,272,277,278,279,280,281].includes(id)){runeBack(x,y,a,size,gold?A:C);return}
    at(x,y,a,()=>{
     const gift=id>=277,kind=(i+id)%3,accent=gift?['#ba6fd9','#74befe','#dcb967','#8baadb','#e89554'][id-277]:[A,L,B][kind];
     if(outline)haze(0,0,53,78,accent,.85);
     box(-36,-51,72,104,vert(-53,53,'#7e5960','#ede0a5','#614139'),outline?L:K,2.2);
     box(-32,-47,64,97,vert(-46,49,'#2e2942','#71537f','#392232'),K,1.1);
     g.save();o(0,-11,28,34,sphere(0,-17,39,accent,'#3f5261','#241132'),W,1.2);g.clip();
     if(gift){
      imageAt(0,74,103);haze(0,-8,32,32,accent,.42);
      const mark=id-277;
      if(mark===0){S.forEach(d=>o(d*9,-9,8,11,'#602988',W,1.5))}
      else if(mark===1){each(3,j=>line(W,2,-20,-14+j*6,4,-14+j*6,20,-25+j*6))}
      else if(mark===2){each(3,j=>line(Y,2,-18+9*j,-22,[2+7*j,-9,-15+7*j,5]))}
      else if(mark===3){p('#44649a',Y,2,-13,-22,0,-28,13,-22,12,-6,0,5,-12,-6)}
      else {S.forEach(d=>o(8*d,-12,6,12,null,Y,2.5))}
     }else if(id===180){
      at(0,-9,(i-2)*.23,()=>{
       const plumage=['#bf4930','#27799b','#59a146'][kind];o(0,7,14,21,plumage,K,1.4);
       o(3,-11,12,13,plumage,K);o(9,-12,4,5,W);o(9,-13,2,3,K);
       shape(A,12,-13,24,-7,12,-4);p(accent,K,1,-5,-1,[-19,-9,-27,-24,-26,-11],[-24,9,-12,18,0,18]);
       line(W,1,-20,-5,[-19,4,-9,8]);line(K,1.3,-3,28,9,29)
      })
     }else if(id===246){
      each(3,j=>at((j-1)*12,-5,(j-1)*.33,()=>{
       shape(vert(-23,18,Y,accent,'#50447b'),0,-21-r(j)*12,8,-13,7,17,-7,17,-8,-13);line(W,1.2,0,-22,0,13)
      }))
     }else if(id===209){
      o(0,-7,16,20,'#36203c',accent);S.forEach(d=>{o(d*8,-11,4,3,accent);shape('#422138',d*8,-17,23*d,-32,15*d,-9)});
      each(4,j=>shape(Y,-9+5*j,0,-6+5*j,6,-4+5*j,0))
     }else{
      box(-17,-29,34,37,vert(-28,4,accent,'#452059'),Y,1.8,3);
      if(kind===0)shape(Y,3,-26,-9,-9,-2,-9,-3,5,11,-13,3,-13);
      if(kind===1)wind(0,-9,11,11,0,Y,0,5.9,3);
      if(kind===2)sparkle(0,-9,13,Y,17)
     }
     g.restore();
     box(-28,18,56,26,vert(19,44,'#f2cf97','#ac7f5d'),K,1.3);
     each(3,j=>line('#754937',1,-19,25+j*5,19-j*3,25+j*5));
     o(-29,-38,8,9,'#3689c8','#ffd4aa',1.4);o(-31,-41,3,2,W)
    },size);return
   }
   at(x,y,a,()=>{
    const rim=gold?'#f5b82d':'#b6aeae';
    if(outline||gold)haze(0,0,66,86,gold?'#ffce24':'#94ff3d',.65);
    box(-36,-51,72,103,vert(-51,52,W,rim,K,rim),outline?'#89fc2c':K,outline?3:1.5,5);
    box(-32,-46,64,94,vert(-47,47,'#ac8d5d','#653a28','#362318'),K,1);
    g.save();box(-30,-43,60,74,N,null,1,9);g.clip();at(0,-6,0,()=>imageAt(i,60,74));g.restore();
    box(-31,33,62,12,vert(33,45,'#fae1a9','#b88351'),DARK,1,2);
    line('#99744b',1.2,-21,38,21,38);line('#99744b',1,-13,41,13,41);
    o(-31,-43,8,9,sphere(-34,-46,14,W,C,'#253f8e'),rim,2);
    if(gold)wind(0,0,37,52,u*8,W,0,2.1,2.2)
   },size)
  }
  const DARK='#4c2c20';
  function liftCard(x,y,r,i,c,t){
   // The rectangular card folds into the oval only while the diegetic flash covers it.
   if(t<0)return;
   fade(1-z(.22,.44,t),()=>card(x,y,.07*(1-t),r/34,i,c===A));
   if(t>.31)fade(z(.31,.45,t),()=>cameo(x,y,r*(1-.12*z(.44,.8,t)),i,c,0,true));
   const f=bell(t,.1,.67);
   fade(f,()=>{haze(x,y,r*1.95,r*2.6,c);box(x-r,y-r*1.45,2*r,2.9*r,c+'64',c,2);haze(x,y,r*1.35,r*1.83,W,f);flecks(x,y,r*1.7,r*2.2,t,[c,Y,W])})
  }
  function deal(n,t,back=false,choose=0,gold=false,offset=1){
   const start=z(0,.2,t),end=z(.76,.98,t),spacing=min(152,548/n);
   each(n,j=>{
    let x=(j-(n-1)*.5)*spacing,selected=j===choose;
    let k=1.39*start*(1-end*(selected?.55:1));
    if(k<.01)return;
    const X=x*start*(1-end),Y=(1-start)*(back?-100:98)+end*(selected?110:-25),a=(1-start)*x*.002;
    if(back)runeBack(X,Y,a,k);else card(X,Y,a,k,j+offset,gold,true)
   })
  }
  g.save();
  g.globalCompositeOperation='source-over';g.lineJoin='round';g.lineCap='round';
  g.globalAlpha*=min(1,u*26,(1-u)*17);
  // Keep offstage particles clear of the hands in short portrait layouts.
  g.beginPath();g.rect(-386,-161,772,322);g.clip();
  // Source-space left/right stays legible; only the path follows the acting player.
  switch(id){
   case 181:case 184:case 185:{
    const choice=id===181?0:id===184?1:4,stop=id===181?.79:.81,sharp=z(id===181?.14:.27,id===181?.36:.47),angle=-choice*T/6-24*(1-q(0,stop))**2.08+.031*bell(u,stop,.88);
    const settle=z(stop-.04,stop+.06),size=1-z(.975,1);
    function symbol(i){
     const c=choice===i&&settle>.45?'#fffaff':'#f9e9ff',d='#753065';
     if(i===0){
      for(let j=2;j>=0;j--)at(4*(j-1),-j*3,(j-1)*.37,()=>box(-13,-17,26,34,c,d,1.3,1))
     }else if(i===1){
      // The horned, six-limbed figure on the curse wedge.
      S.forEach(j=>at(0,0,0,()=>{
       p(c,d,1,2,-10,10,-23,11,-14,17,-12,11,-10,11,-3,17,-6,20,-14,23,-6,19,1,11,3,18,9,22,15,17,14,10,10,7,20,14,23,2,23,0,9,0,-9)
      },j,1));o(0,-7,10,9,c);S.forEach(j=>o(5*j,-7,2.1,2.5,d));shape(d,-3,-3,3,-3,0,1)
     }else if(i===2){
      let pts=[];each(55,j=>{let a=j*.29,b=2+j*.355;pts.push(b*cos(a)*1.08,b*sin(a))});
      line(d,6,...pts);line(c,4,...pts);line(c,2,-20,-1,[-21,-25,4,-29,17,-12])
     }else if(i===3){
      p('#8b4d89',c,2.4,0,-22,20,-12,20,11,0,22,-19,12,-19,-12);
      line(c,2.3,-19,-12,0,-3,20,-12);line(c,2.3,0,-3,0,21);line(c,2,-9,-11,1,-11,4,-18,11,-13);
      line(c,3,-13,-4,[-6,-8,-4,1,-9,4],-9,7);o(-9,11,1.7,1.7,c)
     }else if(i===4){
      S.forEach(j=>at(0,0,0,()=>{
       p(c,d,1.5,-23,-13,[-9,-21,9,-21,23,-13],20,-2,14,-9,9,-1,4,-8,0,-2,-5,-8,-10,-1,-14,-9,-20,0)
      },1,j))
     }else{
      p(c,d,1,-12,5,[-37,-27,25,-32,15,3],10,6,15,19,6,13,7,19,0,15,-3,21,-9,13,-17,16);
      S.forEach(j=>at(7*j,-4,-j*.35,()=>o(0,0,5,6,d)));shape(d,0,0,-2,6,3,6)
     }
    }
    at(0,8,0,()=>{
     haze(0,0,154,154,'#bc16fa',.94);o(0,0,127,127,sphere(0,0,127,'#9b548c','#a0579d','#e5abe7','#b26fba','#d89cea','#9a4f86'),vert(-129,127,'#fde199','#834231','#eabc71','#793922'),6);
     each(17,(i,a)=>wind(0,0,44+i*4.7,44+i*4.7,angle*(i%2?1:.95)+a,i%2?'#ffdafa68':'#58215237',0,4.2,1.8));
     fade(sharp,()=>each(6,(i,a)=>at(0,0,angle+a,()=>{
      g.beginPath();g.moveTo(0,0);g.arc(0,0,124,-PI*2/3,-PI/3);g.closePath();
      ink(i%2?lin(0,-127,0,4,'#6d325d','#9b5493','#431c4b'):lin(0,-127,0,4,'#f1c2e8','#d990cc','#bb72a9'),'#993970',1);
      g.save();g.clip();each(20,(j,k)=>line('#ffdbfa31',.65,-82+j*9,-127,-42+j*5,-12));
      if(i===choice&&settle)haze(0,-89,65,67,'#ff00fc',settle*.8);
      at(0,-86,0,()=>symbol(i),1.04+.16*settle*+(i===choice));g.restore()
     })));
     each(8,(i,a)=>at(0,0,a+angle*.83,()=>{
      p(vert(-55,-28,'#fff3fa','#d78ac6','#7e367d'),'#68215b',1.5,-8,-27,[-16,-39,-10,-51,10,-55],[-2,-48,15,-38,7,-26],0,-18)
     }));
     o(0,0,33,33,sphere(-8,-15,40,'#c07ab4','#612656',K),'#bb769b',1.8);
     each(8,(i,a)=>at(0,0,a+.38,()=>p('#b8c95a','#753852',1,-6,-23,0,-32,6,-23)));
     at(0,0,angle*.7,()=>{o(0,0,20,20,sphere(-6,-7,27,'#ffffbf','#c2995d','#765532','#261521'),K,3);shape(K,-17,0,[0,-9,17,0],[0,9,-17,0]);o(-7,-3,3,2,W)});
     // Copper pin, flexing at the moving rim.
     at(1,-145,.13*sin(86*u)*(1-settle),()=>{
      p(lin(-12,0,12,0,'#914330','#c47852','#974632'),'#743a34',1.5,-12,-2,[1,-16,13,-6,12,4],[0,36,11,39,1,62],[-2,44,-20,26,-12,-2]);o(0,2,5,5,'#c49da2','#753f38',1.4);o(-2,0,1.7,1.7,W)
     });
     fade(settle,()=>{haze(0,-83,40,38,'#ff96ec',.42);embers(0,-61,26,58,u*1.7,W,19,1.8)})
    },size);break
   }
   case 182:{
    // A sandcastle elemental rises out of a whirlpool, with an aqueduct through the chest.
    const rise=z(.02,.33),retire=z(.44,.7),t=u*11;
    mist(0,25,138,65,'#247cc4','#52efff',u,.8*(1-retire));
    function spiral(front){
     fade(1-retire,()=>at(0,20,-.32,()=>{
      each(9,i=>{let d=t+2.6*i,rad=98+i*6;wind(0,0,rad,rad*.48,d,i%3?'#4fbdf599':'#a5ffffce',front?0:PI,front?2.5:4.7,2+.9*(i%4))})
     }))
    }
    spiral(false);
    at(0,17-rise*16+retire*38,0,()=>{
     const clay=(a,b)=>vert(a,b,'#fff7af','#ee9137','#c25422','#9f361c','#64232a');
     function tower(x,y,w,h){
      at(x,y,0,()=>{
       p(clay(-h,0),'#8c411b',1.5,-w*.71,0,-w*.51,-h,w*.51,-h,w*.71,0);
       o(0,-h,w*.64,w*.25,'#ffd17c','#b56a2f');
       each(5,i=>box(-w*.62+i*w*.27,-h-3,w*.16,7,'#ffc565','#b06132',.75,.6));
       o(0,-h*.6,w*.19,h*.24,'#75311b');line('#fff2ac',1.5,-w*.44,-h,-w*.48,-h*.36)
      })
     }
     S.forEach(d=>at(0,0,0,()=>{
      at(78,-14,.12+.18*sin(t),()=>{
       tower(0,-25,22,20);tower(-14,-17,14,11);
       each(8,i=>{let X=sin(i*2)*14,Y=-18+i*9,k=21-i*.8;o(X,Y,k,k*1.2,sphere(X-7,Y-9,k*1.55,'#fff49e','#ee8735','#a33914','#6c1717'),'#c06427',1.4)});
       p(clay(41,85),'#9e481c',1,0,36,[8,67,5,73,-9,84],[-19,69,-16,59,-16,47]);
       line('#ffdc75',2,-21,-12,[-27,8,-18,34,-14,44])
      });
      tower(47,-17,25,33);tower(56,-47,14,14)
     },d,1));
     p(clay(-39,68),'#9e491c',2,-69,-31,[-28,-15,29,-15,69,-31],47,10,30,29,18,67,-17,67,-34,26,-54,13);
     o(0,-31,41,20,'#4be1d6','#ffdf7f',5);tower(0,-36,37,32);
     p(clay(-102,-64),'#ad6329',1.2,-17,-65,0,-103,18,-65);line('#ffffbe',2,0,-103,0,-120);
     p('#fff1a0','#e2962d',1,1,-123,[20,-118,29,-138,66,-121],[38,-128,26,-110,1,-113]);
     o(0,3,22,24,clay(-23,26),'#f2b458',4);o(0,3,15,20,'#783826');
     shape(lin(-16,0,19,0,'#298e9d','#c8ffff','#55e6dd','#24698b'),-14,0,[0,-23,14,0],15,48,[7,87,3,92,32,103],-46,103,[-8,85,-15,39,-14,0]);
     each(7,i=>line(i%2?'#d7ffff':'#23babb',1.4,-12+i*4,2,[-12+i*4+3*sin(t+i),36,-11+i*4,75],-23+i*5+4*sin(t+i),99));
     flecks(0,16,114,77,q(.25,.75),[F,A,W],72,3)
    },(.25+.75*rise)*(1-retire));
    spiral(true);fade(retire,()=>cameo(0,17,43,0,A,0,true));
    mist(0,12,129,99,F,Y,u,bell(u,.49,.94));flecks(0,17,155,111,q(.47,1),[A,F,Y],102,3);
    break
   }
   case 183:{
    const t=z(.02,.45),ign=bell(u,.41,.92);
    fade(1-z(.35,.62),()=>at(-36,8,0,()=>{
     box(-46,-67,92,127,vert(-67,60,'#ffd674','#c5843e','#68412c'),K,2,13);
     g.save();box(-40,-61,80,115,K,null,1,9);g.clip();imageAt(1,80,115);g.restore();
     line(A,3,-37,25,[0,14,39,25])
    }));
    fade(1-z(.23,.51),()=>cameo(56,6,40,0,A));
    mist(58-94*t,4,82,55,F,Y,t,bell(u,.03,.51));
    each(3,i=>wind(0,0,108,60,6*t+i*.5,'#ffbf636f',0,1.3,4));
    fade(z(.48,.72),()=>cameo(-36,8,46,0,A,0,true));haze(-36,8,114,101,'#ffc349',ign);sparkle(-36,8,100*pulse(u,.51,.08),Y,63*pulse(u,.51,.08));
    wind(-36,8,118*ign,91*ign,2*t,'#ffd078bd',0,5.9,2.1);flecks(-36,7,158,123,q(.45,.95),[A,F,Y],91,3);break
   }
   case 188:{
    const cloud=bell(u,.01,.92),slash=q(.17,.48);
    haze(0,0,165,151,'#3b1721',cloud);
    mist(0,0,129,121,'#74131e','#320f18',u,cloud);
    mist(-9,7,89,83,'#ce3213','#8c1712',u,cloud*.79,35);
    fade(z(.39,.68),()=>cameo(0,7,49,0,'#f5ad56',0,true));
    at(0,0,.76,()=>{
     const x=130-260*slash;
     fade(bell(u,.16,.64),()=>{
      shape(lin(x,0,x+178,0,Y,F,'#ec1f0900'),x,-2,x+181,-23,x+181,26);
      p('#fffad0','#ffb735',1,x,-1,x+95,-6,x+158,1,x+89,7);
      each(12,i=>{let y=(r(i)-.5)*69;line(i%2?'#ffbd555c':'#e4380978',1.2,x+y,y,x+144,y*.6)})
     });
     fade(bell(u,.36,.87),()=>{haze(0,0,155,19,'#ffab44');haze(0,0,118,7,'#fff398')})
    });
    flecks(-13,0,160,134,q(.25,.9),[A,R,Y,F],137,3.6,0,12);
    fade(bell(u,.48,.97),()=>{mist(0,8,89,94,'#f87220',F,u,.62);wind(0,8,52,68,2*u,Y,.2,5.8,2.1)});break
   }
   case 248:case 249:{
    // The green entrance has a fifth, upright eye. The orange Gaze has two pairs.
    const green=id===248,base=green?'#5bda19':'#e43c0c',rim=green?'#ccff1d':'#ff9014',fill=green?'#f5ff58':'#ffdf49',smoke=green?'#372744':'#720e0b';
    const t=green?q(.01,.76):q(.01,.64),open=z(.1,.39,t)-z(.54,.96,t),burn=bell(t,0,1),scale=green?1:1.24;
    fade(burn,()=>{
     mist(0,0,216*scale,127,smoke,base,t,.87);
     each(11,(i,a)=>{
      const x=121*cos(a+u*.7),y=63*sin(a+u*.7);mist(x,y,49+23*r(i),35,base,rim,t,open*.61,i*21)
     });
     at(0,0,0,()=>{
      each(7,i=>wind(0,0,44+10*i,35+7*i,6*t+i*1.4,base+'8c',0,3.1,7));
      S.forEach(d=>at(0,0,0,()=>{
       // Tapered flames curve from behind the eyelids, never from the iris.
       each(6,i=>{
        const y=(i-2.5)*32,X=119+(87+67*r(i))*open,Y=y+(28*sin(i*4+13*t)),k=15*r(i+4);
        fade(.62*open,()=>{
         shape(lin(44,0,X,0,base,rim,base+'00'),42,y*.58,[81,-14+y*.6,96+k,y-18,138,y],[171,y,181,Y-24,X,Y],[198,Y+11,189,y+36,148,y+12],[103,y-6,101,27+y*.6,55,18+y*.52]);
         line(rim,2.2,47,y*.6,[121,y*.5,98,y-19,145,y],[197,y+19,187,Y-17,X,Y])
        });
        if(green&&i%2===1)fade(pulse(t,.44,.13),()=>arcBolt(104,y*.5,X+35,Y+16,t,fill,2.8,25,i))
       });
       S.forEach(h=>{
        let a=.43*d*h;
        const X=57+(h===-1?5:14),Y=31*h;
        mist(X,Y,50,28,base,rim,t,open*.87,11+h);
        at(X,Y,.42*h,()=>{
         const w=green?35:31,v=17;
         haze(0,0,w*1.7,34,rim,.85);
         p(vert(-v,v,fill,green?'#e1ff47':'#ffb91d',fill),W,1.2,-w,0,[-11,-v*1.6,6,-v*.94,w,-4],[17,v,-10,v*1.4,-w,0]);
         shape(green?'#245713':'#772215',-4,-13,[6,-4,5,5,2,13],[-6,1,-5,-6,-4,-13]);o(1,-5,1.9,2.7,W)
        },.4+.6*open,open)
       })
      },d,1));
      if(green)at(0,-69,0,()=>{
       haze(0,0,43,61,base);
       p(fill,W,1.8,0,-36,21,0,0,37,-21,0);
       shape('#19421b',0,-26,[8,0,0,23],[-8,0,0,-26]);o(2,-9,2,3,W)
      },open);
      fade(pulse(t,.44,.08),()=>{haze(0,0,93,76,rim,.97);haze(0,0,37,29,fill,.7)});
      flecks(0,0,238,129,q(.05,.93,t),[rim,fill,base],120,3,17)
     },scale,1)
    });
    if(green){
     const show=z(.56,.74);
     fade(show,()=>{
      cameo(0,5,53,0,L,0,true);
      at(0,6,-.09,()=>{
       o(0,0,65,84,'#4ee3ff3c','#47d1e4',3.1);o(0,0,61,79,null,'#e6fcff94',2);
       wind(0,0,66,84,2.3+u*5,'#c3ffff',0,1.9,3.5);wind(0,0,61,78,-4+u*5,W,0,.81,2.1)
      });embers(0,76,56,144,u,B,30,2)
     })
    }else{
     const f=q(.51,1);
     fade(f,()=>{cameo(0,-35,43,1,B);o(0,-35,48,61,'#8efaff25','#80ecff',1.5)});
     each(3,i=>{const h=q(.48+i*.14,.7+i*.14);fade(sin(h*PI),()=>{
      const k=sin(PI*h),x=(i-1)*132*(1-k),y=104-107*k;
      cameo(x,y,28,i+2,A,(i-1)*.25);
      if(h>.4)flecks(x,y,66,48,q(.4,1,h),[A,Y,F],31,3)
     })})
    }break
   }
   case 250:case 257:{
    const spawn=id===250,t=q(.04,.9),b=bell(t,.02,.98);
    const c=spawn?'#1467fa':'#c926f4',d=spawn?'#3833a3':'#78168b',f=spawn?B:V;
    fade(1-z(.08,.23),()=>cameo(0,0,47,1,c));
    if(spawn)fade(z(.53,.8),()=>cameo(0,0,46,0,M));
    else fade(z(.48,.75),()=>cameo(0,0,38+21*z(.45,.86),0,V));
    mist(0,-2,103*b,98*b,d,c,t,b);
    fade(b,()=>{
     for(let i=0;i<8;i++)wind(0,0,51+i*4,51+i*5,13*t+i*2.12,i%2?c+'b4':f+'87',.31,3.8,2.1+i*.48);
     each(8,(i,a)=>{
      let X=59*b*cos(a+t),Y=74*b*sin(a+t);
      if(spawn)arcBolt(0,0,X,Y,t,f,1.7,18,i);
      else arcBolt(X,Y,64*b*cos(a+.9+t),72*b*sin(a+.9+t),t,f,1.5,8,i)
     });
     haze(0,0,81,81,c,.76);haze(0,0,67,65,f,pulse(t,.42,.16));haze(0,0,48,54,W,pulse(t,.43,.08))
    });
    flecks(0,0,126,109,t,[f,c,W],135,2.5);break
   }
   case 255:{
    const w=bell(u,.01,.96);
    mist(0,0,96,81,'#462350','#693977',u,w,.23);
    each(2,i=>fade(w,()=>{
     const a=50+i*18;
     p('#5dff1f32',i?L:'#37ff1e',4,-a,a*.72,-a,-9,[-a,-a*1.5,a,-a*1.5,a,-9],a,a*.72,-a,a*.72);
     wind(0,0,a,a*1.1,6*u+PI*i,Y,.2,3,2.3)
    }));
    haze(0,-9,85,88,'#84ff11',w);haze(0,-9,63,65,Y,pulse(u,.46,.14));
    flecks(0,0,94,106,u,[L,W,'#7edb35'],63,2.7);break
   }
   case 204:{
    // The recording is a white, pearl-blue silhouette with a slow reveal of the gilded portrait.
    let b=1-z(.67,.95),t=z(0,.5),a=6*u;
    fade(z(.5,.87),()=>cameo(0,0,57,0,A,0,true));
    fade(b,()=>{
     haze(0,0,150,148,'#7684f5',.7);haze(0,0,99,118,'#cce9ff',.95);
     mist(0,0,80,89,'#c6e6ff','#a792f7',u,.94);
     o(0,0,48+t*12,64+t*14,sphere(0,-7,79,W,'#ffffff','#ebf1ff','#cde4ff30'));
     each(6,i=>wind(0,0,57+i*4,76+i*4,a+i*1.7,'#ffffffa6',0,2.5,1.4));
     each(15,(i,t)=>{const f=frac(r(i)+u*2);let v=Math.pow(sin(f*PI),5)*14;
      sparkle((65+23*r(i+5))*cos(t),86*sin(t),v,W,v*1.1)})
    });
    flecks(0,0,129,134,q(.45,.98),[W,B,A],78,2.4);break
   }
   case 207:case 210:case 211:{
    const grom=id===207,wyrm=id===211,t=q(.1,.95),r0=48;
    const b=bell(t,0,1),open=z(.06,.27,t)-z(.48,.87,t);
    if(wyrm)fade(1-z(.14,.33),()=>liftCard(52,-4,43,0,B,.22+u*.53));
    at(wyrm?39:0,12-34*bell(t,0,.5),0,()=>{
     mist(0,27,137*b,97*b,wyrm?'#c0dce4':'#daa85d','#e7d7a5',u,b*.71);
     if(grom){
      each(4,(i,a)=>{
       let d=a+.8+.14*sin(u*13+i);
       fade(b,()=>arcBolt(41*cos(d),52*sin(d),117*cos(d),119*sin(d),u,'#cf84ec',1.85,13,i))
      })
     }
     fade(z(.07,.25),()=>cameo(0,1,r0,0,grom?L:B,0,true));
     o(0,0,51,64,null,'#948370',1.8);
     fade(open,()=>{haze(0,0,77,94,grom?'#41f632':'#61f8fe',.78);
      o(0,0,46,58,sphere(-7,-11,74,W,'#ccffff','#48dffc77'));
      o(0,0,40,54,null,'#52dfed',2.5);wind(0,0,60,75,u*7,'#76ffff',0,2.4,4)});
     if(grom)fade(z(.5,.9),()=>wind(0,0,55,69,-1.45,L,-1.9,1.83,3.4));
     if(!grom)each(3,i=>fade(b,()=>wind(0,3,79+9*i,82+7*i,T*u+2.2*i,'#e0f3fcaa',0,1.47,2.2)));
     flecks(0,13,137,100,t,[W,A,B],66,3.5,4,10)
    });break
   }
   case 208:{
    const lunge=sin(PI*q(.1,.39)),x=22*bell(u,.1,.27),y=(72-146*lunge)*s;
    fade(1-z(.64,.98),()=>cameo(x,y,39,0,R,.12*lunge));
    const t=q(.22,.91);
    at(0,-72*s,0,()=>{
     mist(0,0,98,50,'#d79756',A,t,bell(t,0,.42));
     fade(bell(t,.3,.9),()=>{haze(0,0,160,100,'#eba4e6');haze(0,0,88,66,W);sparkle(0,0,93,W,70)});
     each(35,i=>{
      const v=q(.42+.12*r(i),1,t);
      fade(bell(v,0,1),()=>at((r(i+6)-.5)*450*v,s*(128*v*v-61*sin(v*PI)*r(i)),v*(9+8*r(i+2)),()=>{
       p(i%2?'#a87656':'#513747',K,1,-6,-10,8,-5,5,7,-3,14);line(A,1,-5,-9,5,-5)
      },.21+r(i+17)))
     })
    });break
   }
   case 241:case 247:case 253:{
    const titan=id===241,eagle=id===247,t=q(0,titan?.63:1),x=titan?-76:eagle?34:0;
    fade(titan?1-z(.58,.74):1,()=>{
     liftCard(x,-6,56,0,A,t);
     fade(bell(t,.25,.89),()=>{
      mist(x,6,91,96,'#be8733','#ffea87',u,.5);
      wind(x,0,64,84,6*t,Y,0,3,3);embers(x,70,60,146,t,Y,51,2.3);
      if(!titan){o(x,15,48,59,null,'#ffba3f',2.5);o(x,15,54,64,null,'#fff0b152',1.3)}
     });
     flecks(x,0,112,111,q(.25,.87,t),[A,F,Y],82,2.5,14,15);
     if(eagle)fade(z(.57,.75,t),()=>{
      haze(x,0,95,96,A,bell(t,.59,.99));wind(x,0,56,73,t*9,Y,0,4.2,3.6);
      each(8,(i,a)=>sparkle(x+58*cos(a),64*sin(a),6*abs(sin(i+t*12)),Y))
     })
    });
    if(titan)fade(z(.48,.75),()=>deal(3,q(.48,1)*.72,false,0,true));
    if(id===253)fade(z(.58,.82),()=>{const k=z(.62,.94);at(11+167*k,5+89*k-88*bell(k,0,1),.48*k,()=>{haze(0,0,42,58,B);runeBack(0,0,0,.54-.29*k)})});
    break
   }
   case 242:{
    // Norgannon's skill coils around the lower caster before crossing the board diagonally.
    const t=z(.37,.71),x=mix(-91,60,t),y=mix(76,-78,t)*s;
    const hues=['#fb5a5a','#ffcb59','#e8ff60','#67fbe2','#62b8ff','#c497ff'];
    fade(bell(u,0,.68),()=>each(6,i=>{
     at(-91,76*s,u*8+i*1.02,()=>wind(0,0,58,57,0,hues[i],0,1.82,4.2))
    }));
    fade(bell(u,.28,.9),()=>{
     each(6,i=>{
      const k=i*6-15,tail=max(0,t-.6);
      line(hues[i],4.7,mix(-91,60,tail)+k,mix(76,-78,tail)*s,[x+k+43*sin(8*u),y+s*54,x,y]);
      arcBolt(mix(-91,60,tail),mix(76,-78,tail)*s,x+k,y,u,hues[i],1.2,7,i)
     });
     haze(x,y,72,68,Y);haze(x,y,51,54,W)
    });
    mist(60,-73*s,111,71,B,W,u,bell(u,.52,.96));flecks(60,-73*s,140,82,q(.5,.98),[B,A,W],92,3,8,26);break
   }
   case 244:{
    const b=z(.12,.57);
    fade(1-z(.41,.57),()=>liftCard(95,-31,43,0,B,q(.04,.77)));
    at(-64,34,0,()=>{
     haze(0,0,106,99,'#4fb4ff',b);
     S.forEach(d=>at(0,0,0,()=>{
      const open=.1+.9*b;
      at(0,0,.22-.33*b,()=>{
       p('#362262','#d39435',4,0,-33,[40,-54,72,-34],72,43,[36,26,0,44]);
       p(vert(-33,37,W,'#ffdb9a','#c58752'),'#e3ae58',2,0,-34,[27,-55,66,-35],66,36,[36,22,0,41]);
       each(7,i=>line('#83548b',1.2,7,-24+i*8,[31,-37+i*8,58,-28+i*8]))
      },open,1)
     },d,1));
     mist(0,0,80,77,B,V,u,bell(u,.34,.98)*.76);
     fade(bell(u,.4,.98),()=>embers(0,33,81,145,u*1.3,W,81,2.3))
    });break
   }
   case 186:{
    const t=z(.02,.26),x=mix(74,-75,t),y=s*mix(80,-71,t);
    fade(1-z(.3,.47),()=>{
     for(let i=0;i<16;i++){
      const f=cap(t-i*.048),X=mix(75,-75,f)+sin(i)*3,Y=s*mix(79,-71,f),w=8*(1-i/17);
      o(X,Y,w,w,i%3?'#39be20':'#acfa3c')
     }
     o(x,y,14,12,sphere(x-5,y-5,22,Y,'#64ef24','#278f11'))
    });
    at(-76,-70*s,0,()=>{
     const f=bell(u,.21,.96);mist(0,0,58,54,'#239017','#a9ff38',u,f);
     fade(f,()=>each(9,(i,a)=>{
      const x=33*cos(a)*f,y=31*sin(a)*f;o(x,y,12,12,sphere(x-4,y-4,16,L,'#4dca2b','#12511d'));o(x-4,y-4,3,2,Y)
     }));
     flecks(0,0,90,77,q(.22,.99),[L,'#42a02c'],87,5,7,12)
    });break
   }
   case 187:{
    // A single golden dome travels from the hero outward, leaving a low blanket of light.
    const t=z(.03,.35),b=1-z(.5,.94);
    at(0,116*s,0,()=>{
     fade(b,()=>{
      g.scale(1,s);g.beginPath();g.rect(-353,-264,706,296);g.clip();
      const v=331*t+1;g.scale(1,.755);
      g.beginPath();g.arc(0,0,v,PI,T);g.closePath();
      ink(sphere(0,0,v,'#fff5bf14','#ffda5f69','#ffc13f9b','#fffcd9ed'),Y,2.1);
      haze(0,-72,366,97,'#ffe05f',.83);
      each(83,i=>{const x=cos(PI*r(i))*v,y=-sin(PI*r(i))*v;if(y>-230)o(x,y,r(i+2)*2,2,W)})
     })
    });
    each(4,i=>at((i-1.5)*96,-54*s,0,()=>{
     const k=q(.32+.015*i,.94);
     fade(bell(k,0,1),()=>{haze(0,0,49,61,Y);wind(0,0,42,54,k*4,A,0,5.3,2.8);flecks(0,0,73,66,k,[Y,A,W],22,3.1)})
    }));break
   }
   case 189:{
    const t=z(0,.36),y=(70-141*t)*s;
    fade(1-z(.23,.44),()=>{haze(0,y,51,64,A);o(0,y,15,15,sphere(-3,y-6,24,W,A,F));flecks(0,y,59,43,u,[W,F,Y])});
    fade(bell(u,.24,.61),()=>wind(0,-61*s,58,54,4*u,Y,0,5.2,5));
    for(let i=0;i<6;i++){const a=q(.29+i*.024,.89+i*.02);mist(31*cos(i*2.4),-61*s+24*sin(i*2.4)-10*a,46,43,'#29262d','#583632',a,bell(a,0,1),i*19)}
    flecks(0,-61*s,102,91,q(.27,.85),[A,Y,R],35,2.7);break
   }
   case 190:case 203:{
    const stab=id===203,smoke='#19161f',grey=stab?'#292a32':'#391b4a',Y0=stab?99*s:52;
    fade(1-z(.28,.57),()=>embers(0,33,66,130,u,'#e1eff4',57,1.7));
    if(stab)each(16,i=>{
     let k=q(.01+i*.018,.43+i*.019),x=11+32*bell(k,.1,.9),y=Y0*(1-1.85*k);
     mist(x,y,19,24,smoke,grey,k,bell(k,0,1),4*i)
    });
    each(7,i=>{
     const k=q(.03+i*.025,.74+.037*i),d=sin(i*2.4);
     mist(62*d*k,Y0-32*k,25+35*k,25+51*k,smoke,grey,k,bell(k,0,1),15*i)
    });
    if(stab){
     const t=q(.34,.97);mist(0,-74*s,107,72,smoke,grey,t,bell(t,0,1));
     fade(bell(t,.23,.51),()=>line(W,3,46,-109*s,-24,-50*s));
     flecks(0,-70*s,68,55,q(.54,.91),[A,F,Y],22,3.7)
    }break
   }
   case 191:case 195:{
    const brawl=id===195,n=brawl?7:3,span=brawl?276:139;
    each(n,i=>{
     let t=q(.05+.18*i/n,.66+.34*i/n),x=(i-(n-1)*.5)*span*2/(n-1),f=z(.04,.51,t);
     if(brawl)fade(1-z(.23,.41,t),()=>cameo(x*(1-f),-60+85*f,29,1+i,'#9d7e62',f*T*(i%2?1:-1)));
     else fade(z(.59,.96,t),()=>cameo(x*.65,0,35,1,B));
     const a=brawl?x*(1-.78*f):x*.65;
     mist(a,12*sin(7*t+i),85,61,brawl?'#ffe2a5':'#c69465',brawl?'#fff5bc':'#efce95',t,bell(t,0,1),i*13)
    });
    if(brawl){
     mist(0,0,193,117,'#f3ba63','#ffe7a8',u,bell(u,.14,1));
     each(4,i=>{const f=q(.28+i*.11,.53+i*.11);fade(sin(f*PI),()=>cameo(127*cos(i*3)*sin(f*PI),-91*sin(f*PI),31,i+1,A,9*f))})
    }
    each(41,i=>{
     const f=q(.17+.22*r(i),.65+.35*r(i+5)),x=(r(i+8)-.5)*span*1.5+cos(i)*75*f,y=10-68*sin(f*PI)*r(i+13)+41*f*f;
     fade(bell(f,0,1),()=>at(x,y,i+f*8,()=>shape(i%4?'#785336':'#3d3549',-3,-4,2,-7,4,2,-2,6),r(i+4)+.22))
    });break
   }
   case 192:{
    const n=3;
    each(n,i=>{
     const t=q(.05+i*.025,.29+i*.025),f=q(.31+i*.213,.53+i*.213),j=sin(PI*f);
     const x=(i-1)*123*(1-j),y=(57-132*j)*s;
     fade(z(.04,.2),()=>{
      if(assets?.[1]?.naturalWidth)cameo(x,y,44,1,C);
      else{
       o(x,y,44,55,sphere(x-18,y-12,74,B,'#286bbe','#162e64'),K,2);
       at(x,y,0,()=>{shape('#459eda',-24,24,[-33,-26,30,-56,30,-26],[0,-37,-21,0,14,5],[37,19,27,36,13,40]);line(B,3,-18,-9,[0,-47,37,-32,23,-21]);line(W,3,2,-6,12,-11)})
      }
     });
     mist(x,y,76,69,'#4591ce',B,t,bell(t,.02,1),13*i);
     flecks(x,y,90,88,t,[B,W,C],87,4,17*i,16);
     if(f>0&&f<1)flecks(0,-74*s,80,64,f,[B,W,A],36,3.3,i*8)
    });break
   }
   case 193:{
    const open=bell(u,.01,.85);
    mist(0,0,111,110,'#45b118','#b0f73d',u,open);
    fade(open,()=>{
     o(0,0,73,71,sphere(14,-8,81,'#174f12','#26551c','#68d72d','#b2fa41','#50ad0800'));
     each(5,i=>wind(0,0,46+i*7,49+i*6,13*u+i*2.3,i%2?'#29ad13':'#81fb29',0,3.8,4));
     each(14,(i,a)=>{let x=65*cos(a+2*u),y=66*sin(a+2*u),v=4+r(i)*12*abs(sin(7*u+i));o(x,y,v,v,sphere(x-3,y-3,v*1.4,L,'#4eaa14','#446910'))})
    });flecks(0,3,128,124,q(.16,.9),[L,'#1d792f'],56,4,3,16);break
   }
   case 196:{
    // Diagonal bands of sleet. Each icicle has a solid core and a powdery tail.
    each(17,i=>{
     const k=q(.02+r(i)*.44,.5+r(i)*.44),x=-227+441*r(i+17)+(1-k)*123,y=-129+192*k;
     fade(bell(k,0,1),()=>at(x,y,-.79,()=>{
      haze(0,0,73,24,'#92e3ff');shape(lin(-25,0,94,0,W,B,'#affaff00'),-26,0,5,-12,91,-4,96,5,5,13);
      o(-5,0,15,9,W);line(W,1.6,0,-12,75,-7)
     }))
    });
    each(4,i=>{let t=q(.22+i*.08,.74+i*.08),x=(i-1.5)*93;
     mist(x,28,128,81,'#66cdff',W,t,bell(t,0,1),i*12);flecks(x,16,84,101,t,[W,B],74,3.7,i*14,26);
     fade(z(.51,.89,t),()=>ice(x,28,34,t))
    });break
   }
   case 197:case 199:{
    const tea=id===199;
    each(tea?1:2,i=>{
     let k=tea?u:q(i*.48,.51+i*.48),X=0,y=s*(tea?65:104),Y=-s*(tea?63:101),t=z(.05,.34,k);
     fade(bell(k,0,.67),()=>{
      for(let j=0;j<7;j++){
       const q=cap(t-.1*j);
       mist(0,mix(y,Y,q),12-j,20,'#6a14a3','#b04dee',k,1-j/9,j*6)
      }
      if(tea){line('#641187',5,0,y,X,Y);line(V,1,0,y,X,Y)}
      for(let p of [y,Y]){
       haze(0,p,58,67,M);o(0,p,22,29,sphere(0,p,28,K,'#380f63','#b939ff','#871cdb00'));
       wind(0,p,31,34,u*7,V,0,4.1,2.1)
      }
     });
     flecks(0,Y,67,61,q(.22,.82,k),[V,Y,M],45,3.2);if(!tea)haze(0,y,42,39,'#a2ff9b',bell(k,.46,.89))
    });break
   }
   case 198:case 206:case 243:case 224:{
    const mana=id===198,coin=id===224,t=z(.09,.37)-z(.63,.96),c=coin?'#ffca4a':'#90ff3b';
    const X=mana?-51:0;
    fade(t,()=>{
     // Green wash follows the shape of the mana crest.
     const fill=vert(-66,62,c+'9a',Y+'1c',c+'77');
     p(fill,c,3,X-61,46,X-61,-16,[X-53,-91,X+55,-91,X+61,-16],X+61,46,[X,33,X-61,46]);
     each(4,i=>wind(X,0,62+i*5,62+i*5,i*2.4+u*6,i%2?c:Y,0,3.6,2.9));
     haze(X,0,84,81,c,.77);haze(X,0,54,50,W,pulse(u,.42,.17));
     embers(X,62,72,143,u*.8,coin?A:Y,58,2.4)
    });
    if(mana){
     const k=q(.34,.93);fade(bell(k,0,1),()=>{
      let x=mix(X,67,z(0,.35,k));haze(x,9,68,69,'#66fbba');o(x,9,42,42,'#51ca8965',L,3);wind(x,9,33,33,T*k,W,0,4,3.1);wind(x,9,19,19,T*k+PI,L,0,4.8,3.1)
     })
    }break
   }
   case 200:case 201:case 202:{
    const pair=id===201,ember=id===202,iceBlue='#85e3ff',c=ember?F:pair?'#4de9bc':iceBlue,t=q(.03,.94);
    const x=pair?62:0;
    fade(z(0,.24),()=>cameo(x,3,47,0,A));
    fade(bell(t,0,.81),()=>{
     haze(x,4,86,94,A);wind(x,4,73,81,5*t,Y,0,4.7,4.2);haze(x,2,57,68,W,pulse(t,.12,.09));
     flecks(x,0,119,119,t,[Y,W,A],82,3.4)
    });
    if(pair){
     let f=z(.14,.42,t);fade(bell(t,.12,.96),()=>{
      const X=x-124*f;
      o(X,0,46,62,sphere(X,0,68,'#144c43','#32cf9f',c,'#133a27'));
      mist(X,2,68,57,'#146d47','#35c092',u,.68);wind(X,0,41,57,u*9,B,.2,5.3,3)
     })
    }else{
     mist(0,1,64,68,c,ember?A:B,u,bell(t,.26,.9)*.78);
     if(ember)fade(bell(t,.18,.99),()=>embers(0,39,48,139,t,Y,50,2.9));
     else fade(bell(t,.2,.95),()=>{o(0,0,45,56,'#99eaff7e',B,3);wind(0,0,46,56,u*8,W,.1,4.1,3.1)})
    }break
   }
   case 205:case 214:case 245:case 270:{
    const pyro=id===214,solar=id===245,healing=id===270;
    const start=pyro?.34:solar?.14:.04,hit=pyro?.56:solar?.69:.48,t=z(start,hit);
    const x0=solar?133:pyro?0:-21,x1=solar?-94:pyro?0:18,y0=solar?-103:94*s,y1=-y0,w=pyro?31:solar?15:healing?12:8;
    if(pyro){
     const a=bell(u,0,.48);
     fade(a,()=>{
      mist(0,y0,62,47,F,Y,u,.82);haze(0,y0,58,48,Y);
      each(5,i=>wind(0,y0,29+i*5,28+i*4,10*u+i*2.4,i%2?F:Y,0,4,3));
      embers(0,y0,29,101,u,Y,42,2.8)
     })
    }
    fade(z(0,start+.02)-z(hit,hit+.17),()=>{
     each(16,j=>{
      let f=cap(t-.039*j),a=(1-j/16),X=mix(x0,x1,f)+sin(j+23*u)*4,Y0=mix(y0,y1,f);
      haze(X,Y0,w*(a+1.15),w*(a+1.08),j%2?F:'#f34b09',a);
      o(X,Y0,w*a*(1.13+.16*sin(j+24*u)),w*a,j%3?'#ffbc35':Y);
      if(j%2)o(X+w*a*sin(j)*1.35,Y0+j/2,a*3,a*3,Y)
     });
     o(mix(x0,x1,t),mix(y0,y1,t),w,w,sphere(0,0,230,W,Y,'#ffbd28'))
    });
    const f=q(hit-.06,.99),X=x1,Y0=y1*.87;
    fade(bell(f,0,1),()=>{
     const radius=(pyro?98:55)*z(0,.62,f);
     mist(X,Y0,radius,radius*.78,F,A,f,.9-f*.5);haze(X,Y0,82,62,Y,1-z(.34,.59,f));
     if(pyro)each(5,i=>wind(X,Y0,radius*(.75+.07*i),radius*(.64+.08*i),i+8*f,i%2?'#ff9805':Y,0,3.4,7.3));
     flecks(X,Y0,102,67,f,[W,Y,F],pyro?90:39,3)
    });
    if(healing)fade(bell(u,.43,.94),()=>{haze(-19,79*s,73,65,'#6de641',.8);wind(-19,79*s,37,41,T*u,Y,0,3.4,2.3)});break
   }
   case 209:{
    const lift=z(.08,.33),reveal=z(.36,.61);
    fade(lift,()=>{
     at(0,-77,.02,()=>{
      o(0,-13,21,25,'#362973','#7fbefe',2);S.forEach(d=>{o(8*d,-16,6,8,'#0d1741',B,1.3);box(d*33-11,-15,22,24,'#364582',B,1.6)});
      box(-13,4,26,11,'#575499',B,1.3);each(3,i=>line(B,1.3,-6+6*i,6,-6+6*i,13))
     });
     each(3,i=>at((i-1)*164*lift,i===1?0:23,0,()=>{
      haze(0,0,112,131,'#a410f7');box(-69,-86,138,174,vert(-82,93,'#7c27f4','#f4b9ff','#7223dd'),'#d877ff',3,11);
      box(-60,-74,120,148,'#351350','#641794',3);
      fade(1-reveal,()=>{each(10,j=>line('#eeabff',1.5,-60,-67+j*15,60,-67+j*15));haze(0,0,89,102,'#df23ff');haze(0,0,74,29,W,pulse(u,.39,.08))});
      fade(reveal,()=>card(0,0,0,1.41,i+1))
     },i===1?1.13:.89))
    });break
   }
   case 212:{
    each(4,i=>{
     const t=q(.02+.05*i,.82+.05*i),x=(i-1.5)*112;
     at(x,8,-.05,()=>{
      fade(1-z(.67,.95,t),()=>{
       o(0,31,54,15,'#36291dcc');each(16,(j,a)=>{
        const X=cos(a)*42,Y=31+sin(a)*11;
        shape(j%2?'#533723':'#876144',X-8,Y-2,X-2,Y-8,X+8,Y-3,X+7,Y+4,X-6,Y+6)
       });
       each(14,j=>{
        let b=q(.02+.06*r(j),.67,t);
        at(62*sin(j+4)*b,24-67*sin(b*PI)*r(j+13),j+b*9,()=>shape('#735338',-5,-4,7,-2,2,7,-7,3),1-b)
       })
      });
      fade(z(.16,.35,t),()=>cameo(0,36-51*z(.15,.58,t),32,1,'#74df22',-.21*(1-t)));
      mist(0,12,54,65,'#19c22d','#b6ff4b',t,bell(t,.27,.83),17*i);
      fade(z(.28,.72,t),()=>wind(0,-13,37,48,-1.56,'#75fc25',-2.3,2.2,3))
     })
    });break
   }
   case 213:{
    const travel=z(.23,.57),x=-52+109*travel,y=-96*bell(u,.24,.57);
    fade(1-z(.02,.2),()=>cameo(-52,21,43,0,'#73dc22'));
    fade(z(.26,.51),()=>cameo(-52,21,43,0,'#73dc22'));
    fade(z(.6,.94),()=>cameo(57,21,43,0,'#69398e'));
    fade(bell(u,.01,.89),()=>{
     each(14,i=>{
      let a=cap(travel-i*.032),X=-52+a*109,Y=21-96*sin(PI*a);
      haze(X,Y,27-i,21-i,'#702190',.75-i*.04)
     });
     mist(x,y+22,70,68,'#391759','#aa27ee',u,.82);
     wind(x,y+22,56,59,11*u,'#9e33c9',0,4.4,6);o(x,y+22,36,31,sphere(x,y+22,38,K,'#5c127c','#be61ec00'))
    });
    flecks(57,22,81,69,q(.47,.89),[V,M],54,2.4);break
   }
   case 215:case 216:case 264:case 266:{
    const storm=id===215,rift=id===264,zap=id===266,from=zap?-112*s:121*s,to=zap?72*s:storm?-41*s:-116*s;
    const delay=storm?.21:rift?.2:zap?.18:.04;
    const spread=storm?5:1;
    if(!rift)fade(bell(u,delay*.5,storm?.76:.8),()=>{
     haze(0,from,64,59,'#624dff');o(0,from,36,34,sphere(-5,from-6,43,W,B,'#2356bb00'));
     each(6,i=>arcBolt(0,from,44*cos(i*1.04+u),from+32*sin(i*1.04+u),u,C,.9,6,i))
    });
    each(spread,i=>{
     const k=q(delay+i*.073,delay+.47+i*.073),x=storm?(i-2)*103:0,a=storm?x+(r(i)-.5)*195:0;
     const v=z(.03,.47,k),f=bell(k,0,.93);
     fade(f,()=>{
      let X=mix(a,x,v),Y=mix(from,rift?0:to,v);
      const w=storm?5:rift?6:zap?3:5;
      arcBolt(a,from,X,Y,u,'#5448ff',w,storm?43:32,i);
      if(!zap)arcBolt(a+12,from,X,Y,u*1.1,B,w*.38,24,i+6);
      each(4,j=>{const y=mix(from,Y,.53+j*.12),x=mix(a,X,.53+j*.12);
       arcBolt(x,y,x+(j%2?1:-1)*50,y-32*s,u,'#8271ff',1.3,16,j+i*17)});
      haze(X,Y,40,41,B);sparkle(X,Y,38,W)
     });
     if(!rift)fade(bell(k,.38,1),()=>{
      haze(x,to,59,50,B,.8);
      each(6,(j,a)=>arcBolt(x,to,x+54*cos(a),to+32*sin(a),u,'#709dff',1.2,8,j+i));
      flecks(x,to,76,49,k,[B,W],26,2.3)
     })
    });
    if(rift){
     const f=q(.31,.9),w=326*z(0,.68,f);
     fade(bell(f,0,1),()=>{
      mist(0,0,w,128,'#5683af','#72bbff',u,.84);
      each(13,(i,a)=>arcBolt(w*cos(a),117*sin(a),w*cos(a+.56),117*sin(a+.56),u,'#729aff',2.1,26,i));
      each(5,i=>{let x=(i<3?i-1:i-3.5)*102,y=i<3?-49:49;
       haze(x,y,57,66,'#9acaff');arcBolt(0,0,x,y,u,'#6d70ff',2,13,i)})
     })
    }break
   }
   case 217:case 276:{
    const warm=z(.18,.38)-z(.62,.9);
    each(5,i=>{
     const x=(i-2)*108,hot=bell(u,.15+i*.035,.79+i*.035);
     fade(z(.04,.31),()=>{
      o(x,0,43,57,'#44191226',warm>.45?'#ed4023':'#66e93d',3);
      wind(x,0,48,61,7*u+i,F,-.2,4.7,2.3*hot);
      if(i===2)haze(x,0,58,77,u<.3?B:W,1-z(.39,.91))
     });
     haze(x,0,67,78,R,hot*.67);flecks(x,0,76,84,q(.12+i*.04,.89+i*.025),[A,Y,'#fc8541'],39,2.5,47*i);
     if(i===2)fade(bell(u,.32,.87),()=>{haze(x,0,57,63,W);o(0,0,30,41,'#fff3e5c3')})
    });break
   }
   case 218:case 229:case 235:case 265:case 271:{
    const wet=id===235||id===265,glacier=id===218,shard=id===271;
    const t=wet?z(.1,.56):shard?z(.28,.54):z(.04,.35),X=shard?-53:0,Y=shard?56*s:0;
    if(shard)fade(1-z(.19,.45),()=>cameo(57,-66*s,35,0,C));
    if(!glacier)fade(bell(u,.03,.76),()=>{
     const x0=shard?57:wet?-78:20,y0=shard?-63*s:wet?-91:107*s;
     each(11,i=>{const a=cap(t-i*.046),x=mix(x0,X,a)+11*sin(a*7),y=mix(y0,Y,a);
      o(x,y,12-i*.72,11-i*.66,i%3?B:W);
      if(wet)o(x+18*sin(i),y+10*cos(i),3,3,B)})
    });
    const f=q(glacier?.03:.31,.97);
    mist(X,Y,87,72,'#66e3fb','#bcfbff',u,bell(f,.04,.78),43);
    if(glacier)fade(z(.49,.83),()=>cameo(X,Y,47,1,A));
    if(wet)fade(bell(f,.01,.96),()=>{
     each(9,i=>wind(X,Y,33+i*5,39+i*5,9*u+i*2.2,i%2?B:W,0,3.1,2.5));
     haze(X,Y,64,63,'#e2faff');embers(X,Y+47,62,128,u*1.5,B,44,3.1)
    });
    else fade(z(.25,.65,f),()=>ice(X,Y,50,f));
    flecks(X,Y,117,107,f,[B,W,C],95,3.6,26,13);break
   }
   case 219:{
    const a=z(.02,.52),b=z(.24,.86),x=325-650*a;
    fade(1-z(.57,.98),()=>{
     for(let k=0;k<23;k++){
      const i=k*7%23;
      const X=(i-11)*27+8*sin(i+u*18),f=z(.03,.26,u+i*.018-.22),h=68+26*sin(i*1.6+u*13);
      fade(f,()=>{
       haze(X,0,76,h+33,'#e6330c');haze(X,-10,59,h,F);
       at(X,12*sin(i+u*17),.19+.29*sin(i*2+u*8),()=>{
        shape(vert(-h,h,'#ff450b00','#ff922b','#ff4a11','#dc191100'),-25,h,[-56,23,32,-52,-20,-h],[32,-58,50,18,25,h]);
        shape(vert(-h*.65,45,Y,A,'#ff5b1000'),-18,27,[-35,-9,5,-21,4,-h*.67],[12,-35,42,1,21,37]);
        haze(-7,-22,39,55,'#ffcd3d',.84);
        each(4,j=>{let a=frac(i*.37+j*.25+u*1.9);o(-15+j*8+7*sin(i+a*11),12-93*a,5*(1-a),9*(1-a),Y)})
       })
      })
     }
     mist(x*.84,-30,93,85,'#ffdd52',Y,u,.8);
     each(4,i=>haze((i-1.5)*133,-64-12*sin(21*u+i),99,36,Y,1-b));
     embers(0,34,294,169,u*2,A,112,3)
    });break
   }
   case 220:{
    let t=z(.03,.32),bite=z(.29,.65),gap=78*(1-bite)+5;
    mist(0,0,105,101,'#ffd390','#ffeed6',u,bell(u,0,.69));
    fade(z(.03,.32)-z(.57,.76),()=>S.forEach(d=>at(0,-gap*d,.12*d,()=>{
     each(6,i=>{
      let x=(i-2.5)*21,w=9.5,h=i%5===0?58:32+11*r(i);
      at(x,abs(i-2.5)*3,0,()=>p(vert(0,h,'#f9a4ed',W,'#fff3ff'),'#ffcaff',1.3,-w,0,[1,-11,w,0],[w,h*.4,-5,h],[-8,h*.33,-w,0]))
     })
    },t,d*t)));
    fade(bell(u,.45,1),()=>each(8,(i,a)=>at(0,0,a+.18*u,()=>{
     shape(vert(-81,-12,'#ffa8d300','#ff8de2','#ef82ee88'),0,-6,-15,-64,[0,-98,15,-64]);haze(0,-49,18,31,'#ffb0f7')
    })));break
   }
   case 221:{
    const t=z(.05,.33);
    fade(bell(u,0,.55),()=>{haze(0,112-106*t,74,63,'#9bdf34');wind(0,87,59,40,5*u,L,0,3.7,3)});
    fade(t,()=>{
     haze(0,0,86,97,'#84f660',.63);
     p(vert(-5,59,'#d5ffad','#54e746','#3bb83e'),'#b6fb89',2,-41,41,[-37,21,-13,-14,0,-10],[13,-14,37,21,41,41],[47,72,15,53,0,55],[-13,51,-47,74,-41,41]);
     each(4,i=>at((i-1.5)*29,-29+abs(i-1.5)*16,(i-1.5)*.23,()=>{
      o(0,0,12,18,vert(-17,18,'#d9ffcf','#4fe651','#58c623'),'#b7ffc1',1);
      shape(L,-6,-21,2,-39,7,-22)
     }));
     each(9,(i,a)=>sparkle(cos(a)*63,sin(a)*72,8*abs(sin(17*u+i)),Y))
    });break
   }
   case 222:case 223:{
    const gate=id===223,t=z(.05,.49),b=bell(u,.02,.95);
    if(gate){
     fade(z(.44,.78),()=>cameo(0,6,46,1,A));
     fade(t,()=>{
      each(6,i=>wind(0,0,74*t+i,74*t+i,7*u+i,'#ffb329a8',0,3.9,3.2));
      o(0,0,77*t,77*t,null,Y,3);o(0,0,69*t,70*t,null,'#ff9e39',1.8)
     })
    }
    fade(b,()=>{
     haze(0,0,112*t,112*t,'#ffb426');haze(0,0,81*t,89*t,W);
     each(5,i=>wind(0,0,t*(41+i*6),t*(45+i*6),i*1.256+u*9,i%2?A:Y,0,3.25,5.2));
     o(0,0,t*44,t*55,W);
     embers(0,61,84,163,u*1.2,Y,86,2.4,9)
    });
    flecks(0,0,147,132,q(.1,.93),[Y,A,W],65,2.9);break
   }
   case 225:case 227:case 263:case 275:{
    const fire=id===227,cactus=id===263,cat=id===275,halo=fire?'#ff4e21':cactus?'#6ddd22':cat?'#28d5ff':'#c964f9';
    const open=z(.03,.33),t=bell(u,.02,.84),c=fire?'#ffba1b':cactus?L:cat?B:V;
    if(fire||id===225)fade(bell(u,0,.59),()=>{
     for(let i=0;i<30;i++){
      let a=cap(open-i/47),x=-120+142*a,y=-60*sin(a*PI);
      o(x+14*(r(i)-.5),y+11*(r(i+46)-.5),4,5,i%2?c:W)
     }
    });
    fade(z(.44,.85),()=>cameo(17,0,48,cat||cactus?0:1,halo));
    fade(t,()=>{
     if(fire){
      mist(17,0,81,88,halo,F,u,.91);
      embers(17,52,62,143,u*1.4,A,77,2.8);haze(17,0,65,70,A);
      o(17,3,41,57,sphere(16,8,57,Y,'#ffec65','#ff8724'))
     }else{
      haze(17,0,92,104,halo);
      o(17,0,53*open,66*open,c+'79',c,4);
      o(17,0,46*open,58*open,cat||cactus?W:'#bc88fca2');
      each(5,i=>wind(17,0,53+i*3,68+i*2,i+6*u,c,.12,2.4,1.9))
     }
    });
    flecks(17,0,127,114,q(.23,.93),[halo,c,W],67,3);break
   }
   case 228:{
    const t=z(.03,.37);
    each(3,i=>{
     const x=[-65,65,0][i],y=(i===2?-77:38)*s;
     fade(bell(u,.01,.51),()=>{
      each(8,j=>{let d=cap(t-j*.04);o(x*d+29*bell(d,0,1)*sin(2+5*d),mix(122*s,y,d),9-j*.8,8-j*.7,j%2?V:W)})
     });
     fade(t-z(.57,.77),()=>{
      o(x,y,48,48,'#fbeaffb9',V,4);o(x,y,40,40,null,W,2);
      each(8,(i,a)=>at(x,y,a+u*6,()=>{shape(V,-9,-33,0,-48,9,-33);o(0,-25,2.4,4,W)}));
      haze(x,y,64,59,V);haze(x,y,44,44,W,pulse(u,.51,.18))
     });
     flecks(x,y,76,66,q(.5,.96),[V,W,A],54,3.1,i*11)
    });break
   }
   case 180:case 226:case 246:case 256:case 268:case 272:case 273:{
    // The opponent's Discover shows backs. Keep the folds and fan motion, omit choice buttons.
    const back=id===226||id===256||id===268,n=id===226||id===268||id===273?4:3;
    const pick={180:0,246:0,256:2,272:1,273:0}[id]||0;
    const end=id===268||id===226?.72:1;
    if(id===246||id===272)fade(1-z(.08,.2),()=>{haze(0,25,53,65,B);flecks(0,25,103,108,q(.01,.2),[B,W],53,3)});
    deal(n,q(id===272?.05:0,.94)*end,back,pick);
    if(id===180)fade(bell(u,.03,.78),()=>embers(0,93,199,216,u,A,68,2.3));
    if(id===272||id===273)fade(1-z(.12,.26),()=>{flecks(0,0,225,126,q(.01,.32),[Y,A,W],80,3,13)});
    if(id===256)fade(z(.77,.92),()=>runeBack(mix(157,-135,z(.72,.96)),-95,.2,.62));
    break
   }
   case 230:{
    const t=z(.07,.34);
    each(3,i=>{
     let k=q(i*.17,.64+i*.17),x=(i-1)*112*t;
     fade(z(.02,.27,k),()=>cameo(x,0,41,0,A));
     fade(bell(k,0,.8),()=>{
      each(24,(j,a)=>{let X=x+46*cos(a+3*k),Y=51*sin(a+3*k);
       o(X,Y,3+3*r(j+27),3+3*r(j+7),j%2?W:B)});
      haze(x,0,65,69,Y)
     });
     fade(z(.48,.9,k),()=>{o(x,0,44,58,'#ffdc7744','#ece6ad',2);wind(x,0,45,59,u*6+i,Y,0,3.3,2.8)})
    });break
   }
   case 231:case 261:{
    const mech=id===231,n=5;
    const targets=mech?[1,-1,2,0,-2]:[-2,-1,0,1,2];
    fade(1-z(.83,.99),()=>cameo(0,80*s,29,0,mech?B:A));
    each(n,i=>{
     const t=q(.025+i*.147,.28+i*.147);
     if(!(t>0&&t<1))return;
     const x=targets[i]*90,y=s*(targets[i]===0?-115:-37);
     fade(bell(t,0,.78),()=>{
      for(let j=0;j<11;j++){
       const a=z(.01,.55,t-j*.019),X=x*a,Y0=mix(80*s,y,a);
       o(X,Y0,11-j*.73,11-j*.73,j%3?F:Y)
      }
      if(mech)haze(0,80*s,49,43,Y,.65)
     });
     fade(bell(t,.42,.95),()=>{
      haze(x,y,49,50,F);haze(x,y,34,36,Y);o(x,y,17,17,W);flecks(x,y,74,47,t,[F,Y,A],27,2.7,11*i)
     });
     if(mech)fade(bell(t,.49,1),()=>{let f=z(.49,1,t);o(x*(1-f),mix(y,80*s,f),6,8,'#ef4867')})
    });break
   }
   case 232:case 259:{
    const death=id===259,x=death?0:-32;
    if(!death)liftCard(x,0,51,0,A,q(.01,.66));
    else fade(1-z(.12,.43),()=>cameo(x,0,46,0,A));
    const f=q(.08,.76);
    mist(x,8,100,79,death?'#dc5537':'#cf8943',A,u,bell(f,0,1)*.8);
    each(22,i=>{
     const t=q(.11+.06*r(i),.54+.28*r(i));
     fade(bell(t,0,1),()=>at(x+139*t*(r(i+3)-.5),47*t*t-119*sin(PI*t)*r(i+6),t*12+i,()=>{
      shape(i%2?'#875335':'#9c7740',-8,-3,-5,-9,6,-3,7,4,-1,6);line(A,1,-6,-5,0,-6)
     },.27+.76*r(i+9)))
    });
    const k=q(.27,.88);
    fade(bell(k,0,1),()=>{
     const X=x+61*k,Y0=64*k*k;
     haze(X,Y0,72,64,C,.73);sparkle(X,Y0,34,B,43);
     each(3,i=>wind(X,Y0,44+i*3,53+i*3,u*T+i*2.1,B,0,3.1,2.2));
     flecks(X,Y0,86,80,k,[B,W,C],64,3.1)
    });
    if(!death)fade(bell(u,.59,1),()=>runeBack(30+98*q(.62,1),44+69*q(.62,1),.24,.59));break
   }
   case 233:case 234:case 237:{
    const origin=id===233,back=origin?0:1;
    if(origin){
     fade(1-z(.13,.32),()=>runeBack(13,-39,-.07,1.34,A));
     fade(z(.22,.4),()=>cameo(13,-7,38,0,A));
     mist(13,-11,83,73,'#dd9149',Y,u,bell(u,.16,.56))
    }
    const t=q(origin?.51:.01,.98);
    fade(bell(t,0,.89),()=>{
     const X=-109*z(.05,.39,t);
     card(X,-12,+.06*(1-t),1.35,origin?1:0);
     if(id===234)fade(bell(t,.03,.41),()=>arcBolt(-41,-76,-88,27,t,C,2,9))
    });
    each(id===237?2:1,j=>{
     const k=q(.38+.13*j,.91+.09*j,t);
     fade(bell(k,0,1),()=>{const x=124-82*k,y=42-139*k;
      haze(x,y,36,48,B);runeBack(x,y,.18*k,.61-j*.05);flecks(x,y,75,52,k,[W,B],20,2.3,24*j)})
    });break
   }
   case 236:{
    // A broad moving curtain of layered golden sand, no frame-difference mask.
    const front=mix(-432,438,z(.04,.31)),strength=1-z(.53,.97);
    fade(strength,()=>{
     g.save();g.beginPath();g.moveTo(-379,-157);
     for(let k=0;k<=38;k++){
      const y=-157+k*8.25,x=front+sin(y*.036+u*11)*22+cos(y*.11-u*7)*6;
      g.lineTo(min(381,x),y)
     }g.lineTo(-379,157);g.closePath();g.clip();
     g.fillStyle=lin(-272,141,204,-132,'#783716','#d98b35','#f4b451','#884621','#d89a45');g.fillRect(-381,-157,762,314);
     each(29,i=>{
      const X=-529+frac(r(i+2)+u*.7)*1101,Y=-197+399*r(i+14),a=-.08+.34*r(i);
      at(X,Y,a,()=>{haze(0,0,222,15+r(i+3)*27,i%3?'#ffcd66':'#8e4313',.31);wind(0,0,207,12,0,'#fece883e',0,3.8,2.2)})
     });
     each(Math.round(430*quality),i=>{
      const x=784*frac(r(i)+u*(.35+r(i+4)*.4))-392,y=318*r(i+18)-159+14*sin(4*u+i);
      const a=.55+r(i+17)*1.3;
      if(i%14===0){haze(x,y,a*8,a*7,A,.42);sparkle(x,y,a*3,Y)}
      else o(x,y,a,a,i%4?'#ffea9d':'#ffce5a')
     });
     haze(front,0,68,234,Y,.8);g.restore()
    });break
   }
   case 238:case 239:case 262:case 269:{
    const top=id===262,water=id===269,t=z(.38,.66),x0=0,x1=top?-91:water?3:42,y0=-94*s,y1=(top?0:84)*s;
    fade(bell(u,.01,.66),()=>{
     wind(0,y0,61,51,8*u,L,0,5.9,3);wind(0,y0,51,45,12*u,'#5fc92b',0,5.6,5);
     haze(0,y0,62,57,L,pulse(u,.33,.13));haze(0,y0,45,44,W,pulse(u,.34,.08))
    });
    fade(bell(u,.32,.71),()=>{
     each(19,i=>{let f=cap(t-i*.017),X=mix(x0,x1,f)+(top?-49:water?4:68)*sin(f*PI),Y0=mix(y0,y1,f),w=1-i/19;
      o(X,Y0,12*w,12*w,i%2?L:W);
      if(!i){haze(X,Y0,37,38,L);at(X,Y0,PI*.27,()=>sparkle(0,0,38,Y,43))}
     })
    });
    const f=q(.57,.98);
    fade(bell(f,0,1),()=>{
     haze(x1,y1,68,66,'#94e425',.85);haze(x1,y1,41,45,W);
     each(4,i=>wind(x1,y1,31+i*3,32+i*3,i*1.2+u*8,Y,0,2.15,2));
     flecks(x1,y1,104,65,f,[L,Y,W],54,3.5,13)
    });
    if(water)fade(bell(u,.41,.9),()=>{
     let k=z(.37,.94);line('#ffe38293',1.5,-276,24,276,24);sparkle(265-530*k,24,13,Y)
    });
    if(id===239)fade(bell(u,.75,.99),()=>runeBack(184-76*q(.75,.99),-82,-.17,.63));break
   }
   case 240:{
    const t=q(.02,.86);mist(0,0,82,77,'#df5728','#ec9162',u,bell(t,0,1));
    fade(z(.44,.82),()=>cameo(0,0,47,0,A));
    each(14,i=>{
     const f=q(.08+.09*r(i),.76+.19*r(i+5));
     fade(bell(f,0,1),()=>at((r(i+2)-.5)*177*f,48*f*f-98*sin(PI*f)*r(i+17),f*6+i,()=>{
      shape(i%2?'#70452c':'#b9744c',-5,-16,7,-6,1,13,-5,1)
     },.38+r(i+6)))
    });break
   }
   case 251:{
    const t=z(.11,.5),X=-72,Y0=-48*s;
    fade(bell(u,.02,.67),()=>each(3,i=>{
     const x=61+33*i;
     for(let j=0;j<15;j++){
      let f=cap(t-j*.028),w=7-j*.41;
      o(mix(x,X,f)+21*sin(f*PI),mix(103*s,Y0,f),w,w,j%2?V:W)
     }
    }));
    const b=bell(u,.41,.87);
    fade(b,()=>{
     haze(X,Y0,83,76,V);o(X,Y0,57,57,'#fff0ffcc',V,3);
     each(14,(i,a)=>at(X,Y0,a+u,()=>line('#b631cd',2,-5,-44,0,-52,4,-45,0,-38)));
     haze(X,Y0,47,47,W)
    });
    flecks(X,Y0,105,93,q(.59,.99),[V,W,A],81,3.3);break
   }
   case 252:case 254:case 283:{
    const draw=id===283,coins=id===254;
    if(!draw)fade(1-z(.18,.44),()=>liftCard(135,12,43,0,B,q(0,.57)));
    if(id===252){
     each(3,i=>fade(z(.24+.15*i,.43+.24*i),()=>at((i-1)*62,i===1?-53:-26,0,()=>{
      o(0,0,32,32,sphere(-7,-13,45,'#a051ee','#461679','#240d31'),A,2);
      line(W,4,-10,-5,[-8,-22,15,-17,11,-6],[9,0,0,0,0,7]);o(0,14,2.8,2.8,W)
     })));
     flecks(0,-18,138,97,q(.39,.98),[M,W,F],44,3.4)
    }else each(2,i=>{
     const t=q((draw?.04:.23)+i*.37,.61+i*.38);
     if(t<=0)return;
     const x=mix(192,92*i-45,z(.12,.87,t)),y=mix(-32,66,z(.42,.95,t))-49*bell(t,0,1);
     if(coins)fade(bell(t,0,.85),()=>{haze(x,y,64,58,A);flecks(x,y,75,64,t,[A,Y],20,2.2,i*11)});
     card(x,y,.17*(i-.5)+.31*(1-t),.83+.52*bell(t,0,.8),coins?1:i+1)
    });break
   }
   case 258:case 267:case 260:{
    const blue=id===260,ore=id===267,iceArmor=id===258;
    if(!blue){
     // The arcane dial prefaces each secret. Its text ribbon belongs to the board UI.
     const m=1-z(.4,.6);
     fade(m,()=>at(0,-4,0,()=>{
      const pink='#ffb2f4';
      haze(0,0,141,121,'#c44ddb',.53);
      o(0,0,92,92,'#b05a965e',pink,2);o(0,0,78,78,null,pink,1.5);
      each(14,(i,a)=>at(0,0,a-.51*u,()=>{
       line(pink,1.5,-3,-85,2,-88,5,-82);line(pink,1,0,-72,0,-43);
       if(i%2===1)sparkle(0,-93,4,W,7)
      }));
      each(3,i=>at(0,0,u*2.7+2.094*i,()=>o(0,-32,47,72,null,'#ffe1f3ce',2)));
      line(pink,3,0,0,0,-81);line(pink,2,0,0,62,-29);sparkle(0,0,24,W)
     },m))
    }
    if(blue){
     const t=z(.23,.53),x=88*t,y=(104-155*t)*s;
     fade(1-z(.39,.68),()=>{
      wind(0,97*s,83,30,8*u,B,0,5.8,4);
      each(12,i=>{let f=cap(t-i*.056);mist(88*f,(104-155*f)*s,41,35,'#1956ce','#47ccff',u,(1-i/12)*.63,i*21)})
     });
     const b=bell(u,.31,.98);
     mist(x,y,131,104,'#004ef8','#1826b3',u,b);
     fade(b,()=>{
      each(5,i=>wind(x,y,68+i*8,65+i*6,u*9+i*1.14,i%2?'#15c2fe':'#3870fd',0,3.3,6));
      mist(x,y,85,72,'#18cafa',B,u,pulse(u,.55,.17));flecks(x,y,155,104,q(.35,.99),[B,C,W],103,3.1,41,8)
     })
    }else{
     const t=q(.37,.99);
     fade(bell(t,0,1),()=>{
      if(iceArmor){ice(0,33,55,t);haze(0,33,77,92,W,pulse(t,.45,.23))}
      if(ore){
       mist(0,31,79,84,'#862acf','#ed7aff',u,.96);
       each(5,(i,a)=>at(34*cos(a),34+32*sin(a),a,()=>{
        p(vert(-24,27,'#fff0fd','#bf56fa','#5e2699'),'#e7baff',1.8,0,-34,18,-11,19,17,2,33,-16,10,-16,-13);
        line(V,1.2,-16,-13,3,-12,18,-11);line(V,1.2,3,-12,2,33)
       },z(0,.49,t)))
      }
     });flecks(0,27,124,115,t,iceArmor?[W,B,C]:[M,V,W],77,3)
    }break
   }
   case 274:{
    S.forEach(d=>at(66*d,0,0,()=>{
     let t=q(d>0?.02:.2,d>0?.78:1);
     fade(bell(t,0,1),()=>{
      haze(0,0,73,88,A);o(0,0,44,61,'#ffc14c45',Y,3);
      wind(0,0,51,66,7*t,A,0,3.6,4.7);wind(0,0,38,53,7*t+3,Y,0,3.9,3.1);
      haze(0,0,45,59,Y,pulse(t,.61,.15));embers(0,43,47,98,t,W,42,2.1)
     })
    }));break
   }
   case 277:case 278:case 279:case 280:case 281:{
    // These five clips show the selection and the enchanted card returning to hand only.
    const n=id-277,choice=[0,0,0,1,1][n],t=q(.04,.52),close=z(.17,.32),returning=z(.54,.72);
    fade(1-close,()=>each(3,i=>{
     const x=(i-1)*152;
     card(x,0,0,1.52,i+1,false,i===choice)
    }));
    const X=(choice-1)*152*(1-z(.12,.41)),Y=107*z(.19,.42)-101*returning;
    fade(z(.12,.24),()=>{
     haze(X,Y,96,110,'#4442d6',.58*bell(t,.24,.93));card(X,Y,.11*bell(u,.17,.71),1.52-.96*z(.19,.43)+1.32*returning,choice+1);
     fade(bell(u,.64,1),()=>{
      each(5,i=>wind(0,Y,60+i*3,88+i*3,u*9+i*1.2,i%2?'#6d72d49e':'#8597f471',0,2.5,1.6));
      embers(0,Y+64,59,139,u*1.1,B,33,1.7,n*27)
     })
    });break
   }
   case 282:{
    const b=z(.01,.17)-z(.85,1),collapse=z(.69,.98),R=1-collapse;
    fade(b,()=>at(0,0,0,()=>{
     haze(0,0,345,173,'#24005a');mist(0,0,252,135,'#3c025f','#8300d3',u,.96);
     each(15,i=>{
      const k=r(i),x=198*cos(7*k+u*2),y=85*sin(7*k+u*2);
      haze(x,y,73,48,i%2?'#9814e3':'#110024',.78)
     });
     each(13,i=>wind(16*sin(i+u*6),12*cos(i-u*6),100+i*14,64+i*6,u*3+2*i,i%2?'#ce19fc45':'#40006d83',0,2.4,10));
     o(0,0,95,60,sphere(0,0,95,'#000009','#090019','#1a003a00'));
     each(129,i=>{
      let a=i*1.73+.7*u,f=r(4+i);
      let x=295*f*cos(a),y=139*f*sin(a),v=.55+r(i+8)*1.3;
      if(i%12===0)sparkle(x,y,v*3,W);else o(x,y,v,v,i%3?V:W)
     });
     fade(bell(u,.09,.36),()=>S.forEach(d=>{
      let a=q(.04,.35);haze(33*d,0,51,47,'#f90044');
      each(10,i=>o(34*d+24*cos(i+a),19*sin(i*1.4+a),9,9,'#e70038'))
     }));
     const f=z(.29,.46)-z(.74,.97);
     fade(f,()=>{
      haze(0,0,237,147,'#6d47fc');haze(0,0,143,103,'#55d7ff');
      haze(0,0,356,18,'#d06dff');haze(0,0,286,10,W);
      const w=49+39*pulse(u,.4,.06);
      sparkle(0,0,223,W,w);o(0,0,w*.43,w*.43,W);haze(0,0,w,w,W)
     })
    },R));
    haze(0,0,80,73,W,pulse(u,.966,.022));break
   }
  }
  g.restore();
  function ice(x,y,w,t){
   // Translucent facets with a fractured rim, locked to the oval.
   at(x,y,0,()=>{
    const a=w*1.26;
    o(0,0,w,a,'#80dafa5e','#cef7ff',1.5);
    each(13,(i,angle)=>at(0,0,angle,()=>{
     const r0=1/hypot(cos(angle)/a,sin(angle)/w),k=6+12*r(i+5);
     p(i%2?'#a2def5ac':'#69ccefbd','#defaff',1,-w*.24,-r0,0,-r0-k,w*.23,-r0,-.11*w,-r0+k);
     if(i%3===0)line('#dcffffdb',1.4,0,-r0,-6,-r0+14,3,-r0+24)
    }));
    haze(-5,0,w,a,'#c2faff',bell(t,.17,.8))
   })
  }
 }
 return {keys,paint}
})();
