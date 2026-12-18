/* ==== Astrocade: free play, unlocked by finishing the campaign. Each race is a fresh track from the game's own generator (genTrack: newGame
   with no map), with the three rival labs. Same end card as a campaign race (awards, the recap); wins count in GS.free. build.mjs pastes this in. ==== */
function freeRace(seed){
  var c=K.chill,k,n=RACE&&RACE.mode==='free'?RACE.n+(seed===undefined?1:0):1;
  if(seed===undefined){ seed=(Math.random()*4294967295)>>>0; }
  RACE={mode:'free',seed:seed,n:n,map:{key:'free',title:'Generated track',q:'',meta:''}}; gmTok++; GHOST=null; REC=null;
  for(k in KSNAP){ K[k]=KSNAP[k]; } K.chill=c;
  segUse(0); SEGN=0;  /* no map: newGame builds its own track */
  E('gm-where').textContent='Free play · track '+n; E('gm-title').textContent='Generated track'; E('gm-q').textContent='';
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

/* marks on the triangle's corner labels: a small shape in the stat's colour before each word */
(function(){
  var ic={'Sight':['\u25C9','var(--a)'],'Height':['\u25B2','var(--c)'],'Max speed':['\u00BB','var(--b)']};
  Array.prototype.forEach.call(document.querySelectorAll('.t-lbl'),function(t){
    Array.prototype.slice.call(t.childNodes).forEach(function(n){ if(n.nodeType===3){ var w=n.nodeValue.trim(),m=ic[w]; if(m){
      var ts=document.createElementNS('http://www.w3.org/2000/svg','tspan'); ts.textContent=m[0]+' '; ts.setAttribute('style','fill:'+m[1]+';font-weight:700');
      n.nodeValue=n.nodeValue.replace(/^\s+/,''); t.insertBefore(ts,n); } } });
  });
})();
