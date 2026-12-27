// Hand-painted props. Coordinates are upright for either player.
const StageWorkshop=(()=>{
 const keys='automaton clockwork airship spyglass anchor lantern ossuary scales roulette conjurer banquet skillet minecart jackbox toadstool'.split(' ');
 const {sin,cos,PI,min,max,abs,pow}=Math,T=2*PI,S=[-1,1],K='#271622',D='#553026',W='#fff5d0',A='#fbc768',R='#cd3841',C='#49cfca';
 const clamp=x=>min(1,max(0,x));
 function paint(key,g,u,s,P,seed,detail=1){
  if(!(u>0&&u<1)||!keys.includes(key))return;
  const [dark,m,l,h]=P,rand=i=>(Math.imul((seed+1871*i)^83347,2654435761)>>>0)/4294967296;
  const q=(a,b)=>clamp((u-a)/(b-a)),z=(a,b)=>.5-.5*cos(PI*q(a,b)),inset=1-z(0,.4),exit=z(.7,1),pop=sin(PI*q(.42,.8)),beat=sin(T*3*u),shake=sin(T*5*(u-.45))*pow(1-q(.45,.77),2)*+(u>.45);
  const each=(n,f)=>{for(let i=0;i<n;i++)f(i,i*T/n)};
  function at(x,y,a,f,w=1,b=w){g.save();g.translate(x,y);g.rotate(a);g.scale(w,b);f();g.restore()}
  function fade(k,f){if(k>0){g.save();g.globalAlpha*=min(1,k);f();g.restore()}}
  function grad(x,y,X,Y,...cs){const v=g.createLinearGradient(x,y,X,Y);cs.forEach((c,i)=>v.addColorStop(i/(cs.length-1),c));return v}
  const metal=(a,b,x=0)=>grad(x,a,x,b,'#fff3a9','#e69638','#9d4b24','#ffcf61','#804125');
  const iron=(a,b)=>grad(0,a,0,b,'#e6f6ef','#96aeb3','#425770','#202439','#6c8799');
  const wood=(a,b)=>grad(0,a,0,b,'#efac65','#ab532c','#74311f','#a84a27','#542121');
  const silk=(a,b)=>grad(0,a,0,b,h,l,m,dark);
  function ink(c,b,w){if(c){g.fillStyle=c;g.fill()}if(b){g.lineWidth=w;g.strokeStyle=b;g.stroke()}}
  function oval(x,y,w,b,c,o=K,v=2){g.beginPath();g.ellipse(x,y,w,b,0,0,T);ink(c,o,v)}
  function box(x,y,w,b,c,r=3,o=K,v=2){g.beginPath();r=min(r,w/2,b/2);g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+b,r);g.arcTo(x+w,y+b,x,y+b,r);g.arcTo(x,y+b,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();ink(c,o,v)}
  function path(c,b,v,...p){g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;){let k=p[i++];if(Array.isArray(k)){if(k.length===4)g.quadraticCurveTo(...k);else g.bezierCurveTo(...k)}else g.lineTo(k,p[i++])}if(c)g.closePath();ink(c,b,v)}
  const line=(c,v,...p)=>path(null,c,v,...p),poly=(c,...p)=>path(c,K,2,...p);
  function bolt(x,y,r=2.5){oval(x,y,r,r,A,D,1);oval(x-1,y-1,r*.5,r*.4,W,null)}
  function gem(x,y,r,c=l){poly(c,x,y-r,x+r*.76,y,x,y+r,x-r*.76,y);path('#ffffff93',null,0,x,y-r*.7,x,y+1,x-r*.55,y);path('#28193666',null,0,x,y+r*.78,x,y-1,x+r*.53,y)}
  function gear(x,y,r,a,n=10){at(x,y,a,()=>{
   let p=[];each(n,(i,t)=>{for(const f of [0,.16,.62,.78]){let d=f===0||f===.78?r*.76:r;p.push(d*cos(t+T*f/n),d*sin(t+T*f/n))}});
   poly(metal(-r,r),...p);oval(0,0,r*.59,r*.59,D,K,1.4);each(4,(i,t)=>line(A,2,0,0,r*.56*cos(t),r*.56*sin(t)));bolt(0,0,r*.25)
  })}
  function steam(x,y,d=0,drift=0){
   each(detail<.7?4:8,i=>{let t=(i/8+u*1.8+d)%1,r=3+t*10;
    fade((1-t)*.8,()=>oval(x+drift*t+sin(t*7+d)*5,y-t*49,r,r*.85,'#fff5d6','#ad9c98',1))})
  }
  function shade(w=93,y=63){oval(0,y,w,8,'#1d0d2190',null);oval(0,y,w*.72,5,'#1a0b1a90',null)}
  function chain(x,y,X,Y,n,slack=0){
   each(n+1,i=>{const t=i/n;at(x+(X-x)*t,y+(Y-y)*t+slack*sin(PI*t),Math.atan2(Y-y+slack*PI*cos(PI*t),X-x),()=>{
    const r=Math.hypot(X-x,Y-y+slack*PI*cos(PI*t))/n*.67;
    for(const [c,w] of [[K,4],[A,1.8]])oval(0,0,r,i%2?1.6:4,null,c,w)
   })})
  }
  g.save();g.globalCompositeOperation='source-over';g.globalAlpha*=q(0,.13)*(1-q(.8,1));g.lineCap='round';g.lineJoin='round';
  switch(key){
   case 'automaton':{
    g.translate(s*(exit*235-inset*206),0);shade(69);
    S.forEach(d=>at(23*d+9*cos(8*PI*u),51-max(0,sin(8*PI*u)*d)*9,0,()=>{
     box(-9,-24,18,26,iron(-24,0));box(-19,-6,38,17,metal(-6,11),7);box(-20,6,40,6,K)
    }));
    at(0,-4-3*abs(beat),-.06*beat,()=>{
     box(-76,-5,52,8,metal(-5,3));at(-81,0,0,()=>S.forEach(d=>{oval(0,d*11,9,11,null,K,9);oval(0,d*11,9,11,null,A,5)}),1,.19+.81*abs(cos(u*9)));
     S.forEach(d=>at(d*37,1,d<0?.44:-.55-z(.21,.4)*(1.68+.4*sin(40*u)),()=>{
      box(-9,-5,18,36,iron(-5,31));each(4,i=>line(K,1.5,-9,i*6,9,i*6));oval(0,0,10,10,metal(-10,10));bolt(0,0);
      poly(metal(22,43),-8,22,8,22,14,36,8,45,5,33,-5,33,-9,45,-14,36)
     }));
     box(-33,-9,66,49,silk(-9,40),10);box(-24,-3,48,34,iron(-3,31),7);gear(-6,13,15,u*11);gear(11,7,8,-u*21,7);
     line(K,4,0,-41,6*beat,-64);oval(6*beat,-65,6,6,R);box(-43,-53,86,47,metal(-53,-6),12);box(-35,-45,70,30,K,9);
     S.forEach(d=>{oval(17*d,-31,12,12,iron(-43,-19));oval(17*d,-31,8,8*(1-.93*pow(abs(sin(9*u)),30)),C);oval(17*d-2,-34,3,2,W,null);bolt(37*d,-12)});
     line(D,3,-8,-11,8,-11)
    });break
   }
   case 'clockwork':{
    const open=z(.08,.39)-z(.69,.94);g.translate(46*open,-130*inset-135*exit);g.rotate(.12*beat+.9*inset-.7*exit);
    chain(3,-77,115,-110,20,46+beat*8);
    oval(0,-69,12,11,null,K,7);oval(0,-69,12,11,null,A,3);box(-13,-67,26,15,metal(-67,-52));
    oval(0,0,62,62,metal(-62,62));oval(0,0,55,55,D);oval(0,0,51,51,grad(0,-50,0,51,'#eed295',W,'#c4945c'));
    each(60,i=>at(0,0,i*T/60,()=>line(K,i%5?1:3,0,-48,0,i%5?-45:-39)));
    gear(-13,19,13,-u*18);gear(8,22,10,u*27,8);gear(21,12,8,-u*36,7);
    for(const [t,n] of [[1.3-u*4,27],[1.35-z(.17,.8)*13,42]])at(0,0,t,()=>poly(R,0,-n,4,-10,0,8,-4,-10));bolt(0,0,6);
    if(abs(1-1.88*open)<.08)line(D,4,-60,-59,-60,59);at(-60,0,0,()=>{
     oval(60,0,60,61,metal(-61,61));oval(60,0,52,53,silk(-53,53));oval(60,0,44,45,null,A,2);
     each(12,(i,t)=>bolt(60+48*cos(t),48*sin(t)));gear(60,0,36,u*3);gem(60,0,18,C)
    },1-1.88*open,1);box(-63,-16,8,32,metal(-16,16));break
   }
   case 'airship':{
    g.translate((exit*325-inset*288)*s,-65*exit+beat*5);g.scale(s,1);g.rotate(.09*inset-.23*exit-.035*beat);
    S.forEach(d=>{poly(silk(-49,30),-67,-18,-123,-18+d*36,-116,-17+d*6,-88,-16);line(D,3,d*64,1,d*29,42);line(K,2,d*29,-7,d*14,41)});
    steam(-53,38,0,-88);box(-67,37,44,8,iron(37,45));
    at(-67,41,0,()=>S.forEach(d=>oval(0,d*11,5,14,metal(-22,22))),1,.12+.88*abs(sin(u*44)));bolt(-67,41,5);
    poly(wood(34,61),-45,34,48,34,37,54,25,61,-26,61,-39,54);box(-47,32,96,8,metal(32,40));
    each(5,i=>{oval(-28+i*14,49,5,5,C);oval(-29+i*14,48,1.8,1.8,W,null)});
    oval(0,-19,103,47,silk(-66,28));
    for(let i=-3;i<=3;i++){const x=i*26,a=47*Math.sqrt(1-x*x/10609);line(D,4,x,-19-a,[x*1.46,-19,x,-19+a]);line(A,1.7,x,-19-a,[x*1.46,-19,x,-19+a])}
    line(K,6,-102,-19,[0,8,102,-19]);line(A,3,-102,-19,[0,8,102,-19]);oval(0,-9,22,22,metal(-31,13));gear(0,-9,17,u*6);gem(0,-9,8,C);oval(101,-19,6,13,metal(-32,-5));break
   }
   case 'spyglass':{
    const roll=10+91*(z(.02,.35)-z(.73,1));
    at(0,11,-.08,()=>{
     shade(roll,46);box(-roll,-46,2*roll,89,grad(0,-46,0,43,'#d19058',W,'#efc987','#b26b3f'));
     g.save();g.beginPath();g.rect(-roll,-45,2*roll,85);g.clip();
     path('#8eb5a6',D,1.5,-110,-45,-21,-45,-29,-28,-66,-18,-50,-8,-63,3,-42,17,-73,27,-80,43,-110,43);
     path('#88b7af',D,1.5,17,45,41,19,60,17,68,5,110,6,110,45);
     for(let i=0;i<4;i++)line('#dce4bb',1,-91,i*12-29,[-86,i*12-34,-81,i*12-29]);
     each(24,i=>{if(i/24<q(.1,.54))oval(-51+i*5,28-2.2*i+sin(i*.48)*7,1.8,1.6,D,null)});
     at(-69,11,0,()=>{oval(0,0,15,15,null,D,1);each(4,(i,t)=>at(0,0,t,()=>path(i%2?D:W,D,1,-4,0,0,-20,4,0)))});
     if(u>.32)at(70,-28,.2,()=>S.forEach(d=>line(R,5,-8,-9*d,8,9*d)),z(.32,.47)+pop*.32);
     g.restore();S.forEach(d=>{box(roll*d-8,-51,16,98,grad(-8+roll*d,0,roll*d+8,0,'#a6623a',W,'#bc783c'));oval(roll*d,-50,8,3,D);oval(roll*d,46,8,3,A)})
    });
    at(-48+150*inset,25-136*inset+80*exit,-.47+.24*beat+.55*exit,()=>{
     const ext=36*(z(.18,.44)-z(.71,.9));
     for(let i=0;i<3;i++){
      const x=i*(9+ext),a=10+i*5;
      box(x,-a,44,a*2,i===1?silk(-a,a):metal(-a,a));box(x,-a-2,8,a*2+4,metal(-a-2,a+2));
      each(4,j=>line('#58322f',1,x+14+j*4,-a,x+14+j*4,-a+6))
     }
     let x=62+2*ext;box(-9,-7,11,14,iron(-7,7));box(x-10,-24,14,48,metal(-24,24));
     oval(x+4,0,9,24,metal(-24,24));oval(x+5,0,7,20,grad(0,-20,0,20,W,C,'#135479','#19355a'));oval(x+6,-9,2.5,6,W,null)
    });break
   }
   case 'anchor':{
    const pull=150*exit+177*inset;
    at(-7*beat,-pull+12*shake,.22*sin(10*u),()=>{
     chain(0,-57,15,-158,10,2);oval(0,-54,14,14,null,K,13);oval(0,-54,14,14,null,A,7);
     poly(iron(-43,61),-9,-43,9,-43,11,35,[42,34,63,5],49,4,85,-15,84,24,75,15,[54,54,12,57],0,70,-12,57,[-54,54,-75,15],-84,24,-85,-15,-49,4,-63,5,[-42,34,-11,35]);
     line('#cee3eb',3,-75,0,[-45,46,0,44],-3,-29);line('#cee3eb',2,0,45,[50,46,76,1]);
     box(-57,-39,114,17,wood(-39,-22));S.forEach(d=>{box(46*d-5,-42,10,22,metal(-42,-20));bolt(34*d,-30)});
     for(let i=0;i<5;i++){line(D,6,-14,-37+i*6,14,-43+i*6);line('#ebc885',3,-14,-37+i*6,14,-43+i*6)}
     line('#af8439',4,11,-20,[55,-10,-23,34,38,37])
    });
    each(11,i=>{const p=q(.38+rand(i)*.07,.81);fade(1-p,()=>oval((i%2?1:-1)*(42+rand(i+2)*93*p),24+80*p-100*sin(p*PI)*rand(i+4),2+3*rand(i+5),5,C,'#235176',1))});
    const leap=q(.18,.63);
    at(-165+leap*239,9-81*sin(leap*PI)-pull,.6*sin(T*leap)+.28*sin(38*u),()=>{
     at(-23,0,sin(42*u)*.48,()=>poly('#ff925a',3,0,-16,-13,-11,0,-16,13));poly('#ea7538',-12,-8,-4,-20,8,-9);
     oval(0,0,24,13,grad(0,-12,0,13,'#16486a',C,W));oval(12,-3,5,5,W);oval(14,-3,2,2,K,null);poly('#ee8847',-5,4,-13,15,3,6);line(K,2,22,3,16,4)
    });break
   }
   case 'lantern':{
    const rise=z(.3,.73);
    function spirit(x,y,a,r){
     at(x,y,a,()=>{
      path(grad(0,-20,0,21,W,'#91fddd','#51b7c5'),K,2,-16,8,[-24,-33,23,-33,16,5],[13,15,24+beat*4,18],[-2,28,-16,8]);
      S.forEach(d=>oval(6*d,-3,2.6,5,K,null));oval(1,5,2.4,3.4,'#2b4c62',null);line(W,3,-11,-9,[-10,-13,-6,-14])
     },r)
    }
    at(0,-144*inset+90*exit,.4*sin(10*u)*(1-u)+.07,()=>{
     chain(0,-63,21,-157,10);oval(0,-58,17,17,null,K,8);oval(0,-58,17,17,null,A,3);
     poly(grad(0,-32,0,43,'#214258','#51b4b7','#a9f9dc','#264156'),-38,-30,38,-30,31,42,-31,42);
     S.forEach(d=>{line(K,9,39*d,-27,30*d,41);line(A,2,39*d,-27,30*d,41);line(W,2,28*d,-20,23*d,5)});
     poly(iron(-54,-23),-46,-25,-33,-36,-9,-48,-8,-54,8,-54,9,-48,33,-36,46,-25);
     box(-45,-30,90,8,metal(-30,-22));gem(0,-37,10);box(-38,37,76,10,metal(37,47));
     poly(iron(46,65),-33,46,33,46,25,56,9,59,0,68,-9,59,-25,56);gem(0,49,9,C);
     at(-34,-19,0,()=>{box(0,0,67,53,null,2,D,5);line(A,2,33,0,33,53);line(A,2,0,27,67,27);bolt(60,26,4)},1-1.85*z(.21,.45),1)
    });
    S.forEach(d=>fade(rise,()=>spirit(107*d*rise,-27*rise+11*sin(16*u+d),d*.22,.67*rise)));
    spirit(12*sin(14*u)+45*rise,6-53*rise-72*exit+4*beat-144*inset,-.22*beat,1+rise*.34);break
   }
   case 'ossuary':{
    const swing=z(.21,.51)-z(.7,.94);
    g.translate(0,143*inset+126*exit);shade(112,66);
    path('#100f24',K,4,-76,59,-76,-28,[-4,-98,76,-28],76,59);
    S.forEach(d=>at(0,0,0,()=>{
     each(4,i=>{let y=29-i*26;box(69,y,27,26,iron(y,y+26));line('#495267',1.5,71,y+7,83,y+13,76,y+21)});
     box(62,49,41,16,iron(49,65));box(60,-48,43,15,iron(-48,-33));poly(iron(-69,-48),68,-48,72,-69,83,-53,94,-64,99,-48);
     at(66,-31,0,()=>{
      path(wood(-32,93),K,3,0,0,[-34,-25,-66,-23],-66,88,0,88);
      each(4,i=>line('#592621',2,-8-i*16,-2-i*4,-8-i*16,86));
      for(let y of [4,62]){box(-63,y,63,12,iron(y,y+12));each(3,i=>bolt(-11-i*20,y+6))}
      oval(-53,38,7,9,null,A,3);bolt(-53,30,5)
     },1-.98*swing,1);
     fade(swing,()=>{
      at(23,4,.3,()=>{oval(0,0,12,5,C,'#4c8589');oval(0,0,3,5,K,null)});
      each(3,i=>at(46-i*9,33+sin(i*3+u*15)*5,.32,()=>{box(-4,-6,8,18,W,4);box(-4,9,8,12,'#cdb998',4)}))
     })
    },d,1));
    path(iron(-67,-39),K,3,-72,-31,[-6,-103,72,-31],59,-21,[0,-73,-59,-21]);
    at(0,-45-4*shake,0,()=>{
     path(grad(0,-26,0,27,W,'#f4e3bb','#998278'),K,3,-24,6,[-42,-41,42,-41,24,6],14,12,14,23,-14,23,-14,12);
     S.forEach(d=>at(d*12,-1,-d*.25,()=>{oval(0,0,9,8,K);oval(0,1,2+3*swing,3,C,null)}));poly(K,0,5,3,11,-3,11);each(3,i=>line(D,2,i*7-7,17,i*7-7,23))
    });break
   }
   case 'scales':{
    g.translate(0,137*inset+132*exit);shade(110,66);
    box(-10,-48,20,103,metal(-48,55));box(-44,53,88,12,wood(53,65));box(-33,43,66,12,metal(43,55));gem(0,28,11);
    const a=.26*cos(14*u)*(.9-.6*z(.51,.81));
    S.forEach(d=>{
     const x=86*d*cos(a),y=-32+86*d*sin(a);
     line(K,9,0,-32,x,y);line(A,5,0,-32,x,y);bolt(x,y,6);
     at(x,y,0,()=>{
      for(let sign of S){line(D,3,0,1,31*sign,65);line(A,1.5,0,1,31*sign,65)}
      if(d===1){
       each(3,i=>each([3,6,4][i],j=>{let k=64-j*5-(1-z(.1+j*.045,.25+j*.045))*84;oval(i*15-15,k,10,4,metal(k-4,k+4),D,1.1)}))
      }else at(0,46-74*(1-z(.15,.46)),0,()=>{
       path(grad(0,-17,0,18,'#ffbd90',R,'#94152d'),K,2,0,-9,[-21,-32,-34,-3,0,18],[34,-3,21,-32,0,-9]);oval(-10,-9,4,3,W,null)
      },1+pop*.17);
      path(metal(64,84),K,2,-34,64,[-27,88,27,88,34,64]);box(-35,62,70,6,metal(62,68))
     })
    });gear(0,-32,18,a);gem(0,-32,11);poly(metal(-67,-48),-14,-49,-21,-64,-7,-57,0,-70,8,-57,21,-64,14,-49);break
   }
   case 'roulette':{
    const spin=pow(1-q(.03,.68),2),a=-spin*18+Math.floor(rand(7)*12)*T/12;
    g.translate(0,122*inset+147*exit);shade(101,68);
    S.forEach(d=>at(0,0,0,()=>{
     path(silk(-37,54),K,2,29,-32,[64,-51,111,-22,125,-43],115,-9,127,11,[103,33,61,4,37,47]);
     line(A,3,33,34,[80,-7,94,28,120,8]);poly(wood(20,66),32,23,45,11,81,62,52,62);
     box(45,56,48,10,metal(56,66));gem(82,-9,12,A)
    },d,1));
    oval(0,0,66,66,wood(-66,66),K,3);oval(0,0,60,60,metal(-60,60));oval(0,0,54,54,K);
    each(12,(i,t)=>at(0,0,a+t,()=>{
     poly([R,'#2c506b','#418d79','#62385c'][i%4],0,0,-14,-52,[0,-56,14,-52]);
     if(i%3===0)gem(0,-33,11,A);
     if(i%3===1){oval(0,-34,8,8,W);S.forEach(d=>oval(3*d,-35,2,3,K,null));box(-4,-30,8,5,W,1)}
     if(i%3===2){oval(0,-34,8,8,metal(-42,-26));bolt(0,-34)}
     bolt(15,-54,3.5)
    }));
    gear(0,0,22,-a);gem(0,0,12,C);
    at(0,-68,.42*sin(94*u)*pow(spin,.34),()=>{poly(metal(-8,23),-10,0,0,-8,10,0,0,23);bolt(0,0,4)});
    at(0,0,T*2*spin,()=>{oval(0,-48,5,5,W,D,1.5);oval(-1,-49,2,2,'#ffffff',null)});break
   }
   case 'conjurer':{
    g.translate(0,119*inset+124*exit);shade(76);
    const fan=z(.14,.5)-z(.67,.91);
    each(4,i=>{
     const d=i<2?-1:1,outer=i===0||i===3;
     at(d*(outer?106:66)*fan,11-(outer?19:53)*fan,(outer?.65:.36)*d*fan+(1-fan)*T,()=>{
      box(-19,-27,38,54,W,5);box(-16,-24,32,48,null,3,'#bd915d',1);
      const col=i%2?R:'#261c39';oval(-12,-19,2.6,2.6,col,null);oval(12,19,2.6,2.6,col,null);
      if(i===1)path(col,null,0,0,-6,[-14,-24,-23,0,0,14],[23,0,14,-24,0,-6]);
      if(i===3)gem(0,0,14,R);
      if(i===2)path(col,null,0,0,-14,[-23,4,-11,14,0,5],[11,14,23,4,0,-14]);
      if(!i){oval(0,-8,7,7,col,null);S.forEach(d=>oval(6*d,2,7,7,col,null))}
      if(!(i%2))path(col,null,0,-5,13,0,0,5,13)
     })
    });
    poly(grad(-42,0,42,0,K,'#5f4568','#362548',K),-45,11,45,11,35,58,[4,67,-35,58]);
    path(silk(20,44),K,2,-44,19,[0,31,44,19],41,37,[0,48,-41,37]);gem(0,34,12,A);
    oval(0,12,63,13,'#3d2b51');oval(0,11,45,8,K);
    const hop=z(.26,.48)-z(.66,.83);
    g.save();g.beginPath();g.rect(-48,-100,96,115);g.clip();
    at(0,52-76*hop-9*pop,.13*beat,()=>{
     S.forEach(d=>at(d*12,-10,d*(.24+.14*sin(24*u)),()=>{oval(0,-18,9,23,W);oval(0,-18,4,17,'#ec9192',null)}));
     oval(0,0,27,23,W);
     S.forEach(d=>{oval(d*10,-4,4,6,K,null);oval(d*10-1,-6,1.6,1.8,W,null);oval(d*16,4,5,3,'#f3b6a4',null);line(D,1.5,d*5,7,[d*1,12,0,6]);oval(d*21,35,9,8,W)});
     poly('#ef9080',-4,3,4,3,0,7);poly(R,-13,21,0,25,13,21,13,34,0,29,-13,34);bolt(0,27,5)
    });g.restore();break
   }
   case 'banquet':{
    shade(115,66);
    const roll=1-z(0,.3);
    at(163*roll-161*exit,-12,2*PI*(roll-exit),()=>{
     oval(0,0,56,56,wood(-56,56));oval(0,0,51,51,iron(-51,51));oval(0,0,45,45,wood(-45,45));
     each(7,i=>{let x=(i-3)*12,y=Math.sqrt(45*45-x*x);line(D,2,x,-y,x,y);line('#e99b5b',1,x+3,-y+4,x+3,y-5)});
     each(12,(i,t)=>bolt(48*cos(t),48*sin(t),2.4));
     path(metal(-34,-4),D,1,0,-40,5,-31,20,-25,13,-12,0,-6,-13,-12,-20,-25,-5,-31);gem(0,-23,9);
     box(-19,-3,38,7,metal(-3,4));box(-4,2,8,12,metal(2,14));oval(0,18,12,12,iron(6,30));oval(0,18,6,6,K);
     fade(q(.29,.36)*(1-q(.45,.55)),()=>{S.forEach(d=>path('#ffb328',D,1,0,13,[21*d,-5,30*d,20],21*d,22,[14*d,8,0,21]))})
    });
    const cheers=z(.22,.46)-z(.5,.8);
    S.forEach(d=>at(d*(83-49*cheers+185*(inset+exit)),37-22*cheers,d*(-.36*cheers+.04*beat),()=>{
     oval(27,1,15,20,null,K,13);oval(27,1,15,20,null,A,8);
     box(-23,-26,48,55,grad(-23,0,25,0,'#984628','#ffd957','#de761f','#87331d'),6);
     each(3,i=>{let x=i*14-13;line('#ffffff7c',3,x,-10,x,17);bolt(x,20,2)});
     box(-25,23,52,8,iron(23,31));box(-25,-26,52,8,iron(-26,-18));
     box(-24,-30,50,12,W,5);box(-16,-26,9,16+pop*15,W,4,W,1);
     each(6,i=>{const x=i*8-20,y=-29-6*sin(i*2+u*17);oval(x,y,7,7+pop*3,W,null);oval(x-2,y-3,2,2,'#fff',null)})
    },d,1));
    each(12,i=>{const f=q(.44,.73);fade(pop,()=>oval((rand(i)-.5)*131*f,-27-62*sin(f*PI)*rand(i+5)+49*f*f,2+4*rand(i),4,i%3?W:A,D,1))});break
   }
   case 'skillet':{
    const lift=sin(PI*q(.26,.72));
    g.translate(-205*inset*s+213*exit*s,0);g.scale(s,1);shade(100,63);
    at(-23,33-9*lift,.18*beat-.06-.17*shake,()=>{
     box(45,-7,87,14,iron(-7,7));box(91,-12,69,24,wood(-12,12),11);bolt(142,0,5);box(89,-11,11,22,metal(-11,11));
     path(iron(0,25),K,3,-74,-6,-63,17,[-33,38,44,37,65,15],74,-6);
     oval(0,-6,74,25,iron(-31,19));oval(0,-6,67,20,'#303045');oval(0,-4,55,15,'#493a3b',null);
     each(7,i=>oval(-43+14*i,-4+sin(i*2+u*12)*6,2+rand(i)*2,1.5,A,null))
    });
    steam(-42,3,.2,-32);steam(19,7,.4,19);
    each(14,i=>{
     const p=q(.27+rand(i)*.08,.8);
     fade(sin(p*PI),()=>at(-24+(rand(i+1)-.5)*183,15-(43+rand(i)*72)*sin(p*PI),p*16+i,()=>box(-6,-3,12,6,i%3?'#88b837':R,2,K,1.2)))
    });
    at(-24+16*lift,22-74*lift-5*shake,.18*beat+2*PI*z(.28,.72),()=>{
     path(grad(0,-24,0,24,'#fffdf4',W,'#e6b369'),D,2,-41,11,[-67,-4,-36,-24,-19,-20],[-3,-31,18,-24,25,-17],[57,-14,57,7,38,14],[19,17,7,34,-9,20],[-32,26,-41,11]);
     oval(0,-4,18,16,grad(0,-19,0,12,'#ffec6d','#ffb623','#e77a16'),'#ba6038');oval(-5,-12,6,3,W,null);
     each(6,i=>oval(i*12-26,12+sin(i*4)*5,1,1,D,null))
    },1,.55+.43*lift);break
   }
   case 'minecart':{
    const x=s*(exit*350-inset*339);
    g.translate(0,4);g.rotate(-.065*s);
    each(11,i=>{let k=(i*38+380-u*380)%418-209;box(k,51,17,17,wood(51,68))});box(-223,53,446,7,iron(53,60));
    at(x,1.7*beat,.034*beat,()=>{
     S.forEach(d=>{oval(42*d,37,17,17,iron(20,54));gear(42*d,37,14,u*25)});
     each(9,i=>{
      const t=q(.36+rand(i)*.14,.86),lift=sin(t*PI);
      at((i-4)*13-125*t*t*+(i%3===0),-27-14*rand(i)-lift*(i%3?13:44),sin(i*3)*.57+lift*i*.4,()=>{
       const c=[C,'#e95061',A,l][i%4];poly(c,-12,-11,0,-23,11,-10,10,13,-11,13);path('#ffffff93',null,1,-12,-11,0,-23,-3,-9,-6,11,-11,13);path('#2a163958',null,1,0,-23,11,-10,10,13,4,13,3,-10);line(W,2,-8,-11,-4,-15)
      },1-.98*t*t*+(i%3===0))
     });
     poly(wood(-24,30),-77,-23,77,-23,58,33,-58,33);line(D,3,-67,7,67,7);box(-82,-29,164,12,iron(-29,-17));box(-62,24,124,10,iron(24,34));
     S.forEach(d=>at(55*d,3,.28*d,()=>{box(-7,-27,14,53,iron(-27,26));bolt(0,-18);bolt(0,18)}));
     poly(metal(-21,26),-26,-7,0,-21,26,-7,23,15,0,26,-23,15);gem(0,2,15);
     box(66,-17,16,29,metal(-17,12));oval(76,-3,9,10,W);steam(-73,-15,0,-64);
     each(8,i=>{let t=(u*4+rand(i))%1;fade(1-t,()=>oval(-49-t*84,46-sin(t*PI)*24*rand(i+6),2.5,2,A,null))})
    },s,1);break
   }
   case 'jackbox':{
    const open=z(.22,.42)-z(.71,.96),spring=open*(90+11*shake+4*beat);
    g.translate(0,143*inset+121*exit);g.rotate(.09*shake+.04*beat);g.scale(.96,.96);shade(86,66);
    at(-53,7,-1.94*open,()=>{
     box(-3,-16,113,20,wood(-16,4));box(-6,-15,119,6,metal(-15,-9));box(45,-14,18,17,metal(-14,3));bolt(54,-6)
    });
    at(53,35,0,()=>{
     line(K,8,0,0,22,0,22,23*sin(u*21),41,23*sin(u*21));line(A,4,0,0,22,0,22,23*sin(u*21),41,23*sin(u*21));
     oval(42,23*sin(u*21),8,9,R)
    });
    g.save();g.beginPath();g.rect(-100,-132,200,144);g.clip();
    each(6,i=>{const x=beat*i*1.5,y=9-(spring-58)*i/5;oval(x,y,14,4,null,K,5);oval(x,y,14,4,null,'#b5c9da',2)});
    at(beat*10,39-spring,.17*beat,()=>{
     each(7,i=>oval((i-3)*10,25-abs(i-3)*3,8,9,i%2?R:W));
     S.forEach(d=>{oval(28*d,0,9,13,'#e04734');oval(31*d,-9,7,8,'#e04734')});
     oval(0,0,28,25,grad(0,-25,0,25,W,'#ffd8af','#e29475'));
     S.forEach(d=>{oval(10*d,-3,3,5,K,null);oval(17*d,8,5,4,'#dc6260',null)});
     line(K,2,-9,10,[0,22,9,10]);oval(0,4,7,7,R);oval(-2,1,2,2,W,null);
     path(silk(-39,-12),K,2,-29,-12,[-33,-53,7,-42,8,-23],[32,-53,48,-25,49,-13],[36,-24,30,-21,28,-12]);
     box(-31,-19,62,9,metal(-19,-10));S.forEach(d=>{line(K,2,28*d,-16,45*d,-16);bolt(45*d,-16,6)});gem(0,-15,8,R)
    });g.restore();
    box(-52,5,104,57,wood(5,62));box(-45,11,90,44,silk(11,55));
    each(5,i=>{let x=i*18-45;path('#ffffff5b',null,1,x,12,x+16,12,x+9,54)});
    for(let y of [4,54]){box(-56,y,112,10,metal(y,y+10));S.forEach(d=>bolt(47*d,y+5))}
    oval(0,33,19,19,metal(14,52));let pts=[];each(10,(i,t)=>{const r=i%2?7:14;pts.push(sin(t)*r,33-cos(t)*r)});poly(R,...pts);break
   }
   case 'toadstool':{
    const grow=z(.06,.39)-z(.77,1);shade(93,67);
    function mushroom(x,y,r,a,d){
     let b=z(.11+d,.39+d)-z(.71+d,.91+d);
     if(b<=0)return;
     at(x,y,a+beat*.04,()=>{
      path(grad(-26,0,26,0,'#844837','#ffe1a1',W,'#9e613d'),K,2,-34,0,[-39,-26,-11,-33,-19,-82],18,-82,[10,-41,38,-26,33,0],[12,10,-34,0]);
      box(-27,-22,54,12,metal(-22,-10));S.forEach(k=>bolt(k*18,-16));gear(0,-22,16,u*7);
      S.forEach(k=>{box(k*44-8,-67,16,43,metal(-67,-24));box(k*44-11,-40,22,9,iron(-40,-31));steam(k*44,-67,d,k*37)});
      at(0,-68-7*shake,0,()=>{
       oval(0,0,71,15,metal(-15,15));each(15,i=>{const x=(i-7)*9;line(D,1.3,x*.73,-2,x,Math.sqrt(1-x*x/5041)*14)});
       path(grad(0,-58,0,6,'#ffca6a',d?m:'#e54c39',d?dark:'#8b2734'),K,3,-72,1,[-56,-76,51,-82,72,1],[32,-8,-21,-9,-72,1]);
       each(5,i=>at((i-2)*22,-38+abs(i-2)*10,(i-2)*.38,()=>{
        oval(0,0,9,7,metal(-7,7));oval(0,0,5,4,i%2?C:W,D,1);oval(-2,-1,2,2,W,null)
       }));
       line(A,4,-70,0,[0,-13,70,0]);each(7,i=>bolt((i-3)*21,abs(i-3)*2-6,3));
       box(-10,-62,20,8,metal(-62,-54));oval(0,-66,7,6,C);steam(0,-69,d,12)
      },.13+.87*b,1)
     },r*b,r*(b+shake*.06))
    }
    mushroom(0,61,1,0,0);mushroom(-65,63,.62,-.49,.06);mushroom(67,64,.48,.53,.1);
    each(10,i=>{let t=q(.38+rand(i)*.15,.97);fade(sin(t*PI)*grow,()=>at((i%2?1:-1)*(47+t*87*rand(i+3)),21-79*t-41*sin(PI*t)*rand(i),t*9,()=>{oval(0,0,4,6,A,D,1);oval(-1,-2,1,2,W,null)}))});break
   }
  }
  g.restore()
 }
 return {keys,paint}
})();
