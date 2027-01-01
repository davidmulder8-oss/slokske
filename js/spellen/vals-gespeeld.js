'use strict';
/* ---------- Vals Gespeeld: gooi eerlijk of speel vals ----------
   Iedereen gooit in het geheim twee dobbelstenen. Daarna kies je: eerlijk houden, of vals spelen en zelf kiezen wat je gooide.
   Alle worpen komen op tafel. Iedereen mag één speler beschuldigen. Betrapt: de valsspeler drinkt en telt niet mee.
   Onterecht beschuldigd: de beschuldiger drinkt. Hoogste worp wint de ronde, laagste drinkt.
   Eerlijk dubbel zes: iedereen drinkt. Eerlijk dubbel één: slangenogen, jij drinkt. */
const VALS_N = 8;
const valsDie = () => 1 + Math.floor(Math.random() * 6);
function valsStart(){
  S.vals = {pts:{}, vals:{}, bet:{}};
  S.total = VALS_N;
  nextRound();
}
function makeVals(ids, t0){
  const roll = {};
  ids.forEach(id => roll[id] = [valsDie(), valsDie()]);
  return {type:'vals', ids, ans:{}, t0, stage:'gooi', roll, keus:{}, acc:{}, dl:t0 + 40000, log:'Ronde ' + S.n + ': iedereen gooit'};
}
const valsWorp = (r, id) => (r.keus[id] && r.keus[id].v==='vals') ? r.keus[id].d : r.roll[id];
const valsOn = r => r.ids.filter(id => (P(id) || {}).on);
function valsNaarTafel(r, now){
  r.stage = 'besch'; r.t0 = now; r.dl = now + 35000; r.ans = {};
  // wie niks koos, gooide eerlijk
  r.ids.forEach(id => { if(!r.keus[id]) r.keus[id] = {v:'eerlijk'}; });
  push();
}
function valsTick(r, now){
  if(r.stage==='gooi'){
    if(now >= r.dl || valsOn(r).every(id => r.keus[id])){ valsNaarTafel(r, now); return 1; }
    return 2;
  }
  if(now >= r.dl || valsOn(r).every(id => r.acc[id]!==undefined)){ endRound(); return 1; }
  return 2;
}
function valsStop(r){ if(r.stage==='gooi'){ valsNaarTafel(r, Date.now()); return true; } return false; }
function valsAnswer(id, m, r){
  if(!r.ids.includes(id)) return;
  if(r.stage==='gooi' && !r.keus[id]){
    if(m.v==='eerlijk'){ r.keus[id] = {v:'eerlijk'}; r.ans[id] = 1; push(); return; }
    if(m.v==='vals'){ const a = m.a | 0, b = m.b | 0; if(a < 1 || a > 6 || b < 1 || b > 6) return; const e = r.roll[id]; if((a===e[0] && b===e[1]) || (a===e[1] && b===e[0])){ r.keus[id] = {v:'eerlijk'}; r.ans[id] = 1; push(); return; } r.keus[id] = {v:'vals', d:[a, b]}; r.ans[id] = 1; push(); return; }
  }
  if(r.stage==='besch' && r.acc[id]===undefined && m.v==='acc'){
    if(m.who && (m.who===id || !r.ids.includes(m.who))) return;
    r.acc[id] = m.who || null; r.ans[id] = 1; push();
  }
}
function valsResult(r, res, D, G){
  const T = S.vals, som = id => valsWorp(r, id)[0] + valsWorp(r, id)[1];
  const vals = id => r.keus[id] && r.keus[id].v==='vals';
  res.mini = true;
  // beschuldigingen per speler
  const door = {};
  Object.entries(r.acc).forEach(([by, who]) => { if(who) (door[who] = door[who] || []).push(by); });
  res.acc = Object.entries(door).map(([id, by]) => ({id, by, vals:vals(id)}));
  const uit = new Set();
  res.acc.forEach(x => {
    if(x.vals){
      uit.add(x.id); T.bet[x.id] = (T.bet[x.id] || 0) + 1;
      x.n = Math.min(6, 3 + x.by.length); D(x.id, x.n, 'Betrapt op vals spelen');
      x.by.forEach(b => G(b, 2, 'Valsspeler betrapt'));
    } else {
      x.by.forEach(b => D(b, 3, 'Onterecht beschuldigd'));
      G(x.id, 2, 'Onterecht beschuldigd');
    }
  });
  r.ids.forEach(id => { if(vals(id)) T.vals[id] = (T.vals[id] || 0) + 1; });
  // de worpen, hoogste eerst. Betrapte valsspelers tellen niet mee
  res.rows = r.ids.map(id => ({id, d:valsWorp(r, id), echt:r.roll[id], s:som(id), vals:vals(id), uit:uit.has(id)})).sort((a, b) => (a.uit - b.uit) || (b.s - a.s));
  const mee = res.rows.filter(x => !x.uit);
  if(mee.length){
    const hi = mee[0].s, lo = mee[mee.length - 1].s;
    res.win = mee.filter(x => x.s===hi).map(x => x.id);
    res.win.forEach(id => { T.pts[id] = (T.pts[id] || 0) + 1; G(id, 3, 'Hoogste worp'); });
    res.lo = hi===lo ? [] : mee.filter(x => x.s===lo).map(x => x.id);
    res.lo.forEach(id => D(id, 2, 'Laagste worp'));
  } else { res.win = []; res.lo = []; }
  // eerlijk gegooid en bijzonder
  res.zes = r.ids.filter(id => !vals(id) && r.roll[id][0]===6 && r.roll[id][1]===6);
  res.zes.forEach(z => r.ids.filter(id => id!==z).forEach(id => D(id, 1, 'Eerlijk dubbel zes van ' + nm(z))));
  res.slang = r.ids.filter(id => !vals(id) && r.roll[id][0]===1 && r.roll[id][1]===1);
  res.slang.forEach(id => D(id, 3, 'Slangenogen'));
  res.ontkomen = r.ids.filter(id => vals(id) && !uit.has(id));
  res.board = r.ids.map(id => ({id, p:T.pts[id] || 0, b:T.bet[id] || 0})).sort((a, b) => b.p - a.p || a.b - b.b);
  if(S.n >= S.total && res.board.length > 1){
    const top = res.board[0].p; res.meester = res.board.filter(x => x.p===top).map(x => x.id);
    res.meester.forEach(id => G(id, 5, 'Meester van het spel'));
    const mb = Math.max(...res.board.map(x => x.b));
    res.sukkel = mb > 0 ? res.board.filter(x => x.b===mb).map(x => x.id) : [];
    res.sukkel.forEach(id => D(id, 4, 'Vaakst betrapt'));
  }
}
Object.assign(NEWG, {
  vals:{l:'Vals Gespeeld', e:ic('dice'), min:3, start:valsStart, make:makeVals, tick:valsTick, ans:valsAnswer, res:valsResult, stop:valsStop, view:r => viewVals(r), rv:res => valsResView(res),
    prim:r => r.stage==='gooi' ? ['stopTime', 'Iedereen heeft gegooid'] : ['stopTime', 'Beschuldigen sluiten'],
    hint:'Iedereen gooit in het geheim twee dobbelstenen. Hou je worp, of speel vals en kies zelf wat je gooide. Daarna beschuldig je wie volgens jou vals speelde. Betrapt kost slokken, maar onterecht beschuldigen ook. Minimaal 3 spelers.'}
});

