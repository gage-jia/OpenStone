// The clips are a pose reference only. All paths are in stage coordinates.
// A fixed seed keeps smoke and particles continuous when the clock scrubs.
const StageTakeA=(()=>{
 'use strict';
 const keys=Array.from({length:80},(_,k)=>k).filter(k=>k!==18);
 const {PI,sin,cos,atan2,hypot,max,min,abs,floor,sqrt,imul}=Math,T=PI*2,L=[-1,1];
 const sat=x=>min(1,max(0,x)),smooth=x=>(x=sat(x),x*x*(3-2*x)),mix=(a,b,t)=>a+(b-a)*t;
 const pathCache=new Map();
 function shape(d){let p=pathCache.get(d);if(!p){p=new Path2D(d);pathCache.set(d,p)}return p}
 function paint(index,g,u,s,P,seed=0,detail=1,assets=[]){
  if(!(u>0&&u<1)||index===18)return;
  const move=(a,b,t=u)=>smooth((t-a)/(b-a)),gate=(a,b,c,d,t=u)=>move(a,b,t)*(1-move(c,d,t));
  const R=i=>{let n=imul(i+index*9127+(seed|0),0x9e3779b1);n=imul(n^(n>>>16),0x21f0aaad);return ((n^(n>>>15))>>>0)/4294967296};
  const rich=detail>.44,white='#fffff5',gold='#ffd564',ice='#93f7ff',rose='#ff6de1',ink='#220c23';
  function at(x=0,y=0,a=0,k=1,h=k,alpha=1){
    g.save();g.translate(x,y);if(a)g.rotate(a);g.scale(k,h);g.globalAlpha*=sat(alpha)
  }
  function end(){g.restore()}
  function grad(p,c){c.forEach((v,i)=>p.addColorStop(i/(c.length-1),v));return p}
  const lin=(x,y,X,Y,...c)=>grad(g.createLinearGradient(x,y,X,Y),c);
  const rad=(x,y,r,...c)=>grad(g.createRadialGradient(x,y,0,x,y,max(.01,r)),c);
  function fill(p,c,b,n=1){if(c){g.fillStyle=c;g.fill(p)}if(b){g.strokeStyle=b;g.lineWidth=n;g.stroke(p)}}
  const D=(d,...v)=>fill(shape(d),...v);
  function E(x,y,w,h,c,b,n,a=0){
    if(!(w>0&&h>0))return;let p=new Path2D();p.ellipse(x,y,w,h,a,0,T);fill(p,c,b,n)
  }
  function line(x,y,X,Y,c,n=1){let p=new Path2D();p.moveTo(x,y);p.lineTo(X,Y);fill(p,null,c,n)}
  function ring(x,y,r,c,n=2,a=0,b=T){
    if(r<=0)return;let p=new Path2D();p.arc(x,y,r,a,b);fill(p,null,c,n)
  }
  function points(v,c,n,body){let p=new Path2D();v.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));if(body)p.closePath();fill(p,body,c,n)}
  function haze(x,y,w,h,color,alpha=1,a=0){
    if(w<=0||h<=0||alpha<.01)return;
    at(x,y,a,w,h,alpha);E(0,0,1,1,rad(0,0,1,color,color+'87',color+'00'));end()
  }
  // Turbulent banks with independent folds, no global canvas filter.
  function smoke(x,y,w,h,col,hot,t=u,density=1,hollow=0){
    if(w<1||h<1||density<.01)return;
    const N=rich?19:12;
    at(x,y,0,w,h,density);
    for(let i=0;i<N;i++){
      let a=i*2.4+t*(.6+R(i+2)),r=mix(hollow,.75,R(i+44)),k=.3+.3*R(i+81)+.06*sin(t*9+i);
      haze(cos(a)*r,sin(a)*r,k,k*.83,i%4?col:hot,.74,a)
    }
    end()
  }
  function flecks(x,y,w,h,c,t,count=26,fall=0,sz=2,rot=0){
    if(t<=0||t>=1)return;
    let m=1-(1-t)**3;
    at(x,y,rot,1,1,gate(0,.15,.55,1,t));
    for(let i=0;i<count;i++){
      const a=T*R(i+12),r=.15+.85*R(230+i),q=sz*(.4+R(i*3)),X=w*cos(a)*r*m,Y=h*sin(a)*r*m+t*t*fall;
      E(X,Y,q*(i%4?1:2.7),q*.69,i%5?c:white,null,1,a)
    }end()
  }
  function bolt(x,y,X,Y,c,n=3,k=0,jitter=.07){
    let dx=X-x,dy=Y-y,v=[[x,y]],b=floor(31*u)*31+k;
    for(let i=1;i<10;i++){let d=(R(i+b)-.5)*jitter*(1+.4*sin(i*2.3));v.push([x+dx*i/10+dy*d,y+dy*i/10-dx*d])}
    v.push([X,Y]);points(v,c+'39',n*4);points(v,c,n*1.8);points(v,white,n*.48)
  }
  function spiral(x,y,w,h,a,len,c,n=4,rev=1){
    let v=[];for(let i=0;i<=42;i++){let f=i/42,b=a+len*f;v.push([x+w*cos(b)*f*rev,y+h*sin(b)*f])}
    points(v,c,n)
  }
  function twinkle(x,y,k,c=white,a=0){
    at(x,y,a,k,k);D('M0 -1 Q.06 -.1 .78 0 Q.06 .1 0 1 Q-.06 .1 -.78 0 Q-.06 -.1 0 -1Z',c);end()
  }
  // Crop the local illustration, omitting stats, card title and tooltip.
  function art(n,x,y,w,h){
    let im=assets?.[n];if(!im?.naturalWidth||!im.naturalHeight)return false;
    const W=im.naturalWidth,H=im.naturalHeight,k=min(.92*W/w,.86*H/h);
    g.drawImage(im,(W-w*k)*.5,(H-h*k)*.4,w*k,h*k,x-w/2,y-h/2,w,h);return true
  }
  function oval(x,y,w,h,n=0,c=gold,a=0,opacity=1){
    if(w<.5||h<.5||opacity<.01)return;
    at(x,y,a,1,1,opacity);
    let p=new Path2D();p.ellipse(0,0,w,h,0,0,T);
    fill(p,rad(-w*.3,-h*.3,h,c,'#583652','#171129'),'#271323',5);
    g.save();g.clip(p);if(!art(n,0,0,2*w,2*h)){
      // A summoned body is unknown until the game resolves it.
      // A silhouette avoids declaring a different minion in the animation.
      at(0,0,0,w/43,h/55);
      D('M-50 60Q-47 18 -27 14L-9 10L-9 3L-19 -6Q-24 -36 1 -37Q21 -37 19 -10L10 6L10 12Q40 9 51 63Z',lin(-18,-41,16,47,c+'cc','#342334','#171225'));
      D('M-36 31Q-18 13 1 23L31 11L4 34Z',c+'68');
      D('M-9 -13L-3 -10L-7 -10ZM8 -13L3 -10L7 -10Z',white);
      end()
    }g.restore();
    fill(p,null,lin(-w,-h,w,h,c,'#5e3b35',white,c,'#683934'),3);end()
  }
  function tile(x,y,k,a,n,c=gold,back=false){
    if(k<.004)return;at(x,y,a,k);
    let path=shape('M-31 -49H31Q38 -49 38 -41V42Q38 49 31 49H-31Q-38 49 -38 42V-42Q-38 -49 -31 -49Z');
    fill(path,lin(-30,-40,30,40,'#594678','#24183d','#382660'),ink,7);
    g.save();g.clip(path);
    if(back||!art(n,0,0,76,98)){
      for(let a of L){at(0,0,0,a,1);D('M0 -40 Q21 -34 27 -15 L20 -14 Q29 4 17 23 L24 24 L0 41',null,c,2.4);end()}
      spiral(0,0,23,23,-1,10,c,3);twinkle(0,0,10,white)
    }
    g.restore();fill(path,null,lin(-30,-40,30,40,c,'#976046',white,c),3);end()
  }
  // A wave with a luminous wet lip and a broken trail of spray.
  function cloudRing(x,y,w,h,t,c,b,weight=1){
    if(!(t>0&&t<1))return;
    let r=.22+.78*(1-(1-t)**2);
    at(x,y,0,w*r,h*r,gate(0,.13,.45,1,t)*weight);
    for(let j=2;j>=0;j--){
      let p=new Path2D();
      for(let i=0;i<=86;i++){let a=i*T/86,q=.84+.074*sin(7*a+t*6)+.036*cos(13*a-j*.44)+.027*cos(28*a-2*t);let X=q*cos(a),Y=q*sin(a);i?p.lineTo(X,Y):p.moveTo(X,Y)}
      p.closePath();fill(p,null,[c,b+'80',b+'3d'][j],[.037,.13,.29][j])
    }end()
  }
  function runeEye(x,y,w,h,tilt,open,c,edge,pupil,diamond=false){
    if(open<.005)return;
    at(x,y,tilt,w,h*open);
    const p=shape(diamond?'M-1 0L0 -1L1 0L0 1Z':'M-1 0Q0 -1.86 1 0 Q0 1.86 -1 0Z');
    fill(p,lin(0,-1,0,1,edge,c,edge),c,.067);
    g.save();g.clip(p);
    for(let side of L){at(0,0,0,side,1);D('M0 -.88 Q.17 .24 0 .94 Q-.026 .37 0 -.88Z',pupil);end()}
    g.restore();end()
  }
  function braid(){
    let t=move(.02,.32),k=move(.22,.45),y=mix(-56,29,t);
    // A pair of inscribed gold bands twist together, then orbit the germ.
    at(0,0,0,1,1,1-move(.55,.79));
    for(let arm=0;arm<2;arm++){
      let p=[],q=[];
      for(let i=0;i<=70;i++){
        let f=i/70,b=f*(6.2+8*t)+PI*arm+4*u,m=move(.4,.72,f)*t;
        let X=sin(b)*(32+22*m),Y=mix(-148,(y-27)+f*21,f)*(1-m)+m*(y+53*cos(b)*sin(4*f+arm*2));
        const w=8.7*(1-.56*abs(cos(b)));
        p.push([X-w,Y]);q.push([X+w,Y]);
        if(i%3===1){line(X-w,Y-1,X+w*.64,Y+3,'#ffefa7',1.65);line(X+w*.64,Y+3,X-w*.3,Y+7,gold,1.45)}
      }
      points([...p,...q.slice().reverse()],gold,1.7,'#f8a6309a');points(p,white,1.15)
    }
    for(let i=0;i<3;i++){at(0,y,u*9+i*2.1,1,1,t);E(0,0,57,24,null,gold,3);E(0,0,52,21,null,'#fffbc7',1);end()}end();
    haze(0,y,35+t*25,45+t*21,'#ecff80',1-move(.41,.64));
    smoke(0,12,k*112,k*112,'#b1f535','#fcff83',u,gate(.17,.38,.45,.76));
    for(let i=0;i<9;i++){
      let a=i*T/9+u*.37,q=move(.29,.67),d=.22+.78*q;
      at(0,7,a,d,d,gate(.25,.39,.51,.81));
      D('M27 19Q60 39 78 4Q108 -40 132 -10L149 10Q123 -15 98 26Q64 57 27 19Z',lin(50,0,145,0,'#faff85','#e3f238','#f4ff7e00'));
      D('M21 18Q60 44 78 10T135 1',null,'#f1ff43',2);end()
    }
    cloudRing(0,2,160,144,(u-.25)/.54,'#efffa3','#bfff39',.64);
    cloudRing(0,8,111,106,(u-.22)/.48,white,'#f9f72a');
    twinkle(0,y,40*gate(.1,.28,.47,.61),'#fffbd5',u);
    flecks(0,7,216,137,gold,(u-.35)/.43,42);
    if(u>.45){
      let h=move(.45,.66);at(0,16,0,h,h);
      oval(0,0,47,62,0,'#99f14b');
      for(let i=0;i<36;i++){
        let a=T*i/36;at(54*cos(a),65*sin(a),a+sin(a*3+u*4),.5+R(i)*.8);
        D('M-4 0Q7 -14 24 -5Q19 12 -4 0Z',lin(0,-9,0,6,'#def56b','#469b1c','#194922'),'#345725',1.2);
        if(i%3===1)E(2,1,5,5,rad(1,0,6,white,i%2?'#ff4232':'#fff6ac','#ca5526'));end()
      }end()
    }
  }
  function emperor(){
    let k=move(.008,.17),burst=move(.31,.46),r=1+burst*.19;
    smoke(0,3,133,104,'#520490','#ef37ff',u,gate(0,.12,.72,1),.46);
    flecks(0,5,174,125,rose,(u-.01)/.68,55,5,3);
    at(0,-7,0,r*k,r*k,1-move(.35,.49));
    haze(0,0,108,109,'#ef49ec',.9);
    for(let i=0;i<10;i++){
      let a=T*i/10+u*2.7;
      at(0,0,a,.95+.15*R(i));
      D('M37 -15Q86 -19 93 8T127 32Q91 44 74 15Q61 8 43 20Z',lin(43,0,116,0,'#5f145f','#b22fa7','#ff46e200'));end()
    }
    for(let z of L){at(0,0,0,z,1);
      for(let [x,y,a,w] of [[0,-93,0,1],[76,-44,.65,1.05],[13,85,2.47,.93]]){
        at(x,y,a+.11*sin(u*13),w);
        D('M0 0Q32 16 35 49 Q49 66 42 85 L11 80Q32 60 13 33Z',lin(7,5,40,61,'#fff4ad','#d88647','#af533c','#693147'),'#fa9acd',2);
        D('M0 0Q32 20 29 52L20 60Q24 28 0 0Z','#fff8c58f');end()
      }end()}
    E(0,0,51,50,rad(-15,-15,69,'#fff4fd','#d43bdb','#7c168e','#411044'),rose,5);
    E(0,0,42,43,null,'#ffd5fc',3);
    runeEye(0,0,23,44,0,move(.07,.19),'#ffcb54','#fff98b','#3d132f');
    if(u>.14)D('M-5 -39Q16 3 -2 37Q-15 -9 -5 -39Z','#3d123b');
    for(let z of L){at(0,0,0,z,1);D('M2 -44L10 -34L16 -43L22 -24',null,'#ffdd79',2);end()}
    E(-12,5,5,8,white);end();
    at(0,0,0,1,1,gate(.31,.39,.43,.55));
    for(let z of L){at(0,0,u*8,z,1);
      D('M-92 -12Q-78 -112 38 -94L99 -31Q24 -142 -80 15Z','#ffb732');
      D('M-69 -32L-125 -58L-78 -21L-91 -9L-123 -16L-88 0Z','#fff5d9');end()}
    end();
    flecks(0,0,172,135,gold,(u-.31)/.36,46,8,2.6);
    haze(0,0,91,88,'#fff399',gate(.29,.37,.41,.51));
    let t=move(.37,.54);
    if(t){at(0,11,0,(1+.45*(1-t))*t,(1+.43*(1-t))*t);
      oval(0,0,52,66,0,gold,-.33*(1-t));E(0,0,53,67,'#ff9e128a','#ffcc3a',3);end()}
    for(let a of L){
      at(0,10,0,a,1,gate(.45,.62,.76,.97));
      spiral(71,8,50,68,4+u*4,8,'#c143f6ab',6);spiral(82,8,38,67,4+u*4,8,'#ff97f470',2);end()
    }
  }
  function mastermind(){
    let pose=gate(.21,.39,.55,.69),t=gate(0,.12,.72,.97);
    smoke(0,24,93,72,'#1762b6','#20efff',u,t);
    for(let z=0;z<2;z++){
      const v=(u-z*.5)*2.2;if(v<=0||v>=1)continue;
      let k=sin(PI*v);
      at(0,24,0,k,k);
      haze(0,0,106,91,'#79f9ff');
      for(let j=0;j<19;j++){
        let a=T*j/19;
        at(0,0,a+.09*cos(9*u+j),.62+.67*R(j),.64+.53*R(j+9));
        D('M-5 -9Q-31 -52 -9 -81Q-6 -63 0 -55L10 -97Q22 -78 10 -55L29 -63 Q7 -26 8 -6Z',lin(0,-101,0,1,'#8ff9ff','#089bd7','#edffff'),'#b3fbff',1);end()
      }end();flecks(0,7,148,121,ice,v,42,13,2.2)
    }
    if(!pose)return;
    at(0,0,0,1,1,pose);
    for(let i=0;i<5;i++){
      let a=i*T/5-.25+.13*sin(i+u*14),x=cos(a)*318,y=sin(a)*123;
      bolt(36*cos(a),28*sin(a),x,y,'#ee27eb',5.5,i*73,.123);
      at(0,0,atan2(y,x),hypot(x,y)/320,.52+.3*sin(i));
      D('M44 -17Q71 13 143 -4T231 3Q273 21 308 11Q275 27 232 15Q157 -3 101 15Q57 26 44 -17Z',lin(40,0,299,0,'#451851','#ba13e4','#fa44fb','#8518b290'));end()
      bolt(.65*x,.65*y,.92*x,y*.44,'#ad11f3',1,i*11,.13)
    }end();
    at(0,11,0,.66+.53*pose,.38+.79*pose,pose);
    for(let i=0;i<33;i++){
      let a=2.4*i,r=78+32*R(i+77),f=3.2+R(i)*6;
      at(cos(a)*r,sin(a)*r*.88,a,.9,.91);
      E(0,0,f*1.9,f,'#2ecadb8f',ice,.95);
      E(2,1,f*.5,f*.4,'#008fad');end()
    }
    // Ridges of the aquatic mask and the tiered jaws.
    for(let z of L){at(0,0,0,z,1);
      for(let j=0;j<5;j++){
        at(9+j*11,-23+j*9,.14*j+.08*sin(17*u+j),1-.07*j);
        D('M-2 11 Q-8 -47 13 -92 L22 -64 L39 -88 Q23 -45 34 -26 L12 11Z',lin(1,-92,23,3,'#b1ffff','#13d7fd','#1146a0','#072c48'),'#194878',2);
        D('M1 -10 L13 -80 L17 -54L26 -64 Q8 -27 11 -7Z','#71f4fb');end()
      }
      D('M0 8Q61 -21 80 22Q98 66 42 73L4 65L8 47Q72 75 65 32Q50 7 0 40Z',lin(0,-5,0,82,'#2fa849','#92db3c','#09c59d','#0b556b'),'#0b7c7e',4);
      D('M0 -13Q36 -57 70 -9L37 10L16 61L0 42Z',lin(14,-26,34,48,'#118694','#57d629','#195b28','#123827'),'#123835',2);
      for(let j=0;j<3;j++)runeEye(15+j*15,-20+5*j,11,7,-.6,1,'#edfd44','#7abf32','#213946');
      end()}
    for(let z of L){at(0,0,0,z,1);
      D('M10 48Q51 62 60 38Q59 18 48 28Q49 9 63 13Q93 24 77 60Q52 88 17 63Z',lin(31,16,68,64,'#cbff3e','#6cdb3c','#27e7af','#0c9189'),'#147e72',1.3);
      for(let j=0;j<5;j++){let a=j*.51;E(48+22*cos(a),41+18*sin(a),4,5,'#0cab7a','#94f893',1.3,a)}end()}
    E(0,13,32,39,rad(0,21,36,'#304114','#15281e','#89cf24'),'#65c845',3);
    for(let i=0;i<19;i++){
      let a=i*T/19;at(cos(a)*32,13+sin(a)*38,a,1,.82);
      D('M3 -7L-21 1L-2 7Z',i%2?'#e4fc56':'#bfe738','#44761f',1);end()
    }
    for(let j=0;j<7;j++)E((j-3)*11,54+5*cos(j+15*u),9,10,'#25dcbe','#14697d',1.4);
    end()
  }
  function dreamEnd(){
    let k=gate(0,.09,.34,.53),y=mix(-22,37,move(.52,.78));
    smoke(0,-20,208,106,'#44076e','#dd30ff',u,gate(0,.14,.44,.91),.45);
    for(let z of L){at(0,0,.07*sin(6*u),z,1,gate(0,.13,.45,.81));
      D('M36 -2Q71 -105 117 -59T201 -26Q148 -9 105 -39Q65 -56 36 -2Z',lin(50,0,189,0,'#b229bb49','#da3cdb9a','#58096500'));
      D('M36 22Q83 21 111 -11Q64 51 49 79L38 54Z','#750f773d');end()}
    for(let side of [-1,0,1]){
      let x=side*82,h=side?51:96,r=side?26:47;
      at(x,side?2:-16,.31*side,1,1,k);
      haze(0,0,r*2.2,h*1.45,'#ff790d');
      at(0,0,0,r,h);
      D('M0 -1Q.91 -.038 0 1Q-.94 -.03 0 -1Z',lin(-.45,0,.45,0,'#ffa61a','#ffdf36','#ffff9a','#ffdb15','#f47b0b'),'#ffb440',.04);
      D('M0 -.59Q.14 0 0 .68Q-.12 .15 0 -.59Z','#e05608');end();
      E(0,13,side?3:6,h*.43,'#ff870c',null,0,-.04);end()
    }
    flecks(0,0,186,130,'#ffbe62',u,67);
    twinkle(0,-2,67*gate(.33,.406,.438,.5),white,.4);
    let m=move(.41,.55);
    if(m){
      at(0,y,0,m*(1.28-.42*move(.51,.74)));
      smoke(0,4,94,80,'#d53209','#ffbf33',u,.98);
      oval(0,0,47,64,0,'#ff902d');
      for(let i=0;i<3;i++){at(0,0,u*8+T*i/3,1,1,1-move(.79,.98));D('M42 15Q93 -68 3 -68Q63 -49 42 15Z',lin(0,-66,54,2,gold,'#f53507'),gold,1.2);end()}end()
    }
  }
  function gaze(red){
    const mask=red?gate(0,.12,.55,.99):gate(.21,.37,.62,.79);
    const c=red?'#ff8127':'#91ff14',light=red?'#ffd568':'#e4ff47',shade=red?'#a32512':'#38640e';
    if(!red){
      at(0,12,0,1,1,1-move(.28,.5));
      smoke(0,0,107,87,'#423259','#1d062d',u,.8);
      for(let j=0;j<6;j++){let a=2.4*j+u*3,k=.55+.32*R(j);at(0,0,a,k,k);D('M-7 8Q-39 -23 -1 -52Q59 -81 81 -5Q64 -55 12 -27Q-10 -21 -7 8Z','#acfe526d');end()}end()
    }
    at(0,0,0,1,1,mask);
    for(let j=0;j<10;j++){
      let a=T*(j+.45)/10,X=333*cos(a),Y=124*sin(a);
      bolt(72*cos(a),43*sin(a),X,Y,c,j%2?2:4,j*41,.134)
    }
    smoke(0,0,164,99,shade,c,u,.95);
    let sx=red?1.76:1.08;
    for(let z of L)for(let i=0;i<(red?2:3);i++){
      let x=z*sx*(i===1&&!red?73:54),y=red?i*56-33:i*43-43,tilt=z*(i%2?.43:-.47);
      haze(x,y,56,43,c);
      if(red){
        at(x,y,tilt,z,1);
        D('M-33 -11Q34 -49 68 -15Q82 0 95 -9L89 8Q63 33 38 21Q-4 14 -33 -11Z',lin(-32,0,95,4,'#dc390e','#ec4f05','#ffbc2b8f','#e8460900'));
        D('M32 -9Q75 -29 83 -3T131 3',null,'#ffad33',3);end()
      }
      runeEye(x,y,red?50:39,red?31:21,tilt,move(.03,.44,mask),light,c,shade);
      if(!red)flecks(x,y,42,39,c,(u-.54)/.42,7)
    }
    if(!red){haze(0,-49,52,66,c);runeEye(0,-49,32,51,0,mask,light,c,'#264a20',true)}
    end();
    if(!red){
      let m=move(.66,.8);
      oval(0,18,41*m,54*m,0,c);
      cloudRing(0,18,77,84,(u-.62)/.38,light,c);
      smoke(0,15,86,76,'#67da00','#b8ff3e',u,gate(.58,.69,.78,.97))
    }
  }

  // The three entrances share a dust front. Antonidas' entrance forks
  // before the smoke spreads, and the mana collapses into his portrait.
  function arcane(){
    const mage=index===21,miner=index===0;
    let t=move(.03,.45),m=gate(.01,.12,.38,.8),c=miner?'#ffce67':ice;
    oval(0,0,46,58,0,miner?'#93dffe':'#78617c',-.09*(1-t));
    if(!miner){
      for(let i=0;i<6;i++){
        let a=i*T/6+u*.19;
        at(0,0,a,1,1,m);
        bolt(19,0,mage?129:103,-17,'#baa8ff',2.6,61*i,.23);
        if(mage)bolt(78,-7,89,25,'#eceaff',1.2,47+i,.18);
        end()
      }
    }
    haze(0,0,67*m,84*m,c);E(0,0,38*m,51*m,rad(0,0,54,white,c,c+'20'));
    for(let i=0;i<15;i++){
      let a=i*T/15,r=(20+85*t)*(.86+.22*R(i+21)),k=22+19*t;
      haze(r*cos(a),r*sin(a),k,k,i%3?miner?'#f5ab57':'#c0aa72':white,gate(.05,.24,.48,.9)*.6)
    }
    if(!mage)cloudRing(0,0,139,131,u,c,miner?'#f6bc54':'#bbd7c0',.46);
    flecks(0,0,114,122,c,(u-.07)/.86,28,9);
    if(mage){
      let r=move(.4,.82);
      for(let i=0;i<29;i++){let a=R(i)*T,d=R(i+99)*r;E(cos(a)*d*48,sin(a)*d*60,1.6,1.3,i%2?ice:white)}
    }
  }
  function magma(){
    for(let j=0;j<13;j++){
      const x=(j-6)*43,t=(u-abs(6-j)*.022)/.85;
      if(t<=0||t>=1)continue;
      let k=gate(0,.2,.54,1,t),h=(.8+.27*sin(j*14+u*10))*k;
      at(x,0,0,j<6?-1:1,h);
      haze(0,0,95,94,'#ef4914');
      E(0,0,64,25,rad(0,0,60,'#fff79e','#fec040','#f9850b00'));
      for(let z of L){
        at(0,z*8,.17*sin(j*6+z*7+u*9),1,z);
        D('M-51 2Q-4 -25 24 3Q47 -6 68 23Q37 8 30 34Q11 59 -32 46Q-51 42 -67 65Q-67 24 -51 2Z',lin(0,-3,0,58,'#ffe67a','#ff9a20','#e5430f','#80220d44'));
        for(let i=0;i<4;i++){let a=R(4*j+i)*T+u*6;haze(i*17-21+cos(a)*8,24+sin(a)*18,33,31,'#fff482',.9)}
        end()
      }end()
    }
    flecks(0,0,308,83,'#ffbd42',u,38,16)
  }
  function sapling(){
    let m=move(.13,.43);
    oval(0,0,45*m,62*m,-1,'#92fa55');
    smoke(0,2,81,96,'#65e61a','#f5ff35',u,1-move(.23,.6));
    cloudRing(0,0,81,97,u*1.23,'#efff83','#7efa03');
    for(let i=0;i<22;i++){
      let t=(u+R(i)*.7)%1,a=R(i+13)*T,r=39+t*53;
      at(cos(a+t)*r,sin(a+t)*r-29*t,3*t+a,.73,.73,gate(.01,.15,.6,1,t));
      D('M-13 0Q0 -14 13 0 Q0 12 -13 0Z',i%3?'#a4ed2d':'#fffeba');line(-11,0,9,0,'#46863e');end()
    }
  }
  function lance(x,y,X,Y,c,k,w=9){
    if(k<.01)return;
    let d=hypot(X-x,Y-y);
    at(x,y,atan2(Y-y,X-x),1,k);
    let p=new Path2D();p.moveTo(0,-w);p.lineTo(d,-w*.5);p.lineTo(d,w*.5);p.lineTo(0,w);p.closePath();
    fill(p,lin(0,-w,0,w,c+'00',c,white,c,c+'00'));end();
    haze(X,Y,42*k,42*k,c);twinkle(X,Y,22*k,white,.08)
  }
  function barrage(){
    const targets=[0,-1,0,1,2,-1,0,0,-1,2,1,0,0];
    for(let i=0;i<targets.length;i++){
      let t=(u-i*.068)/.17;if(!(t>0&&t<1))continue;
      let n=targets[i],X=n===2?-11:n*89,Y=n?-4:-95,x=-23,y=106,f=move(0,.36,t);
      let m=gate(0,.16,.32,.56,t);
      lance(x,y,mix(x,X,f),mix(y,Y,f),'#26baff',m,11);
      cloudRing(X,Y,49,46,t,'#e3ffff','#41a9ff');twinkle(X,Y,50*sin(t*PI),white,i*.8);
      flecks(X,Y,49,45,'#86e5ff',t,16,8)
    }
  }
  function fireball(broad){
    let m=move(.24,.59),x=broad?mix(-132,138,m):0,y=mix(96,-87,m);
    let k=gate(.01,.21,.55,.72);
    at(x,y,broad?-.63:-PI/2,k);
    for(let i=14;i>=0;i--){
      let q=i/14,w=(broad?44:32)*(1-q*.65),X=-q*(broad?122:60)*sin(m*PI),Y=sin(i+u*28)*q*14;
      haze(X,Y,w*1.52,w*1.4,'#ff6308',.8);
      E(X,Y,w*.84,w*(.7+.12*cos(i)),rad(X,Y,w,white,'#ffee66','#ff650700'))
    }
    for(let j=0;j<4;j++)ring(0,0,34+(broad?11:0)+4*sin(j+17*u),j%2?'#461710':'#f8a61c',j+1,u*9+j*1.7,u*9+j*1.7+1.09);
    end();
    let X=broad?138:0;
    smoke(X,-76,62,59,'#d9360c','#fff652',u,gate(.49,.59,.7,.94));
    cloudRing(X,-76,65,61,(u-.5)/.48,'#ffec7c','#fd8526');
    flecks(X,-76,77,60,gold,(u-.53)/.46,26,49)
  }
  function army(){
    for(let i=0;i<4;i++){
      let t=(u-(3-i)*.082)/.75,m=gate(0,.24,.45,.78,t),x=(i-1.5)*103;
      if(t<=0)continue;
      let k=move(.35,.62,t);
      oval(x,0,41*k,55*k,-1,'#6ba9fe');
      haze(x,0,66,81,'#46a3ff',m);
      E(x,0,39*m,52*m,rad(x,0,58,white,'#ccffff','#57a6ff'));
      cloudRing(x,0,58,76,t,ice,'#539ffe');
      flecks(x,0,54,78,'#b4e9ff',t,18)
    }
  }
  function rattle(){
    for(let j=0;j<2;j++){
      let t=(u-j*.44)/.55;if(t<=0||t>=1)continue;
      let k=gate(.03,.28,.54,.88,t);
      smoke(-46,0,102,87,'#cf6714','#ffbe0d',t,k);
      at(-46,0,t*4,k);spiral(0,0,74,79,0,17,'#ffcb36',3);
      for(let z of L){at(0,0,0,z,1);D('M-4 -36C61 -36 53 23 20 28L14 43H0V20L-5 8L-13 11L-24 -15Z','#ffc731');E(16,-5,11,12,'#9b4809');end()}end();
      twinkle(-46,0,75*gate(.3,.48,.56,.7,t),white);
      cloudRing(-46,0,97,99,t,'#fbb21a','#ee9220');
      let q=move(.46,.84,t);haze(mix(-46,97,q),11+32*sin(q*PI),27,29,'#ffe371',k)
    }
  }
  function offspring(){
    let k=move(.17,.37),f=move(.35,.77);
    smoke(0,0,142,111,'#1a1344','#552796',u,gate(.01,.15,.53,.79));
    for(let z of L){
      let x=63*z*f,t=gate(0,.17,.38+.19*(z<0),.95);
      oval(x,0,43*k,58*k,-1,'#4d9cfc',-.12*z);
      for(let j=0;j<8;j++){
        let a=T*j/8;
        at(x,0,a,1,1,t);bolt(13,0,88,3,'#3198ff',1.65,j*13,.28);end()
      }
      haze(x,0,68,101,'#1ae1ff',t*.68);
      cloudRing(x,0,67,88,(u-.14)/.7,ice,'#0085ff')
    }
    twinkle(0,0,68*gate(0,.19,.22,.4),white,.31)
  }
  function mother(){
    let f=move(.16,.58);
    at(0,27,0,1,1,1-move(.46,.64));tile(0,0,1.4,-.06,0,'#ffe8b2');
    let X=71-72*f,Y=-67+31*f;
    haze(X,Y,33,34,'#45caff');twinkle(X,Y,15+9*f,white,u*5);
    for(let z of L)points([[0,-96],[z*36,-42],[-z*36,-42],[0,-96]],'#c3edff',1.7);
    end();
    let k=move(.54,.79);oval(0,0,45*k,62*k,0,ice);
    smoke(0,0,86,93,'#0c1d66','#306bef',u,gate(.43,.62,.72,.98));
    for(let j=0;j<3;j++)cloudRing(0,0,68,80,(u-.42-j*.063)/.4,ice,'#1469ff');
    flecks(0,0,83,97,ice,(u-.6)/.39,26)
  }
  function split(){
    const d=move(.44,.83);
    smoke(0,12,74,90,'#5b0694','#e62cff',u,gate(.04,.25,.63,.91));
    for(let z of L){
      let x=76*z*d;
      tile(x,26-d*28,d,-.19*z,-1,'#ef77fc',true);
      at(x,0,.18*z*d,1,1,gate(.03,.2,.5,.84));
      E(0,0,37,44,rad(0,0,42,'#ffdcff','#ee3eff','#57179e00'));
      spiral(0,0,59,64,u*8,9,'#d646e2',2,z);end()
    }
    flecks(0,4,111,99,rose,(u-.24)/.75,21)
  }
  function genie(){
    let t=move(.05,.7),x=34*sin(PI*t)-26*(1-t);
    smoke(x,-12,81,86,'#83238a','#ed4195',u,gate(.04,.24,.64,.92));
    at(0,0,0,1,1,1-move(.59,.86));
    for(let j=0;j<4;j++)spiral(x-22,-7,66-j*6,69,j*1.7+u*8,9,j%2?'#ee6d9c':'#841d66',j%2?2:8);
    at(-27,68-32*t,-.15-.33*t,1-t*.33);
    D('M22 -14 C66 -32 45 17 18 6 M-29 -12 Q-28 22 0 20 Q28 22 29 -12Z','#faf2d7','#7f4932',3);
    E(0,-13,29,9,'#462042',gold,3);
    D('M-7 14L-19 -16Q-52 -56 4 -88Q29 -88 26 -122C56 -66 -23 -64 4 -34 L11 -9Z',lin(0,-114,5,4,'#ffabf400','#ec58ca','#641863'));
    end();end();
    at(55*t+16,-58+58*t,-.75+t*1.96,1,1,1-move(.62,.95));
    D('M-3 51L-3 -14Q-23 -31 0 -53Q21 -40 4 -15L4 51Z',lin(-14,-28,12,-28,'#ca853d',white,gold,'#a4521f'),'#6f3024',2);
    E(0,-33,9,14,'#f3da97','#fff2be',2);end();
    let k=move(.43,.72);oval(0,0,42*k,54*k,0,rose);cloudRing(0,0,85,87,(u-.4)/.56,rose,'#e343ef')
  }
  function journey(){
    if(index===8){
      for(let i=0;i<5;i++){
        let t=(u-i*.155)/.36;if(t<=0||t>=1)continue;
        let f=move(.02,.89,t);at(0,0,0,1,1,gate(0,.15,.74,1,t));
        tile(38-94*f,-65+125*f,1.42*f+.28,.25-.48*f,-1,i%2?'#7be4ff':'#ae91fc',true);end()
      }
    }else{
      for(let i of L){let f=move(.34+i*.11,.76+i*.11);
        tile(67*i*f,74-82*f,1.18*f,i*.13,-1,'#f58afa',true)}
      smoke(0,50,115,62,'#78209c','#ff81cf',u,gate(.05,.23,.48,.84));
      flecks(0,55,152,118,rose,u,37,-32)
    }
  }
  function hodir(){
    let t=move(.08,.69);
    for(let side of L){
      at(0,0,u*2.5+(side<0?PI:0),1,1,1-move(.52,.75));
      for(let i=16;i>=0;i--){
        let a=i*.095,d=91-50*t,k=31-i*1.2;
        haze(d*sin(a),-d*cos(a),k*1.6,k*1.6,'#183583');
        E(d*sin(a),-d*cos(a),k,k*.79,rad(d*sin(a),-d*cos(a)-k*.45,k,'#9cdcff','#294fa7','#101f5700'))
      }end()
    }
    let f=move(.33,.56);
    smoke(0,2,108,104,'#28499f','#40cdff',u,gate(.18,.41,.57,.9));
    oval(0,9,47*f,62*f,0,ice);
    cloudRing(0,0,122,125,(u-.24)/.62,ice,'#4fa7ff');
    for(let i=0;i<17;i++){let a=i*2.4,r=18+78*R(i),d=12*(1-move(.53,.91));haze(cos(a)*r,sin(a)*r,d,d,ice,move(.24,.45))}
    flecks(0,0,124,127,ice,(u-.32)/.67,43,6)
  }
  function ribbon(){
    let t=move(.04,.84),x=mix(-323,325,t);
    for(let i=0;i<7;i++){
      let pts=[];
      for(let j=0;j<40;j++){
        let p=j/39,X=x-256*p;
        if(X< -352)break;
        pts.push([X,(21+i*8)*sin(p*5+t*7+i*.53)*p+cos(t*8)*9])
      }
      if(pts.length>1){points(pts,'#ffa01972',9+i*1.4);points(pts,i%2?'#ffca32':gold,4);points(pts,'#fff6c1',1.35)}
    }
    haze(x,-2,46,36,'#fff4a5',1-move(.72,.84));
    let k=move(.2,.45),p=move(.23,.64);
    oval(0,0,42*k*max(.12,abs(cos(T*p))),56*k,0,gold,.29*(1-k));
    haze(0,0,88,99,'#ffd247',gate(.22,.42,.57,.83));
    flecks(0,0,108,116,gold,(u-.37)/.58,30)
  }
  function drain(fel){
    let t=gate(.01,.15,.7,.88),c=fel?'#83fd1b':'#ffc358';
    lance(0,98,0,-91,c,t,fel?19:11);
    for(let j=0;j<(fel?3:6);j++){
      let path=[];
      for(let i=0;i<22;i++){
        let y=i/21;path.push([(4+17*y)*sin(j*2.5+u*11+y*3),mix(101,-92,y)])
      }
      points(path,c+'69',8*t+.01);points(path,j%2?white:c,2*t+.01)
    }
    for(let i=0;i<15;i++){
      let v=(u*1.7+R(i))%1;
      haze((R(i+27)-.5)*19,-93+v*191,7,16,c,t)
    }
    haze(0,96,57,54,fel?'#93ed47':'#ccfbff',gate(.24,.42,.82,1));
    cloudRing(0,96,45,47,(u-.41)/.59,white,c);
    flecks(0,-82,46,51,c,(u-.03)/.54,21,21)
  }
  function steal(){
    for(let j=0;j<2;j++){
      let t=(u-j*.39)/.61;if(t<=0||t>=1)continue;
      let k=gate(0,.18,.61,1,t);
      smoke(0,1,94,77,'#19111e','#61222c',t,k,.38);
      spiral(0,0,65*k,64*k,t*6+j*3,12,'#1f151ce8',14*k);
      let f=move(.3,.86,t);
      tile((j?43:-54)*f,80*f,k,-.12+j*.27,-1,'#c89158',true)
    }
  }

  function vortex(x,y,w,h,t,c){
    if(t<=0||t>=1)return;
    let k=gate(.01,.21,.62,1,t);
    at(x,y,0,k,k);
    smoke(0,0,w,h,'#86511d','#ffd55d',t,.86);
    for(let j=0;j<6;j++){
      spiral(0,0,w,h,j*1.04+t*8,8,j%2?'#b5742855':'#fff2ae44',w*.22);
      spiral(0,0,w*(.72+.34*R(j)),h*(.75+.27*R(j+41)),j*1.04+t*8,8,c+'60',1.3)
    }
    for(let i=0;i<48;i++){
      let a=i*2.4+u*9,d=R(i);E(cos(a)*d*w,sin(a)*d*h,1.55,.87,c)
    }
    end()
  }
  function chronos(){
    let f=move(.21,.74),a=1.5*PI*f,x=-109*sin(a)*(1-f*.63),y=91*cos(a)*(1-f*.73);
    vortex(-19,4,115,102,u,gold);
    let tail=[];for(let j=0;j<=25;j++){
      let v=max(0,f-j/39);
      tail.push([-109*sin(PI*1.5*v)*(1-v*.63),91*cos(PI*1.5*v)*(1-v*.73)])
    }
    at(0,0,0,1,1,gate(.12,.26,.6,.83));
    points(tail,'#2fa8f25e',24);points(tail,ice,4);end();
    let d=move(.58,.8);x*=1-d;y*=1-d;
    let k=move(.2,.41)*(.68+.32*d);
    oval(x,y,40*k,51*k,0,ice,.37*(1-d));
    haze(x,y,44,46,ice,gate(.06,.14,.19,.33));
    cloudRing(0,0,99,113,(u-.48)/.45,ice,'#279fe1');
    flecks(0,0,145,102,gold,u,37)
  }
  function crew(){
    for(let j=-3;j<=3;j++){
      let t=u-abs(j)*.02;
      vortex(j*86,4,61,58,(t+.07)*1.52,'#ffd664');
      let k=move(.2,.56,t),m=gate(.13,.32,.53,.83,t);
      oval(j*86,0,33*k,42*k,j===1?0:-1,j===1?gold:'#98bcdb');
      smoke(j*86,0,63,69,'#3d63ad','#99dcff',t,m);
      twinkle(j*86,0,34*m,ice,t);
      flecks(j*86,0,48,72,ice,(t-.23)/.66,16,18)
    }
  }
  function voidSpawn(){
    const ritual=index===28,turn=index===34;
    for(let z of L){
      let t=(u-(z>0?.07:0))/.91,x=z*(ritual?72:53),m=gate(.01,.22,.67,1,t),d=move(.47,.89,t);
      oval(x,0,36*d,48*d,index===30?-1:1,'#c347ed');
      smoke(x,2,65,72,'#511097','#a214cb',t,m,.29);
      for(let i=0;i<14;i++){
        let a=R(i)*T+t*2,r=mix(6,58,R(i+17)),k=(6+R(210+i)*12)*m;
        E(x+r*cos(a),r*sin(a),k,k,rad(x+r*cos(a)-k*.3,r*sin(a)-k*.5,k,'#bd46e9','#68139a','#57169899'))
      }
      let hit=gate(.22,.43,.45,.67,t);
      for(let i=0;i<7;i++) {
        at(x,0,i*T/7+t*.32,hit,hit);
        D('M-14 8 Q-8 -25 5 -85Q6 -46 24 -18L5 -21L11 12Z',lin(0,0,0,-85,ritual?'#d554ff':white,'#de27ef','#bc42ff00'));end()
      }
      haze(x,0,59,54,turn?white:'#f040fd',hit);
      flecks(x,0,89,86,turn?rose:'#9e42ff',(t-.3)/.69,32,14,3)
    }
  }
  function incubate(){
    let cards=index===32,t=cards?u:(u-.18)/.8;
    if(!cards){oval(0,0,37,50,0,gold);cloudRing(0,0,73,77,u/.45,white,gold)}
    if(t<=0)return;
    let k=gate(0,.28,.72,1,t);
    at(0,0,t*2,k,k);
    smoke(0,0,90,84,'#510482','#d43cff',t,.99,.33);
    for(let i=0;i<3;i++)spiral(0,0,73,65,i*2.1+t*4,10,i?'#f567ff87':'#9314c5',6);
    E(0,0,38,38,rad(0,0,38,'#0e0326','#2f0646','#9c0eda00'));end();
    for(let i=0;i<(cards?3:1);i++){
      let d=move(.13+i*.18,.61+i*.18,t);
      tile(cards?(i-1)*58*d:0,79*d,.74*d,(i-1)*.18,i+1,'#e264ff')
    }
    flecks(0,0,91,79,rose,t,29,10,3)
  }
  function unknown(){
    smoke(0,3,152,115,'#56221a','#e54b19',u,gate(0,.18,.62,.91),.5);
    for(let i=0;i<3;i++)spiral(0,0,131,104,u*4+i*2,7,'#ffb54c71',3);
    let t=gate(0,.13,.38,.54);
    at(0,-9,.04*sin(10*u),t,t);
    for(let z of L){
      at(0,0,0,z,1);
      D('M0 -29C30 -82 77 -33 126 -84Q120 -50 76 -38Q95 -16 64 -3Q104 17 102 79L58 39L22 66L24 22L0 30Z',lin(0,-65,0,79,'#8b2815','#d55e25','#5b130d','#ee984c'),'#ffcf67',3);
      D('M8 -2Q38 -62 72 -30L43 7L31 6L22 16Z','#8c311d','#ffd774',2);
      runeEye(36,-11,23,10,-.41,1,'#ffee85','#ff7421','#771313');
      runeEye(53,-28,15,6,-.49,1,gold,'#d24914','#6e220b');
      D('M3 24L11 13L17 28L29 19Q49 19 61 59L38 44L16 41L0 42Z','#ffc872');end()
    }end();
    oval(0,3,42*move(.38,.54),57*move(.38,.54),0,gold);
    haze(0,0,74,84,'#ffb034',gate(.37,.49,.59,.78));
    cloudRing(0,0,132,115,(u-.35)/.57,gold,'#f0822f');
    flecks(0,0,161,126,gold,(u-.29)/.68,41,-14)
  }
  function duplicate(){
    let d=move(.05,.74),x=120*d-56;
    oval(-56,0,39,53,-1,'#97ec55');
    oval(x,0,39,53,-1,'#97ec55',0,d);
    smoke(x,0,89,94,'#bcf64e','#00dbc8',u,gate(.08,.31,.67,.91));
    for(let i=0;i<7;i++){
      at(x,0,i*2.4+u,1,1,gate(.13,.33,.57,.88));
      D('M-15 6Q-11 -29 5 -94 Q10 -37 35 -16Z',lin(0,0,0,-88,white,'#b5ffe6','#7beeb000'));end()
    }
    cloudRing(x,0,119,105,(u-.18)/.78,'#d7ffe6','#44e8c1');
    flecks(x,0,133,99,ice,u,28)
  }
  function hammer(x,y,a,k){
    at(x,y,a,k);
    let brass=lin(-43,-34,34,31,'#fffc89','#fc8a13','#9c3212','#ffcb39');
    D('M-7 5L-11 111L0 121L11 111L7 5Z',lin(-10,0,11,0,'#60211b','#ffb844','#8e3010'),gold,2);
    for(let i=38;i<111;i+=10)line(-9,i,9,i+6,'#64231a',4);
    D('M-68 -24L-54 -35H-21L-14 -41H14L21 -35H54L68 -23V23L54 35H21L14 40H-14L-21 35H-54L-68 22Z',brass,'#fff594',4);
    for(let z of L){at(0,0,0,z,1);
      D('M25 -27H51L60 -19V19L51 27H25Z','#ad2c0c',gold,2);
      D('M35 -22L52 0L35 22L48 0Z','#f5aa20');
      line(19,-33,19,33,'#ffdd37',4);end()}
    D('M0 -24L18 0L0 24L-18 0Z','#b53b0e',gold,2);
    D('M0 -16L10 0L0 16L-10 0Z','#ffec59');end()
  }
  function forge(){
    let nature=index===59;
    if(nature)tile(-96+86*move(0,.4),0,1.09,-.12,0,gold);
    at(0,0,nature?PI/2:.14,1,1,1-move(.64,.92));
    D('M0 -80Q60 -48 47 35L31 57L3 80L-32 59L-53 10Q-48 -60 0 -80Z',lin(0,-71,24,61,'#fff177','#c93005','#ffad00','#7c1a08'),'#ffbe27',4);
    spiral(0,0,42,58,8*u,16,'#fa6a11',12);spiral(0,0,37,49,8*u,16,'#ffe35b',5);
    end();
    if(!nature){
      // Swing the head in a U below the card, then strike its face.
      const pose=f=>{
        const a=move(.02,.19,f),b=move(.19,.39,f),strike=move(.39,.56,f);
        return [-163+69*a+258*b-158*strike,39-36*a+42*b+29*sin(PI*b)-48*strike,.84-1.74*b+.49*strike]
      };
      const [x,y,a]=pose(u),k=1-move(.58,.72);
      for(let i=0;i<9;i++){
        let p=[];
        for(let j=0;j<16;j++){
          let [X,Y,A]=pose(max(0,u-j*.009));
          p.push([X+cos(A)*(i-4)*9,Y+sin(A)*(i-4)*9])
        }
        if(k>.1)points(p,i%3?'#ff901443':'#ffeb7c86',7)
      }
      hammer(x,y,a,k*(.78+.22*move(.38,.53)))
    }else hammer(135-122*move(.31,.59),45-46*move(.29,.59),-.89,gate(.2,.33,.65,.72));
    let m=gate(.47,.57,.68,.83);
    smoke(0,0,148,114,'#bf2805','#ff7b0a',u,m);
    cloudRing(0,0,151,131,(u-.45)/.46,'#fff150','#ff5010');
    flecks(0,0,212,132,'#ffba34',(u-.43)/.53,59,17,3.5);
    haze(0,0,100,92,'#ffea72',m);
    if(u>.61)tile(0,0,move(.61,.83)*1.5,-.2+.21*move(.67,.97),1,'#ffce4c',false)
  }
  function oldWord(){
    if(index===37){
      let f=move(.06,.37),k=gate(.01,.21,.62,.79);
      smoke(56,82,48,43,'#461163','#b22bcc',u,k);
      lance(58,93,mix(58,-68,f),mix(93,-84,f),'#770ccc',k,12);
      smoke(-68,-80,38,41,'#7022e6','#ff69fd',u,gate(.24,.4,.61,.82));
      flecks(-68,-80,74,56,rose,(u-.33)/.64);return
    }
    let hawk=index===40,draw=index===39;
    let x=hawk?0:mix(-66,34,move(.13,.72));
    let q=gate(.04,.23,.68,.95);
    if(!draw){
      smoke(x,0,69,77,'#471099','#c044f1',u,q);
      for(let i=0;i<3;i++)spiral(x,0,57*q,49*q,i*2+u*5,6,'#e448d390',3)
    }
    if(hawk){
      let m=move(.14,.52),k=m*(1-.37*move(.71,.98));
      oval(0,0,43*k,58*k,1,'#948bff',-.4*(1-m));
      for(let z of L){at(0,0,0,z,1,gate(.18,.39,.53,.7));
        D('M32 12Q48 -18 99 -27L73 -8L92 -7L67 4L77 8Q60 17 32 12Z',lin(36,0,99,0,'#6b3996','#49bbde'));end()}
    }else{
      let f=draw?1-move(.17,.64):move(.07,.28);
      tile(x,0,f*1.27,0,draw?0:-1,draw?'#8ddfff':'#9afd49',!draw);
      if(draw){at(x,0,0,1,1,q);D('M-45 -62H45V62H-45ZM-36 -51L36 -51L-36 51L36 51Z',null,'#c2f0ff',2);end()}
    }
    flecks(x,0,91,92,draw?'#fff7c2':rose,u,28,15)
  }
  function blessing(){
    let k=move(.03,.36);
    at(0,24-22*k,u<.46?u*4:1.84,k,k);
    E(0,0,32,32,rad(-9,-14,41,white,gold,'#a4490c'),'#ffefb4',3);
    D('M-18 -3L0 -23L18 -3L0 22Z','#b66f1c',white,2);
    twinkle(0,0,17,white);end();
    flecks(0,0,102,99,gold,u,35,18)
  }
  function guardian(){
    let t=move(.09,.47),m=gate(.01,.25,.52,.74);
    smoke(0,2,93,92,'#5e3620','#e07917',u,m);
    for(let i=0;i<9;i++){
      let a=i*2.4+t*2,r=(1-t)*105;
      at(r*cos(a),r*sin(a),a,m,m);
      D('M-15 -11L-3 -25L17 -8L12 14L-11 17Z',lin(-12,0,18,0,gold,'#945114','#ffca41'),'#2e1a22',2);end()
    }
    for(let i=0;i<3;i++){
      let a=i*2.1+u*8;
      at(0,0,a,1,1,gate(.18,.34,.48,.56));
      D('M0 -15Q110 -42 148 -2Q97 -13 0 10Z',lin(0,0,143,0,white,'#e8600b','#ff720000'));end()
    }
    E(0,-16,43*m,54*m,'#f49f13','#ffdf74',3);
    for(let i=0;i<4;i++){at(0,-16,i*1.57,m,m);D('M-27 -30Q27 0 9 34L18 39',null,'#fffa97',3);end()}
    let f=move(.47,.79);oval(0,-17+42*f,48*f,61*f,0,gold);
    cloudRing(0,0,123,105,(u-.43)/.43,gold,'#d6430b');
    smoke(0,12,88,81,'#3e1813','#d04413',u,gate(.57,.74,.84,1),.67);
    flecks(0,-15,111,87,gold,(u-.38)/.55,28,36,3)
  }
  function shell(){
    for(let z of L){
      let m=gate(.08,.3,.59,.91),k=move(.17,.54);
      at(48*z,0,0,.5+.5*k,.5+.5*k);
      E(0,0,44,59,lin(0,-62,0,58,'#aeffab26','#82bf5394','#1e5a34cb'),'#86dd74',3);
      for(let j=0;j<5;j++){at(0,0,j*1.257,1,1,m);
        D('M-8 -19L-22 -55L0 -43L22 -55L8 -19L0 -12Z','#79b84e64','#afff85',1.5);end()}
      haze(0,-14,50,78,'#baff59',m);
      cloudRing(0,0,61,77,u,'#7cf583','#308d3e');end()
    }
  }
  function halls(){
    for(let i=0;i<4;i++){
      let t=(u-i*.217)/.31;
      if(t<=0)continue;
      let m=gate(0,.21,.36,.65,t),x=(i-1.5)*59;
      lance(0,84,0,-88,gold,m,15);
      twinkle(0,-85,41*m,white,.43*i);
      flecks(0,-88,56,50,gold,t,25,27);
      cloudRing(x,57,37,44,t,'#ffdb6e','#f06612');
      const k=move(.55,.92,t);oval(x,58,23*k,31*k,-1,gold,0,.7)
    }
  }
  function discover(){
    let dark=index===58,shadow=index===45,treasure=index===67,boon=index===77;
    let t=index===50?u*2%1:u,k=gate(0,.23,.78,1,t),c=dark?'#a21c29':shadow?'#be37fe':treasure?gold:'#87fb7f';
    if(treasure){
      lance(0,93,0,-89,gold,gate(0,.12,.33,.48),28);
      twinkle(0,-39,39*gate(0,.12,.29,.46),white);
      k=gate(.38,.62,.91,1)
    }
    if(boon)k=1-move(.37,.59);
    for(let i=-1;i<=1;i++){
      let m=boon&&!i?1-move(.54,.76):k,x=i*129*m,y=boon&&!i?51*move(.43,.75):0;
      if(m<=0)continue;
      haze(x,y,78*m,96*m,c,.75);
      tile(x,y,1.31*m,i*.15*(1-m),-1,c,true);
      if(shadow){
        at(x,y,0,m,m,1-move(.3,.49));
        D('M-58 -56Q-27 -88 56 -58L57 55Q-9 79 -58 53Z','#972ad9',rose,6);
        D('M-57 0H57',null,white,10);end()
      }
      if(dark)smoke(x,-16,57,73,'#520712','#bb2829',u,gate(.11,.27,.56,.78),.4);
      if(!shadow&&!dark)flecks(x,y,72,87,gold,t,12,-15)
    }
    if(boon)flecks(0,16,86,79,'#53d7ea',(u-.49)/.51,20)
  }
  function portal(){
    let k=gate(.01,.15,.73,.96);
    at(0,0,0,k,k);
    E(0,0,71,86,rad(-17,-24,110,'#ccddec','#20527f','#3a1a42'),ice,4);
    g.save();let p=new Path2D();p.ellipse(0,0,67,82,0,0,T);g.clip(p);
    {
      D('M-59 73V-22L-32 -49L-21 19L3 -69L19 -36L39 -51L63 53Z',lin(-51,0,50,0,'#443774','#79c6ce','#1e467b'));
      D('M-28 79V0Q-1 -49 27 0V79Z',lin(-31,0,26,0,'#233773','#175377','#192454'),'#a1d4ff',4);
      for(let z of L){at(0,0,0,z,1);
        D('M31 73L31 -44L27 -55H51L56 77Z',lin(30,0,50,0,'#27345c','#7391b5','#313963'));
        D('M29 -44H51 M32 -33H52 M32 -9H54 M31 14H53 M32 31H54',null,'#abd6e3a0',2);end()}
      D('M-21 0L-13 65L-3 -19L0 55L16 -4L6 88H-18Z','#318bd1');
      D('M0 -36L7 -28L0 -21L-7 -28Z',ice)
    }g.restore();
    for(let i=0;i<18;i++){let a=i*2.4+u;haze(74*cos(a),88*sin(a),27,26,i%2?ice:white,.72)}
    end();
    cloudRing(0,0,116,122,(u-.02)/.75,white,'#abdcee');
    flecks(0,0,114,112,white,u,42,18)
  }
  function rewind(){
    for(let j=0;j<7;j++){
      let p=[];for(let i=0;i<43;i++){
        let f=i/42,X=340-f*680,Y=(j-3)*22+sin(f*9+j+u*5)*21+49*(f-.5);
        p.push([X,Y])
      }
      let c=lin(-340,0,340,0,'#ffbc4700','#ffbf577e','#fff4a581','#cf812678','#ffc04a00');
      points(p,c,28);points(p,c,17);points(p,c,3);for(let j=0;j<10;j++){let [x,y]=p[(j*7+floor(u*45))%41];haze(x,y,43,27,'#d29b4e',.23)}
    }
    for(let i=0;i<156;i++){
      let f=(u*(.62+.58*R(i))+R(i+83))%1,x=340-680*f,y=166*(R(i+77)-.5)+19*sin(8*f+i)+40*f-20;
      let k=sin(PI*f)*(1.2+R(i+7)*2);
      E(x,y,k,k*.72,gold);if(!(i%8))twinkle(x,y,k*3,'#fff6ae')
    }
  }

  function corpse(){
    for(let i=0;i<3;i++){
      let t=(u-i*.244)/.51;if(!(t>0&&t<1))continue;
      let k=.81*gate(.01,.15,.39,1,t),x=[109,-61,-125][i];
      at(x,0,0,k,k);
      smoke(0,0,148,111,'#310717','#cb0028',t,1,.45);
      for(let j=0;j<31;j++){
        let a=T*j/31,q=1+R(j)*.40;
        at(0,0,a,q,.83);
        D('M16 -15Q55 -44 121 -30L83 -8L134 -4Q95 7 125 34Q49 7 22 23Z',lin(26,0,129,0,'#f9232e','#850316','#46041300'));
        end()
      }
      E(0,0,52,52,rad(0,0,54,'#3a0610','#a2081e','#ff4457'),white,3);
      twinkle(0,0,66,white,.35);end();
      cloudRing(x,0,187,139,t,'#ff8391','#da001c');
      flecks(x,0,158,115,'#7f000d',t,28,22,4)
    }
  }
  function blood(){
    let t=move(.01,.74);
    smoke(0,12,88,91,'#340915','#dc051c',u,1,.47);
    for(let i=0;i<6;i++){
      let a=2.4*i+t*7;
      at(0,10,a,1,1,.94);
      D('M10 -52Q77 -49 66 7Q49 91 -17 53Q46 60 45 -4Q37 -41 10 -52Z',lin(20,-57,46,51,'#5a0b1a','#ff0018','#ab0511'),'#ef2940',1.1);
      D('M53 -23Q70 4 42 38Q59 2 53 -23Z','#ffc0b66b');end()
    }
    for(let i=0;i<9;i++){
      let f=(.63*u+R(i))%1,a=i*2.4+f*4,r=121-81*f;
      at(cos(a)*r,sin(a)*r+7,a+.6,.45+.7*R(i+3));
      D('M-23 8Q-16 -6 1 -8C35 -17 28 24 2 12Z',lin(-8,-8,8,17,'#ffb69e','#fa0921','#7c0511'));end()
    }
    haze(0,11,67,64,'#fc1028',move(.33,.71));twinkle(0,11,25*move(.4,.82),white,.25)
  }
  function contract(){
    for(let z of L){
      let f=move(.08,.6);
      smoke(143*z*(1-f),0,128,80,'#411356','#d30fe8',u,gate(.02,.21,.55,.84));
      for(let j=0;j<5;j++){
        let x=z*(17+j*36),t=u-j*.046;
        cloudRing(x,-45,56,52,(t-.11)/.59,'#ed77fb','#9400cf');
        if(j<3){
          let a=move(.34,.72,t),Y=mix(-46,90,a);
          haze(x*(1-a),Y,28,35,'#c503fd',gate(.31,.44,.7,.82,t))
        }
      }
    }
    haze(0,85,51,55,'#7b00f2',move(.56,.77));cloudRing(0,80,76,61,(u-.57)/.43,rose,'#8012ab')
  }
  function ghouls(){
    for(let j=-2;j<=2;j++){
      let x=j*84,t=u-.04*abs(j),k=gate(0,.16,.65,.87,t);
      oval(x,0,34*move(.21,.51,t),49*move(.21,.51,t),1,'#78fa71');
      smoke(x,0,53,77,'#09291f','#40ff79',t,k,.57);
      for(let i=0;i<10;i++){
        let a=R(10*j+i)*T+u*4,r=35+17*R(i+181);
        at(x+cos(a)*r,sin(a)*r,a,k,k);
        D('M-7 -28Q11 -22 9 1L16 -8Q19 14 -9 25L-5 11L-15 13Q7 4 -7 -28Z',lin(-8,0,12,5,'#081917','#074634','#00fa89'),'#4effa1',1);end()
      }
      cloudRing(x,0,52,71,t,'#59f471','#18c971')
    }
  }
  function clockIn(){
    let t=gate(.01,.16,.7,.99);
    smoke(0,48,151,81,'#50130d','#fe6a13',u,t,.51);
    at(0,21,0,t,t);
    for(let z of L){at(0,0,0,z,1);
      D('M0 84L33 95L49 74L104 65L125 12L102 23L98 0L61 -7L31 24L11 8Z',lin(0,3,71,70,'#1d1520','#75310f','#ff6a08','#421d16'),'#371415',3);
      D('M21 38L57 19L89 34L59 34L55 52L41 46L40 63Z','#ffab15');
      for(let i=0;i<3;i++){at(72+i*14,8+i*8,.39+i*.12,.69);
        D('M-10 11L-12 -21L8 -54L12 20Z','#35211d','#ffa014',3);end()}
      end()}
    at(-48+move(.27,.61)*69,18,-.75+move(.18,.46)*.86);
    D('M-20 51L-32 -14L-40 -66L-16 -58L-3 -95L4 -56L29 -79L28 -45L41 -51L23 24Z',lin(0,-89,0,51,'#fff262','#ff9500','#d2460b','#371921'),'#ffb238',2);
    for(let j=0;j<4;j++)E(-6,12+j*12,31,11,'#301a19','#ef7219',2,.2);end();
    E(0,43,31,33,rad(0,34,40,white,'#ffd31b','#e34906'),'#44160c',4);
    end();
    flecks(0,41,142,92,'#ffa311',u,44,-18,3)
  }
  function flyer(cold){
    let c=cold?'#a6f8ff':'#ffad27',t=gate(0,.18,.39,.65);
    lance(0,106,0,-58,c,t,cold?48:21);
    if(cold){
      for(let i=0;i<14;i++){
        let f=(u*1.8+R(i))%1;at(sin(i)*47*f,94-f*148,.4*sin(i),t,t);
        D('M0 -28L7 -1L0 13L-6 3Z','#b4edff','#edfafe',1);end()
      }
    }else{
      for(let j=0;j<14;j++){let f=(u*2+R(j))%1;haze(sin(j+u*6)*14*f,85-f*141,21*t,31*t,'#ff910e')}
    }
    for(let z of [-1,0,1]){
      let v=(u-.2-abs(z)*.19)/.58;if(!(v>0&&v<1))continue;
      let x=z*89,k=gate(0,.22,.49,1,v);
      if(z)haze(x*move(0,.32,v),-57,43,42,c,k);
      if(!cold)smoke(x,-57,62,57,'#f33106','#ffb629',v,k);
      else{
        for(let i=0;i<6;i++){at(x,-57,i*PI/3,k,k);
          D('M0 0L0 -65 M-23 -51L0 -36L23 -51M-15 -31L0 -20L15 -31',null,white,5);end()}
      }
      cloudRing(x,-57,61,66,v,white,c);flecks(x,-57,74,72,c,v,17,17)
    }
  }
  function tyr(){
    let t=move(.04,.32),y=-92+133*t;
    at(-106,y,0,1,1,1-move(.4,.72));
    E(0,0,33,41,rad(-10,-8,44,'#fdf9d3','#3098fa','#073275'),white,2);
    D('M-7 -31L12 -9L-14 -5L12 21L-5 32',null,ice,6);end();
    for(let i=0;i<3;i++){
      let x=i*87-15,v=(u-.22-i*.13)/.54;
      if(v<=0)continue;
      let f=move(0,.38,v),k=gate(.01,.29,.53,.91,v),X=x+[85,155,-116][i];
      oval(x,55,f*32,f*46,-1,gold);
      at(0,0,0,1,1,k);
      points([[X-16,-125],[X+17,-124],[x+46,49],[x-42,49]],null,0,lin(X,-121,x,55,'#ffe4a300','#fff4a1c4','#fffde7'));
      lance(X,-118,x,53,'#ffe15b',1,20);end();
      cloudRing(x,53,62,72,v,white,'#fcdc62');
      flecks(x,48,61,66,gold,v,16,-19)
    }
  }
  function embrace(){
    let t=move(.22,.55),x=mix(-131,100,t),y=mix(71,-6,t);
    haze(-133,61,52,65,'#acff71',gate(.01,.11,.18,.31));
    tile(x,y,t*1.52,.3*(1-t),-1,'#99f793',true);
    for(let i=0;i<12;i++){
      let a=i*T/12+u*.04,k=move(.13,.47);
      haze(x+57*cos(a),y+75*sin(a),26*k,33*k,i%2?'#61caff':'#8bff8a',.78)
    }
    flecks(x,y,93,108,'#71e6fe',(u-.24)/.76,30)
  }
  function bloom(){
    let k=gate(.01,.15,.61,.92);
    smoke(0,-5,76,84,'#257ab8','#6df0fd',u,k);
    for(let j=0;j<7;j++){
      at(0,0,j*T/7+2*u,k,k);
      D('M-12 -18L-21 -45L-1 -79L20 -48L11 -13Z',lin(-18,0,18,0,'#02519d',ice,'#429edf'),ice,1);
      D('M0 -18L1 -78L18 -49Z','#bdf9ff96');end()
    }
    for(let i=0;i<5;i++)bolt(0,0,46*cos(i*2.4),57*sin(i*2.4),'#30bfff',1.65,i*13,.31);
    flecks(0,54,113,51,'#b683ff',(u-.5)/.5,22)
  }
  function doomFlight(){
    function pos(v){
      let a=v*T*1.13-2.15,r=1-v*.88;
      return [271*r*cos(a),104*r*sin(-a)-26+v*45]
    }
    let t=move(.01,.78);
    const body=[];
    for(let j=41;j>=0;j--){
      let q=max(0,t-j/87),[x,y]=pos(q),k=(1-j/45)*gate(.01,.08,.68,.91);
      haze(x,y,28*k,30*k,j<20?'#83f02a':'#7a149f');if(j<=21)body.push([x,y]);
      if(j%2===0)haze(x+sin(j)*12,y+cos(j*2)*9,25*k,29*k,'#46033a')
    }
    at(0,0,0,1,1,gate(.01,.09,.57,.8));
    points(body,'#216a2d',12);points(body,'#51dd29',8);points(body,'#c7ff6d',3);end();
    let [x,y]=pos(t);haze(x,y,25,28,'#e6ff40',1-move(.64,.83));
    twinkle(x,y,17,white);
    flecks(0,28,133,91,'#ffbf2b',(u-.55)/.45,38);
    smoke(0,29,85,74,'#ffab0c','#fff379',u,gate(.53,.69,.82,.99))
  }
  function doomFlame(){
    for(let j=0;j<35;j++){
      let a=j*T/35+.075*sin(19*u+j),d=gate(0,.29,.43,.91),x=(249+17*sin(j))*cos(a)*d,y=(73+7*cos(j*7))*sin(a)*d,t=.74+.3*R(j);
      haze(x,y,89*t,72*t,'#f13800',d);
      at(x,y,a+.27*sin(11*u+j),d*t,d*t);
      D('M0 -49Q19 -25 66 -38Q25 -19 73 11Q53 4 53 22Q44 50 0 39L-37 3Z',lin(-41,0,59,5,'#fc390e90','#ff8217','#fff75daf'));end()
    }
    for(let i=0;i<8;i++){
      let t=(u-.38-R(i)*.14)*2;
      cloudRing((i%4-1.5)*81,(i>3?1:-1)*46,47,47,t,gold,'#ff7d1a')
    }
    flecks(0,0,281,116,'#ffac34',u,51,14)
  }
  function helm(){
    let quest=index===66,t=move(.03,.65),x=mix(-137,44,t),y=63-112*sin(PI*t*.74);
    smoke(x-43,y+44,74,47,'#8c4f23','#ce8f45',u,gate(.02,.16,.41,.76));
    for(let i=0;i<18;i++){
      let d=R(i),a=R(473+i)*3;
      haze(x-24-55*d,y+45+31*sin(a),21,18,'#965d2c',gate(.01,.13,.44,.76)*.39)
    }
    let k=1-move(.53,.74);
    at(x,y,t*1.1-.62,k,.78*k);
    at(0,0,6.8*t);
    for(let i=0;i<8;i++){
      at(0,0,i*PI/4);
      D('M-3 -7L-6 -53Q-15 -71 0 -79Q15 -73 6 -52L3 -7Z',lin(-8,0,7,0,'#482637','#be743a','#684033'),'#ffc567',2);
      line(-6,-54,6,-54,gold,3);end()
    }
    ring(0,0,49,'#ffcf71',18);ring(0,0,49,'#572c27',14);ring(0,0,46,'#9d5425',5);
    E(0,0,17,17,rad(-8,-5,25,'#f1b853','#944723','#391c25'),gold,2);
    E(0,0,8,8,'#301625','#bd7334',2);
    for(let i=0;i<8;i++)E(49*cos(i*PI/4),49*sin(i*PI/4),2,2,gold);
    end();end();
    let m=move(.51,.73);
    at(47,-11,0,m,m);
    haze(0,0,99,103,'#ffdc54',1-move(.76,.95));
    if(quest){
      D('M-13 -45L13 -45L6 13H-7ZM-9 21L0 15L9 21L9 32L0 38L-9 32Z','#fff581','#b17114',3)
    }else oval(0,0,43,55,0,gold,0,move(.59,.89));
    end();
    flecks(47,-11,103,104,gold,(u-.49)/.51,32,24,3.4)
  }
  function siphon(){
    let m=gate(.02,.19,.54,.93);
    smoke(0,-49,68,70,'#e93abd','#f294fe',u,m);
    for(let i=0;i<3;i++){at(0,-47,u*7+i*2,m,m);
      E(0,0,59,28,null,'#ffd1ff',3);end()}
    let f=move(.41,.77);
    for(let j=0;j<5;j++)haze((j-2)*16*sin(f*PI),-48+157*f,11,13,'#eaa5fc',m);
    cloudRing(0,-49,62,66,u,'#ffccfb','#e456d1')
  }
  function cult(){
    oval(0,8,43,53,0,'#9679af');
    let k=gate(.01,.22,.65,1);
    smoke(0,1-37*u,87,94,'#180d27','#321139',u,k);
    for(let i=0;i<8;i++)spiral(4,12,68*k,71*k,u*4+i*.7,7,'#37154252',12);
    flecks(0,0,72,92,'#9d51be',u,18,-23)
  }
  function singer(){
    if(index===71){
      let t=move(.07,.64);
      for(let j=0;j<4;j++){
        let a=j*1.57+u*5;
        at(0,0,a,t,t,1-move(.48,.86));
        D('M-24 -114Q113 -133 139 6Q111 -73 -24 -114Z',lin(-15,-124,144,0,'#ffe984','#ffc32683','#f6421500'));end()
      }
      let d=move(.29,.62);
      oval(0,17,44*abs(cos(d*PI)),57,d<.5?0:7,'#ff723b');
      smoke(0,22,58,65,'#f63517','#ffd343',u,gate(.18,.38,.63,.83));
      flecks(0,11,135,98,gold,u,28)
    }else{
      oval(0,21,43,60,0,ice);
      cloudRing(0,19,82,95,u,white,'#68c6ff');
      const stops=[[-139,-29,'#ccedff'],[100,-55,'#ffde70'],[-114,40,'#abfbff'],[158,37,'#ffc1e8'],[-24,-61,'#a6d7ff']];
      stops.forEach(([x,y,c],i)=>{
        let t=(u-.1*i-.13)/.55;if(t<=0||t>=1)return;
        for(let j=0;j<33;j++){
          let a=R(i*82+j)*T,d=(33+40*R(32+j))*(1-(1-t)**3);
          let X=x+cos(a)*d,Y=y+sin(a)*d+34*t*t;
          line(X,Y,X+cos(a)*11,Y+sin(a)*9,c+'af',1.5);E(X,Y,1.7,1.7,white)
        }
        haze(x,y,61,54,c,sin(PI*t));twinkle(x,y,29*sin(PI*t),white,t)
      })
    }
  }
  function timeDrake(){
    let k=move(.08,.46);
    let soldier=index===75;
    oval(0,0,39*k,53*k,soldier?0:1,gold);
    smoke(0,0,85,88,'#fff083','#ffba33',u,gate(.03,.16,.29,.61));
    if(soldier){
      for(let i=0;i<2;i++){
        at(0,0,0,1,1,gate(.19,.36,.7,.97));
        E(0,0,51+i*5,63+i*5,null,i?'#a7fa42':'#589b1e',5);end()
      }
      cloudRing(0,0,82,97,u,'#fff785','#9bf138')
    }else{
      E(0,0,50*(1-move(.38,.63)),64,rad(0,0,63,white,'#fffdda','#ffd541ad'));
      D('M-26 -38L25 -38L-12 3L25 37H-25L14 0Z',null,'#f8cb63',2.5)
    }
    flecks(0,0,105,118,gold,u,38,9)
  }
  function fissure(){
    for(let z of L)for(let i=0;i<4;i++){
      let q=move(i*.06,.48+i*.025),p=[[0,0]],Y=0;
      for(let j=1;j<12;j++){
        let x=z*j*28*q;Y=(i-1.5)*41*j/12+29*(R(13*i+j)-.5);
        p.push([x,Y]);
        if(j%3===1)line(x,Y,x+z*23,Y+(i-1.5)*26,gold,1.5)
      }
      points(p,'#6b421e',9);points(p,'#f3a125',5);points(p,'#fff6a1',2)
    }
    flecks(0,0,268,69,gold,u,27)
  }
  function talanji(){
    let k=gate(0,.25,.38,.57),m=move(.38,.59);
    for(let i=0;i<10;i++){
      at(0,0,i*T/10+u*.42,k,k);
      D('M-22 -8Q-16 -46 -28 -67L-7 -51L-12 -116L0 -108L16 -62L28 -81L21 -14Z',lin(-18,0,24,0,'#1268a3','#8af3ff','#126ce4','#0e4262'),ice,1.7);
      line(0,-5,-6,-96,'#d6fcff',2);end()
    }
    at(0,0,0,m,m);
    E(0,0,92,92,rad(-17,-17,129,'#2fbbdf','#133f85','#10162e'),'#2970bc',4);
    smoke(0,0,81,81,'#205b9d','#189cfa',u,.75);
    for(let i=0;i<44;i++){
      let a=i*2.4+u,r=88*sqrt(R(i));
      E(r*cos(a),r*sin(a),1+R(27+i)*2,1.8,i%2?ice:'#8180ff')
    }
    D('M-23 -21L5 -50L21 -34L-3 -8L4 0L16 -14L37 9L1 47L-36 10L-16 -10L-4 3L-13 12L0 25L16 9L3 18L-23 -8Z','#7fefff','#e1ffff',2);
    end();
    cloudRing(0,0,122,116,(u-.29)/.64,ice,'#346cdf')
  }
  function harvest(){
    let k=move(.02,.4),shrink=1-.16*move(.65,.91);
    smoke(0,0,106,105,'#71320a','#feba36',u,gate(.02,.22,.48,.72),.61);
    at(0,0,0,k*shrink,k*shrink);
    for(let j=0;j<6;j++){
      at(0,0,T*j/6);
      D('M-52 -71L-33 -78L0 -124L33 -78L52 -71L19 -56L0 -43L-19 -56Z',lin(0,-121,0,-43,'#ffdf8e','#814514','#ffce5e','#f5a525'),'#fff6b6',3);
      D('M0 -106L24 -79L0 -55L-24 -79Z','#b66c19','#fffab6',2);
      D('M-10 -74L0 -87L10 -74L0 -64Z',gold);
      line(-47,-68,0,-57,white,2);end()
    }
    ring(0,0,58,'#fff493',5);oval(0,0,39,50,0,gold);
    haze(0,0,91,105,'#ffea77',gate(.1,.28,.46,.67));
    twinkle(0,0,58*gate(.19,.34,.46,.61),white);end();
    flecks(0,0,134,131,gold,u,31,8)
  }
  function fate(){
    let orbit=move(.05,.59),collapse=move(.59,.86),q=gate(.15,.36,.83,.98);
    vortex(0,12,109,107,u,'#ffc465');
    for(let i=0;i<19;i++){
      let a=i*2.4+orbit*2,d=(26+R(i)*100)*(1-.84*collapse),k=sin(PI*u)*.7+.14;
      at(cos(a)*d,sin(a)*d,a+u*8,k,k);
      D('M-13 -3L3 -17L11 7L-6 14Z',lin(-9,-8,9,13,'#efd288','#533c31','#1d1523'),'#855831',1);
      D('M-13 -3L0 0L3 -17Z','#d6ab52');end()
    }
    for(let z of L)for(let side of L){
      const X=z*273,Y=side*(side===1?99:132),a=atan2(Y,X),insert=move(.08,.51);
      at(0,8,a,1,1,q);
      for(let j=0;j<=14;j++){
        let x=j*19+280*(1-insert);if(x>276)continue;
        let y=sin(x/93+u*10)*6*(1-move(.34,.61));
        let r=j%2?3.5:8;
        E(x,y,13,r,null,'#321e10',8.5);
        E(x,y,13,r,null,lin(0,y-r-2,0,y+r+2,'#ffdb83','#64402b','#ab7848','#261617'),4)
      }
      end()
    }
    at(0,9,0,1,1,q);
    for(let i=0;i<4;i++){
      let r=49+i*9;
      ring(0,0,r,i%2?'#ffdd85':'#99541d',3,2.4*i+u*8,2.4*i+u*8+4.44)
    }end();
    haze(0,9,87,96,'#ffed8b',q);
    cloudRing(0,9,111,104,(u-.18)/.72,'#ffe997','#ffbb31');
    flecks(0,9,152,127,'#e5b761',(u-.37)/.63,45,5,3.4)
  }
  g.save();
  g.globalAlpha*=gate(0,.046,.895,1);
  g.lineJoin='round';g.lineCap='round';
  // The cast direction follows the original take. The compositor positions
  // the whole action at the target, independently of whose turn it is.
  switch(index){
    case 0:case 21:case 52:arcane();break;
    case 1:case 2:magma();break;
    case 3:braid();break;
    case 4:sapling();break;
    case 5:emperor();break;
    case 6:barrage();break;
    case 7:mastermind();break;
    case 8:case 20:journey();break;
    case 9:case 69:fireball(index===9);break;
    case 10:dreamEnd();break;
    case 11:army();break;
    case 12:rattle();break;
    case 13:case 14:gaze(index===14);break;
    case 15:offspring();break;
    case 16:mother();break;
    case 17:split();break;
    case 19:genie();break;
    case 22:hodir();break;
    case 23:ribbon();break;
    case 24:case 61:drain(index===61);break;
    case 25:steal();break;
    case 26:chronos();break;
    case 27:crew();break;
    case 28:case 29:case 30:case 34:voidSpawn();break;
    case 31:case 32:incubate();break;
    case 33:unknown();break;
    case 35:duplicate();break;
    case 36:case 59:forge();break;
    case 37:case 38:case 39:case 40:oldWord();break;
    case 41:blessing();break;
    case 42:guardian();break;
    case 43:shell();break;
    case 44:halls();break;
    case 45:case 50:case 58:case 67:case 77:discover();break;
    case 46:portal();break;
    case 47:rewind();break;
    case 48:corpse();break;
    case 49:blood();break;
    case 51:contract();break;
    case 53:ghouls();break;
    case 54:clockIn();break;
    case 55:case 56:flyer(index===56);break;
    case 57:tyr();break;
    case 60:embrace();break;
    case 62:bloom();break;
    case 63:doomFlight();break;
    case 64:doomFlame();break;
    case 65:case 66:helm();break;
    case 68:siphon();break;
    case 70:cult();break;
    case 71:case 72:singer();break;
    case 73:case 75:timeDrake();break;
    case 74:fissure();break;
    case 76:talanji();break;
    case 78:harvest();break;
    case 79:fate();break
  }
  g.restore()
 }
 return {keys,paint}
})();
