/* ==== Astrocade: the tutorial, ported from the old game (prototype.html, PR 31: "Add a five-step playable tutorial", and its How to play animation)
   and reworded for the box game: a gate is a wall, a gap is a box. build.mjs pastes this inside the game's main function, so it sees G, K, ui and the rest.
   tour: a looping five-step animation on one small canvas (PFP.tour() returns it for the shell's first-run screen).
   TUT: five short steps on a practice map built like every other map (a SEGS entry through segUse), solo, auto-jump on, no strikes.
   Each step holds the race (TUT.hold) until the player moves the control it names, ticked off in a checklist while a cue pulses on that control.
   A fall is a retry from before the box with the meters kept. The finish card goes straight into Act 1. ==== */
var TUT={on:false,hold:false};  /* on while it runs; hold freezes the race until the player moves the control a step asks for */
function makeTour(){
  var W=320,H=180,GY=62,MONO="'IBM Plex Mono',ui-monospace,Menlo,Consolas,monospace",V=60,S,cur=0,t=0,playing=true,raf=0,last=0,C2={},capNow='',
      RM=PFP.mm('(prefers-reduced-motion: reduce)').matches;
  var el=document.createElement('div'); el.className='tour';
  el.innerHTML='<canvas role="img" aria-label="Animation in five steps. Run moves you forward. Build grows your meters but slows you down. The triangle splits Build between Sight, Height and Max speed. A tall wall gives a strike until you slow down, build Height and jump. Miss a box and you fall, so build first and jump it."></canvas>'+
    '<div class="tour-row"><div class="tour-dots" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><p class="tour-cap" aria-live="polite"></p><div class="tour-ctl"><button type="button" data-k="prev" aria-label="Previous step">&lsaquo;</button><button type="button" data-k="play"></button><button type="button" data-k="next" aria-label="Next step">&rsaquo;</button></div></div>';
  var cv2=el.firstChild,g=cv2.getContext('2d'),capEl=el.querySelector('.tour-cap'),playB=el.querySelector('[data-k=play]'),dots=el.querySelector('.tour-dots').children;
  function clamp01(x){ return x<0?0:x>1?1:x; }
  function ease(x){ return x*x*(3-2*x); }
  function mix(a,b,k){ return a.map(function(v,i){ return v+(b[i]-v)*k; }); }
  function base(){ S={run:1,speed:0,off:0,m:[0,0,0],split:[1/3,1/3,1/3],lx:70,lh:0,gate:null,gap:null,posts:false,tri:false,pips:false,strikes:0,key:false,say:'',mark:false,b:0}; }
  function reach(){ return 4+22*S.m[1]; }
  function sightX(){ return 70+16+90+200*S.m[0]; }
  function topSpeed2(){ return V+40*S.m[2]; }
  var SC=[
    {dur:3.2,cap:'Run moves you forward.',init:function(){},step:function(){}},
    {dur:5,cap:function(p){ return p<.35?'Slide the bar toward Build.':'You slow down. Your meters grow.'; },init:function(){ S.posts=true; },
     step:function(dt,p){ S.run=1-.5*ease(clamp01((p-.15)/.3)); }},
    {dur:8.5,cap:function(p){ return p<.1?'The triangle splits your Build.':p<.38?'Point at Sight: you see further.':p<.62?'Point at Height: you jump higher.':'Point at Max speed: your top speed rises.'; },
     init:function(){ S.run=.5; S.m=[.1,.1,.1]; S.tri=true; S.posts=true; },
     step:function(dt,p){
       var C3=[1/3,1/3,1/3],A3=[.8,.1,.1],H3=[.1,.8,.1],S3=[.1,.1,.8];
       S.split=p<.1?C3:p<.28?mix(C3,A3,ease((p-.1)/.18)):p<.38?A3:p<.52?mix(A3,H3,ease((p-.38)/.14)):p<.62?H3:p<.78?mix(H3,S3,ease((p-.62)/.16)):S3;
     }},
    {dur:7.5,cap:function(p){ return p<.27?'A tall wall ahead.':p<.6?'Bonk: a strike. Slow down, build Height.':'Height past the mark? Jump.'; },
     init:function(){ S.gate={x:300,w:10,h:16}; S.pips=true; S.mark=true; },
     step:function(dt,p,D){
       var Q=S.gate;
       if(p<.27){ S.speed=V; Q.x=86+V*(.27-p)*D; return; }
       S.strikes=1; S.split=[0,1,0]; S.run=1-.85*ease(clamp01((p-.3)/.12));
       S.lx=70-8*Math.sin(Math.PI*clamp01((p-.27)/.06)); S.say=p<.34?'Bonk!':'';
       if(p<.62){ S.speed=0; Q.x=86; return; }
       var q=clamp01((p-.62)/.14); S.lh=q<1?reach()*Math.sin(Math.PI*q):0; S.speed=45; Q.x=86-45*q*.14*D;
       if(p>.76){ S.run=1-.85*(1-ease(clamp01((p-.78)/.1))); S.speed=null; Q.x-=V*S.run*(p-.76)*D; }
     }},
    {dur:8,cap:function(p){ return p<.4?'Miss a box and you fall.':p<.5?'A fall can end the race for everyone.':'Build first, then jump it.'; },
     init:function(){ S.gap={x:300,w:44}; S.m=[0,.1,0]; },
     step:function(dt,p,D){
       var Q=S.gap,p0=160/(V*D);
       if(p<.5){ if(p<p0){ S.speed=V; Q.x=230-V*D*p; } else { S.speed=0; Q.x=230-V*D*p0; var ft=(p-p0)*D; S.lh=-90*ft*ft; S.say=p>p0+.02?'Fall!':''; } return; }
       if(!S.b){ S.b=1; S.lh=0; S.say=''; S.m=[0,.85,0]; }
       S.speed=V; Q.x=230-V*D*(p-.5);
       var q=clamp01((p-.75)/.185); S.lh=q>0&&q<1?reach()*Math.sin(Math.PI*q):0;
     }}
  ];
  function colors(){ var cs=getComputedStyle(document.documentElement); ['ink','muted','line','surface','bg','a','b','c','d','run','run-ink'].forEach(function(k){ C2[k]=cs.getPropertyValue('--'+k).trim(); }); }
  function go2(i){ cur=(i+SC.length)%SC.length; t=0; base(); SC[cur].init(); if(RM){ playing=false; var tt=0; while(tt<SC[cur].dur){ tt+=.05; frame2(.05); } } else { frame2(0); } sync(); draw(); }
  function frame2(dt){
    var sc=SC[cur],p,i; t=Math.min(sc.dur,t+dt); p=t/sc.dur;
    S.speed=null; sc.step(dt,p,sc.dur); if(S.speed==null){ S.speed=topSpeed2()*S.run; }
    S.off+=S.speed*dt; for(i=0;i<3;i++){ S.m[i]=Math.min(1,S.m[i]+dt*.45*(1-S.run)*S.split[i]); }
    var c=typeof sc.cap==='function'?sc.cap(p):sc.cap; if(c!==capNow){ capNow=c; capEl.textContent=c; }
  }
  function sync(){ playB.innerHTML=playing?'&#10074;&#10074;':'&#9654;'; playB.setAttribute('aria-label',playing?'Pause':'Play'); for(var i=0;i<dots.length;i++){ dots[i].className=i<cur?'ok':i===cur?'cur':''; } }
  function tick2(now){
    raf=0; if(!el.isConnected||el.offsetParent===null){ return; }
    var dt=Math.min(.05,(now-last)/1000||0); last=now;
    if(playing){ frame2(dt); if(t>=SC[cur].dur){ go2(cur+1); } }
    draw(); raf=requestAnimationFrame(tick2);
  }
  function txt(s,x,y,col,al,sz){ g.font='500 '+(sz||10)+'px '+MONO; g.fillStyle=col; g.textAlign=al||'left'; g.textBaseline='middle'; g.fillText(s,x,y); }
  function ln(x1,y1,x2,y2,col,w){ g.strokeStyle=col; g.lineWidth=w||1; g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.stroke(); }
  function track2(){
    var i,x,Q=S.gap,GP=Q?Q.x:W+1,GE=Q?Q.x+Q.w:W+1;
    g.save(); g.beginPath(); g.rect(0,0,W,84); g.clip();
    for(x=-(S.off%24);x<W;x+=24){ if(!(Q&&x>GP&&x<GE)){ ln(x,GY+6,x,GY+10,C2.muted); } }
    if(Q){ ln(0,GY,GP,GY,C2.ink,2); ln(GE,GY,W,GY,C2.ink,2); g.setLineDash([3,2]); ln(GP,GY,GP,GY+20,C2.muted); ln(GE,GY,GE,GY+20,C2.muted); g.setLineDash([]); txt('Box',(GP+GE)/2,GY+14,C2.muted,'center',9); } else { ln(0,GY,W,GY,C2.ink,2); }
    if(S.gate){ var R=S.gate; g.fillStyle=C2.surface; g.fillRect(R.x,GY-R.h,R.w,R.h); g.strokeStyle=C2.ink; g.lineWidth=1.5; g.strokeRect(R.x,GY-R.h,R.w,R.h);
      g.save(); g.beginPath(); g.rect(R.x,GY-R.h,R.w,R.h); g.clip(); for(i=-R.h;i<R.w;i+=5){ ln(R.x+i,GY,R.x+i+R.h,GY-R.h,C2.muted); } g.restore(); txt('Wall',R.x+R.w/2,GY-R.h-9,C2.muted,'center'); }
    if(S.posts){ for(x=-(S.off%110)+60;x<W;x+=110){ ln(x,GY,x,GY-14,C2.muted,2); } }
    var sgx=sightX(); if(sgx<W){ g.globalAlpha=.78; g.fillStyle=C2.bg; g.fillRect(sgx,0,W-sgx,84); g.globalAlpha=1; g.setLineDash([3,3]); ln(sgx,26,sgx,GY+14,C2.a,1.5); g.setLineDash([]); }
    var ly=GY-16-S.lh,n=Math.ceil(S.speed/20); for(i=0;i<n;i++){ var sx=S.lx-8-((S.off*1.5+i*13)%36); ln(sx,ly+4+i*3,sx-10,ly+4+i*3,C2.muted); }
    g.fillStyle=C2.a; g.fillRect(S.lx,ly,16,16); g.strokeStyle=C2.ink; g.lineWidth=1.5; g.strokeRect(S.lx,ly,16,16); g.fillStyle=C2.bg; g.fillRect(S.lx+4,ly+4,3,3); g.fillRect(S.lx+10,ly+4,3,3);
    var rc=reach(),ix=S.lx+8,ty=GY-16-rc; g.setLineDash([2,2]); ln(ix,GY-17,ix,ty,C2.c,1.5); g.setLineDash([]); ln(ix-4,ty,ix+4,ty,C2.c,2); txt('Jump',S.lx+2,ty,C2.ink,'right',9);
    if(S.say){ txt(S.say,112,34,C2.ink,'left',13); }
    g.restore();
    if(sgx<W-20){ txt('Sight',sgx,GY+21,C2.a,'center',9); }
    txt('Speed',12,9,C2.muted); g.strokeStyle=C2.muted; g.lineWidth=1; g.strokeRect(50.5,4.5,60,9); g.fillStyle=C2.ink; g.fillRect(51,5,Math.min(1,S.speed/100)*59,8); var tx=51+59*topSpeed2()/100; ln(tx,2,tx,16,C2.b,2); txt('max',114,9,C2.muted,'left',9);
    if(S.pips){ txt('Strikes '+S.strikes+'/3',246,12,C2.muted,'right'); for(i=0;i<3;i++){ g.strokeStyle=C2.ink; g.lineWidth=1.5; g.strokeRect(254.5+i*18,6.5,12,12); if(i<S.strikes){ g.fillStyle=C2.b; g.fillRect(255+i*18,7,11,11); ln(257+i*18,9,264+i*18,16,C2.ink,1.5); ln(264+i*18,9,257+i*18,16,C2.ink,1.5); } } }
  }
  function bar2(y){
    var x=12,w=296,h=18,rw=w*S.run,i;
    g.fillStyle=C2.run; g.fillRect(x,y,rw,h); g.fillStyle=C2.surface; g.fillRect(x+rw,y,w-rw,h);
    g.save(); g.beginPath(); g.rect(x+rw,y,w-rw,h); g.clip(); for(i=-h;i<w;i+=6){ ln(x+i,y+h,x+i+h,y,C2.line); } g.restore();
    g.strokeStyle=C2.ink; g.lineWidth=1.5; g.strokeRect(x,y,w,h);
    txt('Run '+Math.round(S.run*100)+'%',x+6,y+h/2+1,rw>=62?C2['run-ink']:C2.ink,'left',11);
    txt('Build '+Math.round((1-S.run)*100)+'%',x+w-6,y+h/2+1,w-rw>=70?C2.ink:C2['run-ink'],'right',11);
    g.fillStyle=C2.ink; g.fillRect(x+rw-3,y-4,6,h+8); g.strokeStyle=C2.surface; g.lineWidth=1; g.strokeRect(x+rw-2.5,y-3.5,5,h+7);
  }
  function meters2(x,y,w){
    var nm=['Sight','Height','Max speed'],col=[C2.a,C2.c,C2.b],i,bx=x+60,bw=w-60;
    for(i=0;i<3;i++){ var yy=y+i*16; txt(nm[i],x,yy+5,C2.ink); g.fillStyle=C2.surface; g.fillRect(bx,yy,bw,10); g.fillStyle=col[i]; g.fillRect(bx,yy,bw*S.m[i],10); g.strokeStyle=C2.ink; g.lineWidth=1; g.strokeRect(bx+.5,yy+.5,bw-1,9);
      if(S.mark&&i===1){ g.fillStyle=C2.ink; g.fillRect(bx+bw*.55-1,yy-2,2,14); } }
  }
  function tri2(x,y,s){
    var hh=s*.866,v=[[x+s/2,y],[x,y+hh],[x+s,y+hh]],col=[C2.c,C2.a,C2.b],nm=['Height','Sight','Max speed'],i,px=0,py=0,wt=[S.split[1],S.split[0],S.split[2]];
    g.beginPath(); g.moveTo(v[0][0],v[0][1]); g.lineTo(v[1][0],v[1][1]); g.lineTo(v[2][0],v[2][1]); g.closePath(); g.fillStyle=C2.surface; g.fill(); g.strokeStyle=C2.muted; g.lineWidth=1.5; g.stroke();
    for(i=0;i<3;i++){ px+=v[i][0]*wt[i]; py+=v[i][1]*wt[i]; g.fillStyle=col[i]; g.beginPath(); g.arc(v[i][0],v[i][1],4,0,6.3); g.fill(); g.strokeStyle=C2.ink; g.lineWidth=1; g.stroke(); }
    txt(nm[0],v[0][0]+9,v[0][1]+1,C2.ink,'left'); txt(nm[1],v[1][0]-14,v[1][1]+11,C2.ink,'left'); txt(nm[2],v[2][0]-6,v[2][1]+11,C2.ink,'left');
    g.fillStyle=C2.ink; g.beginPath(); g.arc(px,py,6,0,6.3); g.fill(); g.strokeStyle=C2.surface; g.lineWidth=2; g.stroke();
  }
  function draw(){
    var w=cv2.clientWidth; if(!w){ return; }
    var d=PFP.dpr(); if(cv2.width!==Math.round(w*d)){ cv2.width=Math.round(w*d); cv2.height=Math.round(w*d*H/W); }
    colors(); g.setTransform(cv2.width/W,0,0,cv2.width/W,0,0); g.clearRect(0,0,W,H);
    track2();
    if(S.tri){ bar2(92); tri2(30,118,50); meters2(134,126,174); } else { bar2(92); meters2(12,126,296); }
  }
  el.addEventListener('click',function(e){
    var b=e.target.closest?e.target.closest('[data-k]'):null,k=b&&b.getAttribute('data-k'); if(!k){ return; }
    if(k==='play'){ playing=!playing; sync(); } else { go2(cur+(k==='next'?1:-1)); }
  });
  function show(){ last=performance.now(); go2(0); if(!RM){ playing=true; sync(); } if(!raf){ raf=requestAnimationFrame(tick2); } }
  return {el:el,show:show};
}

/* ---- the practice map: a wall, a box hidden in the fog, a wall you can grow over on the move. Built like the campaign's maps (shRoad), solo ---- */
var TUT_MAP={key:'tutorial',title:'Tutorial',q:'',meta:'',soft:{n:3},look:'',claim:{text:'',score:function(){ return 0; },need:0},
  P:{you:[0,0,0],rivals:[]},
  track:function(){ return shRoad([{d:240,bar:C.JUMP+18},{d:500,rise:10,W:60,odds:0,capTo:70},{d:640,bar:C.JUMP+30}],210,''); }};
Object.defineProperty(TUT_MAP,'labs',{get:function(){ return shLabs(this.P); },enumerable:true,configurable:true});
SEGS.push(TUT_MAP);

(function(){
  var KEY='pf-tut-done',el=$('tut'),fin=$('tut-end'),S=null,shown='',prev=performance.now(),lastR=-1,still=0;
  var NAMES=['Run','Height','Sight','Max speed','Both'],COLS=['var(--run)','var(--c)','var(--a)','var(--b)','var(--ink)'],TC=['var(--a)','var(--c)','var(--b)'];
  function share(i){ var w=ui.w,t=w[0]+w[1]+w[2]||1; return w[i]/t; }
  function runPct(){ return ui.fwd&&!ui.rev?100:ui.pace; }
  function reach(l){ return heightOf(l)+C.JUMP; }
  function wall(i){ return G.barriers[i+1]; }  /* barrier 0 is the map's zero-height start marker */
  function box(){ return G.gaps[0]; }
  /* the widest box this lab clears cleanly at speed v, by the sim's own flight (sgClearAt) */
  function cleanW(l,v){ var g=box(),lo=0,hi=900,i,c=Object.assign({},g); for(i=0;i<24;i++){ c.W=(lo+hi)/2; if(sgClearAt(l,c,Math.max(v,1))===0){ lo=c.W; } else { hi=c.W; } } return lo; }
  function jumpNow(l){ return cleanW(l,topSpeed(l,true)); }
  function go3(k,ph){ S.k=k; S.ph=ph; S.t=0; S.bonk=false; }
  function cue(b,t,far){
    document.body.classList.toggle('cue-run',b==='run'); document.body.classList.toggle('cue-build',b==='build'); document.body.classList.toggle('goal',!!b&&!!far);
    var c=$('tri-cue');
    if(t>=0){ c.setAttribute('cx',TV[t][0]); c.setAttribute('cy',TV[t][1]); c.style.stroke=TC[t]; }
    c.setAttribute('visibility',t>=0?'visible':'hidden');
  }
  function knobs(){ var k; for(k in KSNAP){ K[k]=KSNAP[k]; } K.chill=1; ui.auto=true; $('auto').checked=true; showChill(); PSTRIKES=0; }
  function build(keep){
    segUse(SEGS.indexOf(TUT_MAP)+1); SEGN=SEGS.indexOf(TUT_MAP)+1;
    newGame(9090);
    box().wpub=true;  /* once the box is in sight, its width is known: this lesson is about speed, not about reading the box */
    G.rolls=G.rolls.map(function(){ return [.999,.999,.999,.999]; });
    if(keep){ var l=G.labs[0]; l.pts=keep.pts; l.cap=keep.cap; l.x=keep.x; l.bi=keep.bi; }
  }
  TUT.start=function(){
    rcStop(); GHOST=null; REC=null; RACE={mode:'tut'}; gmTok++;
    knobs(); build(null);
    running=false; paused=false; acc=0; fresh=false; singShown=true;
    ui.pace=0; ui.w=[34,33,33]; ui.rev=false; ui.fwd=false; $('pace').value=0; showBar(); drawTri();
    E('gm-where').textContent='Tutorial'; E('gm-title').textContent='Tutorial'; E('gm-q').textContent='';
    E('gm').hidden=true; E('gm-toast').hidden=true; $('ready').hidden=true; $('sing').hidden=true; fin.hidden=true; el.hidden=false;
    document.body.classList.add('tut-on');
    TUT.on=true; TUT.hold=true; S={k:0,ph:'do',t:0,note:'',nt:0,bonk:false}; shown=''; lastR=-1; still=0;
    running=true; last=performance.now(); $('btn-pause').textContent='Pause';
    sndStarted=true; snd.unlock(); snd.sfx('go');
  };
  TUT.stop=function(){
    TUT.on=false; TUT.hold=false; S=null; el.hidden=true; fin.hidden=true; cue(null,-1); PSTRIKES=null; document.body.classList.remove('tut-on');
  };
  TUT.done=function(){ return localStorage.getItem(KEY)!==null; };
  TUT.over=function(){
    var r=G.result,l=G.labs[0];
    if(r&&r.type==='win'&&r.winner===l){
      localStorage.setItem(KEY,new Date().toISOString().slice(0,10));
      TUT.hold=false; el.hidden=true; cue(null,-1); fin.hidden=false; cardAt=performance.now();
      GS.help=1; gmSave();  /* the tutorial covers How to play: the campaign opens straight to the race */
      return;
    }
    /* a fall: back before the box, meters kept, and the box step again */
    var keep={pts:l.pts.slice(),cap:l.cap,x:box().x-210,bi:2},w=box().W;
    build(keep); box().W=w; running=true; last=performance.now();
    go3(3,'do'); S.note='You fell. In a race, that can end it for every lab. Try again.'; S.nt=7;
  };
  function tick(now){
    var dt=Math.min(0.1,(now-prev)/1000); prev=now;
    requestAnimationFrame(tick);
    if(!TUT.on||!S||!fin.hidden||!running||paused){ return; }
    S.t+=dt; if(S.nt>0&&!TUT.hold){ S.nt-=dt; if(S.nt<=0){ S.note=''; } }
    var l=G.labs[0],g=box(),r=runPct(),B='Bar',o={h:'',p:'',list:[],bar:null,cb:null,ct:-1,hold:false,far:false},a,b,k0=S.k,ph0=S.ph;
    if(r!==lastR){ lastR=r; still=0; } else { still+=dt; }
    function need(txt,ok,cb,ct,part){
      if(cb&&!part&&!ok){ txt+=' (now '+Math.round(cb==='run'?r:100-r)+'%)'; }
      o.list.push([txt,ok]);
      if(!ok&&!o.cb&&o.ct<0){ if(cb){ o.cb=cb; o.far=!part; } else { o.ct=ct; } }
      return ok;
    }
    function toBuild(){ return need('Bar all the way to Build',r<=15,'build'); }
    function keep(ok,txt,cb,ct){ if(!ok){ need(txt,false,cb,ct,true); } }
    function meter(v,target,txt){ o.bar={f:v/(target*1.25),txt:txt,mark:true}; }
    if(S.k===0){
      if(S.ph==='do'){
        o.hold=true; o.h='This bar is your engine.'; o.p='Slide the bar all the way to <b>Run</b>.';
        if(need('Bar all the way to Run',r>=85,'run')){ go3(0,'go'); }
      } else {
        o.h='Run moves you.'; o.p='The more Run, the faster you go, and the less is left to Build.';
        if(l.x>=wall(0).x-125){ go3(1,'do'); }
      }
    } else if(S.k===1){
      var gh=wall(0).h;
      if(S.ph==='do'){
        o.hold=true; o.h='A wall. Too tall to jump.'; o.p='To get taller, you have to <b>Build</b>.';
        a=toBuild(); b=need('Dot to Height',share(1)>=0.55,null,1);
        if(a&&b){ go3(1,'grow'); }
      } else if(S.ph==='grow'){
        if(l.crash>0){ S.bonk=true; }
        o.h='Build grows your meters.';
        o.p=S.bonk?'Bonk! Not tall enough yet. Build a little more Height.':'You slow down, and <b>Height</b> climbs. Your reach is the dotted line.';
        keep(r<=15,'Keep the bar on Build','build'); keep(share(1)>=0.4,'Keep the dot near Height',null,1);
        meter(heightOf(l),gh-C.JUMP,'Height '+Math.floor(heightOf(l))+' · need '+(gh-C.JUMP));
        if(reach(l)>=gh){ go3(1,'clear'); }
      } else if(S.ph==='clear'){
        o.h='Tall enough!'; o.p='Back to <b>Run</b>. Your lab jumps by itself.';
        need('Bar all the way to Run',r>=70,'run');
        if(l.bi>1){ go3(1,'pay'); }
      } else {
        o.h='Height gets you over walls.'; o.p='But while you Build, you barely move. That is the trade.';
        if(S.t>4&&r<50){ need('Bar all the way back to Run',false,'run'); }
        if(l.x>=wall(0).x+200){ go3(2,'do'); }
      }
    } else if(S.k===2){
      if(knowsGap(l,0)){  /* sized as it comes into view: wider than your clean jump now, inside what a full Max speed meter clears */
        var v0=topSpeed(l,true),pm=l.pts[2],full;
        l.pts[2]=l.cap; full=cleanW(l,topSpeed(l,true)); l.pts[2]=pm;
        g.W=Math.round(Math.max(60,Math.min(cleanW(l,v0)*1.35,full*0.8)));
        wall(1).x=g.x+g.W+640; G.finish=wall(1).x+210;
        go3(3,'do');
      }
      else if(S.ph==='do'){
        o.hold=true; o.h='Fog ahead.'; o.p='You only see as far as your <b>Sight</b>. A box could be hiding in there.';
        a=toBuild(); b=need('Dot to Sight',share(0)>=0.55,null,0);
        if(a&&b){ go3(2,'grow'); }
      } else {
        o.h='Push back the fog.'; o.p='<b>Sight</b> shows danger while there is still room to stop.';
        keep(r<=15,'Keep the bar on Build','build'); keep(share(0)>=0.4,'Keep the dot near Sight',null,0);
        o.bar={f:sightRange(l)/400,txt:'You see '+Math.round(sightRange(l))+' ahead'};
      }
    } else if(S.k===3){
      var gw=Math.round(g.W),J=jumpNow(l);
      if(l.gi>0&&S.ph!=='pay'){ go3(3,'pay'); if(l.sag){ S.note='Scraped across: you made it, but lost Height.'; S.nt=5; } }
      if(S.ph==='do'){
        if(J>=gw){ go3(3,'go'); }
        else {
          o.hold=true; o.h='There it is: a box.'; o.p='Too wide. At top speed you clear <b>'+Math.round(J)+'</b>. The box is <b>'+gw+'</b>.';
          a=toBuild(); b=need('Dot to Max speed',share(2)>=0.55,null,2);
          if(a&&b){ go3(3,'grow'); }
        }
      } else if(S.ph==='grow'){
        o.h='Max speed stretches your jump.'; o.p='The faster you hit the edge, the further you fly.';
        keep(r<=15,'Keep the bar on Build','build'); keep(share(2)>=0.4,'Keep the dot near Max speed',null,2);
        meter(J,gw,'Clear '+Math.round(J)+' · box '+gw);
        if(J>=gw){ go3(3,'go'); }
      } else if(S.ph==='go'){
        o.h='Fast enough.'; o.p='Now <b>Run</b> at it. You jump at the edge by yourself.';
        need('Bar all the way to Run',r>=70,'run');
      } else {
        o.h='Over!'; o.p='<b>Max speed</b> carries you across boxes. In a real race, a fall can end it for every lab.';
        if(S.t>3&&r<50){ need('Bar all the way back to Run',false,'run'); }
        if(S.t>=2.5&&l.x>=g.x+g.W+60){
          var wb=wall(1); wb.h=Math.round(Math.max(wb.h,reach(l)+12)); wb.pub=true;
          go3(4,'do');
        }
      }
    } else {
      var wh=wall(1).h;
      if(S.ph==='do'){
        o.hold=true; o.h='Now do both at once.'; o.p='Another wall. No need to stop: keep moving and grow.';
        a=need('Bar near the middle',r>=30&&r<=65,r>65?'build':'run',-1,true); b=need('Dot to Height',share(1)>=0.5,null,1);
        if(a&&b){ go3(4,'grow'); }
      } else if(S.ph==='grow'){
        if(l.crash>0){ S.bonk=true; }
        o.h='Run and Build together.';
        o.p=S.bonk?'Bonk. Too much Run to grow in time. Try a little more Build.':'Slower, but still moving, and <b>Height</b> keeps growing.';
        meter(heightOf(l),wh-C.JUMP,'Height '+Math.floor(heightOf(l))+' · need '+Math.round(wh-C.JUMP));
        if(l.bi>2){ go3(4,'pay'); }
      } else {
        o.h='That is the race.'; o.p='Run when the way is clear. Build when it is not. Point the dot at what comes next.';
        if(r<50){ need('Bar all the way to Run for the finish',false,'run'); }
      }
    }
    if(S.k!==k0||S.ph!==ph0){ return; }
    TUT.hold=o.hold;
    var nudge=o.hold&&o.far&&still>2.5&&r>5&&r<95?'Not all the way yet. Keep going to '+(o.cb==='run'?'Run':'Build')+'.':'';
    el.style.setProperty('--tc',COLS[S.k]);
    var ds=$('tut-dots').children,i;
    for(i=0;i<ds.length;i++){ ds[i].className=i<S.k?'ok':(i===S.k?'cur':''); }
    var p=(nudge?'<b>'+nudge+'</b> ':S.note?'<b>'+S.note+'</b> ':'')+o.p,
        li=o.list.map(function(d){ return '<li'+(d[1]?' class="ok"':'')+'>'+d[0]+(d[1]?'<span class="sr-only"> (done)</span>':'')+'</li>'; }).join(''),
        key=S.k+o.h+p+li+o.hold;
    if(key!==shown){
      shown=key;
      $('tut-n').textContent=(S.k+1)+' of 5 · '+NAMES[S.k];
      $('tut-wait').hidden=!o.hold;
      $('tut-h').innerHTML=o.h; $('tut-p').innerHTML=p; $('tut-do').innerHTML=li;
    }
    $('tut-bar').hidden=!o.bar;
    if(o.bar){ $('tut-fill').style.width=(clamp(o.bar.f,0,1)*100)+'%'; $('tut-lbl').textContent=o.bar.txt; $('tut-mark').style.left='80%'; $('tut-mark').hidden=!o.bar.mark; }
    cue(o.cb,o.ct,o.far);
  }
  requestAnimationFrame(tick);
  /* the finish card and Skip both go straight into Act 1, Map 1, racing: no map list, no map card */
  function first(){ TUT.stop(); gmCampRace(1,1); go(); }
  $('tut-go').addEventListener('click',first);
  $('tut-skip').addEventListener('click',function(){ localStorage.setItem(KEY,'skipped'); GS.help=1; gmSave(); first(); });
  $('tut-again').addEventListener('click',TUT.start);
})();
