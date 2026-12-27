// The empty socket keeps the deck's original hit target. An independent
// banner presents each committed fatigue event, even during multi-draw.
const Fatigue=(()=>{
 let serial=0;
 const crest=`<svg viewBox="0 0 240 364" aria-hidden="true" focusable="false">
<defs>
 <linearGradient id="dryIron" x2=".82" y2="1"><stop stop-color="#171317"/><stop offset=".13" stop-color="#8a7970"/><stop offset=".29" stop-color="#3c3432"/><stop offset=".55" stop-color="#161417"/><stop offset=".8" stop-color="#584a43"/><stop offset="1" stop-color="#110e0f"/></linearGradient>
 <radialGradient id="dryHide" cy=".43" r=".65"><stop stop-color="#f2e1c5"/><stop offset=".62" stop-color="#d8b997"/><stop offset=".88" stop-color="#ae8a67"/><stop offset="1" stop-color="#574335"/></radialGradient>
 <linearGradient id="dryTrim" x2="0" y2="1"><stop stop-color="#fae3bd"/><stop offset=".48" stop-color="#79573b"/><stop offset=".85" stop-color="#dbb688"/><stop offset="1" stop-color="#66513d"/></linearGradient>
 <radialGradient id="dryCowl" cx=".49" cy=".35" r=".64"><stop stop-color="#45201a"/><stop offset=".56" stop-color="#130f13"/><stop offset=".79" stop-color="#30252c"/><stop offset=".9" stop-color="#151215"/><stop offset="1" stop-color="#57433d"/></radialGradient>
 <radialGradient id="dryBone" cx=".54" cy=".34" r=".64"><stop stop-color="#ffdbac"/><stop offset=".38" stop-color="#c89560"/><stop offset=".76" stop-color="#684126"/><stop offset="1" stop-color="#311a14"/></radialGradient>
 <radialGradient id="dryFlame"><stop stop-color="#fffad8"/><stop offset=".18" stop-color="#ffbd42"/><stop offset=".36" stop-color="#ff3f13"/><stop offset="1" stop-color="#bd1200" stop-opacity="0"/></radialGradient>
</defs>
<g stroke-linejoin="round">
 <rect x="5" y="13" width="230" height="316" rx="19" fill="url(#dryIron)" stroke="#161216" stroke-width="7"/>
 <rect x="14" y="20" width="212" height="300" rx="11" fill="#2b2526" stroke="#827162" stroke-width="2"/>
 <path d="M21 17H219V306Q153 307 120 358Q87 307 21 306Z" fill="url(#dryHide)" stroke="#2a1d13" stroke-width="5"/>
 <path d="M28 24H212V298Q147 304 120 344Q93 304 28 298Z" fill="none" stroke="url(#dryTrim)" stroke-width="6"/>
 <path d="M38 30V286Q82 293 103 308L120 285L137 308Q158 293 202 286V30" fill="none" stroke="#7d5e45" stroke-width="2.6"/>
 <path d="M42 289Q84 296 104 312L120 291L136 312Q156 296 198 289" fill="none" stroke="#efd9ad" stroke-width="2"/>
 <path d="M47 135C65 164 78 123 54 135Q51 141 60 140M193 135C175 164 162 123 186 135Q189 141 180 140" stroke="#7d634e" stroke-width="3" fill="none" opacity=".54"/>
 <path d="M119 0Q164 -5 181 36L177 106L186 130Q159 149 120 165Q81 149 54 130L63 106L59 36Q76 -5 119 0" fill="url(#dryCowl)" stroke="#3e302d" stroke-width="4"/>
 <path d="M65 112L74 93L69 62Q68 15 118 4Q76 25 81 63L77 90L91 132ZM175 112L166 93L171 62Q172 15 122 4Q164 25 159 63L163 90L149 132Z" fill="#635051" opacity=".55"/>
 <path d="M82 57Q76 19 120 15Q164 19 158 57L149 78L155 87L138 95L136 117L120 125L104 117L102 95L85 87L91 78Z" fill="url(#dryBone)" stroke="#231212" stroke-width="4"/>
 <path d="M87 51L103 29L116 29L110 42L123 46L112 57L92 53ZM130 21L147 38L141 51L123 57L131 47L122 40L129 34Z" fill="#683428" opacity=".61"/>
 <path d="M87 54Q105 56 116 69L111 80Q88 83 87 54M153 54Q135 56 124 69L129 80Q152 83 153 54M120 73L110 93L120 89L130 93Z" fill="#210c0a"/>
 <path d="M96 81L108 85L106 99L101 90ZM144 81L132 85L134 99L139 90Z" fill="#ffcc8e"/>
 <path d="M103 101Q119 107 137 101L134 113L120 117L106 113Z" fill="#32201a"/>
 <path d="M106 101L109 111L112 103L115 112L118 104L121 112L124 104L127 112L130 103L133 111L136 101Q120 104 106 101" fill="#f5ce99"/>
 <g class="emberEyes">
   <circle cx="103" cy="65" r="17" fill="url(#dryFlame)"/><circle cx="137" cy="65" r="17" fill="url(#dryFlame)"/>
   <path d="M110 69Q87 70 94 51Q94 59 110 69M130 69Q153 70 146 51Q146 59 130 69" fill="#ff5319"/>
   <path d="M97 61L110 69Q98 68 97 61M143 61L130 69Q142 68 143 61" fill="#fff5a5"/>
 </g>
 <path d="M40 182L59 165H74L84 156H156L166 165H181L200 182L181 198H166L158 209H82L74 198H59Z" fill="url(#dryIron)" stroke="#482e20" stroke-width="4"/>
 <path d="M53 182L69 172H80L86 163H154L160 172H171L187 182L171 191H160L154 202H86L80 191H69Z" fill="#262022" stroke="#77685d" stroke-width="2"/>
 <g fill="#c0a98b"><circle cx="66" cy="182" r="3"/><circle cx="174" cy="182" r="3"/></g>
</g></svg>`;
 const slot=()=>'<span class="spentCrest" aria-hidden="true"></span>';
 const bound=t=>Math.max(0,Math.min(1,t));
 const rise=t=>1-(1-bound(t))**3;
 function particles(k,e,origin,hero,ms,fly){
   ExpMotion.layer(k,e,ms,0,(g,h,t,detail)=>{
     const head=fly(t);
     const force=Math.sin(t*Math.PI);
     g.save();g.globalCompositeOperation='lighter';
     const r=h*(.046+force*.127),bg=g.createRadialGradient(head.x,head.y,0,head.x,head.y,r);
     bg.addColorStop(0,'#ff712a');bg.addColorStop(.7,'#da151c77');bg.addColorStop(1,'#b6171200');
     g.fillStyle=bg;g.globalAlpha=force*.87;g.fillRect(head.x-r,head.y-r,r*2,r*2);
     const count=detail>.62?22:12;
     for(let j=0;j<count;j++){
       const a=j*2.39996+t*.68;
       const f=(j*.278+t*1.78)%1;
       const d=h*(.088+.097*f)*(.4+.65*force);
       const p=fly(Math.max(0,t-.19*f));
       const x=p.x+d*Math.cos(a),y=p.y+d*Math.sin(a)-f*f*h*.042;
       g.globalAlpha=force*Math.sin(Math.PI*f);
       g.lineWidth=h*(j%4?.003:.005);g.strokeStyle=j%3?'#ff632e':'#ffdd86';
       g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*h*.009,y+Math.sin(a)*h*.009);g.stroke()
     }
     g.restore()
   },origin,hero,123,null,2)
 }
 async function play(k,{fatigue:e,hit},rate,{H,deck,center,curve,path,frame,temp,landed,beat,impacts,motion}){
   const side=e.side,h=H(),sign=side?1:-1;
   const pile=deck(side),hero=k.at?.(e.target)||center(.5,side?.12:.88);
   const mark=center(.5,side?.54:.46);
   const chain=k.deckFX.items.length>1;
   const ms=(chain?1180:1550)*Math.max(chain?.61:.83,rate);
   const anim=t=>{
     const enter=rise(t/.32),hit=bound((t-.568)/.225);
     return curve(curve(pile,mark,enter,-h*.018,.042*h*sign),hero,hit*hit,0,.098*h*sign)
   };
   const node=document.createElement('div');
   node.className='mv-fatigue';node.dataset.side=side;node.dataset.level=e.value;
   const title=e.empty?'没牌了！':'疲劳！';
   node.dataset.amount=hit?'−'+hit.value:'抵挡';
   const line=hit?title+'你受到<br>了 '+hit.value+' 点伤害。':title+'伤害已抵挡。';
   node.innerHTML=crest.replaceAll('dry','dry'+(++serial))+'<b>疲劳</b><span>'+line+'</span>';
   fx.append(node);
   const flight=temp(node,path(48,t=>{
     const enter=rise(t/.32),punch=bound((t-.568)/.225),swell=Math.sin(Math.PI*bound((t-.15)/.47));
     return {transform:frame(anim(t),.25+.75*enter+.07*swell-.8*punch*punch,
       sign*(-9*(1-enter)+4*punch),-74*(1-enter)+28*punch),
       opacity:rise(t/.09)*(1-bound((t-.739)/.06))}
   }),ms,0,'linear');
   const done=landed(flight);
   particles(k,e,pile,hero,ms*.8,t=>anim(t*.8));
   S.fx('cinder',.56);
   await beat(flight,ms*.79,done);
   if(run?.s===k.s&&view==='match'&&motion()&&!k.opening?.stopped){
     if(hit){
       k.deckFX.held.delete(hit);
       // Fatigue makes its own contact after the weapon swing has ended.
       // Preserve shared de-duplication but do not inherit strike recoil.
       k.reported??=new Set();k.bursts??=new Map();
       impacts({...k,collision:null},[hit]);
       if(side===0)arenaPulse(hit.value>=4?'heavy':'hit')
     }else S.fx('shield',.45);
     const ring=document.createElement('div');ring.className='mv-ashRing';fx.append(ring);
     temp(ring,[{transform:frame(hero,.32),opacity:0},{opacity:1,offset:.22},
       {transform:frame(hero,1.17),opacity:0}],ms*.24,0,'ease-out')
   }
   await done
 }
 return {slot,play}
})();
