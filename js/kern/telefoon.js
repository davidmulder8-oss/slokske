'use strict';
/* ================= Telefoon-extra's ================= */
let wl = null, lastDrunk = null;
async function wake(){
  try{
    if(role && 'wakeLock' in navigator && !wl && document.visibilityState==='visible'){
      wl = await navigator.wakeLock.request('screen');
      wl.addEventListener('release', () => { wl = null; });
    }
  }catch(e){}
}
let wegSinds = 0;
document.addEventListener('visibilitychange', () => {
  if(document.visibilityState!=='visible'){ wegSinds = Date.now(); return; }
  wake();
  // host terug na meer dan 3 seconden weg: de verbinding is dan vaak stil weggevallen, dus opnieuw opbouwen.
  // Spelers krijgen even de tijd om zich weer te melden, anders lijkt iedereen weg en stopt de ronde
  if(role==='host' && S && wegSinds && Date.now() - wegSinds > 3000){ const nu = Date.now(); S.players.forEach(p => { if(p.on) H.seen[p.id] = nu; }); hostRelay(); }
  wegSinds = 0;
  if(role==='player' && Date.now() - C.lastMsg > 5000){ C.lastRe = 0; C.lastMsg = 0; }
});
/* na elke nieuwe stand: trillen bij slokken en profielstatistieken bijwerken na een potje */
function onState(){
  checkVib(); fxState(); bevelCheck(); kbZet(); hsSync();
  const p = P(myId);
  if(S && S.phase==='end' && S.gid && p && PROF && !(PROF.counted||[]).includes(S.gid)){
    updateProfile(q => {
      q.stats = q.stats || {games:0, drunk:0, given:0};
      q.stats.games++; q.stats.drunk += p.drunk; q.stats.given += p.given;
      q.counted = (q.counted || []).concat(S.gid).slice(-30);
    });
    statAdd(p.drunk);
  }
  frSync();
}
const FX = {};
function fxState(){
  if(!S) return;
  const p = P(myId), k = S.phase+'|'+rkey();
  // reclame hangt alleen af van je eigen account: meespelers zonder Premium of VIP zien hem bij binnenkomst in de lobby, ook in een Premium-potje
  if(role!=='host' && S.phase==='lobby' && FX.lob!==S.code && PROF && !isPrem()){ FX.lob = S.code; if(Date.now() - (ui.adAt || 0) > 120000) setTimeout(() => { if(S && S.phase==='lobby' && !ui.ad) adShow(1, 'lobby'); }, 1500); }
  if(k!==FX.k){
    if(FX.k){
      if(S.phase==='play'){
        sfx('round');
        const rid = (S.r ? S.r.t0 : 0)+'|'+S.n+'|'+(S.bus ? S.bus.stage : '');
        if(rid!==FX.rid){ const rt = roundTitle(); if(S.mode==='bus' && S.bus && S.bus.stage==='ride') bzFilm(0); else if(rt && Date.now() > (TN.tot || 0)) fxRound(rt[0], rt[1], 'bzr'); }
      }
      if(S.phase==='result' && S.res && S.res.geen){ if((S.res.board.find(x => x.id===myId) || {}).w > 0){ sfx('safe'); fxSafe('Goed'); } }
      else if(S.phase==='result' && S.res && S.res.type!=='pyr' && S.res.type!=='bq' && !S.res.drinks.some(d => d.id===myId && d.n>0)){ const w = S.res.revealAt ? Math.max(0, S.res.revealAt - hnow()) + 400 : 0; setTimeout(() => { sfx('safe'); fxSafe('Veilig'); tnRes(1); }, w); }
      if(S.phase==='sum' && !((S.cur||{})[myId])){ sfx('safe'); fxSafe('Niks drinken'); confetti(16); }
      if(S.phase==='end'){ sfx('win'); fxWin(); if(!isPrem()) setTimeout(() => { if(S && S.phase==='end' && !ui.ad) adShow(1); }, 3500); }
    }
    FX.k = k;
  }
  if(S.phase==='play') FX.rid = (S.r ? S.r.t0 : 0)+'|'+S.n+'|'+(S.bus ? S.bus.stage : '');
  const vks = S.phase==='play' && S.r && S.r.type==='vk' && S.r.st==='shown' ? S.r.t0 : 0;
  if(vks && vks!==FX.vks && S.r.ok && S.r.who===myId){ sfx('safe'); setTimeout(() => fxSafe('Goed geraden'), 450); } FX.vks = vks;
  const rw = S.phase==='play' && S.bus && S.bus.ride && S.bus.ride.st==='win' ? 'w'+S.bus.ride.tries : '';
  if(rw && rw!==FX.rw) setTimeout(() => { sfx('win'); bzFilm(1); }, S.bus.ride.at ? 1300 : 0); FX.rw = rw;
  const fl = S.bus ? S.bus.flip : 0; if(FX.fl!=null && fl>FX.fl && !(S.bus && S.bus.flipAt)) sfx('flip'); FX.fl = fl;
  if(S.phase==='lobby' && FX.n!=null && S.players.length>FX.n){ sfx('join'); setTimeout(fxJoin, 60); } FX.n = S.players.length;
  if(p){ if(FX.g!=null && p.given>FX.g){ sfx('give'); fxGive(ui.tapX, ui.tapY); } FX.g = p.given; }
}
function checkVib(){
  const p = P(myId); if(!p) return;
  if(lastDrunk!=null && p.drunk>lastDrunk){
    const ra = (S.res && S.res.revealAt) || (S.r && S.r.revealAt) || 0;
    const d = p.drunk - lastDrunk, wait = ra ? Math.max(0, ra - hnow()) : 0;
    const go = () => { try{ navigator.vibrate && navigator.vibrate([220,90,220]); }catch(e){} sfx('drink'); hit(d); tnRes(0); };
    if(wait) setTimeout(go, wait + (S.mode==='bus' ? 1000 : 300)); else go();
  }
  lastDrunk = p.drunk;
}

