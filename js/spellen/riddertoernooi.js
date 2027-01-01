'use strict';
/* ---------- Riddertoernooi: duels in een toernooischema ----------
   Elk duel: twee ridders omschrijven om de beurt 5 woorden in 40 seconden (zonder het woord zelf te zeggen).
   De rest van de tafel raadt, de tegenstander niet. Meeste woorden gaat door, bij gelijkspel wie ze het snelst had.
   De verliezer drinkt 1 plus het verschil (2 tot 5) en ligt eruit. Oneven aantal: één speler is vrijgeloot. */
const RT_SEC = 40, RT_N = 5;
function rtStart(){
  const ids = active().map(p => p.id);
  S.rt = {pool:[], win:shuffle(ids.slice()), rnd:0, byes:{}, out:[]};
  S.total = Math.max(1, ids.length - 1);
  nextRound();
}
function rtWords(){
  const W = window.SLOKKIE_SNAP || [{w:'bier'}, {w:'wijn'}, {w:'pizza'}, {w:'fiets'}, {w:'kasteel'}];
  const out = [];
  for(let i = 0; i < 40 && out.length < RT_N; i++){ const d = draw('rt', W), w = d.w || d; if(w && !out.includes(w)) out.push(w); }
  return out;
}
function makeRt(ids, t0){
  const T = S.rt; if(!T) return null;
  let bye = null;
  T.pool = T.pool.filter(id => ids.includes(id)); T.win = T.win.filter(id => ids.includes(id));
  if(T.pool.length < 2){
    let list = shuffle(T.win.concat(T.pool)); T.win = []; T.rnd++;
    if(list.length % 2 && list.length > 1){ const i = Math.max(0, list.findIndex(id => !T.byes[id])); bye = list.splice(i, 1)[0]; T.byes[bye] = 1; T.win.push(bye); }
    T.pool = list;
  }
  if(T.pool.length < 2){ S.rt.champ = T.win[0] || T.pool[0] || null; return null; }
  const a = T.pool.shift(), b = T.pool.shift(), left = T.pool.length + T.win.length + 2;
  const label = !T.pool.length && !T.win.length ? 'Finale' : left <= 4 ? 'Halve finale' : left <= 8 ? 'Kwartfinale' : 'Ronde ' + T.rnd;
  return {type:'rt', ids, ans:{}, t0, a, b, turn:'a', stage:'ready', label, bye, words:{a:rtWords(), b:rtWords()}, got:{a:Array(RT_N).fill(0), b:Array(RT_N).fill(0)}, tm:{a:0, b:0}, start:0, until:0};
}
const rtScore = (r, k) => r.got[k].filter(Boolean).length;
function rtTurnEnd(r){
  if(r.turn==='a'){ r.turn = 'b'; r.stage = 'ready'; r.start = 0; r.until = 0; r.ts = Date.now(); push(); return; }
  endRound();
}
function rtTick(r, now){
  if(r.stage==='go' && r.until && now >= r.until){ rtTurnEnd(r); return 1; }
  return 2;
}
function rtAnswer(id, m, r){
  const who = r[r.turn];
  if(m.v==='go' && r.stage==='ready' && (id===who || id===myId)){ r.stage = 'go'; r.start = Date.now(); r.until = r.start + RT_SEC * 1000; push(); return; }
  if(m.v==='got' && r.stage==='go' && (id===who || (id===myId && proxy()))){
    const i = m.i | 0; if(i < 0 || i >= RT_N) return;
    const g = r.got[r.turn]; g[i] = g[i] ? 0 : 1;
    if(g[i]) r.tm[r.turn] = Date.now() - r.start;
    if(rtScore(r, r.turn) >= RT_N){ rtTurnEnd(r); return; }
    push();
  }
}
function rtResult(r, res, D, G){
  const sa = rtScore(r, 'a'), sb = rtScore(r, 'b');
  let win, tie = sa===sb;
  if(sa!==sb) win = sa > sb ? r.a : r.b;
  else if(!sa) win = Math.random() < .5 ? r.a : r.b;
  else win = r.tm.a <= r.tm.b ? r.a : r.b;
  const lose = win===r.a ? r.b : r.a, n = Math.max(2, Math.min(5, 1 + Math.abs(sa - sb)));
  const T = S.rt; T.win.push(win); T.out.push(lose);
  D(lose, n, 'Duel verloren in de ' + r.label.toLowerCase());
  Object.assign(res, {mini:true, a:r.a, b:r.b, wa:r.words.a, wb:r.words.b, ga:r.got.a.slice(), gb:r.got.b.slice(), sa, sb, ta:r.tm.a, tb:r.tm.b, win, lose, n, tie, label:r.label, bye:r.bye});
  if(!T.pool.length && T.win.length===1){
    res.champ = win; T.champ = win; S.total = S.n;
    G(win, 3, 'Kampioen van het Riddertoernooi');
    res.note = nm(win) + ' wint het Riddertoernooi en mag 3 slokken uitdelen. ' + nm(lose) + ' drinkt ' + n + '.';
  } else res.note = nm(win) + ' gaat door. ' + nm(lose) + ' ligt eruit en drinkt ' + n + '.';
  res.left = T.pool.concat(T.win);
  res.revealAt = Date.now() + 2500;
}


/* ---------- Riddertoernooi: schermen ---------- */
function rtVs(r, live){

  const side = k => `<div class="rtside ${r.turn===k ? 'on' : ''}">${av(r[k], 'lg')}<span>${vn(r[k])}</span>${k==='a' && r.turn==='b' ? `<b>${rtScore(r, 'a')}/${RT_N}</b>` : k===r.turn && r.stage==='go' ? `<b>${rtScore(r, k)}/${RT_N}</b>` : ''}</div>`;
  return `<div class="rtvs">${side('a')}<i>tegen</i>${side('b')}</div>`;
}
function viewRt(r){
  const who = r[r.turn], opp = r.turn==='a' ? r.b : r.a;
  let h = `<div class="rhead"><span class="pill">${ic('trophy')} ${esc(r.label)}</span><span class="pill">Duel ${S.n}/${S.total}</span></div>` + rtVs(r);
  if(r.bye && r.turn==='a' && r.stage==='ready') h += `<p class="hint center">${esc(nm(r.bye))} is deze ronde vrijgeloot en gaat zo door.</p>`;
  if(r.stage==='ready'){
    if(r.turn==='a') h += `<img class="rtban" src="img/rt-joust.webp" alt="" width="600" height="460">`;
    if(who===myId) return h + `<div class="bstage"><p>Jij bent aan de beurt</p><div class="bbig">Omschrijf 5 woorden</div><p>Zeg het woord zelf niet, ook geen stukje ervan. De tafel raadt, ${esc(nm(opp))} niet. Tik een woord aan als het geraden is.</p></div>
      <button class="btn cream" data-a="rtGo">Start, 40 seconden</button>`;
    return h + waitBox(esc(nm(who)) + ' omschrijft zo', myId===opp ? 'Jij bent de tegenstander: niet meeraden' : 'Raad de woorden zo snel mogelijk');
  }
  // bezig
  const timer = `<div class="btimer disp rttime" data-dl="${r.until}"></div>`;
  if(who===myId) return h + timer + `<div class="rtwords">${r.words[r.turn].map((w, i) => `<button class="rtw ${r.got[r.turn][i] ? 'ok' : ''}" data-a="rtGot" data-i="${i}"><span>${esc(w)}</span>${r.got[r.turn][i] ? ic('check') : ''}</button>`).join('')}</div><p class="hint center">Tik een woord aan als het geraden is. Per ongeluk? Tik nog een keer.</p>`;
  return h + timer + `<div class="bstage"><p>${myId===opp ? 'Jouw tegenstander is bezig. Niet meeraden' : 'Raad de woorden van ' + esc(nm(who))}</p><div class="bbig">${rtScore(r, r.turn)} van de ${RT_N} geraden</div></div>`;
}
function rtResView(res){
  if(res.revealAt && hnow() < res.revealAt) return `<div class="bstage"><p>De woorden zijn geteld</p><div class="bbig">Wie gaat er door?</div><div class="btimer disp" data-dl="${res.revealAt}"></div></div>`;
  const col = (id, ws, g, sc, t) => `<div class="rtcol ${id===res.win ? 'win' : ''}">${av(id, 'lg')}<b>${esc(nm(id))}</b><span class="rtsc disp">${sc}/${RT_N}</span>${sc && res.tie ? `<small>laatste woord na ${secs(t)}</small>` : ''}<ul>${ws.map((w, i) => `<li class="${g[i] ? 'ok' : ''}">${g[i] ? ic('check') : ''}${esc(w)}</li>`).join('')}</ul></div>`;
  let h = res.champ ? `<div class="rtchamp"><img src="img/rt-wapen.webp" alt="" width="440" height="443"><small>Kampioen van het toernooi</small><b>${esc(nm(res.champ))}</b></div>` : `<div class="verdict t">${esc(nm(res.win))} gaat door</div>`;
  h += `<div class="rtres">${col(res.a, res.wa, res.ga, res.sa, res.ta)}${col(res.b, res.wb, res.gb, res.sb, res.tb)}</div>`;
  if(res.tie) h += `<p class="hint center">${res.sa ? 'Gelijkspel: wie zijn woorden het snelst had, wint' : 'Allebei niks geraden: de koning gooide een munt'}</p>`;
  if(!res.champ && res.left && res.left.length) h += `<h3>Nog in het toernooi</h3><div class="rtleft">${res.left.map(id => `<span>${av(id)}${vn(id)}</span>`).join('')}</div>`;
  return h;
}

