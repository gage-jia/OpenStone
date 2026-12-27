// OpenStone • 原创配乐《六拍风》与游戏音效
(() => {
  'use strict';
  let ctx, master, score, effects, noise, mouth, bass, harp, timer, suspendedTimer;
  let musicOn = true, fxOn = true, active = true, scene = 'home';
  let next = 0, step = 0, duckEnd = 0;
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  const jitter = () => Math.random() * 2 - 1;
  function gain(dest, value) {
    const n = ctx.createGain();
    n.gain.value = value;
    n.connect(dest);
    return n;
  }
  function fade(bus, level, time = .04) {
    bus.gain.setTargetAtTime(level, ctx.currentTime, time);
  }
  function pan(bus, x) {
    if (!ctx.createStereoPanner || !x) return bus;
    const p = ctx.createStereoPanner();
    p.pan.value = x;
    p.connect(bus);
    return p;
  }
  // A short dark stereo reflection. Its feedback and direct path share one mute.
  function space(level) {
    const output = gain(master, level), input = gain(output, 1);
    for (const side of [-1,1]) {
      const d = ctx.createDelay(.5), b = ctx.createBiquadFilter();
      d.delayTime.value = side < 0 ? .137 : .213;
      b.frequency.value = 3200;
      input.connect(d);
      d.connect(b);
      b.connect(gain(d,.27));
      b.connect(gain(pan(output,side * .68),.15));
    }
    return {output,input};
  }
  // Short samples with a rapidly darkening picked-string attack. Two registers
  // keep both the bass and the smaller strings natural under pitch changes.
  function plucked(note) {
    const rate = 24000, buf = ctx.createBuffer(1, rate * 2, rate);
    const data = buf.getChannelData(0), w = midi(note) * 2 * Math.PI / rate;
    const decay = note < 50 ? 2.1 : 2.8;
    for (let i=0;i<data.length;i++) {
      const t=i/rate, p=w*i, d=Math.exp(-decay*t), a = Math.min(1,t*290);
      data[i]=a*d*(.5*Math.sin(p)+d*(.23*Math.sin(2.001*p+.5)
        +.12*Math.sin(3.004*p)+d*(.09*Math.sin(4.01*p+1)+.045*Math.sin(6.04*p)))
        +.07*jitter()*Math.exp(-125*t));
    }
    return buf;
  }
  function make() {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = gain(ctx.destination, active ? .89 : 0);
    score = space(musicOn ? .47 : 0);
    effects = space(fxOn ? .76 : 0);
    mouth = ctx.createPeriodicWave(new Float32Array(7), new Float32Array([0,1,.22,.12,.06,.022,.014]));
    bass = plucked(42);
    harp = plucked(63);
    noise = ctx.createBuffer(1,24000,24000);
    const data = noise.getChannelData(0);
    for (let i=0;i<data.length;i++) data[i]=jitter();
  }
  function envelope(dest, t, volume, attack, length, release, x=0) {
    const g = gain(pan(dest,x),0), a=g.gain;
    a.setValueAtTime(0,t);
    a.linearRampToValueAtTime(volume,t+attack);
    a.linearRampToValueAtTime(volume*.74,t+length);
    a.exponentialRampToValueAtTime(.00001,t+length+release);
    return g;
  }
  function string(bus,n,t,v,d=.66,x=0) {
    const src=ctx.createBufferSource();
    src.buffer=n<52?bass:harp;
    src.playbackRate.value=Math.pow(2,(n-(n<52?42:63)+jitter()*.018)/12);
    src.connect(envelope(bus,t,v,.003,d,.25,x));
    src.start(t);
    src.stop(t+d+.26);
  }
  function tone(bus,hz,t,v,len,decay,slide=hz,atk=.006,wave='sine',x=0) {
    const o=ctx.createOscillator();
    o.type=wave;
    o.frequency.setValueAtTime(hz,t);
    o.frequency.exponentialRampToValueAtTime(slide,t+len);
    o.connect(envelope(bus,t,v,atk,len,decay,x));
    o.start(t);
    o.stop(t+len+decay+.012);
  }
  function air(bus,from,to,t,v,len,x=0,rise=.01) {
    const src=ctx.createBufferSource(), bp=ctx.createBiquadFilter();
    src.buffer=noise;
    bp.type='bandpass';
    bp.Q.value=1.2;
    bp.frequency.setValueAtTime(from,t);
    bp.frequency.exponentialRampToValueAtTime(to,t+len);
    src.connect(bp);
    bp.connect(envelope(bus,t,v,rise,Math.max(rise,len*.44),len*.56,x));
    src.start(t,.1+Math.random()*.2);
    src.stop(t+len+.01);
  }
  function pipe(note,t,d,v) {
    const o=ctx.createOscillator(), bus=score.input, f=midi(note);
    o.setPeriodicWave(mouth);
    o.frequency.setValueAtTime(f,t);
    o.detune.setValueAtTime(-14,t);
    o.detune.linearRampToValueAtTime(1,t+.065);
    for (let dt=.155;dt<d;dt+=.096) {
      o.detune.linearRampToValueAtTime(5*Math.sin((dt-.102)*32),t+dt);
    }
    o.connect(envelope(bus,t,v,.068,d-.038,.25,.14));
    o.start(t);
    o.stop(t+d+.24);
    air(bus,f*3,f*1.8,t,.018,.15,.14);
  }
  // In D major, 6/8. Each line gives the harmony and the tune by eighth-note
  // position. Lowercase notes are one octave higher, '-' extends a note.
  const chords = {
    D:[38,45,50,54,57,64], A:[45,52,57,61,64,71],
    B:[35,42,47,50,54,61], G:[43,50,55,59,62,69],
    E:[40,47,52,55,59,66], F:[42,49,54,57,61,68],
    S:[45,52,57,62,64,69]
  };
  const pitch = {X:57,Y:59,D:62,E:64,F:66,G:67,A:69,B:71,c:73,d:74,e:76,f:78,g:79};
  const coast = [
    'D ......','A ....EX','B F--D-Y','G G--F-E',
    'D D-F A--','F c--A-F','G B--AFG','A E---..',
    'E G--B-d','B F--.EF','G G-B A-G','S E---FA',
    'D d--A--','B B--F-E','G D--Y-D','A E---..',
    'B .F- A-B','F c--A-F','G B--d--','D A---..',
    'E G--E-G','A A-B c-E','D D-----','A ......'
  ];
  const channel = [
    'B ....FY','G G--D--','D F--ADF','A E---..',
    'B F-F A-B','G d--B-G','E E--F-G','A A---..',
    'G B--d-B','D A--.DF','E G--EBG','F F---..',
    'B d--c-B','G G--A-G','A E--c--','B B---..',
    'E .E-G-B','B F--D-F','G G--A-d','A c---BA',
    'B B--A-F','F E--F-D','G Y----D','A E---..'
  ];
  const tunes = [coast,channel].map(lines=>lines.map(s=>[chords[s[0]],s.slice(1).replace(/ /g,'')]));
  const interval = () => 20/({home:61,draft:69,battle:81}[scene]);
  function musicTick(i,t) {
    const battle=scene==='battle', q=interval();
    const bar=Math.floor(i/6), beat=i%6, line=bar%24, pass=Math.floor(bar/24)%3;
    const [c,melody]=tunes[battle?1:0][line];
    const bus=score.input, lilt=(beat%3===0?1:.79)*(1+jitter()*.06);
    const pattern = [[0,2,3,1,4,3],[0,3,2,4,3,2],[0,1,2,3,5,4]][(pass+Math.floor(line/4))%3];
    const part=pattern[beat];
    if (!(beat===5 && line%2) && !(beat===4 && scene==='home' && pass===2)) {
      string(bus,c[part],t,(part===0 ? .275 : .159)*lilt,q*(part===0?4:2.5),part===0?0:-.32);
    }
    if (beat===3 && (battle || line%4===2)) {
      string(bus,c[0]+12,t+.006,.131,q*1.5,.22);
    }
    if (beat===0 && (line%4===0 || (battle && line%2===0))) {
      string(bus,c[3]+12,t+.032,.082,.75,.44);
      string(bus,c[4]+12,t+.064,.055,.6,.5);
    }
    // The second and third passes leave the flute out in alternating phrases.
    const n=pitch[melody[beat]];
    if (n) {
      let len=1;
      while(melody[beat+len]==='-')len++;
      const pluck=scene==='draft'?pass!==1:pass===1 || (pass===2 && line<8);
      if (pluck) {
        string(bus,n,t+.011,.198*lilt,q*len,.23);
        if (len>=3) string(bus,n+12,t+.042,.05,.7,.4);
      } else pipe(n,t+.012,len*q,.084*lilt);
    }
    if (battle) {
      if (beat===0 || beat===3) {
        tone(bus,142,t,beat===0 ? .117 : .078,.083,.22,73);
        air(bus,750,240,t,.08,.082);
      } else if (beat===2 || beat===5) air(bus,4200,1800,t,.033,.086,-.33);
    } else if (scene==='draft' && (beat===2 || beat===5)) {
      air(bus,3800,2500,t,.022,.12,.27,.035);
    }
  }
  function schedule() {
    if (!ctx || !active || !musicOn || ctx.state!=='running') return;
    const now=ctx.currentTime;
    if (next<now) next=now+.027;
    if (duckEnd && now>=duckEnd) {
      duckEnd=0;
      fade(score.output,.47,.3);
    }
    while (next<now+.17) {
      musicTick(step++,next);
      next+=interval();
    }
  }
  function refresh() {
    clearInterval(timer);
    if (!ctx || !musicOn || !active || ctx.state!=='running') return;
    schedule();
    timer=setInterval(schedule,94);
  }
  function unlock() {
    if (!active || (!fxOn&&!musicOn)) return;
    try {
      if (!ctx) {
        make();
        if (!ctx) return;
        ctx.onstatechange=refresh;
        const s=ctx.createBufferSource();
        s.buffer=ctx.createBuffer(1,1,ctx.sampleRate);
        s.connect(master);
        s.start(0);
        refresh();
      }
      if (ctx.state!=='running' && ctx.state!=='closed') ctx.resume().then(refresh).catch(()=>{});
    } catch (_) {} // No sound device should ever prevent a turn.
  }
  function setup(options={}) {
    if (typeof options.music==='boolean') musicOn=options.music;
    if (typeof options.fx==='boolean') fxOn=options.fx;
    if(!fxOn)globalThis.EntranceVoice?.stop();
    if (!ctx) return;
    duckEnd=0;
    fade(score.output,musicOn ? .47 : 0,.072);
    fade(effects.output,fxOn ? .76 : 0,.016);
    refresh();
  }
  function sceneChange(value) {
    if (scene===value || !['home','draft','battle'].includes(value)) return;
    scene=value;
    step=Math.ceil(step/6)*6;
  }
  function ring(bus,n,t,v,tail=.8,x=0) {
    const f=midi(n);
    tone(bus,f,t,v,.03,tail,f,.004,'sine',x);
    tone(bus,f*2.012,t,.26*v,.018,tail*.47,f*2,.003,'sine',x);
    tone(bus,f*3.34,t,.081*v,.011,.18,f*3.34,.002,'sine',x);
  }
  const recent = Object.create(null);
  function effect(name,weight=0,position=0,wind=150) {
    if (!ctx || !active || !fxOn || ctx.state==='closed') return;
    const b=effects.input, t=ctx.currentTime+.005, spread=1+jitter()*.045;
    // One burst for a board-wide effect, even if each card emits an event.
    if (t-recent[name] < .045) return;
    recent[name]=t;
    const notes=(arr,gap,v,tail)=>arr.forEach((n,i)=>ring(b,n,t+i*gap,v,tail,(i%3-1)*.23));
    const knock=(low,v,length)=>{
      tone(b,low*2.1*spread,t,v,length*.4,length,low,.002);
      air(b,2600,410,t,v*.62,.076);
    };
    const paper=()=>{
      air(b,720,4300,t,.149,.185,-.2,.045);
      air(b,3900,1180,t+.068,.101,.154,.2,.03);
    };
    switch(name) {
      case 'keel':
        air(b,640,136,t,.155,.56,-.21,.055);
        tone(b,101,t,.14,.18,.29,53,.015);
        [50,57,62].forEach((n,i)=>string(b,n,t+.048*i,.10,.45,.1));break;
      case 'glass':
        notes([86,90,93],.039,.054,.27);break;
      case 'lamp':
        knock(114,.096,.127);ring(b,69,t+.04,.09,1.15,-.52);
        ring(b,76,t+.084,.045,.94,-.18);break;
      case 'tap':knock(383,.114,.047);break;
      case 'draw':paper(); string(b,64,t+.094,.092,.12,.13);break;
      case 'grip':
        air(b,1020,430,t,.074,.066,position,.003);
        tone(b,332,t,.063,.021,.034,179,.002,'triangle',position);break;
      case 'seat': {
        // One dry click, a short midrange wood note audible on a phone,
        // and a darker tail on larger pieces. No additional melody.
        const m=weight,x=position;
        air(b,2890,480,t,.117+.085*m,.058,x,.001);
        tone(b,426-70*m,t,.104+.069*m,.029,.048,178-38*m,.002,'triangle',x);
        tone(b,185-27*m,t+.004,.21+.094*m,.056,.126,77-19*m,.003,'sine',x);
        air(b,650,198,t+.012,.103+.051*m,.108+.066*m,x,.006);
        if(m>.48)tone(b,265,t+.036,.104*m,.04,.087,126,.002,'triangle',x);
        break;
      }
      case 'pick':
        paper(); knock(196,.119,.073);
        notes([74,81],.072,.13,.46);break;
      case 'start':
        [50,57,62,66,69,74].forEach((n,i)=>string(b,n,t+.067*i,.24,.87));
        ring(b,81,t+.37,.09,1.36);break;
      case 'summon':
        knock(99-26*weight,.19+.09*weight,.22+.081*weight);
        air(b,270,1250,t,.15,.24);
        if(weight>.4)tone(b,133,t+.026,.104*weight,.093,.245,58,.011,'sine');
        string(b,50,t+.024,.235,.36);
        string(b,57,t+.051,.182,.33,.15);break;
      case 'spell':
        air(b,390,4400,t,.203,.43,-.15,.18);
        tone(b,280,t,.083,.33,.34,970,.11);
        notes([71,78,81,86],.058,.081,.69);break;
      case 'skill':
        [57,64,69,74].forEach((n,i)=>string(b,n,t+.048*i,.246,.61));
        air(b,480,2170,t,.163,.39,.29,.146);
        ring(b,78,t+.195,.104,.88);break;
      case 'clang':
        air(b,4200,650,t,.164,.157);
        [82,89,95].forEach((v,i)=>ring(b,v,t+i*.017,.11-i*.023,.35));
        knock(120,.163,.074);break;
      case 'cinder':
        air(b,460,2050,t,.062,.14,position,.027);
        air(b,3150,690,t+.047,.043,.157,position,.011);
        break;
      case 'swing': {
        // Finish the air sweep at contact, including accelerated AI turns.
        const len=Math.max(.03,wind/1000);
        air(b,490-170*weight,3440-1320*weight,t,.1+.15*weight,len,position,len*.65);
        air(b,2300,190,t+len*.54,.08+.10*weight,len*.60,position,.008);
        break;
      }
      case 'fracture': {
        // The first hairline crack, a heavier break, then fragments settling.
        air(b,2370,710,t,.117,.082,position,.005);
        tone(b,205,t+.084,.154,.112,.193,67,.009,'triangle',position);
        air(b,1470,186,t+.093,.185,.33,position,.017);
        for(let j=0;j<3;j++)
          air(b,2700-j*240,580,t+.243+j*.084,.069-j*.014,.124,position,.003);
        break;
      }
      case 'collapse': {
        // Ground crack, broken metal, then the lighter pieces falling away.
        tone(b,179,t,.35,.09,.83,38,.006,'triangle');
        air(b,3100,136,t,.44,.67,.02,.009);
        tone(b,88,t+.052,.29,.18,.74,32,.014);
        air(b,930,174,t+.12,.23,.94,-.05,.032);
        [65,74,69,81,77,86,80].forEach((n,i)=>{
          const x=(i%2?1:-1)*(.22+i*.08);
          ring(b,n,t+.088+i*.054,.075-i*.006,.9,x);
          air(b,3900,590,t+.254+i*.139,.094-i*.008,.105,x,.004);
        });
        break;
      }
      case 'collision': {
        // Short wooden snap on every strike. Add lower harmonics, a
        // delayed second resonance and grit as the attack gets heavier.
        const m=weight,x=position;
        tone(b,(424-170*m)*spread,t,.183+.092*m,.03+.039*m,.046+.10*m,146-56*m,.002,'triangle',x);
        air(b,3260-540*m,580,t,.188+.075*m,.052+.062*m,x,.002);
        tone(b,172-45*m,t,.171+.216*m,.054+.06*m,.072+.11*m,85-38*m,.003,'sine',x);
        if(m>=.3)air(b,1050,186,t+.012,.19*m,.164+.09*m,x,.008);
        if(m>=.6){
          tone(b,265,t+.035,.127*m,.043,.14,114,.004,'triangle',x);
          air(b,3000,680,t+.025,.118*m,.145,x,.004);
        }
        if(m>.8){
          const heft=Math.min(1,(m-.8)*5);
          knock(58,.112,.21);
          tone(b,126,t+.065,.084+.074*heft,.092,.224,54,.007,'triangle',x);
          air(b,515,119,t+.086,.075+.057*heft,.23,x,.012)
        }
        break;
      }
      case 'revive':
        air(b,610,3100,t,.14,.27,0,.06);
        ring(b,74,t+.04,.066,.44);ring(b,81,t+.12,.053,.58);break;
      case 'attack':
        air(b,460,3200,t,.27,.235,-.14,.102);
        air(b,2700,184,t+.075,.196,.198,.16,.036);
        tone(b,430,t,.097,.162,.137,72,.064,'triangle');break;
      // One transient per spell contact, not one per affected minion.
      // A short mid-band attack remains audible through a phone speaker.
      case 'impactFIRE':case 'impactFROST':case 'impactSHADOW':case 'impactHOLY':
      case 'impactFEL':case 'impactNATURE':case 'impactARCANE':case 'impactSKY':
      case 'impactARROW':case 'impactIRON':case 'impactBLOOD': {
        const m=weight,x=position,v=.11+.17*m;
        tone(b,296-74*m,t,v,.047,.078+.062*m,91-35*m,.002,'triangle',x);
        tone(b,137-19*m,t,v,.071,.119+.15*m,53-13*m,.003,'sine',x);
        air(b,3150,410,t,.122+.115*m,.073,x,.002);
        if(name==='impactFIRE'||name==='impactBLOOD'){
          air(b,1200,95,t+.015,v,.182+.193*m,x,.014);
          tone(b,169,t+.045,v*.69,.061,.131,63,.006,'triangle',x);
          for(let i=0;i<3;i++)air(b,3570,820,t+.08+.052*i,v*.23,.034,x+.08*(i-1),.003)
        }else if(name==='impactFROST'||name==='impactSKY'){
          for(let i=0;i<3;i++)tone(b,1410+698*i,t+.019*i,v*(.23-.04*i),.027,.1,933+i*461,.002,'sine',x);
          air(b,5960,1530,t+.024,v*.63,.179,x,.002)
        }else if(name==='impactSHADOW'||name==='impactFEL'){
          air(b,796,152,t+.011,v*.84,.24,x,.018);
          tone(b,355,t+.013,v*.51,.046,.172,79,.003,'triangle',x)
        }else ring(b,75,t+.018,.052,.34,x);
        break;
      }
      case 'hit':
        knock(70,.338,.192);
        tone(b,197*spread,t,.152,.066,.129,96,.004,'triangle');
        air(b,1500,189,t+.009,.241,.18);
        air(b,3200,930,t+.04,.103,.112);break;
      case 'heal':
        notes([69,74,78],.085,.093,.91);
        tone(b,351,t,.068,.19,.28,703,.064);break;
      case 'shield':
        knock(231,.147,.097);
        [78,86,89,93].forEach((n,i)=>ring(b,n,t+i*.039,.079/(1+i*.3),.56,i%2 ? .42 : -.42));
        air(b,5300,1800,t,.099,.29);break;
      case 'turn':
        string(b,57,t,.19,.3,-.12);
        notes([69,74],.13,.092,.79);break;
      case 'win':
      case 'lose': {
        if (musicOn) {
          duckEnd=t+1.77;
          fade(score.output,.115,.08);
        }
        const won=name==='win';
        const tune=won?[62,66,69,74,73,74,81]:[66,62,59,57,54,47];
        tune.forEach((n,i)=>{
          const at=t+i*(won ? .148 : .223);
          string(b,n,at,.244,.94,-.08);
          if (won || i<3) ring(b,n+12,at+.014,.077,1.1,.17);
        });
        (won?[50,57,62,66]:[35,42,50,54]).forEach((n,i)=>string(b,n,t+.92+i*.072,.236,1.4));
        break;
      }
      case 'error':
        tone(b,219,t,.125,.062,.092,165,.006,'triangle');
        tone(b,164,t+.103,.13,.076,.119,123,.007,'triangle');break;
    }
  }
  function visibility(on) {
    active=on && !document.hidden;
    if (!ctx) return;
    clearTimeout(suspendedTimer);
    fade(master,active ? .89 : 0,.017);
    refresh();
    if (active) {
      if (musicOn||fxOn) unlock();
    } else {
      suspendedTimer=setTimeout(()=>{
        if (!active && ctx.state==='running') ctx.suspend().catch(()=>{});
      },85);
    }
  }
  document.addEventListener('visibilitychange',()=>visibility(!document.hidden));
  globalThis.addEventListener('pagehide',()=>visibility(false));
  globalThis.addEventListener('pageshow',()=>visibility(true));
  globalThis.addEventListener('blur',()=>visibility(false));
  globalThis.addEventListener('focus',()=>visibility(true));
  globalThis.Sound=Object.freeze({unlock,setup,scene:sceneChange,fx:effect,
    voiceBus:()=>active&&fxOn&&ctx?.state==='running'?effects?.output:null});
})();
