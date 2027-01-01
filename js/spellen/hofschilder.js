'use strict';
/* ---------- De Hofschilder: schilderen op je telefoon ----------
   Twee modussen in één spel (S.set.hs):
   raad: om de beurt schildert iemand een woord, de rest raadt door te typen.
   bood: De Boodschapper. Iedereen schrijft een zin, daarna wisselen de telefoons: schilderen, beschrijven, schilderen, en zo verder.
         Aan het eind komen alle verhalen stap voor stap voorbij.
   Lijnen: {k, c, w, p}. p = punten op een bord van 1000 bij 1000, elk getal als twee tekens in base 36.
   De schilder stuurt elke 120 ms een stukje lijn. De host bewaart ze in r.ink (raad) of r.cur[id].ink (bood). */
const HS_KLEUR = ['#2a1f14', '#8e2a24', '#d9a13a', '#3f6b35', '#2b5d8a', '#e07a3a', '#7a4a8c', '#fbf4e3'];
const HS_DIK = [6, 14, 30];
const HS_TIJD = {kies:15000, teken:80000, schrijf:45000, bteken:75000, zeg:40000, stem:25000};
const HS_WOORD = ['kroon','koning','koningin','ridder','paard','kasteel','draak','zwaard','schild','nar','troon','prinses','toren','brug','gracht','harnas','pijl en boog','kanon','schatkist','sleutel',
  'bier','wijn','glas','fles','kroeg','barkruk','bierviltje','kater','dartbord','biljart','tap','cocktail','ijsblokje','citroen','kurk','shotje','proost','dronken','dansvloer','discobal',
  'kip','koe','varken','schaap','hond','kat','muis','olifant','giraf','pinguin','vis','haai','krab','slak','vlinder','spin','uil','eend','zwaan','kikker',
  'fiets','auto','trein','vliegtuig','boot','raket','tractor','bus','helikopter','skateboard','step','ballon','parachute','onderzeeer','taxi','ambulance','brandweerauto','vrachtwagen','kano','zeilboot',
  'huis','kerk','molen','vuurtoren','tent','iglo','piramide','brug','fontein','tuin','boom','bloem','cactus','paddenstoel','palmboom','berg','vulkaan','eiland','strand','waterval',
  'zon','maan','ster','regenboog','wolk','bliksem','sneeuwpop','regen','tornado','komeet','appel','banaan','peer','druif','aardbei','ananas','wortel','pizza','friet','hamburger',
  'taart','ijsje','donut','kaas','brood','ei','soep','worst','stroopwafel','pannenkoek','telefoon','computer','televisie','gitaar','trommel','trompet','piano','microfoon','camera','koptelefoon',
  'bril','hoed','sok','schoen','paraplu','tas','horloge','ring','ketting','tandenborstel','kam','schaar','hamer','zaag','ladder','emmer','bezem','stoel','tafel','bed',
  'lamp','kaars','klok','spiegel','deur','raam','trap','lift','badkuip','wc','spook','vampier','heks','zombie','robot','alien','zeemeermin','piraat','cowboy','astronaut',
  'voetbal','tennis','zwemmen','skien','boksen','dansen','slapen','huilen','lachen','niezen','snurken','vissen','koken','zingen','vliegeren','jongleren','kussen','knipogen','zwaaien','springen'];
const hsNorm = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
function hsAfst(a, b){
  if(Math.abs(a.length - b.length) > 2) return 9;
  let prev = Array.from({length:b.length + 1}, (_, j) => j);
  for(let i = 1; i <= a.length; i++){ const cur = [i]; for(let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1]===b[j - 1] ? 0 : 1)); prev = cur; }
  return prev[b.length];
}
const hsMode = () => S.set && S.set.hs==='bood' ? 'bood' : 'raad';
const hsLeeg = () => ({v:0, n:0, s:[]});
function hsStart(){
  const ids = shuffle(active().map(p => p.id));
  S.hs = {order:ids, i:0};
  S.total = hsMode()==='bood' ? 1 : Math.min(16, ids.length * (S.set.hsr===2 ? 2 : 1));
  nextRound();
}
function makeHs(ids, t0){
  if(hsMode()==='bood') return {type:'hs', m:'bood', ids, ans:{}, t0, n:ids.length, s:0, stage:'schrijf', t1:t0, dl:t0 + HS_TIJD.schrijf, ch:ids.map(() => []), cur:{}, show:null, stem:{}, verpest:[], best:{}, log:'De Boodschapper begint'};
  const T = S.hs; ids.forEach(id => { if(!T.order.includes(id)) T.order.push(id); });
  const ord = T.order.filter(id => ids.includes(id)), who = ord[T.i++ % ord.length];
  const opts = []; for(let g = 0; opts.length < 3 && g < 30; g++){ const w = draw('hs', HS_WOORD); if(!opts.includes(w)) opts.push(w); }
  return {type:'hs', m:'raad', ids, ans:{}, t0, who, stage:'kies', opts, w:'', t1:t0, dl:t0 + HS_TIJD.kies, ink:hsLeeg(), got:{}, chat:[], hint:[], log:nm(who) + ' pakt het penseel'};
}
function hsKiesW(r, i, now){ r.w = r.opts[i] || r.opts[0]; r.stage = 'teken'; r.t1 = now; r.dl = now + HS_TIJD.teken; }
// een lijnstukje, ongedaan maken of alles wissen op een tekening
function hsInk(ink, m){
  if(m.v==='ink'){
    const p = String(m.p || '').replace(/[^0-9a-z]/g, ''); if(!p || p.length % 4 || ink.n + p.length > 24000) return false;
    const L = ink.s[ink.s.length - 1], k = String(m.k || '').slice(0, 12);
    if(L && L.k===k) L.p += p;
    else { if(ink.s.length >= 400) return false; ink.s.push({k, c:Math.max(0, Math.min(HS_KLEUR.length - 1, m.c | 0)), w:Math.max(0, Math.min(HS_DIK.length - 1, m.w | 0)), p}); }
    ink.n += p.length; return true;
  }
  if(m.v==='undo'){ if(!ink.s.length) return false; ink.s.pop(); ink.v++; ink.n = ink.s.reduce((t, x) => t + x.p.length, 0); return true; }
  if(m.v==='wis'){ if(!ink.s.length) return false; ink.s = []; ink.v++; ink.n = 0; return true; }
  return false;
}
function hsAnswer(id, m, r){
  if(r.m==='bood') return boodAnswer(id, m, r);
  const now = Date.now();
  if(m.v==='kies'){ if(r.stage!=='kies' || id!==r.who) return; hsKiesW(r, m.i | 0, now); push(); return; }
  if(['ink', 'undo', 'wis'].includes(m.v)){ if(r.stage!=='teken' || id!==r.who) return; if(hsInk(r.ink, m)) H.hsDirty = 1; return; }
  if(m.v==='gok'){
    if(r.stage!=='teken' || id===r.who || r.got[id]!=null || !r.ids.includes(id)) return;
    const t = String(m.t2 || '').trim().slice(0, 40), a = hsNorm(t), b = hsNorm(r.w); if(!a) return;
    if(a===b){ r.got[id] = now - r.t1; r.ans[id] = 1; r.chat.push({id, k:'goed'}); }
    else if(b.length >= 4 && hsAfst(a, b) <= (b.length >= 8 ? 2 : 1)) r.chat.push({id, k:'bijna'});
    else r.chat.push({id, k:'fout', t});
    if(r.chat.length > 30) r.chat = r.chat.slice(-30);
    push();
  }
}
function hsTick(r, now){
  if(r.m==='bood') return boodTick(r, now);
  if(r.stage==='kies'){ if(now >= r.dl){ hsKiesW(r, 0, now); push(); return 1; } return 2; }
  const rest = r.ids.filter(id => id!==r.who && (P(id) || {}).on);
  if(now >= r.dl || (rest.length && rest.every(id => r.got[id]!=null))){ endRound(); return 1; }
  const tot = r.dl - r.t1, el = now - r.t1, len = r.w.replace(/ /g, '').length;
  const want = len < 4 ? 0 : el > tot * .75 ? 2 : el > tot * .5 ? 1 : 0;
  if(r.hint.length < want){ const vrij = [...r.w].map((c, i) => i).filter(i => r.w[i]!==' ' && !r.hint.includes(i)); if(vrij.length){ r.hint.push(vrij[Math.floor(Math.random() * vrij.length)]); push(); return 1; } }
  if(H.hsDirty && now - H.lastPush > 150){ H.hsDirty = 0; push(); return 1; }
  return 2;
}
function hsResult(r, res, D, G){
  if(r.m==='bood') return boodResult(r, res, D, G);
  const rest = r.ids.filter(id => id!==r.who), got = rest.filter(id => r.got[id]!=null).sort((a, b) => r.got[a] - r.got[b]), mis = rest.filter(id => r.got[id]==null);
  let note;
  if(!got.length){ D(r.who, 3, 'Niemand raadde je schilderij'); note = 'Niemand raadde het. ' + nm(r.who) + ' drinkt 3.'; }
  else { G(got[0], 2, 'Als eerste geraden'); note = nm(got[0]) + ' raadde het als eerste en deelt 2 slokken uit.'; }
  mis.forEach(id => D(id, 2, 'Niet geraden'));
  Object.assign(res, {mini:true, m:'raad', who:r.who, w:r.w, got, mis, ink:r.ink, note});
}
function hsStop(r){
  if(r.m!=='bood') return false;
  const now = Date.now();
  if(['schrijf', 'teken', 'zeg'].includes(r.stage)) hsStap(r, now);
  else if(r.stage==='toon') boodVerder(r, now);
  else if(r.stage==='stem') boodTel(r, now);
  else endRound();
  return true;
}

/* De Boodschapper: in stap s werkt speler j aan verhaal (j - s). Zo schuift elk verhaal steeds één telefoon door. */
const boodKind = s => s===0 ? 'schrijf' : s % 2 ? 'teken' : 'zeg';
const boodChain = (r, id) => { const j = r.ids.indexOf(id); return j < 0 ? -1 : ((j - r.s) % r.n + r.n) % r.n; };
function boodAnswer(id, m, r){
  if(!r.ids.includes(id)) return;
  const u = r.cur[id] = r.cur[id] || {};
  if(m.v==='zin'){ if(!['schrijf', 'zeg'].includes(r.stage) || u.klaar) return; u.t = String(m.t2 || '').trim().slice(0, 120); u.klaar = 1; r.ans[id] = 1; push(); return; }
  if(['ink', 'undo', 'wis'].includes(m.v)){ if(r.stage!=='teken' || u.klaar) return; u.ink = u.ink || hsLeeg(); if(hsInk(u.ink, m) && m.v!=='ink') H.hsDirty = 1; return; }
  if(m.v==='klaar'){ if(r.stage!=='teken' || u.klaar) return; u.ink = u.ink || hsLeeg(); u.klaar = 1; r.ans[id] = 1; push(); return; }
  if(m.v==='stem'){ if(r.stage!=='stem' || r.stem[id] || !r.ids.includes(m.who) || m.who===id) return; r.stem[id] = m.who; r.ans[id] = 1; push(); return; }
  if(m.v==='best'){ if(r.stage!=='best' || r.best[id] || !r.ids.includes(m.who) || m.who===id) return; r.best[id] = m.who; r.ans[id] = 1; push(); }
}
function hsStap(r, now){
  const k = boodKind(r.s);
  r.ids.forEach(id => { const c = boodChain(r, id), u = r.cur[id] || {};
    r.ch[c].push(k==='teken' ? {id, k:'tek', ink:u.ink || hsLeeg()} : {id, k:'zin', t:(u.t || '').trim() || '...'}); });
  r.s++; r.cur = {}; r.ans = {};
  if(r.s < r.n){ const nk = boodKind(r.s); r.stage = nk; r.t1 = now; r.dl = now + (nk==='teken' ? HS_TIJD.bteken : HS_TIJD.zeg); }
  else { r.stage = 'toon'; r.show = {k:0, s:0}; r.dl = 0; }
  push();
}
function boodVerder(r, now){
  if(r.stage!=='toon') return;
  if(r.show.s < r.n - 1){ r.show.s++; push(); return; }
  r.stage = 'stem'; r.stem = {}; r.ans = {}; r.t1 = now; r.dl = now + HS_TIJD.stem; push();
}
function boodTel(r, now){
  const tel = {}; Object.values(r.stem).forEach(w => tel[w] = (tel[w] || 0) + 1);
  const max = Math.max(0, ...Object.values(tel));
  r.verpest[r.show.k] = max ? Object.keys(tel).filter(w => tel[w]===max) : [];
  if(r.show.k < r.n - 1){ r.show = {k:r.show.k + 1, s:0}; r.stage = 'toon'; r.dl = 0; }
  else { r.stage = 'best'; r.best = {}; r.ans = {}; r.t1 = now; r.dl = now + HS_TIJD.stem; }
  push();
}
function boodTick(r, now){
  const on = r.ids.filter(id => (P(id) || {}).on);
  if(['schrijf', 'teken', 'zeg'].includes(r.stage)){
    if(now >= r.dl || (on.length && on.every(id => r.cur[id] && r.cur[id].klaar))){ hsStap(r, now); return 1; }
    if(H.hsDirty && now - H.lastPush > 300){ H.hsDirty = 0; push(); return 1; }
    return 2;
  }
  if(r.stage==='stem'){ if(now >= r.dl || (on.length && on.every(id => r.stem[id]))){ boodTel(r, now); return 1; } return 2; }
  if(r.stage==='best'){ if(now >= r.dl || (on.length && on.every(id => r.best[id]))){ endRound(); return 1; } return 2; }
  return 2;
}
function boodResult(r, res, D, G){
  const vp = {}; r.verpest.forEach(ids => (ids || []).forEach(id => vp[id] = (vp[id] || 0) + 1));
  Object.keys(vp).forEach(id => D(id, 3 * vp[id], vp[id] > 1 ? `Verpestte ${vp[id]} verhalen` : 'Verpestte het verhaal'));
  const tel = {}; Object.values(r.best).forEach(w => tel[w] = (tel[w] || 0) + 1);
  const max = Math.max(0, ...Object.values(tel)), best = max ? Object.keys(tel).filter(w => tel[w]===max) : [];
  best.forEach(id => G(id, 2, 'Mooiste tekeningen'));
  const note = best.length ? best.map(nm).join(' en ') + (best.length > 1 ? ' maakten' : ' maakte') + ' de mooiste tekeningen en ' + (best.length > 1 ? 'delen' : 'deelt') + ' 2 slokken uit.' : 'Niemand koos een mooiste tekenaar.';
  Object.assign(res, {mini:true, m:'bood', ch:r.ch, verpest:r.verpest, best, note});
}

/* tekenen en tonen */
const HS = {cv:null, ctx:null, key:'', v:-1, si:0, pi:0, cur:null, last:null, buf:'', t:null, anim:new Set(), tm:null};
const hsEnc = n => Math.max(0, Math.min(1000, Math.round(n))).toString(36).padStart(2, '0');
const hsPts = p => { const a = []; for(let i = 0; i + 3 < p.length; i += 4) a.push([parseInt(p.slice(i, i + 2), 36), parseInt(p.slice(i + 2, i + 4), 36)]); return a; };
// wat er nu op het grote bord hoort: de tekening van de schilder (raad) of je eigen tekening (bood)
function hsSrc(){
  const r = S && S.phase==='play' && S.r; if(!r || r.type!=='hs' || r.stage!=='teken') return null;
  if(r.m==='raad') return {ink:r.ink, key:'r' + r.t0, mine:r.who===myId};
  const u = r.cur[myId] || {};
  return {ink:u.ink || hsLeeg(), key:'b' + r.t0 + '-' + r.s, mine:!u.klaar};
}
function hsLine(ctx, st, from, W){
  const pts = hsPts(st.p), j = from / 4; if(!pts.length || j >= pts.length) return;
  const f = W / 1000;
  ctx.strokeStyle = HS_KLEUR[st.c] || HS_KLEUR[0]; ctx.lineWidth = (HS_DIK[st.w] || HS_DIK[1]) * f; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); const a = pts[Math.max(0, j - 1)]; ctx.moveTo(a[0] * f, a[1] * f);
  if(pts.length===1) ctx.lineTo(a[0] * f + .01, a[1] * f);
  for(let i = Math.max(1, j); i < pts.length; i++) ctx.lineTo(pts[i][0] * f, pts[i][1] * f);
  ctx.stroke();
}
function hsClear(ctx, W){ ctx.fillStyle = HS_KLEUR[7]; ctx.fillRect(0, 0, W, W); }
function hsSync(){
  const src = hsSrc(); if(!src || !HS.cv) return;
  const W = HS.cv.width, ink = src.ink;
  if(src.key!==HS.key || ink.v!==HS.v){ HS.key = src.key; HS.v = ink.v; HS.si = 0; HS.pi = 0; hsClear(HS.ctx, W); }
  for(let i = HS.si; i < ink.s.length; i++) hsLine(HS.ctx, ink.s[i], i===HS.si ? HS.pi : 0, W);
  if(ink.s.length){ HS.si = ink.s.length - 1; HS.pi = ink.s[HS.si].p.length; }
}
function hsMount(){
  const slot = document.getElementById('hsbord');
  if(!slot){ if(HS.tm){ clearInterval(HS.tm); HS.tm = null; } return; }
  if(!HS.cv){
    const cv = HS.cv = document.createElement('canvas'); cv.className = 'hscv'; HS.ctx = cv.getContext('2d');
    const pos = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 1000, (e.clientY - b.top) / b.height * 1000]; };
    const plek = (x, y) => { const W = cv.width, f = W / 1000, c = HS.cur, L = HS.last;
      HS.ctx.strokeStyle = HS_KLEUR[c.c]; HS.ctx.lineWidth = HS_DIK[c.w] * f; HS.ctx.lineCap = 'round'; HS.ctx.lineJoin = 'round';
      HS.ctx.beginPath(); HS.ctx.moveTo((L ? L[0] : x) * f, (L ? L[1] : y) * f); HS.ctx.lineTo(x * f + (L ? 0 : .01), y * f); HS.ctx.stroke();
      HS.last = [x, y]; HS.buf += hsEnc(x) + hsEnc(y); };
    cv.addEventListener('pointerdown', e => { const src = hsSrc(); if(!src || !src.mine) return; e.preventDefault(); try{ cv.setPointerCapture(e.pointerId); }catch(x){}
      HS.cur = {k:rid(3), c:ui.hsC | 0, w:ui.hsW==null ? 1 : ui.hsW}; HS.last = null; const [x, y] = pos(e); plek(x, y);
      clearInterval(HS.t); HS.t = setInterval(hsFlush, 120); });
    cv.addEventListener('pointermove', e => { if(!HS.cur) return; e.preventDefault();
      (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).forEach(ev => { const [x, y] = pos(ev), L = HS.last; if(!L || Math.hypot(x - L[0], y - L[1]) > 4) plek(x, y); }); });
    const op = () => { if(!HS.cur) return; hsFlush(); clearInterval(HS.t); HS.cur = null; HS.last = null; };
    cv.addEventListener('pointerup', op); cv.addEventListener('pointercancel', op);
  }
  const W = Math.round((slot.clientWidth || 320) * Math.min(2, devicePixelRatio || 1));
  if(HS.cv.width!==W){ HS.cv.width = W; HS.cv.height = W; HS.key = ''; }
  if(HS.cv.parentNode!==slot) slot.appendChild(HS.cv);
  slot.classList.toggle('mijn', !!(hsSrc() || {}).mine);
  hsSync();
  // De Boodschapper: een half afgemaakte zin gaat vlak voor de tijd om toch mee
  if(!HS.tm) HS.tm = setInterval(() => { const r = S && S.r; if(!r || r.type!=='hs' || r.m!=='bood' || !['schrijf', 'zeg'].includes(r.stage) || (r.cur[myId] || {}).klaar) return;
    const inp = document.getElementById('hszin'); if(inp && inp.value.trim() && r.dl - hnow() < 1800 && HS.auto!==rkey()){ HS.auto = rkey(); A.hsZin({in:'hszin'}); } }, 400);
}
function hsFlush(){ if(!HS.cur || !HS.buf) return; const c = HS.cur; act({t:'answer', v:'ink', k:c.k, c:c.c, w:c.w, p:HS.buf}); HS.buf = ''; }
// losse tekeningen in uitslagen en De Boodschapper. Bij het onthullen tekenen ze zichzelf in anderhalve seconde op
function hsInkOf(key){
  const [a, k, st] = key.split(':'), r = S && S.r, res = S && S.res;
  if(a==='in' && r && r.m==='bood'){ const c = boodChain(r, myId), e = r.ch[c] && r.ch[c][r.s - 1]; return e && e.ink; }
  if(a==='c' && r && r.ch) return (r.ch[+k] || [])[+st] && r.ch[+k][+st].ink;
  if(a==='res' && res) return res.ink;
  if(a==='rc' && res && res.ch) return (res.ch[+k] || [])[+st] && res.ch[+k][+st].ink;
  return null;
}
function hsPaintAll(){
  document.querySelectorAll('#app canvas.hsimg:not([data-done])').forEach(cv => {
    const ink = hsInkOf(cv.dataset.hs); if(!ink) return;
    cv.dataset.done = 1; const W = cv.width = cv.height = Math.round((cv.clientWidth || 280) * Math.min(2, devicePixelRatio || 1)), ctx = cv.getContext('2d');
    hsClear(ctx, W);
    const anim = cv.dataset.anim2 && !HS.anim.has(cv.dataset.anim2) && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(!anim){ ink.s.forEach(st => hsLine(ctx, st, 0, W)); return; }
    HS.anim.add(cv.dataset.anim2);
    const tot = ink.s.reduce((t, x) => t + x.p.length / 4, 0) || 1, t0 = performance.now();
    const stap = () => { const want = Math.min(tot, (performance.now() - t0) / 1600 * tot); hsClear(ctx, W); let left = want;
      for(const st of ink.s){ const n = st.p.length / 4; if(left <= 0) break; hsLine(ctx, {c:st.c, w:st.w, p:st.p.slice(0, Math.max(1, Math.ceil(Math.min(n, left))) * 4)}, 0, W); left -= n; }
      if(want < tot && cv.isConnected) requestAnimationFrame(stap); };
    requestAnimationFrame(stap);
  });
}
const hsImg = (key, anim) => `<canvas class="hsimg" data-hs="${key}" ${anim ? `data-anim2="${anim}"` : ''}></canvas>`;
function hsTools(){
  const c = ui.hsC | 0, w = ui.hsW==null ? 1 : ui.hsW;
  return `<div class="hstools"><div class="hskl">${HS_KLEUR.map((k, i) => `<button class="${c===i ? 'on' : ''} ${i===7 ? 'gum' : ''}" style="--k:${k}" data-a="hsKleur" data-v="${i}" aria-label="${i===7 ? 'Gum' : 'Kleur ' + (i + 1)}">${i===7 ? '<svg viewBox="0 0 24 24"><path d="m7 21-4-4L14 6l4 4L7 21z"/><path d="M11 21h10"/></svg>' : ''}</button>`).join('')}</div>
    <div class="hsdk">${HS_DIK.map((d, i) => `<button class="${w===i ? 'on' : ''}" data-a="hsDik" data-v="${i}" aria-label="Dikte ${i + 1}"><i style="width:${6 + i * 6}px;height:${6 + i * 6}px"></i></button>`).join('')}
      <button data-a="hsUndo" aria-label="Ongedaan maken"><svg viewBox="0 0 24 24"><path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg></button>
      <button data-a="hsWis" aria-label="Alles wissen">${ic('cross')}</button></div></div>`;
}
function hsLobby(){
  const m = S.set.hs==='bood' ? 'bood' : 'raad';
  return `<h3>Modus</h3><div class="seg">${[['raad', 'Schilderen en raden'], ['bood', 'De Boodschapper']].map(([k, l]) => `<button class="${m===k ? 'on' : ''}" data-a="set" data-k="hs" data-v="${k}">${l}</button>`).join('')}</div>
    <p class="hint">${m==='raad' ? 'Om de beurt schildert iemand een woord, de rest raadt. Niet geraden: 2 slokken. Als eerste geraden: 2 uitdelen. Raadt niemand het, dan drinkt de schilder 3. Minimaal 3 spelers.' : 'Iedereen schrijft een zin. Daarna schuift alles door: schilderen, beschrijven, schilderen. Na elk verhaal stem je wie het verpestte, die drinkt 3. Minimaal 4 spelers.'}</p>
    ${m==='raad' ? `<h3>Hoe vaak schildert iedereen</h3><div class="seg">${[1, 2].map(n => `<button class="${(S.set.hsr || 1)===n ? 'on' : ''}" data-a="set" data-k="hsr" data-v="${n}">${n} keer</button>`).join('')}</div>` : ''}`;
}
const hsNaam = (id, kort) => id===myId ? (kort ? 'Jij' : 'Jij') : esc(nm(id));
function viewHs(r){
  if(r.m==='bood') return viewBood(r);
  const me = r.who===myId;
  let h = head(`${ic('star')} De Hofschilder · ronde ${S.n}/${S.total}`, r, r.t1);
  if(r.stage==='kies'){
    if(me) return h + `<h2 class="hsq">Kies wat je gaat schilderen</h2><div class="hskies">${r.opts.map((w, i) => `<button class="btn" data-a="hsKies" data-v="${i}">${esc(w)}</button>`).join('')}</div><p class="hint center">Niet hardop zeggen</p>`;
    return h + `<div class="kwho">${av(r.who, 'lg')}<span><small>De hofschilder</small><b>${esc(nm(r.who))}</b></span></div>` + waitBox('Even geduld', esc(nm(r.who)) + ' kiest een woord');
  }
  const ik = r.got[myId]!=null;
  h += me ? `<div class="hswoord"><small>Jij schildert</small><b>${esc(r.w)}</b></div>`
    : `<div class="hswoord"><small>${ik ? 'Geraden' : esc(nm(r.who)) + ' schildert'}</small>${ik ? `<b>${esc(r.w)}</b>` : `<div class="hspat">${[...r.w].map((c, i) => c===' ' ? '<i></i>' : `<b>${r.hint.includes(i) ? esc(c.toUpperCase()) : ''}</b>`).join('')}</div>`}</div>`;
  h += `<div class="hsbord" id="hsbord"></div>`;
  if(me) h += hsTools();
  else if(!ik) h += inBox('hsgok', 'Typ je gok', 'hsGok', 40);
  const chat = r.chat.slice(-5).reverse();
  if(chat.length) h += `<div class="hschat">${chat.map(c => c.k==='goed' ? `<p class="goed">${ic('check')}<b>${hsNaam(c.id)}</b> ${c.id===myId ? 'hebt' : 'heeft'} het</p>` : c.k==='bijna' ? `<p class="bijna"><b>${hsNaam(c.id)}</b> ${c.id===myId ? 'zit' : 'zit'} er dichtbij</p>` : `<p><b>${hsNaam(c.id)}</b> ${esc(c.t)}</p>`).join('')}</div>`;
  return h;
}
function viewBood(r){
  const u = r.cur[myId] || {}, c = boodChain(r, myId), vorig = c >= 0 && r.s ? r.ch[c][r.s - 1] : null;
  const klaar = r.ids.filter(id => (r.cur[id] || {}).klaar).length, on = r.ids.filter(id => (P(id) || {}).on).length;
  const kop = t => head(`${ic('star')} De Boodschapper · ${t}`, r, r.t1);
  if(['schrijf', 'teken', 'zeg'].includes(r.stage)){
    const stap = `stap ${r.s + 1}/${r.n}`;
    if(c < 0) return kop(stap) + waitBox('Je kijkt mee', 'De anderen zijn bezig');
    if(u.klaar) return kop(stap) + waitBox('Klaar', `${klaar}/${on} klaar. Wachten op de rest`);
    if(r.stage==='schrijf') return kop(stap) + `<h2 class="hsq">Schrijf een zin</h2><p class="hint">Iets wat je kunt schilderen. Bijvoorbeeld: de Koning valt van zijn paard</p>` + inBox('hszin', 'Jouw zin', 'hsZin', 120);
    if(r.stage==='teken') return kop(stap) + `<div class="hswoord"><small>Schilder dit</small><b>${esc(vorig ? vorig.t : '')}</b></div><div class="hsbord" id="hsbord"></div>${hsTools()}<button class="btn cream" data-a="hsKlaar">${ic('check')} Klaar</button>`;
    return kop(stap) + `<h2 class="hsq">Wat zie je?</h2><div class="hsframe">${hsImg('in:0:0')}</div>` + inBox('hszin', 'Beschrijf de tekening', 'hsZin', 120);
  }
  const ch = r.show ? r.ch[r.show.k] : [];
  const item = (e, i, k) => e.k==='zin' ? `<div class="hsit">${av(e.id)}<span><small>${esc(nm(e.id))} ${i ? 'zag' : 'schreef'}</small><b>${esc(e.t)}</b></span></div>`
    : `<div class="hsit tek">${av(e.id)}<span><small>${esc(nm(e.id))} schilderde</small><div class="hsframe">${hsImg('c:' + k + ':' + i, 'hsb' + r.t0 + '-' + k + '-' + i)}</div></span></div>`;
  if(r.stage==='toon') return kop(`verhaal ${r.show.k + 1}/${r.n}`) + `<div class="hsverhaal">${ch.slice(0, r.show.s + 1).map((e, i) => item(e, i, r.show.k)).reverse().join('')}</div>` + (isHost() ? '' : '<p class="hint center">De host laat de volgende stap zien</p>');
  const kies = (actie, vraag, al) => al ? waitBox('Gestemd', `${Object.keys(r.stage==='stem' ? r.stem : r.best).length}/${on} gestemd`)
    : `<h2 class="hsq">${vraag}</h2><div class="hsstem">${r.ids.filter(id => id!==myId).map(id => `<button class="chip" data-a="${actie}" data-id="${id}">${av(id)}${esc(nm(id))}</button>`).join('')}</div>`;
  if(r.stage==='stem') return kop(`verhaal ${r.show.k + 1}/${r.n}`) + `<div class="hsvan"><span>Begon als</span><b>${esc((ch[0] || {}).t || '')}</b></div>` + kies('hsStem', 'Wie verpestte dit verhaal?', r.stem[myId]);
  return kop('de mooiste') + kies('hsBest', 'Wie maakte de mooiste tekeningen?', r.best[myId]);
}
function hsResView(res){
  if(res.m==='raad'){
    let h = `<div class="verdict ${res.got.length ? 't' : 'f'}">${esc(res.w || '')}</div><div class="hsframe">${hsImg('res')}</div>`;
    if(res.got.length) h += `<h3>Geraden</h3><div class="dl">${res.got.map((id, i) => `<div class="row">${av(id)}<div class="nm">${esc(nm(id))}</div><div class="n">${i ? '' : 'Eerste'}</div></div>`).join('')}</div>`;
    if(res.mis.length) h += `<h3>Niet geraden</h3><div class="dl">${res.mis.map(id => `<div class="row">${av(id)}<div class="nm">${esc(nm(id))}</div><div class="n">2 slokken</div></div>`).join('')}</div>`;
    return h;
  }
  let h = `<div class="verdict t">De verhalen</div>`;
  h += res.ch.map((c, k) => { const eind = c[c.length - 1] || {}, ver = res.verpest[k] || [];
    return `<div class="hsres"><small>Verhaal ${k + 1}</small><p><span>Begon als</span> <b>${esc((c[0] || {}).t || '')}</b></p>${eind.k==='zin' ? `<p><span>Eindigde als</span> <b>${esc(eind.t)}</b></p>` : `<div class="hsframe sm">${hsImg('rc:' + k + ':' + (c.length - 1))}</div>`}${ver.length ? `<p class="hsv">${ic('beer')} Verpest door ${ver.map(id => esc(nm(id))).join(' en ')}: 3 slokken</p>` : ''}</div>`; }).join('');
  return h;
}

Object.assign(NEWG, {
  hs:{l:'De Hofschilder', e:ic('star'), min:3, start:hsStart, make:makeHs, tick:hsTick, ans:hsAnswer, res:hsResult, stop:hsStop, view:r => viewHs(r), rv:res => hsResView(res),
    prim:r => r.m!=='bood' ? (r.stage==='kies' ? null : ['stopTime', 'Tijd stoppen']) : r.stage==='toon' ? ['hsVerder', r.show.s < r.n - 1 ? 'Volgende' : 'Naar het stemmen'] : ['stem', 'best'].includes(r.stage) ? ['stopTime', 'Stemmen sluiten'] : ['stopTime', 'Door naar de volgende stap'],
    hint:'Schilder op je telefoon. Kies Schilderen en raden of De Boodschapper.'}
});

