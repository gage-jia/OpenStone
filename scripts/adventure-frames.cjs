/* Draw the original field-guide fallback prints. No external fonts or images.
   node scripts/adventure-frames.cjs [--force] [ID ...]
   Set OPENSTONE_PLAYWRIGHT if Playwright is not installed in the local project.
*/
'use strict';
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const root=path.join(__dirname,'..');
const out=path.join(root,'App/Cards/Adventure');
function setup() {
 const tau=Math.PI*2;
 function canvas(w,h) {const el=document.createElement('canvas');el.width=w;el.height=h;return el}
 const C=canvas(512,776), A=canvas(192,140), I=canvas(480,350), grain=canvas(189,157);
 const X=C.getContext('2d'),Y=A.getContext('2d'), Z=I.getContext('2d'), G=grain.getContext('2d');
 let g=X,seed=1;
 function random(){seed=Math.imul(seed,1664525)+1013904223>>>0;return seed/4294967296}
 function hash(key){let h=2166136261;for(let i=0;i<key.length;i++)h=Math.imul(h^key.charCodeAt(i),16777619);return h>>>0}
 function hsl(h,s,l,a=1){return 'hsla('+h+','+s+'%,'+l+'%,'+a+')'}
 const grit=G.createImageData(grain.width,grain.height);
 for(let i=0;i<grit.data.length;i+=4){
   grit.data[i]=grit.data[i+1]=grit.data[i+2]=random()>.5?255:0;
   grit.data[i+3]=Math.floor(random()*34);
 }
 G.putImageData(grit,0,0);
 function grad(a,colors){colors.forEach((c,i)=>a.addColorStop(i/(colors.length-1),c));return a}
 function line(x,y,xx,yy,...colors){return grad(g.createLinearGradient(x,y,xx,yy),colors)}
 function glow(x,y,r,...colors){return grad(g.createRadialGradient(x,y,0,x,y,r),colors)}
 function metal(x,y,xx,yy){return line(x,y,xx,yy,'#945424','#ffe19b','#fff5c2','#be8349','#895028','#fed574','#fff4bc','#99522c')}
 const ink='#29191c';
 function draw(p,fill,stroke,w=1){if(typeof p==='string')p=new Path2D(p);if(fill){g.fillStyle=fill;g.fill(p)}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke(p)}return p}
 function box(x,y,w,h,r){const p=new Path2D;p.roundRect(x,y,w,h,r);return p}
 function circle(x,y,r){const p=new Path2D;p.arc(x,y,r,0,tau);return p}
 function polygon(x,y,r,n,offset=0,k=1){const p=new Path2D;for(let i=0;i<n;i++){let q=i*tau/n+offset;p.lineTo(x+Math.cos(q)*r,y+Math.sin(q)*r*k)}p.closePath();return p}
 function pin(x,y,r,base='#eebe69'){draw(circle(x,y,r),glow(x-r*.3,y-r*.4,r*1.4,'#fff7d3',base,'#4c2920'),ink,1.6)}
 function shadow(blur,y,color='#130c0aab'){g.shadowColor=color;g.shadowOffsetY=y;g.shadowBlur=blur}
 function clear(){g.shadowColor='transparent';g.shadowBlur=g.shadowOffsetY=0}
 function grainLayer(p,alpha=.65){g.save();g.globalAlpha=alpha;draw(p,g.createPattern(grain,'repeat'));g.restore()}
 function outlined(t,x,y,sz,limit,color='#fffbed',font='Georgia, "Songti SC", serif',w=5,weight=900){
   g.save();g.font=weight+' '+sz+'px '+font;g.fillStyle=color;g.lineJoin='round';g.textAlign='center';g.textBaseline='middle';
   g.strokeStyle='#1b1112';g.lineWidth=w;g.strokeText(String(t),x,y+1,limit);g.fillText(String(t),x,y,limit);g.restore();
 }
 const palette={DRUID:30,HUNTER:109,PALADIN:43,ROGUE:192,MAGE:209,PRIEST:52,SHAMAN:229,WARRIOR:356,WARLOCK:281,DEMONHUNTER:94,DEATHKNIGHT:188};
 const types={POWER:'英雄技能',HERO:'英雄',WEAPON:'武器',MINION:'随从',SPELL:'法术'};
 const tribes={DEMON:'恶魔',DRAGON:'龙',MECHANICAL:'机械',BEAST:'野兽',ELEMENTAL:'元素',QUILBOAR:'野猪人',PIRATE:'海盗',UNDEAD:'亡灵',MURLOC:'鱼人',ALL:'全部',NAGA:'纳迦',TOTEM:'图腾'};
 const emblems={
  blade:['M-59 47L-24 21 -57 -7 -34 -12 -13 4 47 -72 74 -76 72 -49 1 16 20 37 17 57 -14 28 -37 64 -36 73 -64 74 -73 60Z','M47 -72L-7 11 72 -49 74 -76Z M-59 47L-14 28 -37 64Z','M-25 21L1 16 M-13 4L-7 11'],
  frost:['M-8 -75H8L16 -33 57 -47 67 -31 32 -1 67 31 57 46 16 33 8 76H-8L-16 33 -57 46 -67 31 -32 -1 -67 -31 -57 -47 -16 -33Z','M0 -62L17 -1 0 62 -17 -1Z','M-57 -33L57 33 M-57 33L57 -33'],
  fire:['M-8 78C-76 68 -70 11 -38 -31Q-43 -2 -22 5Q12 -20 -2 -80Q53 -48 36 1Q55 -6 56 -28C102 54 25 78 12 78Z','M-7 77Q-45 44 -2 2L5 37 30 18Q45 64 -7 77Z'],
  mask:['M0 -68L40 -48 76 -64 64 -29 51 -22 51 40 0 77 -51 40 -51 -22 -64 -29 -76 -64 -40 -48Z','M0 -68L16 -41 0 48 -16 -41Z M-51 40L-19 34 0 77Z M51 40L19 34 0 77Z','M-42 -11L-13 -3 -22 12 -42 7Z M42 -11L13 -3 22 12 42 7Z'],
  shield:['M0 -78Q18 -54 66 -53Q70 43 0 81Q-70 43 -66 -53Q-18 -54 0 -78Z','M0 -63V63Q-49 34 -51 -38Q-27 -38 0 -63Z','M0 -45V40 M-36 -12H36'],
  bolt:['M23 -77H73L15 -9 57 -10 -61 83 -18 12 -62 19Z','M23 -77L3 -1 -62 19Z M3 -1L57 -10 -61 83Z'],
  heal:['M-22 -70H22V-24H69V23H22V70H-22V23H-69V-24H-22Z','M-22 -70L0 0 22 -70Z M-69 -24L0 0 -69 23Z M22 70L0 0 -22 70Z M69 -24L0 0 69 23Z'],
  moon:['M26 -77A80 80 0 1 0 76 43Q-10 71 -22 -6Q-25 -54 26 -77Z M43 -61L50 -33 78 -23 50 -16 43 14 35 -16 7 -23 35 -33Z','M-9 -62Q-94 23 15 75Q-105 50 -56 -37Z'],
  claw:['M-70 56Q-80 -32 -19 -72L-46 46Z M-25 77Q-31 -24 29 -77L-1 50Z M21 64Q25 -12 78 -47L46 44Z','M-70 56L-19 -72 -46 46Z M-25 77L29 -77 -1 50Z M21 64L78 -47 46 44Z'],
  leaf:['M-42 60Q-98 -16 23 -54Q60 -67 62 -80Q99 23 -26 65L-64 82 -77 76Z','M-70 74Q3 7 62 -80Q42 29 -70 74Z','M-45 -9L-26 30 37 18 M-11 -37L-4 3 48 -15'],
  potion:['M-29 -74H29V-56L20 -50V-20C94 17 59 77 8 77H-8C-59 77 -94 17 -20 -20V-50L-29 -56Z','M-47 14Q-19 30 45 12Q44 58 0 62Q-50 54 -47 14Z','M-20 -49H20 M-19 -30H19'],
  book:['M0 -36Q-34 -62 -77 -58V43Q-34 42 0 68Q34 42 77 43V-58Q34 -62 0 -36Z','M0 -36Q-34 -62 -77 -58V43Q-34 42 0 68Z','M0 -32V57 M-57 -33L-18 -20 M-57 -12L-18 1 M-57 10L-18 24 M38 -36L45 -13 61 -6 45 1 38 25 31 1 16 -6 31 -13Z'],
  anchor:['M-40 -29H-10V-43A20 20 0 1 1 10 -43V-29H40V-12H10V47L48 22 36 12 76 2 66 40 57 33 0 79 -57 33 -66 40 -76 2 -36 12 -48 22 -10 47V-12H-40Z','M0 -29V68L-57 33 -48 22 -10 47 -10 -29Z'],
  eye:['M-82 0Q-14 -99 82 0Q5 100 -82 0Z','M-39 0A39 39 0 1 0 39 0A39 39 0 1 0 -39 0','M0 -32Q-32 0 0 32Q32 0 0 -32Z'],
  tower:['M-64 -69H-40V-43H-12V-69H12V-43H40V-69H64V-12L45 7 60 70H-60L-45 7 -64 -12Z','M-64 -12H64L45 7H-45Z M-17 70V36Q0 15 17 36V70Z','M0 -22V-2'],
  skull:['M-42 28C-106 -37 -42 -75 0 -75C42 -75 106 -37 42 28L39 58 21 71H-21L-39 58Z','M-28 45L-22 69H22L28 45Z','M-45 -25Q-3 -17 -18 7Q-55 15 -45 -25 M45 -25Q3 -17 18 7Q55 15 45 -25 M0 9L-8 28H8Z M-10 47V61 M10 47V61'],
  wing:['M-69 59Q-39 -53 76 -72L58 -33 -11 -11 59 -19 38 11 -11 17 28 30 2 50 -35 42 -24 66 -70 75Z','M-69 59Q-39 -53 76 -72L-11 -11Z'],
  drop:['M0 -81Q-18 -51 -47 -13C-112 86 112 86 47 -13Q18 -51 0 -81Z','M-19 -28C-95 43 13 86 26 24Q-31 48 -19 -28Z'],
  crown:['M-55 38L-78 -45 -33 -11 0 -71 33 -11 78 -45 55 38Z M-53 50H53V70H-53Z','M0 -71L33 -11 0 38 -33 -11Z M-78 -45L-33 -11 -55 38Z M78 -45L33 -11 55 38Z','M0 -34L12 -7 0 21 -12 -7Z'],
  star:['M0 -80L19 -22 73 -42 36 3 74 51 16 32 0 81 -18 29 -76 49 -37 2 -73 -41 -19 -22Z','M0 -80V81L-19 -22Z M0 0L73 -42 36 3 74 51Z'],
  arrow:['M-68 53L-35 25 -20 26 29 -32 12 -50 76 -76 52 -10 37 -23 -12 34 -9 48 -42 80 -45 57Z','M-68 53L-35 25 -20 26 29 -32 12 -50 76 -76 -45 57Z','M-60 -26Q-39 -64 0 -54 M32 49Q77 39 71 -6'],
  ankh:['M0 -78C52 -74 41 -15 14 -9H54V11H9L16 75H-16L-9 11H-54V-9H-14C-41 -15 -52 -74 0 -78Z','M0 -60Q-31 -57 0 -18Q31 -57 0 -60Z M-16 75L0 4 16 75Z'],
  crystal:['M-60 -20L0 -79 60 -20 48 34 0 81 -48 34Z','M0 -79L23 -19 0 81 -23 -19Z M-60 -20L-23 -19 -48 34Z M60 -20L23 -19 48 34Z','M-60 -20H60'],
  axe:['M-69 69L-2 -24 -19 -40 -8 -60 11 -41 40 -78 57 -67 32 -29Q45 -21 74 -31Q71 17 18 44L7 3 -50 82Z','M32 -29Q45 -21 74 -31Q71 17 18 44Z','M-4 -19L8 0'],
 };

 const motifs=[
  [/冰|霜|雪|寒|冻|凛/,'frost',193],[/烈焰|炎|火|炽|烧|熔/,'fire',15],[/雷|闪电|风暴|震击|电能/,'bolt',224],[/暗影|梦魇|虚空|暗夜|月/,'moon',268],
  [/净化|神圣|光耀|圣光|复活|救赎/,'ankh',39],[/治疗|恢复|医疗|生命值回/,'heal',148],[/毒|药水|实验|毒液/,'potion',98],[/树|野性|藤|草|自然|花|种子/,'leaf',118],
  [/法力|晶|水晶|宝石/,'crystal',214],[/海盗|战舰|船|锚/,'anchor',191],[/涌|水流|鱼人|洪|河|浪|血/,'drop',194],[/城|塔楼|要塞|堡垒|监狱|营地/,'tower',38],
  [/亡者|骸骨|死神|墓地|骷髅|死亡|灵魂/,'skull',163],[/翼|飞|龙|羽/,'wing',31],[/爪|熊|野兽|虎|狼|狮|猎犬/,'claw',32],[/护盾|盾|护甲|防御|保卫|守护|嘲讽/,'shield',41],
  [/奥秘|发现|眼|观察|真相/,'eye',268],[/斧|锤|砍/,'axe',21],[/剑|武器|刀|刃|战斗|匕首/,'blade',21],[/射|箭|弓|狙击|猎/,'arrow',102],[/书|抽牌|抽一|抽两|抽三|抽取|卷轴|知识/,'book',217],
  [/女王|国王|总督|大领主|大帝/,'crown',39],[/斩杀|消灭|恐惧|亡语/,'skull',161],[/伤害/,'bolt',11],[/召唤/,'star',282]
 ];
 function choose(c) {
  const t=motifs.find(([r])=>r.test(c.name));
  const f=motifs.find(([r])=>r.test(c.desc));
  const k=t||({WEAPON:[0,'blade',206],HERO:[0,['shield','mask','crown','tower','ankh'][seed%5],palette[c.cardClass]??seed%360]})[c.type]||f;
  return k||[0,Object.keys(emblems)[seed%Object.keys(emblems).length],palette[c.cardClass]??seed%360]
 }
 function art(c) {
  g=Z;g.clearRect(0,0,480,350);g.save();g.translate(240,175);g.lineJoin='round';g.lineCap='round';
  const [,m,h]=choose(c),hue=h+random()*20-10,accent=hue+(random()<.5?40:-36),n=7+seed%8,gradient=metal(-72,-86,50,81);
  const field=box(-240,-175,480,350,0);
  draw(field,line(-135,-180,130,175,hsl(hue,72,10),hsl(hue,68,34),hsl(accent,74,46),hsl(hue,64,14)));
  draw(field,glow(0,-9,212,hsl(accent,98,88,.98),hsl(hue,96,61,.67),hsl(accent,79,44,0)));
  g.save();g.rotate(random()*tau);
  for(let i=0;i<21;i++){g.rotate(tau/21);draw('M-22 -285L0 0 34 -285Z',line(0,0,0,-205,'#ffedbb44','#ffffff00'))}g.restore();
  for(let j=0;j<3;j++){
   const p=new Path2D();p.moveTo(-245,190);
   for(let x=-245;x<275;x+=24)p.lineTo(x,120-Math.abs(x)*.45+random()*68+j*32-63);
   p.lineTo(265,190);p.closePath();
   draw(p,hsl(hue+24,46,16-j*5,.39+j*.16),hsl(accent,65,82,.45),1.3);
  }
  g.save();g.rotate(random()*tau);
  const rim=hsl(accent,97,83,.58);
  draw(polygon(0,0,149,n),'#211c4133',rim,1.5);
  draw(polygon(0,0,149,n,Math.PI/n),null,rim,1);
  draw(circle(0,0,141),null,rim,1.3);
  for(let i=0;i<n;i++){g.rotate(tau/n);draw(polygon(0,-141,5,4,0,1.7),'#ffefbb',ink,.8)}
  for(let i=0;i<60;i++){g.rotate(tau/60);draw('M0 -122V-129',null,'#fff4ae99',1.4)}
  g.restore();
  draw(circle(0,0,114),glow(0,-45,168,hsl(hue,83,37,.89),hsl(hue,77,12,.98)),gradient,4);
  draw(circle(0,0,107),null,rim,1.5);
  for(let j=0;j<81;j++){let x=random()*480-240,y=random()*350-175;if(x*x+y*y<12000)continue;
   let r=random()*2.4;draw(circle(x,y,r),'#fff8cba3');if(r>2.15){draw(polygon(x,y,5,4,0,.2),'#fff7db');draw(polygon(x,y,1.2,4,0,7),'#fff7db')}}
  const [path,facet,cut]=emblems[m];
  g.save();g.scale(1.09,1.09);g.translate(0,4);shadow(14,5);draw(path,'#5b2b1f',ink,8);clear();g.translate(0,-6);
  draw(path,gradient,'#fff6bd',2.8);
  if(facet)draw(facet,line(-20,-71,21,71,'#fffacf',hsl(accent,89,76),hsl(hue,79,38),'#ffd974'),'#6b38288f',2);
  if(cut)draw(cut,hsl(hue,62,12),hsl(hue,65,11),4.2);
  g.restore();
  grainLayer(field,.57);g.restore();
  Y.drawImage(I,0,0,192,140);
 }
 function gem(x,y,r,colors,text,sides=8){
  g.save();g.translate(x,y);g.lineJoin='round';let a=-Math.PI/2;
  shadow(6,5);draw(polygon(0,0,r+3,sides,a),metal(-r,0,r,0),ink,4);clear();
  draw(polygon(0,0,r-4,sides,a),colors[1],ink,2);
  for(let i=0;i<sides;i++){const p=new Path2D();p.moveTo(0,0);p.lineTo(Math.cos(a)*(r-5),Math.sin(a)*(r-5));a+=tau/sides;p.lineTo(Math.cos(a)*(r-5),Math.sin(a)*(r-5));p.closePath();draw(p,colors[i%colors.length])}
  draw(polygon(0,0,(r-5)*.76,sides,-Math.PI/2),glow(-10,-20,r*1.5,colors[0],colors[2],colors[1]),'#f8fded91',1.8);
  if(text!==undefined)outlined(text,0,4,72,r*1.56,'#fffdf7','Georgia, serif',8);
  g.restore()
 }
 function body(t){
  if(!t){draw('M192 530H320',null,'#875932',2);draw(polygon(256,530,12,4),'#996037','#fff1b1',2);return}
  t=String(t).replace(/[\u200b\u200e]/g,'').trim();
  let rows=[],font,sz,y;
  for(sz=31;sz>=16;sz--){
    font='600 '+sz+'px "PingFang SC","Hiragino Sans GB",sans-serif';g.font=font;
    rows=[];let cur='';
    for(let token of (t.match(/[A-Za-z0-9+\-\/.]+|./gu)||[])){
     if(g.measureText(cur+token).width>330&&!/^[、。，。：；？！）”]/.test(token)&&cur){rows.push(cur);cur=''}
     cur+=token
    }
    if(cur)rows.push(cur);if(rows.length*sz*1.21<=166)break;
  }
  g.fillStyle='#321e14';g.textAlign='center';g.textBaseline='middle';
  rows.forEach((s,i)=>g.fillText(s,256,526+(i-(rows.length-1)*.5)*sz*1.21,346))
 }
 function render(c){
   seed=hash(c.id);art(c);g=X;g.clearRect(0,0,512,776);g.save();g.lineJoin='round';g.lineCap='round';
   const h=palette[c.cardClass]??(hash(c.set)%360),t=c.type,banner=line(0,357,0,437,hsl(h,65,55),hsl(h,62,32),hsl(h,66,19),hsl(h,64,36)),metallic=metal(78,94,435,651);
   const base=t==='MINION'||t==='HERO'?new Path2D('M50 643L50 245C50 4 462 4 462 245V643Q462 697 419 697H93Q50 697 50 643Z'):box(50,79,412,614,38);
   shadow(10,6);draw(base,metallic,ink,10);clear();draw(base,null,'#ffecae',2);
   g.save();g.clip(base);draw(base,null,metallic,48);draw(base,null,ink,14);draw(base,null,metallic,10);
   const plate=box(69,381,374,282,24);draw(plate,glow(236,511,248,'#fff0c2','#ebce97','#c5935a'),ink,6);grainLayer(plate);
   const frame=(t==='MINION'||t==='HERO')?new Path2D('M71 390V241C71 38 441 38 441 241V390Z'):box(71,99,370,299,21);
   g.save();g.clip(frame);g.drawImage(I,43,92,426,310);g.restore();
   draw(frame,null,'#311915',12);draw(frame,null,metallic,5);
   draw('M86 446V613 M426 446V613 M165 626H347',null,'#986530b8',2.5);
   g.restore();
   for(const right of [false,true]){
    g.save();if(right){g.translate(512,0);g.scale(-1,1)}
    draw('M51 267L40 301 51 360 69 349 64 296Z',metallic,ink,3);
    draw('M55 422L36 436 57 475 71 460 74 431Z',metallic,ink,2);
    draw('M44 360L20 374 35 397 24 422 75 417 66 357Z',banner,ink,4);
    pin(59,305,7);pin(58,451,5);
    g.restore()
   }
   const band='M45 366Q256 337 467 366L458 431Q256 402 54 431Z';
   shadow(5,5);draw(band,banner,ink,10);clear();draw(band,null,metal(51,0,469,0),5);
   outlined(c.name,256,388,38,362,'#fff5d6','"Songti SC","PingFang SC",serif',5.8);
   body(c.desc||'');
   draw(box(139,625,234,46,20),line(0,624,0,672,'#331b14','#784221','#3c2419'),metallic,4);
   const cat=t==='MINION'&&tribes[c.race]?tribes[c.race]:types[t];
   outlined(cat,256,647,26,174,'#ffedc8','"Songti SC",serif',2.5);
   const cr={LEGENDARY:'#ffc04c',EPIC:'#dc8df4',RARE:'#57aafb'}[c.rarity]||'#9eddd4';
   pin(256,424,13,cr);pin(159,648,5);pin(353,648,5);
   if(!c.hideCost && (t!=='POWER'||c.cost||!/^被动/.test(c.desc)) && (t!=='HERO'||c.cost))gem(81,109,53,['#9eeafe','#133781','#2871d7','#5db2ef'],c.cost||0,6);
   if(t==='WEAPON'||t==='MINION')gem(88,642,49,['#ffe892','#864515','#d3971a','#fff6b7'],c.attack||0);
   if(t==='WEAPON'||t==='MINION'||t==='HERO')gem(428,642,49,t==='WEAPON'?['#ebf8ff','#3d4349','#65777e','#abbac1']:['#ffa884','#7b1419','#df282a','#ec6f60'],t==='WEAPON'?c.durability||c.health||0:c.health||0);
   g.restore();
   return [C.toDataURL('image/webp',.88).split(',')[1],A.toDataURL('image/webp',.90).split(',')[1]]
 }
 window.printCards=items=>items.map(render)
}
async function main(){
 const pw=require(process.env.OPENSTONE_PLAYWRIGHT||'playwright');
 const params=process.argv.slice(2),force=params.includes('--force'),ids=new Set(params.filter(x=>x[0]!=='-'));
 const input=Object.values(JSON.parse(fs.readFileSync(path.join(root,'源码/adventure-cards.json'),'utf8')));
 const hash=c=>crypto.createHash('sha256').update(JSON.stringify([setup.toString(),c.id,c.name,c.cost,c.desc,c.cardClass,c.attack,c.health,c.durability,c.type,c.race,c.rarity,c.hideCost])).digest('hex');
 fs.mkdirSync(out,{recursive:true});const cachePath=path.join(out,'manifest.json');
 const manifest=fs.existsSync(cachePath)?JSON.parse(fs.readFileSync(cachePath,'utf8')):{};
 const cards=input.filter(c=>{
   if(!/^[A-Za-z0-9_-]+$/.test(c.id))throw Error('Unsafe identifier '+c.id);
   return (!ids.size||ids.has(c.id))&&(force||manifest[c.id]!==hash(c)||!['A','F'].every(prefix=>fs.existsSync(path.join(out,prefix+c.id+'.webp'))))
 });
 if(!cards.length)return;
 const browser=await pw.chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu','--disable-background-timer-throttling']});
 let index=0,done=0;
 async function worker(){
  const page=await browser.newPage({offline:true});await page.evaluate(setup);
  while(index<cards.length){
   const items=cards.slice(index,index+=10);
   const images=await page.evaluate(cc=>window.printCards(cc),items);
   for(const [i,[f,a]] of images.entries()){
    const c=items[i];
    for(const [prefix,value] of [['F',f],['A',a]]){
      const body=Buffer.from(value,'base64');
      if(body.subarray(8,12).toString()!=='WEBP')throw Error('WebP unavailable');
      fs.writeFileSync(path.join(out,prefix+c.id+'.webp'),body)
    }
    manifest[c.id]=hash(c);done++;
   }
   if(done%200===0)console.log(done+'/'+cards.length)
  }
 }
 try{await Promise.all(Array.from({length:Math.min(4,Math.ceil(cards.length/10))},worker))}
 finally{await browser.close();fs.writeFileSync(cachePath,JSON.stringify(manifest));console.log('Generated',done)}
}
main().catch(e=>{console.error(e);process.exitCode=1});
