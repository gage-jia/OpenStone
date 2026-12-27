// Resolve the captured power, not the current hero. Reloading Reno's gun or
// consuming a temporary power can change the player during the animation.
const powerIcon=(()=>{
 const prints=new Map();
 for(const c of E.library)if(c.type==='power'&&!prints.has(c.name))prints.set(c.name,c.code);
 // Some older effects use an alternate label or share a name with another
 // print. Select their exact spell rather than matching a minion by name.
 const overrides={
   '鱼人动员':'OG_006b','死吧，虫子！':'UNG_934t2','地狱火！':'EX1_tk33',
   '追踪术':'GDB_846hp','跃动的南瓜':'TOY_829hp'
 };
 return sk=>{
   if(sk.hero||sk.imbued){
     const id=sk.powerCode||overrides[sk.name]||prints.get(sk.name);
     if(id&&E.byCode(id)?.adventureOnly)return artOf(E.byCode(id));
     if(id&&E.byCode(id))return '<span class="art heroart" aria-hidden="true" style="background-image:url(Cards/A'+id+'.webp);filter:none"></span>';
   }
   return heroImage(sk.job,'Power');
 };
})();

// The collection has no prints for paging, targeting, copying a revealed
// card, or the four tavern actions. Give them one consistent, local frame
// with the actual target (when known). These are decisions, not 0-cost cards.
const choiceFace=(()=>{
 let serial=0;
 const art={2033:'CS2_026',2034:'LOOT_375',2035:'BG31_BOB',2036:'FP1_018',
   2512:'TIME_036',2586:'CS2_003',2768:'VAC_702t3',2772:'CS2_084'};
 const rules={2586:'查看下一组手牌。',2512:'获取该牌的一张复制。'};
 const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 function lines(text){
   const list=[];
   for(const ch of text){
     if(!list.length||list.at(-1).length>=9&&!/[。，、！？：）]/.test(ch))list.push('');
     list[list.length-1]+=ch;
   }
   return list;
 }
 return c=>{
   const id=E.originalId(c),state=run?.s,hero=(id===2686||id===2687)&&state?.p[id-2686];
   const seen=id===2512&&C(state?.choice?.seen);
   const picture=seen||hero&&C(hero.heroCard);
   const code=picture&&(picture.artCode||picture.faceCode||picture.code);
   const file=code?'A'+code+'.webp':hero?'Hero'+heroData[hero.job].num+'.png':'A'+(art[id]||c.artCode)+'.webp';
   const src=code||hero||art[id]||c.artCode?'<image href="Cards/'+file+'" x="48" y="100" width="344" height="246" preserveAspectRatio="xMidYMid slice"/>':'';
   const key='choice'+(++serial),ref=i=>'url(#'+key+i+')';
   const gradients=[
     ['#e1b576','#4a3428','#2b211b','#986d46','#36231c'],
     ['#492f1b','#d7a550','#fff1ba','#91602c','#d9a963','#533317'],
     ['#917766','#d4bda0','#c3a888','#ac9072'],
     ['#a77437','#ffdf94','#b38a54','#eed39c','#8e5e31'],
   ].map((stops,i)=>'<linearGradient id="'+key+i+'" x2="'+(i===1?1:.08)+'" y2="'+(i===1?.28:1)+'">'+
     stops.map((v,j)=>'<stop offset="'+j/(stops.length-1)+'" stop-color="'+v+'"/>').join('')+'</linearGradient>').join('');
   const body=lines(rules[id]||c.text||c.name);
   return '<svg class="face" viewBox="0 0 440 680" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+
     '<defs>'+gradients+'<clipPath id="'+key+'cut"><path d="M76 145Q220 92 364 145V337H76Z"/></clipPath></defs>'+
     '<rect x="42" y="91" width="356" height="503" rx="23" fill="'+ref(0)+'" stroke="#231b17" stroke-width="7"/>'+
     '<rect x="49" y="98" width="342" height="488" rx="19" fill="none" stroke="#ebbf81" stroke-opacity=".48" stroke-width="3"/>'+
     '<path d="M68 139Q220 78 372 139V350H68Z" fill="#38251e" stroke="'+ref(1)+'" stroke-width="9"/>'+
     '<g clip-path="'+ref('cut')+'">'+src+'</g>'+
     '<path d="M69 426Q220 343 371 426V563H69Z" fill="#6e5138" stroke="'+ref(1)+'" stroke-width="10"/>'+
     '<path d="M79 433Q220 358 361 433V553H79Z" fill="'+ref(2)+'" stroke="#e2c699" stroke-width="3"/>'+
     '<path d="M57 341Q220 285 383 341L371 376L387 401L354 387Q220 340 86 387L53 401L69 376Z" fill="'+ref(3)+'" stroke="#472916" stroke-width="5"/>'+
     '<path d="M60 341Q220 287 380 341M73 381Q220 330 367 381" fill="none" stroke="#f2ce89" stroke-width="4"/>'+
     '<path d="M220 369L234 389L220 408L206 389Z" fill="#32708a" stroke="#cda566" stroke-width="4"/>'+
     '<g text-anchor="middle" font-family="Kaiti SC, STKaiti, PingFang SC, sans-serif">'+
     '<text x="220" y="348" stroke="#25190f" stroke-linejoin="round" stroke-width="5" paint-order="stroke" font-weight="bold" fill="#fff7e4" font-size="'+Math.min(30,262/c.name.length)+'">'+esc(c.name)+'</text>'+
     '<text x="220" font-family="PingFang SC, sans-serif" fill="#211b17" font-size="'+(body.length>3?22:body.length===1?28:25)+'">'+
     body.map((line,i)=>'<tspan x="220" y="'+(492+31*(i-(body.length-1)/2))+'">'+esc(line)+'</tspan>').join('')+'</text></g></svg>';
 }
})();
