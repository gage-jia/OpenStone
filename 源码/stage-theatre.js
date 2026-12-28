// A turn consists of a set piece, an action by the actual minion and
// physical material left behind. No game RNG, text labels or hidden state.
const StageTheatre=(()=>{
 'use strict';
 const {sin,cos,PI,min,max,abs}=Math,{sat,smooth,ease,fade,hash,tau}=StageBrush;
 const take=(s,i)=>{const a=s.split(' ');return a[i%a.length]};
 // Distinguish printed versions by role. The first match takes precedence:
 // a pilot and a pirate may have the same name but use different props.
 const parts=[
   [/剑圣|剑客|魔剑|剑刃/,'blade'],[/铁锤|毁灭之锤|战锤|雷锤/,'hammer'],[/皇冠|皇帝|帝王|皇后/,'crown'],
   [/卷轴|档案|抄写|史官|记忆/,'scroll'],[/金币|富翁|商人|钱币/,'coin'],[/传送门|传送师|星门|虚空之门/,'portal'],
   [/枷锁|束缚|监狱|锁链|囚徒|典狱长/,'chain'],[/面具|伪装|暗探|卧底|间谍|千面|戏子/,'mask'],[/骰子|赌徒|运气|赌博/,'dice'],
   [/伊利丹|恶魔变形|萨维斯|女妖|瓦莉拉/,'mask'],[/杰弗里斯|精灵龙|水晶|钻石/,'reliquary'],[/火炮|大炮|炮手/,'cannon'],
   [/经理马林/,'marin'],[/飞行员帕奇斯/,'biplane'],[/海盗帕奇斯/,'ship'],[/铜须|探险者|寻宝者|伊莉斯/,'explorer'],
   [/雷纳索尔|希尔盖|巫妖王的女儿/,'court'],[/牛头人酋长|音乐|乐器|歌手|乐队|管弦|节拍|摇滚|吉他|金属乐|歌唱/,'rock'],
   [/尤格.*命运主宰|轮盘|赌徒|骰|赌场|命运之轮/,'roulette'],[/克苏恩|千眼|独眼|眼魔/,'cthun'],
   [/尤格|触须|触手|巨口|吞噬者|穆坦努斯/,'yogg'],[/恩佐斯|古神之眼/,'nzoth'],[/亚煞极|煞魔|心魔/,'yshaarj'],
   [/艾欧娜尔|塞纳留斯|树人|古树|森林之王|世界之树/,'eonar'],[/伊瑟拉|艾露恩|绿龙|梦魇|梦境|月亮|梦游/,'ysera'],
   [/阿莱克丝塔萨|红龙|死亡之翼|黑龙|菲莱克|奥妮克希亚/,'alex'],[/龙蛋|卵|龙巢|雏龙|幼龙|孵化|龙母/,'brood'],
   [/萨格拉斯|基尔加丹|玛克扎尔|恶魔之门|虚空领主|堕落泰坦/,'ossuary'],[/姆诺兹多|诺兹多姆|时光|流沙|往昔|青铜龙|沙漏/,'hourglass'],
   [/档案|书|法师|学者|先知|卡德加|卷轴|传说故事|麦迪文|法术师|巫师|魔法师/,'grimoire'],
   [/冰|寒|冻|冬|霜|雪/,'frost'],[/玛里苟斯|巨龙|龙王|半龙|翼龙|龙后|龙骑|龙/,'dragon'],
   [/拉格纳罗斯|火山|炎魔|烈焰|熔岩|火焰|火妖|燃烧|炼狱|高热|炽热/,'caldera'],
   [/奥丁|乌瑟尔|提里奥|护卫|盾|骑士|守卫|防御|保镖|护甲|典狱官/,'guard'],
   [/天秤|裁决|裁判|审判|法官|正义|守序|平衡|公诉|执法|净化/,'scales'],
   [/国王|王后|王妃|女王|女皇|公主|王子|领主|王爵|帝王|大帝|女伯爵|公爵/,'court'],
   [/酿|酒|啤|烂醉|调酒|美食家|哈姆|吞食|贪吃|宴|厨房帮手/,'banquet'],
   [/厨|煮|食物|吃货|肉|鱼排|煎|烹|糕|饼|大餐|点心|食客/,'skillet'],
   [/雷诺|枪|西部|牛仔|荒野|神射手|狙击/,'holster'],[/宝藏|财宝|藏金|黄金|宝库|金币|宝箱|富翁|商人|金光/,'marin'],
   [/托奇|发条|钟|时间|永恒|时空|回溯/,'clockwork'],[/铸|铁匠|锤|锻|铁砧|铜炉|工匠/,'anvil'],
   [/矿|钻头|掘|爆破工头|地底|狗头人|工地|挖宝|打洞/,'minecart'],[/海妖|深渊|深海|海底|钓|捕捞|船锚|鲨鱼/,'anchor'],
   [/宝图|导航|航海|侦察|搜寻|考古|地图|灯塔/,'spyglass'],[/船|海盗|海军|海上|水手|帆|舰长/,'ship'],
   [/海|水|鱼|湖|潮|浪|潜水|湍流|河|泡泡|两栖/,'breaker'],[/飞行|飞机|空军|驾驶|滑翔|飞天/,'biplane'],
   [/飞艇|星舰|太空|宇航|天空|火箭|星际|机库/,'airship'],[/爆破|炸|烟火|鞭炮|爆裂|爆弹|砰砰|导弹|火炮/,'fuse'],
   [/奇利亚斯|机甲|机师|机身|装配|米米尔隆|工程师|零件|引擎|发明/,'workshop'],
   [/机器人|玩具|机械|傀儡|魔像|构装|铁人|机巧/,'automaton'],[/魔术|马戏|大盗|小偷|盗贼|贼|魔术师|卡牌|牌手|调包|千面|变装|演员|巴内斯/,'conjurer'],
   [/小丑|玩笑|惊喜|捣蛋|捣乱|欢笑|滑稽|开心|嘲笑|恶作剧/,'jackbox'],
   [/蜘蛛|织网|虫群|虫巢|甲虫|阿努巴|寄生|虫王|虫后/,'cocoon'],[/剧毒|蛇|毒|荆棘|藤|刺|腐蚀|腐化/,'thorn'],
   [/孢子|蘑菇|真菌|菌|洛欧塞布|沼泽|腐烂|瘟疫/,'toadstool'],[/花|森林|丛林|种子|绿|生长|自然|幼苗|园丁|德鲁伊|新生/,'sprout'],
   [/蜂|松鼠|小鸡|兔|宠物|青蛙|猪|猴|狗|犬|鼠|猫|狼|狐狸|动物|鹿|狮|熊/,'critters'],
   [/猎|虎|兽王|猛兽|撕咬|陷阱|野兽|恐龙/,'fangtrap'],[/希尔瓦娜斯|射手|弓|游侠|箭|哨兵|巡林/,'bow'],
   [/亡灵|骸|尸|骷髅|坟|巫妖|亡者|死亡|骨|墓|死灵|凋零/,'ossuary'],[/幽灵|魂|幽魂|暗影|精魂|鬼|灵媒|恶灵|恶魔|地狱/,'lantern'],
   [/碎片|镜|伪装|幻象|分身|模仿|复制|变形|映像|双子|孪生/,'glass'],[/雷|风暴|图腾|萨满|闪电|祭司|酋长/,'totem'],
   [/刀|剑|战士|战神|战斗|刺客|刺杀|武器|拳|佣兵|将军|指挥官|屠戮|杀手/,'duel'],
   [/宝石|水晶|棱镜|圣光|太阳|大主教|圣者|星|神圣|奥秘|法力|神官/,'reliquary']
 ];
 const purpose=[
   [/复制|变形|交换|相同/,'glass conjurer'],[/护甲|圣盾|嘲讽/,'guard scales'],
   [/武器|装备/,'anvil duel bow'],[/发现|抽牌|抽.{0,5}张|手牌/,'grimoire spyglass explorer conjurer'],
   [/恢复|治疗|生命值/,'sprout ysera toadstool'],[/随机|转动/,'roulette jackbox'],
   [/亡语|死亡|复活/,'lantern ossuary'],[/法术|法力值/,'grimoire reliquary hourglass'],
   [/冲锋|突袭|攻击/,'duel fangtrap bow'],[/洗入|套牌|牌库/,'conjurer explorer'],
   [/消灭|撕毁/,'yshaarj fuse'],[/召唤/,'brood automaton jackbox'],[/造成/,'bow caldera holster']
 ];
 const profession={战士:'anvil guard duel',猎人:'fangtrap bow critters',法师:'grimoire frost',盗贼:'conjurer duel',潜行者:'duel conjurer',
   萨满祭司:'totem breaker',牧师:'scales reliquary',圣骑士:'court guard',术士:'lantern ossuary',德鲁伊:'thorn sprout',
   死亡骑士:'frost ossuary',恶魔猎手:'duel yshaarj',中立:'explorer scales'};
 const props={
   soup:'stir foam',dreamfire:'breathe scales',seedfire:'sow leaves',greenflame:'breathe cinders',
   palm:'unfold shards',punch:'slam steel',lance:'aim steel',sludge:'squash foam',camera:'blink papers',
   needle:'aim foam',gavel:'slam papers',palette:'swing silk',candle:'rise soot',
   train:'charge soot',bananas:'toss leaves',axe:'slash steel',vial:'swing foam',orbits:'spin gravel',
   tornado:'coil silk',pistols:'duck steel',dinosaur:'pounce bones',phoenix:'rise cinders',banner:'step silk',
   rod:'swing foam',tomb:'rise bones',wings:'swoop feathers',heart:'bounce petals',tide:'surf shells',watch:'rewind springs',
   prism:'flip shards',
   // The nouns describe aftermath, the verbs describe the actual piece's pose.
   blade:'slash steel',hammer:'slam steel',crown:'bow petals',scroll:'unfold papers',coin:'toss coins',
   portal:'flip soot',chain:'fit steel',mask:'blink silk',dice:'bounce coins',cannon:'duck soot',
   nzoth:'blink shells',cthun:'inspect shards',yogg:'coil ink',yshaarj:'pounce soot',eonar:'rise petals',sprout:'unfold leaves',
   ysera:'drift feathers',alex:'dive cinders',dragon:'swoop scales',frost:'crack shards',cocoon:'swing threads',critters:'bounce paws',
   thorn:'coil leaves',breaker:'surf foam',marin:'toss coins',explorer:'inspect papers',biplane:'dive silk',rock:'dance notes',
   court:'bow silk',brood:'crack shells',workshop:'fit bolts',fuse:'duck soot',duel:'slash steel',fangtrap:'pounce paws',
   ship:'surf foam',automaton:'step bolts',clockwork:'rewind springs',airship:'drift silk',spyglass:'inspect papers',
   anchor:'sink foam',lantern:'drift soot',ossuary:'rise bones',scales:'bow coins',roulette:'spin coins',conjurer:'flip papers',
   banquet:'bounce foam',skillet:'toss cinders',minecart:'charge gravel',jackbox:'bounce springs',toadstool:'squash leaves',
   grimoire:'unfold papers',hourglass:'rewind gravel',anvil:'slam steel',guard:'brace steel',totem:'rise feathers',
   caldera:'slam cinders',bow:'aim feathers',holster:'duck steel',glass:'flip shards',reliquary:'unfold shards'
 };
 const moves=Array.from(new Set(Object.values(props).map(x=>x.split(' ')[0])));
 const matter=Array.from(new Set(Object.values(props).map(x=>x.split(' ')[1])));
 const kindred={bow:'brace step rise',charge:'dive swoop slam',drift:'surf swing dive',rise:'swing drift blink',
    unfold:'flip rise fit',slam:'brace charge crack',slash:'aim charge step',rewind:'spin flip inspect',surf:'swing dive drift',
    fit:'step bounce spin',pounce:'bounce dive duck',bounce:'dance duck swing',inspect:'bow duck aim'};
 function actor(c,seed,used){
   const name=c.name,body=c.text||c.desc||'';
   const fromTitle=parts.find(([re])=>re.test(name));
   const tribe=parts.find(([re])=>re.test((c.tribes||[]).join(' ')));
   const role=purpose.find(([re])=>re.test(body));
   const scene=StagePoses[c.code]||fromTitle?.[1]||tribe?.[1]||take(role?.[1]||profession[c.jobs?.[0]]||profession.中立,seed);
   const [verb,scrap]=props[scene].split(' ');
   const preference=kindred[verb]?.split(' ')||[];
   const consequence=/获得.{0,6}攻击力|装备/.test(body)?'steel':/抽|手牌|牌库/.test(body)?'papers':
     /复活|死亡/.test(body)?'bones':/恢复/.test(body)?'petals':/冻结/.test(body)?'shards':
     /金币|宝藏/.test(body)?'coins':/龙/.test(body)?'scales':/野兽/.test(body)?'paws':null;
   const impact=consequence&&seed%3===0?consequence:scrap;
   // Physical blocking: actor direction, prop exit and seat gesture count;
   // neither hue, foil nor a different seed alone makes a new performance.
   let move,material,route,key;
   for(let j=0;;j++){
     const v=Math.floor(j/8);
     move=v===0?verb:preference[v-1]||moves[(seed+v)%moves.length];
     if(!moves.includes(move))move=verb;
     material=(j<32?impact:scrap);
     route=(hash(seed+7)+j)%8;
     key=scene+'/'+move+'/'+material+'/'+route;
     if(!used.has(key)){used.add(key);break}
     if(j>1000)throw Error(c.code+' entrance exhausted')
   }
   return {scene,move,material,route,key,seed,code:c.code}
 }
// Positions are percentages of the actual token. Every motion has a
 // different path, weight, anticipation and follow-through, not a tint swap.
 function pose(move,t,d=1){
   const a=sin(t*PI),r=1-t,w=1-ease(t),v=cos(t*PI);
   switch(move){
    case 'stir':return [d*36*a*cos(t*tau),-38*r+14*a*sin(t*tau),-23*r*d+12*a*cos(t*tau),21*a,.84+.16*t,.91+.09*t];
    case 'breathe':return [-d*97*r-19*a,-16*a,d*17*a,9*a,1+.13*a,1+.23*a];
    case 'sow':return [31*r*cos(t*PI),-96*r,13*r,28*a,1-.28*r,1-.17*r];
    case 'blink':return [0,-16*a,0,0,1+.35*r,.12+.88*ease(t*1.46)];
    case 'inspect':return [d*35*a,-48*a,d*21*a*v,-8*a,1+.26*a,1+.26*a];
    case 'coil':return [d*102*r*cos(t*7),-31+31*t+57*r*sin(t*7),d*-69*r,8*a,1-.47*r,1-.47*r];
    case 'pounce':return [d*98*r*r,21*r-91*a,d*33*r,-24*a,.67+.33*t,1-.25*r];
    case 'rise':return [0,86*w-8*a,0,-61*w,.83+.17*t,.48+.52*ease(t)];
    case 'unfold':return [d*15*r,-42*a,16*r*d,-73*w,.36+.64*ease(t),1+.14*a];
    case 'drift':return [d*52*sin(4.3*t)*r,-82*r,d*22*sin(t*5)*r,-9*r,1+.11*a,1+.11*a];
    case 'dive':return [-d*218*r,-108*r*r+15*a,d*48*r,16*r,1+.32*r,1+.32*r];
    case 'swoop':return [d*230*w,23*r-61*a,d*52*a*v,-42*r,1+.5*a,1+.5*a];
    case 'crack':return [7*sin(27*t)*a,-12*a,12*cos(18*t)*a,0,1-.39*r,1-.51*r];
    case 'swing':return [d*sin(r*PI)*75,-153*r,36*sin(r*7)*r*d,-11*r,1,1];
    case 'bounce':return [d*106*r,-abs(sin(PI*1.8*r))*85*r,d*29*sin(PI*2*t)*r,0,1+.15*a,1-.2*a];
    case 'surf':return [d*166*r,-26-29*sin(t*4.8)+26*t+29*t*sin(4.8),26*v*r*d,-17*a,1+.2*a,1+.2*a];
    case 'toss':return [-d*90*r,35*r-125*a,-d*312*r*r,31*r,1-.58*r,1-.58*r];
    case 'dance':return [d*sin(t*8)*32*a,-27*abs(sin(PI*t*2)),d*24*sin(t*PI*2),0,1+.055*a,1+.04*a];
    case 'bow':return [0,-44*r+10*a,0,44*a,1+.13*r,1+.13*r];
    case 'fit':return [d*59*sat(1-2*t),-63*(1-smooth((t-.4)/.6)),d*90*w,0,.81+.19*t,.81+.19*t];
    case 'duck':return [d*37*a,26*a-11*r,-d*26*a,36*a,1-.22*r,1-.38*a];
    case 'slash':return [d*(184*r*r-54*a),-41*a-49*r,-d*51*v*r,-8*r,1+.29*r,1+.29*r];
    case 'step':return [d*(91*r+14*a*sin(t*12)),-16*abs(sin(3*t*PI)),d*sin(PI*4*t)*12,0,1,1];
    case 'rewind':return [d*(118*r-61*sin(t*PI*2)),-29*a,d*139*r*cos(4*t),21*a,.85+.15*t,.85+.15*t];
    case 'sink':return [0,-143*r*r,9*d*a,-21*r,1+.53*r,1+.53*r];
    case 'spin':return [d*34*r,-65*a,d*348*r*r,8*a,.72+.28*t,.72+.28*t];
    case 'flip':return [0,-45*a,19*d*r,0,.085+.915*abs(cos(PI*t)),1+.08*a];
    case 'charge':return [d*208*r*r,-7*sin(4*t*PI),d*29*r,11*a,1+.18*a,1+.18*a];
    case 'squash':return [d*22*a,-8*a,0,0,1+.24*a,1-.42*a];
    case 'slam':return [0,-154*(1-t*t*t),d*11*r,-27*r,1+.61*r,1+.61*r];
    case 'brace':return [-d*41*r,0,-d*26*r,19*a,.8+.2*t,.94+.06*t];
    case 'aim':return [d*(31*r+57*a),-17*r,21*d*a,0,1+.11*a,1+.11*a];
   }
   return [0,-66*r,0,0,1,1];
 }
 function landing(choreo,seat,weight,towards){
   const {move,seed}=choreo,keys=[],d=towards||((seed&1)?1:-1);
   const stomp=['slam','sink','charge','pounce','dive','slash','toss'].includes(move);
   for(let j=0;j<=21;j++){
     const t=j/21;
     // The token travels as a rigid piece: ease into the pose, hold its
     // weight for a few frames, then fall quickly onto the board.
     const clock=.27*t+.35*smooth(t/.52)+.38*sat((t-.58)/.42)**2;
     const [x,y,a,b,w,h]=pose(move,clock,d);
     keys.push({offset:seat*t,opacity:smooth(t*4.8),transform:'translate3d('+(x*.84)+'%,'+(y*.9)+'%,0) perspective(480px) rotateX('+(b*.84)+'deg) rotate('+(a*.63)+'deg) scale('+(1+(w-1)*.66)+','+(1+(h-1)*.66)+')'})
   }
   const f=(stomp?1.35:.73)*(.68+.32*weight);
   for(const [t,y,w,h] of [[.1,3,1.029,.963],[.54,-.54,.997,1.006],[1,0,1,1]]){
     keys.push({offset:seat+(1-seat)*t,opacity:1,transform:'translate3d(0,'+(f*y)+'%,0) perspective(480px) rotateX(0deg) rotate(0deg) scale('+(1+(w-1)*f)+','+(1+(h-1)*f)+')'})
   }
   return keys
 }
 // A companion is only drawn from the printed links of the public card.
 // It never reveals a draw, a random choice or an opponent's hand.
 function witnesses(plan){
   const print=E.byCode(plan.code);
   if(!print||print.secret||!print.links?.length)return [];
   const cards=print.links.map(k=>E.byCode(k)).filter(c=>c&&['unit','spell','weapon'].includes(c.type)&&c.name!==print.name&&c.code);
   if(!cards.length)return [];
   const offset=plan.seed%cards.length;
   return cards.slice(offset).concat(cards.slice(0,offset)).slice(0,2).map(c=>{
     const image=new Image;image.decoding='async';image.src=localPrint(c,'A');return image
   })
 }
 function small(g,type,i){
   const gold='#e1ad55',edge='#472519',bone='#e6d5ad',steel='#91a8bd';
   const dot=(x,y,w,h,c,rot=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,rot,0,tau);g.fill();g.stroke()};
   const poly=(c,...v)=>{g.beginPath();for(let j=0;j<v.length;j+=2)g.lineTo(v[j],v[j+1]);g.closePath();g.fillStyle=c;g.fill();g.stroke()};
   g.strokeStyle=edge;g.lineWidth=1.3;g.lineJoin='round';g.lineCap='round';
   if(type==='paws'){
     dot(0,2,6,4,'#65442b');for(let j=-1;j<=1;j++)dot(4*j,-5+abs(j)*2,1.6,2.45,'#65442b')
   }else if(type==='coins'||type==='bolts'){
     if(type==='bolts')poly(steel,-6,-5,4,-6,8,1,3,7,-5,6,-8,0);
     else{dot(0,1,9,8,'#81522c');dot(0,-1,9,8,gold)}
     dot(0,0,3.6,3.7,type==='bolts'?'#293646':'#fff0a2')
   }else if(type==='notes'){
     dot(-4,6,4,2.7,'#523025',-.41);g.beginPath();g.moveTo(-1,6);g.lineTo(-1,-9);g.lineTo(6,-5);g.lineWidth=2;g.stroke()
   }else if(type==='papers'){
     poly(bone,-9,-10,7,-7,10,2,5,11,-8,9,-6,3);
     for(let j=-4;j<4;j+=3){g.fillStyle='#97774f';g.fillRect(-4,j,9,1)}
     dot(3,5,2.4,2.4,'#96261e')
   }else if(type==='silk'||type==='steel'){
     poly(type==='silk'?'#ae2f37':steel,-9,-5,7,-7,11,0,5,8,-8,5,-3,0);
     poly(type==='silk'?gold:bone,3,-6,6,-6,5,7,2,6)
   }else if(type==='feathers'||type==='leaves'||type==='petals'||type==='cinders'){
     const c=type==='leaves'?'#8da044':type==='feathers'?bone:type==='cinders'?'#e76c24':'#ed9b94';
     poly(c,-10,2,-4,-4,4,-5,10,-2,5,3,2,3,3,1,-2,5);
     g.strokeStyle='#695834';g.beginPath();g.moveTo(-13,4);g.lineTo(5,-2);g.stroke()
   }else if(type==='bones'){
     for(const d of [-1,1])dot(d*7,0,3,4,bone);
     g.fillStyle=bone;g.fillRect(-7,-2,14,4)
   }else if(type==='threads'||type==='springs'){
     for(let n=-2;n<=2;n++)dot(n*3,0,3.4,5.4,type==='threads'?bone:steel,.25);
   }else if(type==='foam'||type==='ink'||type==='soot'){
     g.strokeStyle='#29273799';dot(0,0,7,6,type==='ink'?'#442d55':type==='foam'?'#89bac4':'#685247');
     dot(2,-3,2,1,'#eddfc2')
   }else if(type==='scales'||type==='shells'){
     poly(type==='scales'?'#496861':bone,-8,-6,0,-3,8,-7,7,1,0,10,-7,4);
   }else poly(type==='shards'?'#7bb7da':'#9b7451',-6,4,-9,-2,-1,-11,8,2,2,7)
 }
const modules=[StageAction,StageObjects,StageScenes,StageWild,StageWorkshop,NatureActs,RelicActs];
 const aliases={anvil:'forge',guard:'shield',holster:'cannon',reliquary:'prism'};
 const stageFor=scene=>modules.find(m=>m.keys.includes(aliases[scene]||scene));
 function paint(g,plan,u,s,P,detail,view,companions=[]){
   const {scene,route,seed,material}=plan;
   const direction=(seed&1?1:-1)*s,roll=i=>hash(seed+7919*i)/4294967296;
   const tuck=smooth((u-.5)/.42),flight=smooth(u/.45);
   const anchorX=(view.x||0)*tuck,anchorY=(view.y||0)*tuck;
   const grounded=['soup','dreamfire','seedfire','greenflame'].includes(scene);
   const size=grounded?1:1-.77*tuck;
   // Blocking directs the entire object, not just the small pieces around it.
   const a=1-flight,D=direction;
   const [x,y,angle,sx,sy]=[
     [-350*a*D,-65*a,-.48*a*D,1,1],
     [306*a*D,36*a,.32*a*D,1,1],
     [32*a*D,-209*a*a,.11*a,1+.16*a,1-.16*a],
     [D*73*sin(a*PI),164*a,-.28*a,.98+.02*flight,.1+.9*flight],
     [166*a*D,-119*sin(PI*a),D*a*.87,.65+.35*flight,.65+.35*flight],
     [0,-28*a,0,.65+.35*flight,.77+.23*flight],
     [-58*a*D,33*sin(2*PI*a),-.15*sin(2*PI*a),1+.27*a,1+.26*a],
     [sin(a*PI)*147*D,-118*a,.48*sin(a*tau),1,.55+.45*flight]
   ][route];
   g.save();
   if(!grounded)g.translate(anchorX,anchorY);
   g.globalAlpha*=fade(u,0,.12,grounded?.82:.62,1);
   g.save();if(!grounded)g.translate(x,y);
   if(!grounded){g.rotate(angle);g.scale(size*sx,size*sy)}
   stageFor(scene).paint(aliases[scene]||scene,g,u,s,P,seed,detail,plan);
   g.restore();
   if(grounded){g.restore();return}
   // A printed companion emerges at the prop's edge, then follows the
   // token into play. This is independent of generated cards in the hand.
   companions.forEach((img,i)=>{
     if(!img?.naturalWidth)return;
     const side=(i?-1:1)*D,f=sat((u-.22-i*.05)/.61),arch=sin(PI*f);
     if(arch<.05)return;
     g.save();g.translate(side*(158*arch+101*size),-98*arch+33);g.rotate(side*(.56-.42*f));
     g.globalAlpha*=smooth(arch*2);g.scale(.7+.3*arch,.7+.3*arch);
     g.beginPath();g.ellipse(0,0,34,42,0,0,tau);g.clip();
     g.drawImage(img,-41,-51,82,103);
     g.strokeStyle='#ce9458';g.lineWidth=6;g.stroke();g.restore()
   });
   const count=detail>.45?11:6;
   for(let i=0;i<count;i++){
     const f=sat((u-.13-.31*roll(i))/.49),h=sin(PI*f);
     if(!h)continue;
     const q=roll(i+34),d=(i&1?1:-1)*D,reach=173+192*q;
     let x=d*(65+f*reach),y=(42+q*98)*f*f-h*(49+122*roll(i+98));
     if(route===0)x-=127*(1-f)*D;
     if(route===1){x=d*(203-f*154);y=184*(f-.5)+37*cos(5*f+i)}
     if(route===2)y=4-abs(sin(PI*f*2.5))*(137-106*f);
     if(route===3){x=d*(40+h*reach);y=111-f*248}
     if(route===4){x=reach*cos(f*4+i);y=124*sin(f*4+i)}
     if(route===5){x=d*(16+reach*ease(f));y=(2*q-1)*127}
     if(route===6){x=d*(379-250*f);y=73*sin(i+6*f)}
     if(route===7){x=350*(q-.5)*2+17*cos(f*9);y=260*(f-.5)}
     g.save();g.globalAlpha*=.84*sat(h*3);
     g.translate(x,y);g.rotate(i+d*3*f);g.scale(.35+.66*q,.35+.66*q);
     small(g,material,i);g.restore()
   }
   g.restore()
 }
 return {actor,landing,paint,pose,props,moves,witnesses,stageFor}
})();
