// Builds the Astrocade port from the shipped game page (../check/game/game.html), so the race itself is the same code, maps and dice.
//   node build.mjs          writes game/ : the Astrocade source tree (README.md, index.html, game.js, game_config.json, asset_map.json, src/)
// What changes for Astrocade, and nothing else:
//   - the page's three scripts run as one module function (src/legacy.js), after the shell has put the markup and CSS in place
//   - localStorage becomes an in-memory store that Astrocade's per-player save slot loads and keeps (src/platform.js)
//   - the external daily board is off (no network is allowed there); Astrocade's own board counts wins instead (src/shell.js)
//   - the layout: the frame is always 720 x 1280, so the game lays out as a 400 x 711 phone and is scaled 1.8x, and its phone
//     media queries are fixed true at build time; a play layout made for that frame is added (src/style.js, ASTRO_CSS below)
// Every replacement must match the expected number of times, or this script fails.
import {readFileSync, writeFileSync, mkdirSync, rmSync, existsSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const HERE = dirname(fileURLToPath(import.meta.url)), OUT = join(HERE, 'game');
const SRC = join(HERE, '..', 'check', 'game', 'game.html');
const S = readFileSync(SRC, 'utf8');
const read = f => readFileSync(join(HERE, f), 'utf8');

function repN(s, a, b, n = 1) { const got = s.split(a).length - 1; if (got !== n) throw new Error('expected ' + n + ' of: ' + a.slice(0, 80) + ', got ' + got); return s.split(a).join(b); }

// ---- the three parts of the page
let css = S.match(/<style>([\s\S]*?)<\/style>/)[1];
const i0 = S.indexOf('</style>') + 8, i1 = S.indexOf('<script>');
let markup = S.slice(i0, i1).trim();
let code = [...S.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
if (code.length !== 3) throw new Error('expected 3 scripts, got ' + code.length);
code = code.join('\n;\n');

// ---- CSS: the frame is a portrait phone, always. Resolve the width queries now (the orientation ones resolve themselves: the frame is portrait)
css = repN(css, '@media (max-width:600px),(orientation:landscape) and (max-height:540px)', '@media all', 6);
css = repN(css, '@media (orientation:portrait) and (max-width:600px)', '@media all', 2);
css = repN(css, '@media (max-width:600px)', '@media all', 3);
css = repN(css, '@media (min-width:601px) and (min-height:541px)', '@media not all', 1);
if (/max-width:600px|min-width:601px/.test(css)) throw new Error('a width query is left');

// ---- script
code = repN(code, 'window.localStorage', 'localStorage', code.split('window.localStorage').length - 1);
code = repN(code, 'LB_ORIGIN=lbOrigin()', "LB_ORIGIN=''");  /* no network on Astrocade: the board never probes, so nothing about it shows */
const nMM = code.split('window.matchMedia(').length - 1;
code = repN(code, 'window.matchMedia(', 'PFP.mm(', nMM);
code = repN(code, 'window.matchMedia?', 'PFP.mm?', code.split('window.matchMedia?').length - 1);
code = repN(code, 'window.matchMedia&&', 'PFP.mm&&', code.split('window.matchMedia&&').length - 1);
const nDpr = code.split('window.devicePixelRatio').length - 1;
code = repN(code, 'window.devicePixelRatio', 'PFP.dpr()', nDpr);
code = repN(code, 'Math.min(2,PFP.dpr()||1)', 'PFP.dpr()', nDpr);
code = repN(code, 'fw=window.innerWidth; fh=window.innerHeight;', 'fw=PFP.vw(); fh=PFP.vh();');  /* the effects layer lives in the scaled root too */
code = repN(code, "document.body.appendChild(fc);", "PFP.root().appendChild(fc);");
// the investment flow measures the page in screen pixels; the root is scaled, so its sums run in the root's own units (platform.js: pfRect, pfCTM)
{
  const a = code.lastIndexOf('(function(){', code.indexOf('fw=PFP.vw()')), b = code.indexOf('})();', code.indexOf('function where(l){'));
  let f = code.slice(a, b);
  f = repN(f, '.getBoundingClientRect()', '.pfRect()', 6); f = repN(f, '.getScreenCTM()', '.pfCTM()', 1);
  code = code.slice(0, a) + f + code.slice(b);
}
// the tutorial (tutorial.js, from PR 31 and the old How to play animation): held races, the fog line, no hints while it coaches, and its own ending
code = repN(code, "  if(running&&!paused&&!G.over){\n    var hm=G.labs[0]", "  if(running&&!paused&&!G.over&&!TUT.hold){\n    var hm=G.labs[0]");
code = repN(code, "if(G.over){running=false;endScreen();break;}", "if(G.over){running=false; if(TUT.on){ TUT.over(); } else { endScreen(); } break;}");
code = repN(code, "    ctx.fillStyle=fg; ctx.fillRect(fx0,GY-GY/Z,48*U,H/Z); ctx.fillStyle='rgba('+frgb+',0.7)'; ctx.fillRect(fx0+48*U,GY-GY/Z,VW,H/Z);\n",
  "    ctx.fillStyle=fg; ctx.fillRect(fx0,GY-GY/Z,48*U,H/Z); ctx.fillStyle='rgba('+frgb+',0.7)'; ctx.fillRect(fx0+48*U,GY-GY/Z,VW,H/Z);\n" +
  "    if(TUT.on){ ctx.strokeStyle=COL.a; ctx.lineWidth=(1/Z)*1.5; ctx.setLineDash([4*U,4*U]); ctx.beginPath(); ctx.moveTo(fx0,GY); ctx.lineTo(fx0,GY-C.JUMP-20); ctx.stroke(); ctx.setLineDash([]);\n" +
  "      ctx.fillStyle=COL.muted; ctx.font=(11/Z).toFixed(2)+'px \"IBM Plex Mono\",monospace'; ctx.textAlign='left'; ctx.fillText('fog',fx0+12*U,GY-12*U);\n" +
  "      if(TUT.fogX!==null){ var qx=Math.min(TUT.fogX-cam,(fx0+VW)/2); ctx.fillStyle=COL.ink; ctx.globalAlpha=0.85; ctx.font='700 '+(34/Z).toFixed(1)+'px \\\"Pixelify Sans\\\",monospace'; ctx.textAlign='center'; ctx.fillText('?',qx,GY-10*U); ctx.globalAlpha=1; } }\n");
code = repN(code, "    if(G!==hG){ hG=G; began=false;", "    if(TUT.on){ hG=G; if(cur){ hide(); } q=[]; requestAnimationFrame(tick); return; }  /* the tutorial coaches instead, and owns the cues */\n    if(G!==hG){ hG=G; began=false;");
code = repN(code, "gmBoot();\n", readFileSync(join(HERE, 'tutorial.js'), 'utf8') + readFileSync(join(HERE, 'freeplay.js'), 'utf8') + "\nPFP.expose({makeTour:makeTour,TUT:TUT,gmCampRace:gmCampRace,go:go,freeRace:freeRace,trackCode:trackCode,codeSeed:codeSeed,race:function(){ return RACE; },raceT:function(){ return G.t; }});\ngmBoot();\n");
// the track canvas re-measures whenever its box changes (Astrocade's frame and the play layout settle after boot, with no window resize): else its buffer stretches
code = repN(code, "fitCanvas();\nwindow.addEventListener('resize',fitCanvas);", "fitCanvas();\nwindow.addEventListener('resize',fitCanvas);\nif(window.ResizeObserver){ new ResizeObserver(function(){ if(Math.round(cv.clientWidth)!==Math.round(W)||Math.round(cv.clientHeight)!==Math.round(H)){ fitCanvas(); } }).observe(cv); }");
// the shoulders: the whole triangle panel is a trackpad, not only the triangle. A drag anywhere beside it moves the dot by the drag (Cole, 2026-12-18)
code = repN(code, "\nvar cardAt=-1e9;\n", `
(function(){
  var svg=$('tri'),box=svg.closest('.panel')||svg.parentNode,pad=null;
  box.addEventListener('pointerdown',function(e){
    if(svg.contains(e.target)||(e.target.closest&&e.target.closest('button,label,input,#rb,.rb-lab'))){return;}
    var r=svg.getBoundingClientRect(); if(e.clientY<r.top||e.clientY>r.bottom){return;}  /* the band beside the triangle, either side */
    e.preventDefault(); triDrag=true; try{box.setPointerCapture(e.pointerId);}catch(x){}
    pad={x:e.clientX,y:e.clientY}; svg.classList.add('pad');
  });
  box.addEventListener('pointermove',function(e){
    if(!pad){return;}
    e.preventDefault();
    var dx=e.clientX-pad.x,dy=e.clientY-pad.y,k=260/svg.getBoundingClientRect().width,xy=triPos(ui.w);
    pad.x=e.clientX; pad.y=e.clientY;
    setSplit(triFromXY(xy[0]+dx*k,xy[1]+dy*k));
  });
  ['pointerup','pointercancel','lostpointercapture'].forEach(function(ev){ box.addEventListener(ev,function(){ if(pad){ triDrag=false; pad=null; svg.classList.remove('pad'); } }); });
})();
var cardAt=-1e9;
`);
// the Run / Build bar: a drag anywhere on it moves it by the drag; a tap without a drag puts it there. A phone's range input only follows a touch on its thumb (Cole, 2026-12-18)
code = repN(code, "$('pace').addEventListener('pointerup',function(){this.blur();});\n", `$('pace').addEventListener('pointerup',function(){this.blur();});
(function(){
  var rb=$('rb'),box=rb.closest('.rb-lab')||rb,drag=null;
  box.style.touchAction='none';
  function put(v){ v=v<4?0:(v>96?100:Math.round(v)); if(v!==ui.pace){ ui.pace=v; $('pace').value=v; showBar(); } }
  box.addEventListener('pointerdown',function(e){
    e.preventDefault(); try{box.setPointerCapture(e.pointerId);}catch(x){}
    drag={x:e.clientX,v:ui.pace,moved:false};
  });
  box.addEventListener('pointermove',function(e){
    if(!drag){return;}
    e.preventDefault();
    var dx=e.clientX-drag.x; if(!drag.moved&&Math.abs(dx)<6){return;}
    drag.moved=true; put(drag.v+dx/rb.getBoundingClientRect().width*100);
  });
  box.addEventListener('pointerup',function(e){
    if(drag&&!drag.moved){ var r=rb.getBoundingClientRect(); put((e.clientX-r.left)/r.width*100); }
    drag=null;
  });
  box.addEventListener('pointercancel',function(){ drag=null; });
})();
`);
// free play (freeplay.js): its own end-card buttons, restart and leave
code = repN(code, "  if(R.mode==='daily'){\n    var d=GS.days", "  if(R.mode==='free'){\n    GS.free=(GS.free||0)+(won?1:0); gmSave();\n    btn='<button class=\"primary\" type=\"button\" data-pf=\"freenext\">Next track</button><button type=\"button\" data-pf=\"freeagain\">Race it again</button><button type=\"button\" data-gm=\"home\">Home</button>';\n  } else if(R.mode==='daily'){\n    var d=GS.days");
code = repN(code, "function gmRestart(){ if(RACE){ running=false; gmRace(RACE); } }", "function gmRestart(){ if(RACE&&RACE.mode==='free'){ running=false; return freeRace(RACE.seed); } if(RACE){ running=false; gmRace(RACE); } }");
code = repN(code, "if(RACE&&RACE.mode==='daily'){ gmDailyCard(); } else { gmCamp(); } }", "if(RACE&&RACE.mode==='daily'){ gmDailyCard(); } else if(RACE&&RACE.mode==='free'){ gmStart(); } else { gmCamp(); } }");
// the awards card (Cole, 2026-12-18: "the end card awards seem off"): no intro card for an award not earned. After a loss it read as a verdict on
// the race ("win with auto-jump off" when it was on). Earned cards stay; their story opens on a tap (astro.css), so nobody has to read
code = repN(code, "if(!best){return false;}", "return false;");
// less reading on the race screen (Cole, 2026-12-18: "let's experiment with cleaning up the text"). The canvas drops words that repeat
// what a line or a panel already shows: "reach N" (the dashed line is the reach), "sight N, shadowed by X" (the bracket and its grey
// gaps), and the meter names and numbers over the track (the meters panel below has them)
code = repN(code, "  if(!CM){ ctx.fillText('reach '+Math.round(reach),VW-6,GY-reach-4); } ctx.textAlign='left';", "  ctx.textAlign='left';");
code = repN(code, "  if(CM){ var rt='reach '+Math.round(reach),rw=ctx.measureText(rt).width;", "  if(false){ var rt='reach '+Math.round(reach),rw=ctx.measureText(rt).width;");
code = repN(code, "    ctx.fillStyle=COL.a; ctx.font=FW; ctx.fillText('sight '+Math.round(sr)+(sh.length?', shadowed by '+sh.map(function(q){return q.by.name;}).join(', '):''),tgt.x-cam,GY+(CM?25*U:52));\n", "");
code = repN(code, "    ctx.fillStyle=COL.muted; ctx.fillText(nm,x,y-4); ctx.textAlign='right'; ctx.fillStyle=COL.ink; ctx.fillText(v,x+cw,y-4); ctx.textAlign='left';", "");
// hints: the tutorial taught Run/Build, height and the triangle, so only the two it never shows stay, in fewer words
code = repN(code, "  function want(id){ if(", "  function want(id){ if(/^(invest|tall|grew|splitH|splitM)$/.test(id)){ return; } if(");
code = repN(code, "return '<b>Box ahead.</b> '+(K.chill?'A fall can end the race for everyone.':'Jump at the edge. Don\\'t fall in.'); },", "return '<b>Box ahead.</b> A fall can end it for everyone.'; },");
code = repN(code, "return '<b>Strike '+G.labs[0].strikes+' of '+sm+'.</b> At '+sm+', your lab is out.'; }", "return '<b>Strike '+G.labs[0].strikes+' of '+sm+'</b>'; }");
code = repN(code, "} else { after='A replay. Nothing changes.'; }", "} else { after=''; }");
code = repN(code, "    var x=x0+i*(cw+gap),v=K.soft?", "    if(PFP){ continue; } var x=x0+i*(cw+gap),v=K.soft?");  // the bars too: the meters panel shows them
code = repN(code, "Math.round(l.pts[i])+' (knee '+Math.round(l.cap)+')'", "Math.round(l.pts[i])+' / '+Math.round(l.cap)");  // the meters' numbers, without the word "knee"
// two thumbs at once: each control follows only the finger that started on it (the triangle's shoulder pad listened to the whole panel)
code = repN(code, "    pad={x:e.clientX,y:e.clientY,t:e.timeStamp,moved:false}; svg.classList.add('pad');", "    pad={x:e.clientX,y:e.clientY,t:e.timeStamp,moved:false,id:e.pointerId}; svg.classList.add('pad');");
code = repN(code, "    if(!triDrag){return;}\n    e.preventDefault();\n    if(!pad){ triEvent(e); return; }", "    if(!triDrag){return;}\n    if(pad&&pad.id!==e.pointerId){return;}\n    e.preventDefault();\n    if(!pad){ triEvent(e); return; }");
code = repN(code, "  svg.addEventListener('pointerup',function(e){ if(pad&&!pad.moved&&", "  svg.addEventListener('pointerup',function(e){ if(pad&&pad.id!==e.pointerId){return;} if(pad&&!pad.moved&&");
code = repN(code, "['pointerup','pointercancel','lostpointercapture'].forEach(function(ev){ svg.addEventListener(ev,function(){ triDrag=false;", "['pointerup','pointercancel','lostpointercapture'].forEach(function(ev){ svg.addEventListener(ev,function(e){ if(pad&&pad.id!==e.pointerId){return;} triDrag=false;");
code = repN(code, "    pad={x:e.clientX,y:e.clientY}; svg.classList.add('pad');", "    pad={x:e.clientX,y:e.clientY,id:e.pointerId}; svg.classList.add('pad');");
code = repN(code, "  box.addEventListener('pointermove',function(e){\n    if(!pad){return;}", "  box.addEventListener('pointermove',function(e){\n    if(!pad||pad.id!==e.pointerId){return;}");
code = repN(code, "box.addEventListener(ev,function(){ if(pad){ triDrag=false;", "box.addEventListener(ev,function(e){ if(pad&&pad.id===e.pointerId){ triDrag=false;");
code = repN(code, "    drag={x:e.clientX,v:ui.pace,moved:false};", "    drag={x:e.clientX,v:ui.pace,moved:false,id:e.pointerId};");
code = repN(code, "    if(!drag){return;}\n    e.preventDefault();\n    var dx=e.clientX-drag.x;", "    if(!drag||drag.id!==e.pointerId){return;}\n    e.preventDefault();\n    var dx=e.clientX-drag.x;");
code = repN(code, "  box.addEventListener('pointerup',function(e){\n    if(drag&&!drag.moved){", "  box.addEventListener('pointerup',function(e){\n    if(drag&&drag.id!==e.pointerId){return;}\n    if(drag&&!drag.moved){");
code = repN(code, "  box.addEventListener('pointercancel',function(){ drag=null; });", "  box.addEventListener('pointercancel',function(e){ if(drag&&drag.id===e.pointerId){ drag=null; } });");
code = repN(code, "var fl=ui.fwd&&!ui.rev,run=fl?100:ui.pace,bld=100-run,", "var fl=ui.fwd&&!ui.rev,run=fl?100:Math.round(ui.pace),bld=100-run,");  // whole percents always (eased values showed 99.99999%)
// navigation (Cole, 2026-12-18): every campaign result offers Next map whenever it is open (replays too), Race again, Maps, and Free play once the campaign is done
code = repN(code, "    if(won&&R.counts&&nextS){ btn='<button class=\"primary\" type=\"button\" data-gm=\"map:'+a+':'+nextS+'\">Next map</button><button type=\"button\" data-gm=\"camp\">Maps</button>'; }\n    else if(won&&R.counts&&a===3){ btn='<button class=\"primary\" type=\"button\" data-gm=\"end\">Go on</button>'; }\n    else if(won&&R.counts){ btn='<button class=\"primary\" type=\"button\" data-gm=\"map:'+(a+1)+':1\">Next act</button><button type=\"button\" data-gm=\"camp\">Maps</button>'; }\n    else { btn='<button class=\"primary\" type=\"button\" data-gm=\"again\">Race again</button><button type=\"button\" data-gm=\"camp\">Maps</button>'; }",
  "    btn=pfCampBtns(a,m.slot,won&&R.counts&&a===3&&m.slot===3);");
code = repN(code, "'<div class=\"gm-btns\"><button class=\"primary\" type=\"button\" data-gm=\"camp\">Replay any map</button><button type=\"button\" data-gm=\"daily\">Daily</button><button type=\"button\" data-gm=\"home\">Start card</button></div>'+GM_FOOT);",
  "'<div class=\"gm-btns\"><button class=\"primary\" type=\"button\" data-pf=\"free\">Free play</button><button type=\"button\" data-gm=\"camp\">Maps</button><button type=\"button\" data-gm=\"daily\">Daily</button></div>'+GM_FOOT);");
// a stopped lab's wall is its reach plus one, not its height (Cole, 2026-12-18): a rival as tall as you can no longer hop it and fall in; only a taller one clears it, barely
code = repN(code, "  var hh=Math.floor(heightOf(l)+1e-6),i,m,first=l.stopG!==l.gi;\n  if(hh<8){return;}", "  var hh=Math.floor(heightOf(l)+1e-6),i,m,first=l.stopG!==l.gi;\n  if(hh<8){return;}\n  hh+=C.JUMP+1;");
// the gate's boxed label: its text is pinned inside its box (Cole's screenshot, 2026-12-18: the label solver moved the words a slot down and left the box empty)
code = repN(code, "ctx.fillStyle=COL.ink; ctx.fillText(gl,glx+7*U,gly+14*U);", "ctx.fillStyle=COL.ink; lblLab=3; ctx.fillText(gl,glx+7*U,gly+14*U); lblLab=0;");
code = repN(code, "if(a.s.length>1&&a.lab!==2){", "if(a.s.length>1&&a.lab<2){");
// strike pips ride with their name: when the label solver moves a name to dodge another, its pips go with it (they were left behind)
code = repN(code, "  lblLab=isHuman?2:1; ctx.fillText(lt,lx,ly); lblLab=0;\n", "  lblLab=isHuman?2:1; ctx.fillText(lt,lx,ly); lblLab=0; if(lblQ&&strikesOf(l)){ lblQ[lblQ.length-1].pips={n:strikesOf(l),s:l.strikes}; }\n");
code = repN(code, "  if(strikesOf(l)){\n    var pw=5/Z,px0=lx+ctx.measureText(lt).width+4/Z;", "  if(strikesOf(l)&&!lblQ){\n    var pw=5/Z,px0=lx+ctx.measureText(lt).width+4/Z;");
code = repN(code, "    a=q[i]; ctx.font=a.font; w=ctx.measureText(a.s).width;\n", "    a=q[i]; ctx.font=a.font; w=ctx.measureText(a.s).width; var tw=w; if(a.pips){ w+=4/Z+a.pips.n*7/Z; }\n");
code = repN(code, "    ctx.globalAlpha=a.al; ctx.strokeText(a.s,x,y); ctx.fillStyle=a.fill; ctx.fillText(a.s,x,y);\n", "    ctx.globalAlpha=a.al; ctx.strokeText(a.s,x,y); ctx.fillStyle=a.fill; ctx.fillText(a.s,x,y);\n    if(a.pips){ for(var si=0;si<a.pips.n;si++){ var pxs=x+tw+4/Z+si*7/Z,pys=y-6/Z;\n      if(si<a.pips.s){ ctx.fillStyle=COL.danger; ctx.fillRect(pxs,pys,5/Z,5/Z); } else { ctx.save(); ctx.strokeStyle=COL.muted; ctx.lineWidth=1/Z; ctx.strokeRect(pxs+0.5/Z,pys+0.5/Z,4/Z,4/Z); ctx.restore(); } } }\n");
// the debrief and the win feed Astrocade's board and the shell's own screens
code = repN(code, "  tellStory();  /* Professor Postmortem walks the track just raced (recap.js) */\n", "  tellStory();  /* Professor Postmortem walks the track just raced (recap.js) */\n  PFP.after(R,won);\n");
code = repN(code, "function gmStart(){", "function gmStart(){ if(PFP.start){ return PFP.start(); }\n}\nfunction gmStartOld(){");
code = repN(code, "gmBoot();\n", "PFP.expose({gmShow:gmShow,gmCamp:gmCamp,gmDailyCard:gmDailyCard,gmHelp:gmHelp,gmAwards:gmAwards,gmToday:gmToday,gmDailyOf:gmDailyOf,gmEsc:gmEsc,achLabel:achLabel,GS:function(){ return GS; },gmSave:gmSave,K:K,snd:snd});\ngmBoot();\n");
code = repN(code, 'sfx:function(n,o){ if(window.PFAudio)', 'sfx:function(n,o){ PFP.buzz(n,o); if(window.PFAudio)');  /* the player's own physical moments buzz (lib.haptics) */
for (const bad of ['fetch(LB_ORIGIN', 'document.cookie', 'sessionStorage']) if (bad !== 'fetch(LB_ORIGIN' && code.includes(bad)) throw new Error('left: ' + bad);

const legacy = '// GENERATED by astrocade/build.mjs from check/game/game.html: the shipped game\'s scripts, run once by boot().\n' +
  'import {PFP, store as localStorage} from \'./platform.js\';\n' +
  'export function boot(){\n' + code + '\n}\n';

// ---- markup: links would navigate the frame away; the shell's capture stops them, and the footer is dropped (it lives on the About screen)
markup = markup.replace(/<p class="foot">[\s\S]*?<\/p>/, '');
markup = repN(markup, '<div class="rb-h"></div><div class="rb-cue"></div>', '<div class="rb-h"></div><div class="rb-cue"></div><div class="rb-goal"></div>');
markup = repN(markup, '    <div class="ov" id="sing" hidden>', readFileSync(join(HERE, 'tutorial.html'), 'utf8') + '    <div class="ov" id="sing" hidden>');

mkdirSync(join(OUT, 'src'), {recursive: true});
const w = (f, s) => writeFileSync(join(OUT, f), s);
w('src/legacy.js', legacy);
w('src/style.js', '// GENERATED by astrocade/build.mjs: the shipped game\'s CSS with its phone queries fixed on, then the Astrocade layout.\nexport default ' + JSON.stringify(css + '\n' + read('astro.css')) + ';\n');
w('src/markup.js', '// GENERATED by astrocade/build.mjs: the shipped game\'s page markup.\nexport default ' + JSON.stringify(markup) + ';\n');
for (const f of ['platform.js', 'shell.js']) w('src/' + f, read('src-' + f));
w('game.js', read('game.js'));
w('index.html', read('index.html'));
w('README.md', read('README.md'));
w('game_config.json', JSON.stringify({persistent_storage_config: {leaderboard: {sort_ascending: false}}}, null, 2) + '\n');
w('asset_map.json', '{}');
const id = createHash('sha256').update(legacy).digest('hex').slice(0, 12);
console.log('wrote game/ from game.html; legacy.js ' + Math.round(legacy.length / 1024) + ' KB, id ' + id);
