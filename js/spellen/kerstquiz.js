'use strict';
/* ---------- Kerstquiz: een pubquiz over drank en kerst in 4 rondes van 5 vragen (de vragen staan in kerstquiz.js) ----------
   Fout of geen antwoord: 1 slok. Snelste goede antwoord: een punt extra en 2 slokken uitdelen.
   De laatste vraag van elke ronde telt dubbel. Na elke ronde: rondje van de zaak, wie onderaan staat drinkt 2 en de koploper deelt 3 uit. Na de laatste vraag deelt de kampioen 5 uit en drinkt de laatste 3. */
const XQ_R = 4, XQ_N = 5, XQ_SEC = 20;
const XQ_HINT0 = 'Niemand hoeft te drinken, het gaat alleen om punten. Goed is 1 punt, de snelste krijgt er een punt bij. De laatste vraag van elke ronde telt dubbel. Wie na 4 rondes de meeste punten heeft, wint.';
// zonder slokken: alleen punten, en ook geen Koninklijk Bevel
const xqGeen = () => !!(S && S.mode==='xq' && S.set && S.set.xq==='punten');
const xqData = () => (window.SLOKKIE_KERST || []).filter(x => x && x.t && x.q && x.q.length >= XQ_N);
function xqStart(){
  const rondes = shuffle(xqData().slice()).slice(0, XQ_R).map(x => ({t:x.t, q:shuffle(x.q.slice()).slice(0, XQ_N)}));
  S.xq = {rondes, pts:{}};
  S.total = rondes.length * XQ_N;
  nextRound();
}
function makeXq(ids, t0){
  const i = S.n - 1, ri = Math.floor(i / XQ_N), ni = i % XQ_N, R = S.xq.rondes[ri], q = R.q[ni], order = shuffle([0,1,2,3]);
  return {type:'xq', ids, ans:{}, t0, dl:t0 + XQ_SEC * 1000, ronde:ri + 1, rt:R.t, nr:ni + 1, dub:ni===XQ_N - 1, geen:xqGeen() ? 1 : 0,
    q:q[0], opts:order.map(k => q[k + 1]), ok:order.indexOf(0), log:'Ronde ' + (ri + 1) + ': ' + R.t + ', vraag ' + (ni + 1)};
}
function xqTick(r, now){
  if(now >= r.dl || r.ids.filter(id => (P(id) || {}).on).every(id => r.ans[id])){ endRound(); return 1; }
  return 2;
}
function xqAnswer(id, m, r){
  if(!r.ids.includes(id) || r.ans[id]) return;
  const v = m.v | 0; if(v < 0 || v > 3) return;
  r.ans[id] = {v, t:Date.now() - r.t0}; push();
}
function xqResult(r, res, D, G){
  const T = S.xq, k = r.dub ? 2 : 1, cnt = [0,0,0,0], voor = Object.assign({}, T.pts); let best = null;
  if(r.geen){ res.geen = 1; D = G = () => {}; }
  res.mini = true; res.q = r.q; res.rt = r.rt; res.ronde = r.ronde; res.nr = r.nr; res.dub = r.dub;
  r.ids.forEach(id => {
    const a = r.ans[id];
    if(!a){ if((P(id) || {}).on) D(id, k, 'Geen antwoord'); return; }
    cnt[a.v]++;
    if(a.v===r.ok){ T.pts[id] = (T.pts[id] || 0) + k; if(!best || a.t < best.t) best = {id, t:a.t}; }
    else D(id, k, 'Fout antwoord');
  });
  if(best){ T.pts[best.id] += 1; G(best.id, 2 * k, 'Snelste goede antwoord'); }
  res.bars = r.opts.map((o, i) => ({label:o, n:cnt[i], hi:i===r.ok, k:i}));
  res.note = best ? nm(best.id) + ' was het snelst met het goede antwoord (' + secs(best.t) + ')' : 'Niemand had het goed';
  res.board = r.ids.map(id => ({id, p:T.pts[id] || 0, w:(T.pts[id] || 0) - (voor[id] || 0)})).sort((a, b) => b.p - a.p);
  res.rondeKlaar = r.nr===XQ_N;
  if(res.rondeKlaar && !res.geen && S.n < S.total && res.board.length > 1){
    const hi = res.board[0].p, lo = res.board[res.board.length - 1].p;
    if(hi!==lo){
      res.rondje = {op:res.board.filter(x => x.p===hi).map(x => x.id), onder:res.board.filter(x => x.p===lo).map(x => x.id)};
      res.rondje.op.forEach(id => G(id, 3, 'Koploper na de ronde'));
      res.rondje.onder.forEach(id => D(id, 2, 'Onderaan na de ronde'));
    }
  }
  if(S.n >= S.total && res.board.length > 1){
    res.fin = true;
    const hi = res.board[0].p, lo = res.board[res.board.length - 1].p;
    res.kamp = res.board.filter(x => x.p===hi).map(x => x.id);
    res.kamp.forEach(id => G(id, 5, 'Kerstquizkampioen'));
    res.laatst = hi===lo ? [] : res.board.filter(x => x.p===lo).map(x => x.id);
    res.laatst.forEach(id => D(id, 3, 'Laatste in de Kerstquiz'));
  }
}
function viewXq(r){
  let h = head(`${ic('star')} Ronde ${r.ronde}: ${esc(r.rt)} · ${r.nr}/${XQ_N}`, r);
  if(r.dub) h += `<p class="xqdub">${ic(r.geen ? 'star' : 'beer')} ${r.geen ? 'Laatste vraag van de ronde: dubbele punten' : 'Laatste vraag van de ronde: dubbele slokken'}</p>`;
  h += `<div class="q center xqq">${esc(r.q)}</div>`;
  if(!r.ids.includes(myId)) return h + waitBox('Je kijkt mee', 'Volgende vraag doe je mee.');
  const mine = r.ans[myId];
  h += mine ? waitBox('Antwoord binnen', 'Jij koos: ' + esc(r.opts[mine.v])) : `<div class="qopts xqopts">${r.opts.map((o, i) => `<button data-a="ans" data-v="${i}">${esc(o)}</button>`).join('')}</div>`;
  return h + countLine(r);
}
function xqResView(res){
  let h = `<p class="sub center">Ronde ${res.ronde}: ${esc(res.rt)} · vraag ${res.nr}${res.dub ? (res.geen ? ' · dubbele punten' : ' · dubbele slokken') : ''}</p><div class="q center xqq">${esc(res.q)}</div>` + barsHtml(res.bars, {check:1});
  if(res.fin){
    h += `<div class="hofridder">${ic('trophy')}<span><b>${res.kamp.map(id => esc(nm(id))).join(' en ')} ${res.kamp.length > 1 ? 'zijn' : 'is'} Kerstquizkampioen</b><small>${res.geen ? 'Met ' + res.board[0].p + ' punten' : 'Deelt 5 slokken uit.'}${!res.geen && res.laatst.length ? ' ' + res.laatst.map(id => esc(nm(id))).join(' en ') + ' eindigde onderaan en drinkt 3.' : ''}</small></span></div>`;
  }
  if(res.rondje){
    const nms = ids => ids.map(id => esc(nm(id))).join(' en ');
    h += `<div class="hofridder">${ic('beer')}<span><b>Rondje van de zaak</b><small>${nms(res.rondje.op)}: 3 slokken uitdelen</small><small>${nms(res.rondje.onder)}: 2 slokken drinken</small></span></div>`;
  }
  const t = res.fin ? 'Eindstand' : res.rondeKlaar ? 'Stand na ronde ' + res.ronde : 'Stand';
  return h + `<h3>${t}</h3><div class="dl">${res.board.map((x, i) => `<div class="row">${av(x.id)}<div class="nm">${esc(nm(x.id))}${i===0 && x.p > 0 ? ' <small>koploper</small>' : ''}</div>${res.geen && x.w ? `<span class="ok">+${x.w}</span>` : ''}<div class="n">${x.p}</div></div>`).join('')}</div>`;
}
Object.assign(NEWG, {
  xq:{l:'Kerstquiz', e:ic('star'), min:2, start:xqStart, make:makeXq, tick:xqTick, ans:xqAnswer, res:xqResult, view:r => viewXq(r), rv:res => xqResView(res),
    prim:() => ['stopTime', 'Iedereen heeft geantwoord'],
    hint:'Een pubquiz over drank, de kroeg en kerst in 4 rondes van 5 vragen. Fout of te laat: 1 slok. De snelste met het goede antwoord deelt 2 uit. De laatste vraag van elke ronde telt dubbel. Na elke ronde drinkt wie onderaan staat 2 en deelt de koploper 3 uit.'}
});

