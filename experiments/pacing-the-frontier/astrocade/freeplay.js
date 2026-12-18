/* ==== Astrocade: free play, unlocked by finishing the campaign. Each race is a fresh track from the game's own generator (genTrack: newGame
   with no map), with the three rival labs. Same end card as a campaign race (awards, the recap); wins count in GS.free. build.mjs pastes this in. ==== */
/* track codes: a free-play seed as six characters a friend can type (no 0/O, 1/I/L, U). Seeds are 30 bits so six characters hold them all.
   The seed fixes the track, the rivals and the dice (newGame), so a friend who enters the code races exactly your race */
var TC_A='23456789ABCDEFGHJKMNPQRSTVWXYZ';  /* 30 symbols; a code is base 30, six digits (30^6 > 2^29.4: seeds below 30^6) */
var TC_MAX=729000000;
function trackCode(seed){ var s=seed>>>0,o=''; for(var i=0;i<6;i++){ o=TC_A[s%30]+o; s=Math.floor(s/30); } return o.slice(0,3)+'-'+o.slice(3); }
function codeSeed(t){ t=String(t||'').toUpperCase().replace(/[^0-9A-Z]/g,'').replace(/O/g,'0').replace(/[IL]/g,'1').replace(/U/g,'V');
  if(t.length!==6){ return null; } var s=0; for(var i=0;i<6;i++){ var k=TC_A.indexOf(t[i]); if(k<0){ return null; } s=s*30+k; } return s; }
function freeRace(seed,from){
  var c=K.chill,k,same=RACE&&RACE.mode==='free'&&seed!==undefined&&seed===RACE.seed,n=RACE&&RACE.mode==='free'?RACE.n+(seed===undefined?1:0):1;
  if(seed===undefined){ seed=Math.floor(Math.random()*TC_MAX); }
  /* tries on this track: a restart or Race it again counts, a new track or a code starts at 1 (a first-try win is the brag) */
  var fr=from||(same?RACE.from:'');
  RACE={mode:'free',seed:seed,n:n,tries:same?RACE.tries+1:1,from:fr,map:{key:'free',title:fr==='code'?'A friend\'s track':'Generated track',q:'',meta:''}}; gmTok++; GHOST=null; REC=null;
  for(k in KSNAP){ K[k]=KSNAP[k]; } K.chill=c;
  segUse(0); SEGN=0;  /* no map: newGame builds its own track */
  E('gm-where').textContent='Track '+trackCode(seed)+(RACE.tries>1?' · try '+RACE.tries:''); E('gm-title').textContent=RACE.map.title; E('gm-q').textContent='';
  E('gm').hidden=true; E('gm-toast').hidden=true; rcStop();
  start(seed); go();
}

/* the awards card on Astrocade: the frame cannot open links, so "What's the real version?" shows the source in the card instead, and the
   award's story stays folded until a tap on its name */
document.addEventListener('click',function(e){
  var t=e.target&&e.target.closest?e.target:null,card=$('ach-open'); if(!t||!card){ return; }
  if(t.closest('#ach-nm')){ card.classList.toggle('pf-open'); return; }
  var real=t.closest('#ach-real'); if(!real){ return; }
  e.preventDefault(); card.classList.add('pf-open');
  var u=(real.getAttribute('href')||'').replace(/[?&]utm_[^#]*/,''),tid=$('ach-tid');
  if(tid&&u&&tid.getAttribute('data-src')!==u){ tid.setAttribute('data-src',u); var p=document.createElement('span'); p.className='pf-src'; p.textContent='Source: '+(real.title?real.title+', ':'')+u; tid.appendChild(p); }
});

/* the stats' icons (Cole, 2026-12-18): line drawings in each stat's colour, the same stroke as the shell's buttons.
   Run is a runner, Build a hammer, Height a building, Sight an eye, Max speed speed lines. One source: CSS masks for HTML,
   the same paths drawn into the triangle's SVG beside its corner words */
var PFIC={
  run:'<circle cx="15" cy="4.5" r="2"/><path d="M14 7.5l-2.5 6M14 8.5l3 2.5 3-.5M13 8.5l-3.5 1-2 3M11.5 13.5l-3.5 3-3.5-.5M11.5 13.5l3 3-1 4.5"/>',
  build:'<path d="M5 21l9-9"/><path d="M11.5 4.5l3-1.5 6.5 6.5-1.5 3z"/>',
  height:'<path d="M3 21h18"/><rect x="7" y="3" width="10" height="18" rx="1"/><path d="M10 7h1M13 7h1M10 11h1M13 11h1M10 15h1M13 15h1"/>',
  sight:'<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  speed:'<path d="M2 8h7M1 12h9M2 16h7"/><path d="M13 6l6 6-6 6M17 6l6 6-6 6" transform="translate(-2 0)"/>'
};
(function(){
  var css='.pf-ic{display:inline-block;width:1.15em;height:1.15em;vertical-align:-.22em;background:currentColor;-webkit-mask:var(--m) center/contain no-repeat;mask:var(--m) center/contain no-repeat}\n',k;
  for(k in PFIC){
    var svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+PFIC[k]+'</svg>';
    var u='url("data:image/svg+xml,'+encodeURIComponent(svg).replace(/'/g,'%27')+'")';
    css+=':root{--ic-'+k+':'+u+'}\n.pf-ic-'+k+'{--m:var(--ic-'+k+')}\n';
  }
  var st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
})();
/* in the triangle: an icon left of each corner word (placed by the word's box, again whenever the percentages redraw) */
function pfTriIcons(){
  var map={'Sight':['sight','var(--a)'],'Height':['height','var(--c)'],'Max speed':['speed','var(--b)']},svg=$('tri');
  Array.prototype.forEach.call(document.querySelectorAll('.t-lbl'),function(t){
    var w=null; Array.prototype.forEach.call(t.childNodes,function(n){ if(n.nodeType===3&&map[n.nodeValue.trim()]){ w=n.nodeValue.trim(); } });
    if(!w){ return; }
    var g=t.pfIcon;
    if(!g){
      g=document.createElementNS('http://www.w3.org/2000/svg','svg'); g.setAttribute('viewBox','0 0 24 24'); g.setAttribute('width','13'); g.setAttribute('height','13');
      g.setAttribute('fill','none'); g.setAttribute('stroke-width','2.2'); g.setAttribute('stroke-linecap','round'); g.setAttribute('stroke-linejoin','round'); g.setAttribute('pointer-events','none');
      g.style.stroke=map[w][1]; g.innerHTML=PFIC[map[w][0]]; t.parentNode.insertBefore(g,t.nextSibling); t.pfIcon=g;
      if(t.getAttribute('text-anchor')==='start'){ t.setAttribute('x',+t.getAttribute('x')+16); }  /* make room at the left edge */
    }
    var b; try{ b=t.getBBox(); }catch(e){ return; }
    g.setAttribute('x',b.x-16); g.setAttribute('y',b.y+b.height/2-6.5);
  });
}
pfTriIcons(); setTimeout(pfTriIcons,300);
(function(){ var mo=new MutationObserver(pfTriIcons); Array.prototype.forEach.call(document.querySelectorAll('.t-lbl .pc'),function(p){ mo.observe(p,{childList:true,characterData:true,subtree:true}); }); })();

/* the campaign result's buttons: the next map in order whenever it is open (on a replay too), Race again, Maps, and Free play once the campaign is done.
   The first finish of the last map still goes on to the closing card (what the game does not show), which leads to Free play */
function pfCampBtns(a,s,firstEnd){
  var na=s<3?a:a+1,ns=s<3?s+1:1,open=na<=3&&GS.prog[a-1]>=s,b=[];
  if(firstEnd){ b.push('<button class="primary" type="button" data-gm="end">Go on</button>'); }
  else if(open){ b.push('<button class="primary" type="button" data-pf="camp:'+na+':'+ns+'">'+(na===a?'Next map':'Next act')+'</button>'); }
  b.push('<button type="button"'+(b.length?'':' class="primary"')+' data-gm="again">Race again</button>');
  b.push('<button type="button" data-gm="camp">Maps</button>');
  if(GS.end&&!firstEnd){ b.push('<button type="button" data-pf="free">Free play</button>'); }
  return b.join('');
}
