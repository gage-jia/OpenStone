// Personal effects for cards without an authored action.
// Jointed objects in a shared 852 x 393 table space. No light sprites.
const StageObjects=(()=>{
 const keys='train bananas axe vial orbits tornado pistols dinosaur phoenix banner rod tomb wings heart tide watch'.split(' ');
 const {sin,cos,PI,abs,min,max}=Math,{fade,ease,smooth,sat,tau,hash}=StageBrush;
 function paint(key,g,u,s,P,seed,detail){
   const rand=i=>hash(seed+i*9857)/4294967296;
   const D='#321b23',B='#803a1b',R='#b42b27',H='#ffeca8',G='#cc852e',W='#efdbc0',S='#94b4bd',K='#283840',C='#58c6bf';
   const ready=smooth(u/.45),drop=1-ready,impact=sin(PI*sat((u-.39)/.21)),out=ease((u-.48)/.52),blink=sin(PI*out);
   const mix=(a,b,t)=>a+(b-a)*t;
   function at(x,y,a,f,w=1,h=w){g.save();g.translate(x,y);g.rotate(a);g.scale(w,h);f();g.restore()}
   function line(c,w,...v){
     g.strokeStyle=c;g.lineWidth=w;g.beginPath();for(let i=0;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);g.stroke()
   }
   function fill(c,stroke=D,w=2){
     if(c){g.fillStyle=c;g.fill()}
     if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}
   }
   function poly(c,...v){g.beginPath();for(let i=0;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);g.closePath();fill(c)}
   function dot(c,x,y,w,h=w,stroke=D,th=2){g.beginPath();g.ellipse(x,y,w,h,0,0,tau);fill(c,stroke,th)}
   const grad=(x,y,X,Y,...a)=>{let l=g.createLinearGradient(x,y,X,Y);a.forEach((c,i)=>l.addColorStop(i/(a.length-1),c));return l};
   const metal=(x,X)=>grad(x,0,X,0,K,S,'#e5efe4','#52707e',K);
   const brass=(x,X)=>grad(x,0,X,0,B,G,H,G,B);
   const repeat=(n,f)=>{for(let i=0;i<n;i++)f(i)};
   const both=f=>{f(-1);f(1)};
   g.save();g.lineCap=g.lineJoin='round';g.globalAlpha*=fade(u,0,.13,.79,1);
   switch(key){
    case 'train':{
      const x=448*drop-570*smooth((u-.52)/.48);
      line(D,10,-370,78,370,78);line(S,3,-370,76,370,76);
      repeat(19,i=>line(B,8,-360+i*40,83,-355+i*40,91));
      at(x,4*impact-.8*sin(u*67),0,()=>{
        const iron=(lo,hi)=>grad(0,lo,0,hi,'#13171c','#51636a','#99a297','#344047','#202b31','#080f17','#30272a');
        const copper=grad(0,-70,0,58,'#39201c','#ac7239','#f2ce88','#643825','#bf814b','#321c16');
        const wheel=8*u-x/25,slip=sin(wheel)*11,axle=cos(wheel)*11;
        repeat(14,i=>{
          const f=(i/14+1.8*u)%1,r=13+42*f;
          g.save();g.globalAlpha*=(1-f)*.83;
          const smoke=g.createRadialGradient(-r*.26,-r*.28,1,0,0,r);
          ['#b9ada1','#655953','#322e2f','#25192400'].forEach((c,j)=>smoke.addColorStop(j/3,c));
          at(-91+204*f,-79-84*f+sin(14*f+i)*9,i,()=>dot(smoke,0,0,r,r,null));
          g.restore()
        });
        poly(iron(-36,43),-129,-31,-105,-37,64,-37,64,46,-129,46);
        poly(grad(29,0,140,0,'#210f11','#873b22','#54211d','#302021','#692918'),29,40,29,-84,137,-84,137,42);
        poly(iron(-101,-73),10,-77,25,-101,141,-98,159,-77);
        line('#d5a064',3,12,-78,156,-78);
        for(const d of [39,88]){
          poly(grad(0,-67,0,-15,'#191820','#7c3224','#da782d','#ffce67'),d,-66,d+35,-66,d+35,-14,d,-14);
          line('#36201b',4,d+17,-66,d+17,-14);line(B,4,d,-48,d+35,-48);
          line('#ce945c',1,d,-14,d+35,-14,d+35,-65)
        }
        for(const h of [-123,-68,-5,29]){
          line(D,12,h,-34,h,36);line(copper,8,h,-34,h,36);
          repeat(5,j=>dot('#efb76b',h,-29+13*j,1.7,1.7,D,.7))
        }
        poly(metal(-112,-60),-106,-33,-109,-64,-124,-85,-49,-85,-62,-64,-67,-33);
        for(const y of [-85,-63,-36])line(copper,5,-111+(y===-85?-13:0),y,-60+(y===-85?12:0),y);
        poly(iron(29,58),-149,30,141,30,147,60,-181,60);
        line(copper,5,-151,33,143,33);
        repeat(6,i=>line('#532a20',5,-148+i*6,36,-180+i*11,69));
        for(let i=0;i<4;i++)at(-104+67*i,47,wheel,()=>{
          dot(K,0,0,29);dot('#110f15',0,0,24,24,'#a77949',2);
          repeat(10,j=>line('#8d4c2d',4,0,0,21*cos(j*PI/5),21*sin(j*PI/5)));
          dot(brass(-11,11),0,0,10);dot(K,0,0,4)
        });
        line(D,11,-104+axle,47+slip,97+axle,47+slip);line('#8e8983',6,-104+axle,46+slip,97+axle,46+slip);
        repeat(4,i=>dot(brass(-115+i*67,-93+i*67),-104+67*i+axle,47+slip,6));
        dot(copper,-129,0,19,23);dot(H,-131,-2,11,15);
        repeat(11,i=>{const f=(u*4+rand(i))%1;line('#f4af51',1.6,52+125*f,69-22*sin(f*PI)*rand(i+71),60+125*f,71-22*sin(f*PI)*rand(i+71))});
      });break
    }
    case 'bananas':{
      repeat(5,i=>{
        const k=sat((u-.046*i)/.68),h=4*k*(1-k),d=i-2;
        at(d*(29+75*k),129-211*h+24*d*sin(PI*k),d*.48+5.2*(1-k),()=>{
          poly(B,-6,-17,-19,-36,-7,-44,2,-25);
          g.beginPath();g.moveTo(-9,-20);g.bezierCurveTo(18,-9,38,50,-44,70);
          g.bezierCurveTo(7,74,68,17,6,-26);g.closePath();fill(grad(-12,-10,22,21,'#9e8019','#f9c528','#fff096','#d2951b'));
          g.beginPath();g.moveTo(3,-7);g.quadraticCurveTo(34,36,-27,64);fill(null,'#b46916',2);
          dot(B,-42,69,4,3);repeat(6,j=>dot('#995812',17+4*sin(j*4),6+j*5,1.3,1.7,null))
        },.68+.47*h)
      });break
    }
    case 'axe':{
      at(-26+160*drop,-20-52*drop,-.65+2.8*drop+.25*blink,()=>{
        poly(brass(-12,12),-11,-115,11,-115,14,126,0,145,-14,126);
        for(let i=0;i<7;i++)line(B,6,-10,23+12*i,10,15+12*i);
        both(d=>at(0,-63,0,()=>{
          g.beginPath();g.moveTo(0,-18);g.quadraticCurveTo(79,-9,96,-65);g.bezierCurveTo(123,-19,113,22,86,52);g.quadraticCurveTo(57,7,0,7);fill(metal(3,112));
          g.beginPath();g.moveTo(90,-42);g.quadraticCurveTo(107,2,85,36);fill(null,W,5);
          poly(R,7,-10,71,-21,81,18,35,3,0,0)
        },d,1));
        dot(G,0,-67,19);dot(R,0,-67,12)
      });
      if(u>.45)both(d=>line('#562f1c',4,-98,41,-98-74*d*out,47,-98-82*d*out,68,-98-128*d*out,73));break
    }
    case 'vial':{
      const acid=seed%2?'#76aa3c':'#a852a6';
      at(94*drop,22+58*drop,-.27+.29*sin(13*u)-5*drop,()=>{
        poly('#7da6b6',-25,-106,-29,-34,-67,17,-63,78,-39,100,44,100,71,73,65,9,30,-32,23,-106);
        const slope=17*cos(u*21);
        g.beginPath();g.moveTo(-58,18);g.quadraticCurveTo(-42,4+slope,0,10);
        g.quadraticCurveTo(34,15-slope,58,11);g.lineTo(62,68);g.lineTo(38,92);g.lineTo(-36,92);g.lineTo(-54,73);g.closePath();
        fill(grad(0,0,0,95,'#d2f4a6',acid,'#391837'));
        repeat(12,i=>dot('#ffffff73',(rand(i)-.5)*73,78-54*((u*2+rand(i+47))%1),2+i%6,2+i%6,null));
        poly(brass(-20,24),-29,-93,-26,-112,24,-112,30,-93);
        poly(B,-17,-115-70*out,-22,-137-70*out,24,-137-70*out,19,-115-70*out);
        line('#ffffffce',5,-17,-74,-16,-28,-45,12,-45,38)
      });
      repeat(7,i=>dot(acid,(i-3)*111*out,-61-51*blink+143*out*rand(i),2+6*rand(i)));break
    }
    case 'orbits':{
      const spin=u*5.3;
      for(let j=0;j<3;j++)at(0,-3,(j-1)*.48,()=>{
        dot(null,0,0,212+24*j,46+j*8,'#eed39798',2);
        let a=spin*(j===1?-1:1)+j*2.1;
        const x=cos(a)*(212+24*j),y=sin(a)*(46+j*8),r=21+8*sin(a);
        dot(grad(x-r,y-r,x+r,y+r,H,[C,G,'#ad6a9a'][j],D),x,y,r);
        if(j===1)dot(null,x,y,r*1.6,r*.32,H,3)
      });
      dot(grad(-65,-65,54,56,'#ecdcbe','#86718e','#282238'),0,0,60*ready+2);
      repeat(5,i=>dot('#5d5474',sin(i*11)*36,cos(i*5)*37,3+i,4+i,'#635578',2));break
    }
    case 'tornado':{
      for(let j=0;j<13;j++){
        const R=(33+11*j)*(.2+.8*ready),x=66*sin(u*8+j*.41),y=96-j*17;
        g.beginPath();g.ellipse(x,y,R,12+j,0,0,tau);fill(j%2?'#78869bba':'#a3b8c3c4',K,1);
        for(const d of [0,PI]){
          const a=u*26+j*.42+d;at(x+R*cos(a),y+23*sin(a),a,()=>poly(j%2?W:B,-15,-4,0,-5,13,1,-4,6))
        }
      }break
    }
    case 'pistols':
      both(d=>at(d*(99+174*drop+30*impact),35,-drop*PI*2*d+.3*d*impact,()=>{
        poly(B,23,-11,62,11,84,71,51,85,12,23,-1,22);
        poly(grad(0,-39,0,3,K,S,W,K),-135,-37,57,-37,46,0,-135,0);
        poly(brass(-127,-36),-126,1,-124,13,-25,13,-13,-8);
        dot(G,2,-16,39);dot(K,2,-16,31);
        repeat(6,i=>dot(brass(-23,25),2+21*sin(PI*i/3+PI*ready),-16+21*cos(PI*i/3+PI*ready),7));
        line(W,2,-129,-27,-38,-27);line(G,5,37,25,62,65);
        if(u>.46)at(-18+out*73,-31-109*blink,11*out,()=>poly(G,-14,-6,13,-6,11,6,-14,6))
      },d,1));break;
    case 'dinosaur':{
      const gap=67*(drop+out*.68);
      both(d=>at(0,d*(gap+14),d*.17*drop,()=>{
        poly(grad(0,0,0,82,'#7b3720','#647333','#323320'),-228,75,-208,14,-131,0,0,7,140,1,215,33,234,89,55,72,-111,90);
        repeat(12,i=>{
          const x=-188+34*i;
          poly(grad(x,0,x+18,-52,'#986d39',W,H),x,5,x+16,-20-28*rand(i+27*d),x+29,3)
        });
        repeat(10,i=>dot('#a8a257',-174+i*38,27+13*rand(i),9,6,'#394625'))
      },d,d));break
    }
case 'phoenix':
    case 'wings':{
      const flame=key==='phoenix';
      const flap=sin(PI*u*3.5)*.47;
      const a=flame?'#c43719':'#7ca1b5',b=flame?'#fa9e24':'#dddcd1';
      at(0,83*drop-158*out,.03*sin(u*4),()=>{
        both(d=>at(0,0,flap,()=>{
          for(let i=0;i<9;i++){
            at(6,0,-.66+i*.12,()=>{
              const l=280-16*i;
              g.beginPath();g.moveTo(0,-14);g.quadraticCurveTo(l*.6,-40,l,-27+21*flap);g.quadraticCurveTo(l*.67,23,1,24);
              fill(grad(0,0,l,0,a,b,H,a),'#543226');line('#e9b163',2,6,0,l*.8,-13)
            })
          }
        },d*(.15+.85*ready),1));
        dot(grad(-26,-44,21,50,b,a,B),0,0,29,60);
        poly(H,8,-56,8,-92,44,-53);dot(a,-3,-72,25);dot(H,10,-77,7);dot(D,11,-76,3);
        for(let i=-1;i<=1;i++)poly(b,0,7,48*i,133+20*cos(i*2),9+21*i,40)
      });break
    }
    case 'banner':{
      both(d=>at(d*(135+92*drop),-37+23*impact-181*drop,d*.17,()=>{
        line(D,11,0,-58,0,169);line(G,4,0,-58,0,169);
        dot(G,0,-66,12);
        const c=d>0?'#8d2822':'#296184';
        for(let i=7;i>=0;i--){
          let x=15*i,y=8*sin(i*.7+u*10);
          const h=102+13*sin(i*1.2);
          poly(grad(x,0,x+24,0,c,'#ab8644',c),x,-49+y,x+16,-44+y,x+16,h,x,h-5)
        }
        poly(brass(30,94),57,-31,96,-3,81,49,42,70,24,6);
        poly(c,57,-16,86,1,70,42,49,51,37,9)
      },d,1));break
    }
    case 'rod':{
      const tug=33*sin(PI*ready)-64*out;
      const x=119-53*out,y=64+tug;
      g.beginPath();g.moveTo(-240,88);g.quadraticCurveTo(-111,-145,75,-117+tug*.42);fill(null,D,9);fill(null,G,5);
      line(W,2,75,-117+tug*.42,x,y);
      dot(B,-189,51,27);dot(G,-189,51,20);dot(K,-189,51,10);
      at(x,y,-.32+sin(23*u)*.24,()=>{
        poly(C,-49,-2,-89,-25,-87,29);dot(grad(0,-24,0,28,K,C,W),0,0,57,26);
        dot(W,32,-4,10);dot(D,34,-2,4);line(K,2,-26,3,-44,-7,-44,9,-26,3)
      });break
    }
    case 'tomb':{
      both(d=>at(118*d,152*drop,-d*(.1+.23*blink),()=>{
        const stone=metal(-65,62);
        poly(stone,-69,98,-57,-59,-29,-98,21,-107,64,-71,68,104);
        poly('#50616b',-47,75,-42,-49,-15,-85,36,-63,46,71);
        dot(W,0,-33,24,27);
        for(let k of [-1,1])dot(D,10*k,-36,5,8);
        for(let i=0;i<4;i++)line('#899188',3,-30,21+9*i,20,21+9*i);
        line(K,4,32,-87,9,-73,18,-56,2,-11);
        poly('#6e817c',-89,112,-74,92,81,92,91,117)
      }));break
    }
    case 'heart':{
      const v=1+.16*sin(19*u)+impact*.2;
      at(0,12,0,()=>{
        g.beginPath();g.moveTo(0,96);g.bezierCurveTo(-213,-24,-55,-152,0,-57);g.bezierCurveTo(55,-152,213,-24,0,96);
        fill(grad(-70,-76,32,77,'#f9bba7',R,'#770e24'),D,6);
        line(H,4,-6,-62,-22,-15,12,8,0,53);
        for(let i=0;i<3;i++)at(0,-26+i*29,.28,()=>poly(brass(-37,37),-44,-7,44,-7,44,7,-44,7))
      },v);break
    }
    case 'tide':{
      both(d=>at(d*(287-154*ready),16+88*drop,d*blink,()=>{
        const shell=grad(0,-85,0,77,'#327682','#99c9ba','#ebe0bd');
        for(let i=-4;i<=4;i++)at(0,58,i*.29*(1-out),()=>{
          g.beginPath();g.moveTo(-5,0);g.quadraticCurveTo(-55,-149,0,-145);g.quadraticCurveTo(50,-137,5,0);fill(shell,K)
        });
        dot(W,0,37,32);dot('#fffce2',-12,26,9,7,null)
      }));break
    }
    case 'watch':{
      at(0,-17,PI*drop,()=>{
        line(B,9,0,-70,0,-126);dot(brass(-31,31),0,-97,25);
        dot(brass(-109,112),0,5,110);dot(W,0,5,91);
        repeat(12,i=>at(0,5,i*PI/6,()=>line(B,4,0,-66,0,-84)));
        at(0,5,-u*15,()=>line(D,7,0,11,0,-72));at(0,5,-u*3,()=>line(R,7,0,11,0,-47));
        dot(B,0,5,9)
      });break
    }
   }
   g.restore()
 }
 return {keys,paint}
})();
