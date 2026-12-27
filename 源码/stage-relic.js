// Local coordinates run from the impact point toward the opposing row.
const RelicActs=(()=>{
 const keys='blade hammer crown clock forge cannon shield scroll coin portal prism totem chain mask lantern dice'.split(' ');
 const {sin,cos,PI,abs,min,max}=Math,T=2*PI,cl=x=>max(0,min(1,x)),ease=t=>1-(1-cl(t))**3;
 function paint(key,g,u,s,P,seed){
  if(u<=0||u>=1)return;
  const [D,M,L,H]=P,W='#fffbe7',B='#613324',A='#ffcf6e',S=[-1,1],r=i=>((Math.imul((seed+i*827)^13619,2654435761)>>>0)/4294967296);
  const t=cl(u/.45),hit=t**3,f=cl((u-.45)/.55),z=ease(f),q=sin(t*PI/2),pop=sin(PI*f),j=seed%5;
  function at(x,y,a,fn,w=1,h=w){g.save();g.translate(x,y);g.rotate(a);g.scale(w,h);fn();g.restore()}
  function fade(k,fn){if(k>0){g.save();g.globalAlpha*=min(1,k);fn();g.restore()}}
  function grad(p,c){c.forEach((v,i)=>p.addColorStop(i/(c.length-1),v));return p}
  const lin=(x,y,w,h,...c)=>grad(g.createLinearGradient(x,y,w,h),c);
  function ink(c,b,w){if(c){g.fillStyle=c;g.fill()}if(b){g.strokeStyle=b;g.lineWidth=w;g.stroke()}}
  function poly(c,b,w,...p){g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);if(c)g.closePath();ink(c,b,w)}
  function ring(x,y,w,h,c,b,n=1,a=0,v=T){g.beginPath();g.ellipse(x,y,w,h,0,a,v);ink(c,b,n)}
  function flare(x,y,n,c=M,h=n){
   // Short enamel glint, never an additive wash.
   fade(.12,()=>ring(x,y,min(7,n),min(2,h),c))
  }
  function loop(n,fn){for(let i=0;i<n;i++)fn(i,i*T/n)}
  function radial(n,a,fn){loop(n,(i,l)=>at(0,0,l+a,()=>fn(i)))}
  function upright(h=0){if(s<0){g.translate(0,-2*h);g.scale(1,-1)}}
  function gem(x,y,k){
   poly(M,A,2,x,y-k,x+k*.68,y,x,y+k,x-k*.68,y);
   poly(H,null,0,x,y-k,x+2,y-1,x-k*.68,y);
   poly(D,null,0,x+2,y-1,x+k*.68,y,x,y+k);flare(x,y,k*.82)
  }
  function gold(x=-70,w=70){return lin(x,0,w,0,B,A,W,'#c17628',B,A,W,B)}
  function wheel(x,y,k,a,n=12){
   at(x,y,a,()=>{
    ring(0,0,39,39,D,A,4);
    radial(n,0,()=>poly(A,B,1,-7,-37,-5,-47,6,-47,7,-37));
    ring(0,0,33,33,null,gold(-35,35),9);
    radial(6,0,()=>poly(null,A,4,0,0,0,-29));
    ring(0,0,12,12,B,W);gem(0,0,9)
   },k)
  }
  function feathers(k){
   S.forEach(d=>at(0,0,-d*z*.27,()=>{
    loop(5,i=>at(0,0,i*(.13+.022*j),()=>{
     const x=162-12*i;
     poly(lin(60,0,x,0,D,M,H),L,1,34,-9,x-32,-32,x,-54,x-16,-15,x-39,-2,36,14);
     poly(null,H,1,48,0,x-28,-20)
    }))
   },d*k,k))
  }
  g.save();g.lineJoin='round';g.lineCap='round';g.scale(.97+.07*r(31),s);
  g.globalAlpha*=ease(u/.26)*cl((1-u)/.25);
  fade(cl((.76-u)/.26),()=>at(0,-z*58,0,()=>{
   const metal=gold(),enamel=lin(-68,-80,64,40,D,M,D,L,M,D);
   switch(key){
   case 'hammer':
   case 'blade':{
    const hammer=key==='hammer';
    at(hammer?-125:0,hammer?-8:-68*(1-hit),hammer?(-1.47*(1-hit)-.26*pop):(.38+.1*j)*(1.8-.8*hit),()=>{
     if(hammer){
      const trail=lin(0,-150,0,0,M+'00',M,L);
      loop(7,i=>ring(0,0,100+10*i,100+10*i,null,trail,i%2?2:7,-1.52*t,0));
      poly(gold(0,120),B,2,-21,-40,114,-40,114,-23,-21,-23);
      loop(7,i=>poly(null,A,3,3+12*i,-39,-1+12*i,-23));
      g.translate(125,0);flare(0,0,129,M,19)
     }else{
      const trail=lin(0,-170,0,0,M+'00',L,H);
      loop(6,i=>poly(null,trail,2,-55+21*i,-182,-8+i*3,0));
      poly(metal,W,2,0,9,-22,-31,-14,-130,14,-130,22,-31);
      poly(lin(0,-120,0,0,M,D,L),null,0,0,9,0,-130,14,-130,22,-31);
      poly(null,H,2,0,-14,0,-179);
      g.translate(0,-130);feathers(.72);
      poly(gold(-9,9),B,1,-8,0,-8,-52,8,-52,8,0);gem(0,-55,11)
     }
     g.translate(0,hammer?-37:0);
     at(0,0,0,()=>{
      poly(gold(-47,47),A,2,-45,-32,-21,-32,-14,-24,14,-24,21,-32,45,-32,45,32,21,32,14,24,-14,24,-21,32,-45,32);
      poly(enamel,H,1,-36,-19,36,-19,26,19,-26,19);gem(0,0,27)
     },hammer?1:1.45,hammer?1.16:.5)
    });break}
   case 'crown':
    g.translate(0,-127+91*hit);upright(54);feathers(q);
    ring(0,-6,74,36,D,A,6);
    for(let i=-2;i<=2;i++)at(i*32,0,i*.22,()=>{
     const h=108-14*abs(i)+j*2;
     poly(gold(-24,24),A,1,-22,0,-23,-49,-11,-40,0,-h,12,-40,22,-49,22,0);
     gem(0,-h,9);gem(0,-44,18-abs(i)*4)
    });
    ring(0,0,77,16,metal,A,3);gem(0,-4,23);break;
   case 'clock':
    g.translate(0,-68);upright();g.transform(1,0,.36*cos(6*u),.84,0,0);
    S.forEach(d=>wheel(d*110,15,.87,d*9*u,9+j));
    at(0,0,-T*t+z,()=>{
     ring(0,0,80,80,enamel,metal,11);
     ring(0,0,68,68,D,H,2);
     radial(48,0,i=>poly(null,i%4?L:W,i%4?1:4,0,-64,0,i%4?-59:-49));
     [t*12+4*f,-t*2-z].forEach((a,i)=>at(0,0,a,()=>poly(A,W,1,0,14,-6,0,0,-60+i*19,6,0)));
     gem(0,0,16)
    });break;
   case 'forge':
    g.translate(0,-14);upright(84);
    wheel(-90,-26,.69,-u*7);wheel(90,-26,.69,u*7);
    poly(enamel,A,3,-115,-74,86,-74,79,-41,44,-40,25,-12,68,2,-68,2,-29,-12,-42,-38,-77,-45);
    poly(metal,W,2,-115,-74,-88,-60,84,-60,91,-74);
    g.translate(0,-74);
    loop(26,i=>{
     const x=(r(i)-.5)*288,y=-45-90*r(i+31);
     poly(lin(0,0,0,y,H,M,M+'00'),null,0,0,0,x*(.3+z),y*(.4+z),x*.52+8,-31)
    });
    flare(0,0,114,M,46);
    g.translate(0,-92*(1-hit)-pop*70);poly(metal,H,2,-28,-67,28,-67,28,0,-28,0);gem(0,-28,24);break;
   case 'cannon':
    S.forEach(d=>at(d*(153-36*q+28*pop),-71,-.53*d,()=>{
     poly(lin(0,-30,0,30,D,L,H,M,D),A,2,-26,-31,23,-25,90,-16,90,16,23,25,-26,31,-39,0);
     for(let x of [0,18,73,86])poly(null,A,6,x,x>30?-20:-30,x,x>30?20:30);
     wheel(-7,22,.78,u*4);
     flare(98,0,22+62*pop,M,24);
     gem(90+47*hit,0,13)
    },-d,1));break;
   case 'shield':
    g.translate(0,-75-56*(1-hit));upright();feathers(q);
    g.scale(.2+.8*q,1);
    for(let i=0;i<3;i++){
     poly(i===1?metal:enamel,A,2,0,-96,47,-69,82,-66,71,9,48,43,0,78,-48,43,-71,9,-82,-66,-47,-69);
     g.scale(.92,.92)
    }
    poly(lin(-64,0,0,0,M,H),null,0,0,-96,-47,-69,-82,-66,0,78);
    ring(0,-19,35,35,D,metal,9);gem(0,-18,39);break;
   case 'scroll':
    g.translate(0,-59);upright();g.rotate(.16*sin(7*u));g.scale(.06+.94*sin(PI*t*.5),1);
    poly(lin(0,-76,0,59,B,A,W,A,W,B),A,2,-118,-67,118,-67,118,52,-118,52);
    S.forEach(d=>at(d*120,0,0,()=>{
     poly(gold(-22,22),B,1,-17,-78,17,-78,17,63,-17,63);
     gem(0,-81,15);gem(0,67,15)
    }));
    loop(8,i=>S.forEach(d=>poly(null,B,2,d*58,-46+i*11,d*(72+r(i)*27),-46+i*11)));
    ring(0,-8,49,49,D,M,4);
    radial(8+j,5*u,()=>poly(null,A,2,0,-46,8,-29,-8,-29,0,-46));gem(0,-8,28);break;
   case 'coin':
    loop(11,i=>{
     let k=i?.24+.26*r(i):1;
     at(i?sin(i*9)*(71+96*hit):0,i?-54-118*sin(PI*t)*r(i)+41*sin(i):-70-72*sin(t*PI),i?u*i:0,()=>{
      g.scale(.12+.88*abs(cos((1-q)*10+z*3+i)),1);
      ring(0,0,69,69,metal,B,4);ring(0,0,56,56,B,W,3);
      radial(12,0,()=>ring(0,-47,2,4,A));gem(0,0,42)
     },k)
    });break;
   case 'portal':
    g.translate(0,-72);g.scale(.22+.78*q,1-.68*z);
    ring(0,0,128,91,grad(g.createRadialGradient(0,0,0,0,0,114),[H,M,D,D,M]),A,3);
    g.scale(1,.72);
    loop(15,i=>at(0,0,i*2.4+7*u,()=>{
     let k=1-((u*1.5+i/15)%1);
     fade(sin(k*PI),()=>ring(0,0,139*k,139*k,null,i%2?H:L,2+6*k,0,3))
    }));
    radial(7+j,-4*u,()=>gem(0,-132,20));flare(0,0,31+72*hit);break;
   case 'prism':
    g.translate(0,-65);upright();g.rotate(-.19);
    flare(-103,0,103,M,13);poly(null,W,4,-187,0,0,0);
    for(let i=-3;i<=3;i++)at(0,0,i*.19*q,()=>{
     poly(lin(0,0,196,0,W,[M,L,H,A][abs(i)],M+'00'),null,0,0,0,195,-14,195,14)
    });
    g.rotate(.24*sin(u*10));g.scale(.52+.48*q,1);
    poly(enamel,H,3,-80,55,0,-99,81,55);
    poly(lin(0,-99,0,55,H,M,D),A,2,0,-99,24,20,81,55);
    poly(metal,H,2,-80,55,24,20,81,55);flare(0,0,62);break;
   case 'totem':
    g.translate(0,-12);upright(85);
    loop(3,i=>at(0,-53*i-(1-t)*(65+19*i),0,()=>{
     if(i===1)feathers(q);
     poly(gold(-45,45),A,2,-47,-61,0,-49,47,-61,35,-6,0,5,-35,-6);
     poly(enamel,H,1,-50,-46,0,-37,50,-46,28,-15,0,-11,-28,-15);
     S.forEach(d=>ring(d*21,-28,7,4,H));
     gem(0,-18,19)
    },.83+i*.14));break;
   case 'chain':
    g.translate(0,-68);g.scale(1,.62);
    radial(4,.49+1.1*(1-q),()=>{
     loop(8,i=>at((i+1)*(12+10*q),sin(i*.43)*36*(1-t),0,()=>{
      let h=i%2?4:10;
      ring(0,0,17,h,null,B,9);ring(0,0,17,h,null,gold(-17,17),6);
      ring(0,0,17,h,null,W,1,3.5,5.8)
     }))
    });
    g.scale(1,1/.62);wheel(0,0,1.02,-u*4,8+j);break;
   case 'mask':
    upright(77);
    S.forEach(d=>at(d*(110*(1-q)+102*z),-77,d*(1-t)*.8,()=>{
     poly(enamel,A,2,0,-62,43,-51,83,-92,72,-44,106,-31,65,-11,75,18,46,22,34,53,0,78);
     poly(gold(0,80),A,2,0,-24,83,-52,54,-27,32,-19,11,-5,0,29);
     poly(D,L,2,7,-6,62,-24,36,9,15,7);
     flare(33,-5,51,M,19);poly(H,null,0,12,0,49,-15,29,2);
     poly(metal,null,0,0,51,41,28,13,54,0,78)
    },d,1));gem(0,-114,27);break;
   case 'lantern':
    upright(93);
    g.translate(0,-186);g.rotate(.76*cos(t*PI/2*3)+.23*pop);
    poly(null,A,4,0,0,0,43);ring(0,43,15,15,null,A,4);
    g.translate(0,107);
    ring(0,0,58,63,enamel,A,4);
    loop(5,i=>ring(0,0,i*11+1,63,null,A,2));
    S.forEach(d=>at(0,0,0,()=>{
     poly(metal,A,2,-74,-42,-31,-68,0,-77,31,-68,74,-42)
    },1,d));
    loop(10,(i,a)=>flare(140*sin(a+u*6),51*cos(a+u*6),9+r(i)*19));
    flare(0,0,79);gem(0,0,35);break;
   case 'dice':
    g.translate(0,-73-63*sin(t*PI));g.rotate(-.14-.9*(1-t)+.15*pop);
    // Orthographic projection of three mutually perpendicular pairs of faces.
    {
     const a=PI*.25+5*(1-q)+.37*z,b=.55+3*(1-q);
     const v=[[cos(a),sin(a)*sin(b),-sin(a)*cos(b)],[0,cos(b),sin(b)],[sin(a),-cos(a)*sin(b),cos(a)*cos(b)]];
     loop(3,i=>{
      const [x,y,h]=v[i],d=h<0?-1:1,n=d<0?6-i:i+1,[l,m]=v[(i+1)%3],[o,p]=v[(i+2)%3];
      if(abs(h)<.001)return;
      g.save();g.transform(l,m,o,p,55*x*d,55*y*d);
      poly(lin(-54,-54,52,54,[H,L,M][i],M,D),A,5,-55,-55,55,-55,55,55,-55,55);
      function dot(x,y){ring(x,y,8,8,D,A,2);ring(x-2,y-2,4,4,H)}
      if(n%2)dot(0,0);
      S.forEach(e=>{if(n>1)dot(e*30,e*30);if(n>3)dot(-e*30,e*30);if(n===6)dot(e*30,0)});
      g.restore()
     });
     S.forEach(d=>flare(d*100,-12,47,M,5))
    }break
   }
  },.64+.36*q));
  g.restore()
 }
 return {paint,keys}
})();
