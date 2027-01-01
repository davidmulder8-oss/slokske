'use strict';
/* ---------- Bussen: tafel, onthulling en de rijdende bus (stijl staat in bus.css) ---------- */
const BZ_REV = 2600;   // zo lang duurt het omdraaien van je kaart
const BZ_KL = [['rood','zwart'], ['goud','blauw'], ['goud','blauw'], ['groen','rood','disco']];
// kaartjes op de keuzeknoppen: de echte kaarten, geen tekeningetjes
const bzU = c => `url(/img/kaart/${c || 'back'}.webp?v=1)`;
function bzArt(q, i, hand){
  const k = (c, x, y, r) => `<i style="--ci:${bzU(c)};--x:${x}px;--y:${y}px;--r:${r}deg"></i>`;
  const pijl = op => `<svg viewBox="0 0 40 48"><g class="bzpijl ${op ? '' : 'neer'}"><path d="M20 3L37 24H27V45H13V24H3z" ${op ? '' : 'transform="rotate(180 20 24)"'} fill="#fff6e6" stroke="#20120c" stroke-width="2.5" stroke-linejoin="round"/></g></svg>`;
  const A = hand && hand[0] ? hand[0].c : 'H5', B = hand && hand[1] ? hand[1].c : 'S9';
  let b = '';
  if(q===1) b = i ? k('C14', 17, 3, 11) + k('S14', -13, 1, -8) : k('D14', 17, 3, 11) + k('H14', -13, 1, -8);
  else if(q===2) b = i ? k(hand ? A : 'S9', -40, -5, -5) + pijl(0) + k('', 40, 6, 5) : k(hand ? A : 'H5', -40, 6, -5) + pijl(1) + k('', 40, -5, 5);
  else if(q===3) b = i ? k(A, -34, 1, -6) + k(B, -8, 0, 2) + k('', 42, 1, 9) : k(A, -40, 3, -8) + k(B, 40, 3, 8) + k('', 0, -3, 0);
  else if(i===0) b = k('H5', -20, 2, -9) + k('H12', 16, 1, 7);
  else if(i===1) b = k('H9', -40, 3, -10) + k('S11', -14, 0, -3) + k('C7', 12, 0, 4) + '<i class="leeg" style="--x:44px;--y:3px;--r:10deg">?</i>';
  else b = k('H14', -34, 4, -15) + k('S14', -12, 0, -5) + k('D14', 11, 0, 5) + k('C14', 33, 4, 15);
  return `<span class="bza" aria-hidden="true">${b}</span>`;
}
// tijd dat een kaart uit de piramide in beeld hangt: langer als iemand hem heeft
const bzDuur = res => res && res.laid && res.laid.length ? 2900 : 1900;
// de bus: rijtuig, paard en knecht zijn losse knipsels, zodat ze echt kunnen lopen
const bzP = (n, k) => `<img class="${k}" src="img/bus/${n}.webp?v=1" alt="">`;
function bzBus(id){ return `<div class="bzbus"><div class="kar">${bzP('rad','w w1')}${bzP('koets','k')}<span class="drv">${id ? av(id) : ''}</span>${bzP('rad','w w2')}</div><div class="ros">${bzP('been-va','va')}${bzP('been-aa','aa')}${bzP('paard','lijf')}${bzP('been-vs','vs')}${bzP('been-as','as')}</div>${bzP('knecht','m')}</div>`; }
const BZ = {seen:new Set(), img:new Set()};
const bzOnce = k => BZ.seen.has(k) ? false : !!BZ.seen.add(k);
function bzLaad(l){ l.forEach(u => { if(!BZ.img.has(u)){ BZ.img.add(u); const i = new Image(); i.src = u; } }); }
// de nachttafel achter het spel
function bzMode(){
  const on = tnAan() || !!(role && S && S.mode==='bus' && ['play','result','sum'].includes(S.phase));
  document.body.classList.toggle('bz', on);
  if(!on) return tnMode();
  if(!document.getElementById('bzbg')){
    const d = document.createElement('div'); d.id = 'bzbg'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<i class="kaars a"></i><i class="kaars b"></i>' + Array.from({length:14}, () => `<i class="vonk" style="left:${rnd(4,96).toFixed(1)}%;--t:${rnd(9,17).toFixed(1)}s;--w:-${rnd(0,16).toFixed(1)}s;--x:${rnd(-50,50).toFixed(0)}px"></i>`).join('');
    document.body.prepend(d);
    bzLaad(['koets','rad','paard','knecht','been-va','been-vs','been-aa','been-as','land','weg','brokaat','leer','linnen','slijt-rug','slijt-voor'].map(k => `img/bus/${k}.webp?v=${k==='weg' ? 2 : 1}`));
  }
  tnMode();
  const B = S.bus || {}, u = c => `img/kaart/${c}.webp?v=1`;
  bzLaad([].concat(B.pyr || [], (B.ride && B.ride.cards) || [], S.res && S.res.cards ? Object.values(S.res.cards).map(x => x.c) : []).filter(Boolean).map(u));
}
// vonken, munten en druppels op één tekenvlak dat zichzelf opruimt
function bzKnal(x, y, soort, n){
  if(calm()) return;
  const c = document.createElement('canvas'); c.className = 'bzcv'; const d = Math.min(2, devicePixelRatio || 1);
  c.width = innerWidth * d; c.height = innerHeight * d; fxLayer().appendChild(c);
  const g = c.getContext('2d'); g.scale(d, d);
  const kl = soort==='fout' ? ['#d8335f','#a9153f','#6b0c26','#f4ecdf'] : soort==='rook' ? ['#cbbcae','#9b8778','#7a6759'] : ['#fffaf0','#a9153f','#e0b45c','#55852b','#2b55b5'];
  const L = Array.from({length:n || 46}, (_, i) => { const a = Math.random()*Math.PI*2, v = soort==='rook' ? 40 + Math.random()*190 : 120 + Math.random()*460; return {x, y, vx:Math.cos(a)*v, vy:Math.sin(a)*v - (soort==='rook' ? 60 : 190), s:2 + Math.random()*5, r:Math.random()*6.3, w:(Math.random()-.5)*16, k:kl[i % kl.length], t:.7 + Math.random()*.8, m:soort!=='fout' && soort!=='rook' && i % 3===0}; });
  const t0 = performance.now(); let vorig = t0;
  const stap = nu => {
    const dt = Math.min(.04, (nu - vorig) / 1000), oud = (nu - t0) / 1000; vorig = nu; let leeft = 0;
    g.clearRect(0, 0, innerWidth, innerHeight);
    L.forEach(p => {
      if(oud > p.t) return; leeft++;
      p.vx *= 1 - 2.2*dt; p.vy = p.vy * (1 - 1.6*dt) + (soort==='rook' ? -60 : 760) * dt; p.x += p.vx*dt; p.y += p.vy*dt; p.r += p.w*dt;
      g.globalAlpha = Math.min(soort==='rook' ? .34 : 1, (p.t - oud) * (soort==='rook' ? .6 : 3)); g.fillStyle = p.k;
      if(p.m){ g.save(); g.translate(p.x, p.y); g.scale(Math.cos(p.r), 1); g.beginPath(); g.ellipse(0, 0, p.s + 1, p.s*.6 + 1, p.r, 0, 7); g.fill(); g.restore(); }
      else if(soort==='rook'){ const R = p.s*3 + 34*oud, G = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, R); G.addColorStop(0, p.k); G.addColorStop(1, p.k + '00'); g.fillStyle = G; g.beginPath(); g.arc(p.x, p.y, R, 0, 7); g.fill(); }
      else if(soort==='fout'){ const h = Math.atan2(p.vy, p.vx); g.beginPath(); g.ellipse(p.x, p.y, p.s*1.5, p.s*.55, h, 0, 7); g.fill(); }
      else { g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.scale(1, Math.cos(p.r*1.7)); g.fillRect(-p.s, -p.s*.55, p.s*2, p.s*1.1); g.restore(); }
    });
    if(leeft) requestAnimationFrame(stap); else c.remove();
  };
  requestAnimationFrame(stap); setTimeout(() => c.remove(), 2600);
}
const bzMid = el => { const r = el.getBoundingClientRect(); return [r.left + r.width/2, r.top + r.height/2]; };
// na elke tekenbeurt: klok zetten en nieuwe momenten één keer afspelen
function bzFx(a){
  a.querySelectorAll('[data-bzat]').forEach(el => el.style.setProperty('--at', (+el.dataset.bzat ? Math.round(+el.dataset.bzat - hnow()) : -99999) + 'ms'));
  if(!S || S.mode!=='bus') return;
  const rev = a.querySelector('[data-bzrev]');
  if(rev && bzOnce('r'+rev.dataset.bzrev)){
    const rest = +rev.dataset.bzrev - hnow(), ok = rev.classList.contains('goed');
    if(rest > 300){ if(rest > 1600) sfx('bzspan'); setTimeout(() => sfx('bzveeg'), Math.max(0, rest - 450)); }
    if(rest > -400) setTimeout(() => { const el = document.querySelector('.bzrev'); if(!el) return; const [x, y] = bzMid(el); sfx(ok ? 'bzgoed' : 'bzfout'); buzz(ok ? 30 : 160); bzKnal(x, y, ok ? 'goed' : 'fout', ok ? 60 : 26); }, Math.max(0, rest - 200));
  }
  const B = S.bus; if(!B) return;
  if(B.stage==='pyr' && B.flipAt && S.res && S.phase==='play' && bzOnce('f'+B.flipAt) && hnow() - B.flipAt < 900) bzSpot(a, B, S.res);
  const R = B.ride;
  if(B.stage!=='pyr' && R && R.at && S.phase==='play' && bzOnce('b'+R.at) && hnow() - R.at < 900){
    if(R.ev==='ok' || R.st==='win'){ setTimeout(() => { sfx('bzgoed'); const s = document.querySelectorAll('.bzhal .slot')[R.st==='win' ? 5 : R.pos-1]; if(s){ const [x, y] = bzMid(s.firstElementChild); bzKnal(x, y, 'goed', 26); } }, 520); setTimeout(() => sfx('bzrij'), 620); }
    else if(R.ev==='start') setTimeout(() => sfx('bzrij'), 600);
    else if(R.st==='fail') setTimeout(() => { sfx('bzfout'); buzz(160); const b = document.querySelector('.bzrit .bzbus'); if(b){ const r = b.getBoundingClientRect(); bzKnal(r.left + r.width*.5, r.bottom - 14, 'rook', 34); bzKnal(r.left + r.width*.62, r.bottom - 10, 'rook', 22); } }, 1450);
  }
}
// piramide: de kaart komt naar voren, draait om en gaat terug naar zijn plek
function bzSpot(a, B, res){
  document.querySelectorAll('.bzspot').forEach(e => e.remove());
  const slot = a.querySelector('.pyr .bznew'); if(!slot || calm()) return;
  // zonder de lopende landing meten
  slot.style.animation = 'none'; const r = slot.getBoundingClientRect(); slot.style.animation = '';
  const T = bzDuur(res), heeft = res.laid.length, ik = res.laid.some(l => l.id===myId), w = Math.min(210, innerWidth*.5), hh = w*1.406, cx = innerWidth/2, cy = innerHeight*.42;
  const vak = `style="left:${cx - w/2}px;top:${cy - hh/2}px;width:${w}px;height:${hh}px"`;
  const e = fxEl('bzspot', `<i class="dim"></i><i class="stral"></i><i class="schim b" ${vak}></i><i class="schim a" ${vak}></i><div class="bzk" ${vak}>${cardHtml(res.c, 'big')}${cardHtml(null, 'big')}</div><i class="bloom" style="--ci:${bzU(res.c)};${vak.slice(7)}></i>
    <div class="lab" style="top:${cy + hh/2 + 34}px">${ik ? 'Jij hebt hem' : heeft ? (busUc() ? 'Iemand heeft hem' : res.laid.map(l => esc(nm(l.id))).join(' en ') + (heeft > 1 ? ' hebben hem' : ' heeft hem')) : 'Niemand heeft hem'}<small>Rij ${res.row}: ${cardName(res.c)}</small></div>`, T + 350); if(!e) return;
  const dx = r.left + r.width/2 - cx, dy = r.top + r.height/2 - cy, s = r.width / w, P0 = 'perspective(1000px) ';
  const opt = {duration:T, fill:'both', easing:'linear'}, f = ms => ms / T;
  e.querySelector('.bzk').animate([
    {transform:P0 + `translate(${dx}px,${dy}px) rotateY(180deg) scale(${s})`, easing:'cubic-bezier(.2,.8,.3,1)'},
    {transform:P0 + 'translate(0,0) rotateY(180deg) scale(1)', offset:f(430), easing:'ease-in-out'},
    {transform:P0 + 'translate(0,-6px) rotateY(150deg) scale(1.05)', offset:f(640), easing:'ease-in-out'},
    {transform:P0 + 'translate(0,0) rotateY(184deg) scale(1.06)', offset:f(800), easing:'cubic-bezier(.5,0,.3,1)'},
    {transform:P0 + 'translate(0,-12px) rotateY(-10deg) scale(1.14)', offset:f(1080), easing:'ease-out'},
    {transform:P0 + 'translate(0,0) rotateY(0deg) scale(1)', offset:f(1280)},
    {transform:P0 + 'translate(0,0) rotateY(0deg) scale(1.02)', offset:f(T - 330), easing:'cubic-bezier(.6,0,.8,.4)'},
    {transform:P0 + `translate(${dx}px,${dy}px) rotateY(0deg) scale(${s})`}], opt);
  const weg = `translate(${dx}px,${dy}px) scale(${s})`;
  e.querySelector('.schim.a').animate([{opacity:0, transform:weg}, {opacity:.8, transform:'translate(8px,12px)', offset:f(430)}, {opacity:.4, transform:'translate(18px,28px) scaleX(.85)', offset:f(640)}, {opacity:.15, transform:'translate(30px,46px) scaleX(.15)', offset:f(960)}, {opacity:.2, transform:'translate(36px,54px) scale(1.1)', offset:f(1080)}, {opacity:.85, transform:'translate(8px,12px)', offset:f(1280)}, {opacity:.85, transform:'translate(8px,12px)', offset:f(T - 330)}, {opacity:0, transform:weg}], opt);
  e.querySelector('.schim.b').animate([{opacity:0, transform:weg}, {opacity:.7, transform:'translate(20px,32px)', offset:f(430)}, {opacity:.9, transform:'translate(46px,70px) scale(1.15)', offset:f(1080)}, {opacity:.75, transform:'translate(20px,32px)', offset:f(1280)}, {opacity:.75, transform:'translate(20px,32px)', offset:f(T - 330)}, {opacity:0, transform:weg}], opt);
  e.querySelector('.bloom').animate([{opacity:0, transform:'scale(.9)'}, {opacity:0, transform:'scale(.9)', offset:f(900)}, {opacity:heeft ? 1 : .7, transform:'scale(1.3)', offset:f(1090)}, {opacity:heeft ? .2 : .08, transform:'scale(1.08)', offset:f(1450)}, {opacity:heeft ? .2 : .08, transform:'scale(1.1)', offset:f(T - 330)}, {opacity:0, transform:'scale(1)', offset:f(T - 200)}, {opacity:0}], opt);
  e.querySelector('.dim').animate([{opacity:0}, {opacity:1, offset:f(350)}, {opacity:1, offset:f(T - 330)}, {opacity:0}], opt);
  e.querySelector('.lab').animate([{opacity:0, transform:'translateY(20px) scale(.8)'}, {opacity:0, transform:'translateY(20px) scale(.8)', offset:f(1050), easing:'cubic-bezier(.2,1.5,.4,1)'}, {opacity:1, transform:'none', offset:f(1350)}, {opacity:1, transform:'none', offset:f(T - 380)}, {opacity:0, transform:'none', offset:f(T - 200)}, {opacity:0, transform:'none'}], opt);
  if(heeft) e.querySelector('.stral').animate([{opacity:0, transform:'rotate(0)'}, {opacity:0, transform:'rotate(8deg)', offset:f(1000)}, {opacity:1, transform:'rotate(14deg)', offset:f(1250)}, {opacity:1, transform:'rotate(38deg)', offset:f(T - 330)}, {opacity:0, transform:'rotate(42deg)'}], opt);
  sfx('bzveeg'); setTimeout(() => { if(!e.isConnected) return; sfx('bzveeg'); }, 820);
  setTimeout(() => { if(!e.isConnected) return; if(heeft){ sfx('bzgoed'); buzz(ik ? 120 : 20); bzKnal(cx, cy, 'goed', ik ? 80 : 44); } else sfx('flip'); }, 1060);
  setTimeout(() => { if(e.isConnected){ sfx('bzplof'); bzKnal(cx + dx, cy + dy + r.height*.4, 'rook', 12); } }, T - 20);
}
// 0: de bus komt je halen, 1: uit de bus
function bzFilm(uit){
  if(!S || !S.bus || !S.bus.driver) return;
  const id = S.bus.driver, T = uit ? 2600 : 3700;
  const e = fxEl('bzfilm ' + (uit ? 'uit' : ''), `<div><div class="doek"><i class="l land"></i><i class="l weg"></i>${bzBus(id)}</div><div class="t" style="margin-top:26px">${uit ? 'Uit de bus' : id===myId ? 'Jij moet de bus in' : esc(nm(id)) + ' moet de bus in'}</div></div>`, T);
  if(!e) return; e.style.setProperty('--T', T + 'ms'); document.body.classList.add('bzf'); clearTimeout(BZ.ft); BZ.ft = setTimeout(() => document.body.classList.remove('bzf'), T - 300);
  sfx('bzrij'); setTimeout(() => sfx('honk'), uit ? 700 : 1000);
  if(uit) confetti(44); else { setTimeout(() => sfx('bzplof'), T*.52); setTimeout(() => sfx('bzrij'), T*.76); }
}

/* ---------- Bussen ---------- */
// tot 9 spelers: 5 rijen (15 kaarten), daarboven 6 rijen (21 kaarten) en een tweede kaartspel
const pyrRows = B => (B && B.rows) || 5;
const pyrN = B => { const n = pyrRows(B); return n*(n+1)/2; };
const rowEnds = B => { const e = []; let t = 0; for(let k=pyrRows(B); k>=1; k--){ t += k; e.push(t); } return e; };
const rowOf = (i, B) => rowEnds(B || S.bus).findIndex(x => i < x) + 1;
// undercover: niemand ziet wie wie slokken geeft
const busUc = () => !!(S && S.mode==='bus' && S.set && S.set.uc);
// Bussen speel je met één kaartspel van 52: elke kaart bestaat maar één keer.
// Een nieuwe kaart komt altijd van de pot. Ligt die kaart toch al op tafel, dan gaat hij weg en pak je de volgende van de pot.
const BUS_MAX = 9;   // 9 spelers x 4 kaarten + 15 voor de piramide = 51
const BUS_MAX2 = 20; // met twee kaartspellen: 20 x 4 + 21 = 101 van de 104
// hoe vaak elke kaart op tafel of in een hand ligt. Met twee kaartspellen mag elke kaart er twee keer zijn
function busInPlay(B){ const u = {}; const add = c => { u[c] = (u[c]||0) + 1; }; (B.pyr || []).filter(Boolean).forEach(add); Object.values(B.hands || {}).forEach(h => h.forEach(x => add(x.c))); return u; }
function busDraw(B){
  const used = busInPlay(B), nd = B.decks || 1;
  for(let k=0;k<300;k++){
    if(!B.deck.length){ const left = Object.assign({}, used); B.deck = shuffle(newDeck(nd).filter(c => { if(left[c]){ left[c]--; return false; } return true; })); if(!B.deck.length) return null; }
    const c = B.deck.pop();
    if((used[c]||0) < nd) return c;
  }
  return null;
}
function busStart(){
  const ids = active().map(p => p.id).slice(0, BUS_MAX2), big = ids.length > BUS_MAX;
  S.bus = {stage:'guess', decks:big ? 2 : 1, rows:big ? 6 : 5, deck:newDeck(big ? 2 : 1), hands:{}, ids, pyr:[], flip:0, driver:null, ride:null};
  ids.forEach(id => S.bus.hands[id] = []);
  S.total = 4; busQuestion(1);
}
function busQuestion(q){
  S.n = q; S.res = null; S.phase = 'play';
  const t0 = Date.now();
  S.r = {type:'bq', q, ids:S.bus.ids.filter(id => P(id)), ans:{}, t0, dl:t0+20000};
  bucket('Bussen · vraag '+q, BUSQ[q-1].t);
  push();
}
function busCheck(q, prev, c, v){
  const x = cv(c);
  if(q===1) return (v===0) === isRed(c);
  if(q===2){ const p = cv(prev[0]); return v===0 ? x>p : x<p; }
  if(q===3){ const a = cv(prev[0]), b = cv(prev[1]), lo = Math.min(a,b), hi = Math.max(a,b); return v===0 ? (x>lo && x<hi) : (x<lo || x>hi); }
  if(v===2) return prev.length===3 && new Set(prev.concat([c]).map(cs)).size===4;
  const has = prev.some(p => cs(p)===cs(c)); return v===0 ? has : !has;
}
function busPyramid(){
  const B = S.bus; B.stage = 'pyr';
  B.pyr = []; for(let k=0;k<pyrN(B);k++){ const c = busDraw(B); if(c) B.pyr.push(c); }
  B.flip = 0; B.sumRow = 0; B.pyrDrunk = {};
  S.n = 5; bucket('Piramide · rij 1', 'Kaarten in rij 1 tellen 1 slok');
  S.r = {type:'pyr', t0:Date.now()}; S.res = null; S.phase = 'play'; push();
}
function busFlip(){
  const B = S.bus; if(!B || B.flip>=Math.min(pyrN(B), B.pyr.length)) return;
  const i = B.flip++; const c = B.pyr[i]; const row = rowOf(i, B); const x = cv(c);
  const prev = S.res;
  const res = {type:'pyr', c, row, drinks:[], gives:(prev && prev.gives ? prev.gives.filter(g => g.left>0) : []), laid:[]};
  B.ids.forEach(id => {
    let k = 0; (B.hands[id]||[]).forEach(h => { if(!h.u && cv(h.c)===x){ h.u = 1; k++; } });
    if(k){ res.laid.push({id, k}); const n = sip(row*k); res.gives.push({id, n, left:n, why:`${k}× ${VAL(x)} gelegd in rij ${row}`, mode:'give'}); }
  });
  B.weg = B.weg || {}; res.laid.forEach(l => { const w = B.weg[l.id] = B.weg[l.id] || {k:0, f:0}; w.k += l.k; w.f = B.flip; });
  if(S.players.length<2) res.gives.forEach(g => g.left = 0);
  B.flipAt = Date.now(); S.res = res; push();
}
function busDriver(){
  const B = S.bus; let best = null;
  B.ids.forEach(id => {
    const left = (B.hands[id]||[]).filter(h => !h.u);
    const sc = left.length*1000 + left.reduce((s,h) => s+cv(h.c), 0) + Math.random();
    if(!best || sc>best.sc) best = {id, sc};
  });
  B.driver = best ? best.id : myId; B.stage = 'ride';
  B.ride = {tries:1, total:0, deck:newDeck(1)};
  rideDeal();
  S.n = 10; bucket('De bus', nm(B.driver)+' moest de bus in');
  S.r = {type:'ride', t0:Date.now()}; S.res = null; S.phase = 'play'; push();
}
const rowDone = B => B.flip>0 && rowEnds(B).includes(B.flip) && (B.sumRow||0) < rowOf(B.flip-1, B);
function busSum(){ if(S.bus.stage==='pyr') S.bus.sumRow = rowOf(S.bus.flip-1); S.phase = 'sum'; push(); }
function busAfterSum(){
  const B = S.bus;
  if(B.stage==='guess'){ if(S.r.q<4) busQuestion(S.r.q+1); else busPyramid(); }
  else if(B.stage==='pyr'){
    if(B.sumRow>=pyrRows(B)){ busDriver(); return; }
    const row = B.sumRow+1;
    S.n = 4+row; bucket('Piramide · rij '+row, 'Kaarten in rij '+row+' tellen '+row+' '+sl(row));
    if(!(S.res && S.res.gives.some(g => g.left>0))) S.res = null;
    S.phase = 'play'; push();
  } else goEnd();
}
function rideDeal(){
  const R = S.bus.ride;
  const prev = R.cards || [];
  if(R.deck.length<6) R.deck = shuffle(newDeck(1).filter(c => !prev.includes(c))).concat(R.deck);
  R.cards = []; while(R.cards.length<6 && R.deck.length){ const c = R.deck.pop(); if(!R.cards.includes(c)) R.cards.push(c); } R.pos = 1; R.st = 'guess'; R.fail = null; R.at = Date.now(); R.ev = 'start';
}
function rideAct(v){
  const R = S.bus && S.bus.ride; if(!R) return;
  if(v==='again'){ if(R.st!=='fail') return; R.tries++; rideDeal(); push(); return; }
  if(R.st!=='guess' || (v!=='hoger' && v!=='lager')) return;
  const prev = cv(R.cards[R.pos-1]), cur = cv(R.cards[R.pos]);
  const ok = v==='hoger' ? cur>prev : cur<prev;
  R.at = Date.now(); R.ev = ok ? 'ok' : 'fail'; if(S.r) S.r.revealAt = R.at + 1500;
  if(ok){ R.pos++; if(R.pos>5){ R.st = 'win'; S.bus.stage = 'done'; if(S.cm) S.cm.note = `Uit de bus na ${R.tries} ${R.tries===1?'poging':'pogingen'}`; } }
  else {
    const want = sip(R.pos), n = addSips(S.bus.driver, want);
    R.st = 'fail'; R.fail = {pos:R.pos, n, capped:n<want}; R.total += n;
    if(S.cm) S.cm.note = `${R.tries} ${R.tries===1?'poging':'pogingen'}`;
  }
  push();
}

