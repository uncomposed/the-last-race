// A stand-in for Astrocade's lib, for local checks only: an in-memory save slot and board, and logs.
(function(){
  var state=null,board=[{username:'ada',score:7},{username:'lin',score:3}];
  window.__pf={get state(){return state;}};
  // ?save=end starts with the campaign finished and the tutorial done; ?save=m1 with only the tutorial done (local checks)
  var sv=(/[?&]save=(\w+)/.exec(location.search)||[])[1];
  if(sv){ state={v:1,kv:{'pf-tut-done':'2026-12-18','pf-game-v1':JSON.stringify(sv==='end'?{v:1,help:true,prog:[3,3,3],won:{},end:true,days:{}}:{v:1,help:true,prog:[0,0,0],won:{},end:false,days:{}})}}; }
  window.lib={
    log:function(m){console.log('[lib]',m);},
    getAsset:function(){return undefined;},
    showGameParameters:function(){},
    shouldUseTouchControls:function(){ return /touch=1/.test(location.search)||!!(matchMedia('(hover:none) and (pointer:coarse)').matches); },
    getUserGameState:async function(){ return {userId:'u',gameId:'g',state:state}; },
    saveUserGameState:async function(s){ state=JSON.parse(JSON.stringify(s)); console.log('[lib] saved',JSON.stringify(s).length,'bytes'); return {success:true,state:state}; },
    deleteUserGameState:async function(){ state=null; return {success:true}; },
    addPlayerScoreToLeaderboard:async function(sc,n){ var me=board.find(function(e){return e.username==='you';}); if(me){me.score=sc;}else{board.push({username:'you',score:sc});} board.sort(function(a,b){return b.score-a.score;}); console.log('[lib] posted',sc); return {success:true,entries:board.slice(0,n||10),userRank:board.findIndex(function(e){return e.username==='you';})+1}; },
    getTopNEntriesFromLeaderboard:async function(n){ return {success:true,entries:board.slice(0,n||10),userRank:null}; },
    haptics:{supported:false,play:function(p){console.log('[lib] haptic',JSON.stringify(p));},start:function(){},stop:function(){}},
    share:async function(o){ window.__shared=o; window.__shareImg=o&&o.image&&o.image.toDataURL?o.image.toDataURL('image/png'):null; console.log('[lib] share',o&&o.title,'/',o&&o.text); }
  };
  window.gameConfig={}; window.mode=/mode=edit/.test(location.search)?'edit':'play';
})();
