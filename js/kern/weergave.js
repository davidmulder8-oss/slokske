'use strict';
/* ================= Weergave ================= */
const last = {top:null, app:null, bar:null, ov:null, menu:null};
let tapT = null;
function render(){
  if(PROF && !GAD.init && (GADS.client || NATIVE)) gadInit();
  const top = viewTop(), app = viewApp(), bar = viewBar();
  if(top!==last.top){ $('#top').innerHTML = top; last.top = top; tweenMine(); }
  if(app!==last.app){
    const ae = document.activeElement, keep = ae && ae.id && ae.tagName==='INPUT' && $('#app').contains(ae) ? [ae.id, ae.selectionStart, ae.selectionEnd] : null;
    $('#app').innerHTML = app; last.app = app; postApp();
    if(keep){ const el = document.getElementById(keep[0]); if(el){ try{ el.focus({preventScroll:true}); el.setSelectionRange(keep[1], keep[2]); }catch(e){} } }
  }
  const tb = !role && PROF ? tabbar() : ''; if(tb!==last.tabs){ $('#tabs').innerHTML = tb; last.tabs = tb; }
  const mh = viewMenu(); if(mh!==last.menu){ $('#menu').innerHTML = mh; last.menu = mh; tutInit(); } scanMount();
  document.body.classList.toggle('hastabs', !role && !!PROF);
  bzMode();
  document.body.classList.toggle('spice', !!(role && S && S.mode==='wof' && S.phase!=='lobby'));
  document.body.classList.toggle('dowspicy', !!(role && S && S.mode==='dow' && S.set && S.set.dow==='spicy'));
  if(S && S.phase==='play' && S.r && S.r.goAt && hnow()>=S.r.goAt && ui.goK!==S.r.t0+'|'+S.r.goAt){ ui.goK = S.r.t0+'|'+S.r.goAt; if(hnow()-S.r.goAt < 1500){ sfx('go'); fxGo(); } }
  if(S && S.phase==='result' && S.res && S.res.revealAt && hnow()>=S.res.revealAt && ui.revK!==S.res.revealAt){ ui.revK = S.res.revealAt; if(hnow()-S.res.revealAt < 1500 && S.res.type!=='bq'){ sfx('reveal'); fxReveal(); confetti(14); } }
  if(bar!==last.bar){ $('#bar').innerHTML = bar; last.bar = bar; document.body.classList.toggle('hasbar', !!bar); }
  updateTimers();
  clearTimeout(tapT);
  const wakeAt = S ? [S.phase==='play' && S.r ? S.r.goAt : 0, S.phase==='play' && S.r ? S.r.cd : 0, S.phase==='play' && S.r && S.r.type==='ride' ? S.r.revealAt : 0, S.phase==='result' && S.res ? S.res.revealAt : 0].filter(t => t && t > hnow()) : [];
  if(wakeAt.length) tapT = setTimeout(render, Math.min(...wakeAt) - hnow() + 5);
}
const ANIMS = new Set();
function screenKey(){
  if(!role) return 'home|'+JSON.stringify(ui.auth||'')+'|'+(PROF ? 1 : 0);
  if(!S) return 'conn';
  return S.phase+'|'+S.n+'|'+rkey()+'|'+(S.bus ? S.bus.stage+(S.bus.sumRow||0) : '');
}
setTimeout(() => { const sp = document.getElementById('splash'); if(sp){ sp.classList.add('out'); setTimeout(() => sp.remove(), 600); } }, 2600);
/* uitleg: de koning met het bierglas vertelt */
function uitlegLines(k){
  const M = MODES[k], R = RULES[k]; if(!R) return [];
  const L = ['Proost! Ik leg je '+M.l+' uit.', R.doel, 'Wat heb je nodig? '+R.nodig.join('. ')+'.'];
  R.hoe.forEach(t => L.push(t));
  L.push('En wanneer moet je drinken?');
  R.verlies.forEach(t => L.push(t));
  L.push('Dat was het. Snap je het? Dan gaan we spelen. Proost!');
  return L;
}
function homeUitleg(){
  const k = ui.ul;
  if(!k || !RULES[k]) return `<h2 class="htitle">Uitleg</h2><p class="sub">Kies een spel. De koning legt het je uit.</p>
    <div class="zlist">${ALLG().filter(x => RULES[x]).map(x => `<button class="zrow" data-a="ulOpen" data-v="${x}">${gArt(x)}<span class="ztxt"><b>${MODES[x].l}</b><small>${esc(MODES[x].d)}</small></span></button>`).join('')}</div>`;
  const L = uitlegLines(k), i = Math.min(ui.uli||0, L.length-1), last = i===L.length-1;
  return `<div class="atop"><button class="aback" data-a="ulClose" aria-label="Terug">${ic('left')}</button><span class="ulstep">${i+1} / ${L.length}</span></div>
    <h2 class="htitle">${MODES[k].l}</h2>
    <div class="ulstage">
      <button class="say" data-a="ulNext" data-key="${k}-${i}" data-t="${esc(L[i])}" aria-live="polite">${esc(L[i])}</button>
      <img class="koning" src="img/koning.webp?v=1" alt="De koning" width="700" height="621">
    </div>
    <div class="ulnav">${i>0 ? `<button class="btn ghost" data-a="ulPrev">Vorige</button>` : ''}${last ? `<button class="btn cream" data-a="createWith" data-v="${k}">Speel ${MODES[k].l}</button>` : `<button class="btn cream" data-a="ulNext">Verder</button>`}</div>`;
}
function sayFx(a){
  const el = a.querySelector('.say'); if(!el) return;
  const key = el.dataset.key, t = el.dataset.t, kon = a.querySelector('.koning');
  clearInterval(ui.sayT);
  if(ui.said===key){ el.textContent = t; return; }
  let n = 0; el.textContent = ''; kon && kon.classList.add('talk'); ui.saying = key;
  ui.sayT = setInterval(() => {
    n += 1; el.textContent = t.slice(0, n);
    if(n>=t.length){ clearInterval(ui.sayT); ui.said = key; ui.saying = null; kon && kon.classList.remove('talk'); }
  }, 32);
}
function postApp(){
  const vs = document.getElementById('vierslot');
  if(vs){
    let v = ui.vierVid;
    if(!v){ v = ui.vierVid = document.createElement('video'); v.src = 'img/viering-3000.mp4?v=1'; v.poster = 'img/viering-3000.jpg?v=1'; v.loop = true; v.autoplay = true; v.muted = true; v.playsInline = true; v.preload = 'auto'; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); }
    if(v.parentNode!==vs) vs.appendChild(v);
    v.muted = true;   // altijd zonder geluid, er zit ook geen geluid meer in het filmpje
    if(v.paused) v.play().catch(() => {});
  } else if(ui.vierVid && !ui.vierVid.paused) ui.vierVid.pause();
  document.querySelectorAll('#app video[data-t0]').forEach(v => { const t = (hnow() - +v.dataset.t0) / 1000; const go = () => { if(t > .4 && Math.abs(v.currentTime - t) > .4) try{ v.currentTime = t; }catch(e){} v.play().catch(() => {}); }; v.readyState ? go() : v.addEventListener('loadedmetadata', go, {once:true}); });
  const a = $('#app'), k = screenKey();
  if(k!==ui.sk){ ui.sk = k; a.classList.remove('enter'); void a.offsetWidth; a.classList.add('enter'); clearTimeout(ui.enT); ui.enT = setTimeout(() => a.classList.remove('enter'), 1200); }
  a.querySelectorAll('[data-anim]').forEach(el => { const x = el.dataset.anim; if(!ANIMS.has(x)){ ANIMS.add(x); el.classList.add('anim'); } });
  bzFx(a); tnFx(a);
  cardFx(a);
  sayFx(a);
  gpLoop(); vhMaak();
  brFx(a);
  hsMount(); hsPaintAll();
  bdFx(a);
}
/* kaarten: van de pot pakken, omdraaien en op hun plek leggen */
const DEALT = new Set(), FLYING = new Map();
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function cardFx(a){
  const pot = a.querySelector('.pot .top');
  // ander scherm: kaarten die nergens meer heen kunnen, stoppen meteen
  FLYING.forEach((an, k) => { if(!a.querySelector(`[data-deal="${k}"]`)) an.cancel(); });
  const fresh = [];
  a.querySelectorAll('[data-deal]').forEach(el => {
    const k = el.dataset.deal;
    if(FLYING.has(k)){ el.style.visibility = 'hidden'; return; }
    if(DEALT.has(k)) return;
    DEALT.add(k); fresh.push(el);
  });
  const lays = [...a.querySelectorAll('[data-lay]')].filter(el => !DEALT.has(el.dataset.lay));
  lays.forEach(el => DEALT.add(el.dataset.lay));
  if(calm()) return;
  // een hele stapel tegelijk (piramide) gaat sneller dan losse kaarten
  const gap = fresh.length > 6 ? 75 : 140;
  fresh.forEach((el, i) => flyCard(el, el.dataset.from==='pot' ? pot : null, i*gap));
  const target = a.querySelector('.pyr .pc.hl');
  if(target) lays.forEach((el, i) => layCard(el, target, (S && S.bus && S.bus.flipAt ? 2500 : 650) + i*160));
}
// zelfde kaart als in de app, maar los op het scherm, met dezelfde maten
function cloneCard(el){
  const c = el.cloneNode(true);
  c.removeAttribute('data-deal'); c.removeAttribute('data-from'); c.removeAttribute('data-lay'); c.removeAttribute('data-anim');
  c.classList.remove('anim', 'hl', 'used'); c.style.visibility = '';
  const src = [el, ...el.querySelectorAll('*')], dst = [c, ...c.querySelectorAll('*')];
  src.forEach((e, i) => { const cs = getComputedStyle(e); dst[i].style.fontSize = cs.fontSize; dst[i].style.display = cs.display; });
  return c;
}
function flyCard(el, from, delay){
  const to = el.getBoundingClientRect(); if(!to.width) return;
  const fr = from ? from.getBoundingClientRect() : to;
  const k = el.dataset.deal, faceUp = !el.classList.contains('back');
  const fly = document.createElement('div'); fly.className = 'flyc';
  fly.style.cssText = `left:${to.left}px;top:${to.top}px;width:${to.width}px;height:${to.height}px`;
  const front = cloneCard(el); front.classList.add('f');
  const back = document.createElement('div'); back.className = 'pc back b'; back.style.borderRadius = getComputedStyle(el).borderRadius;
  fly.append(front, back);
  document.body.appendChild(fly);
  el.style.visibility = 'hidden';
  const dx = (fr.left + fr.width/2) - (to.left + to.width/2), dy = (fr.top + fr.height/2) - (to.top + to.height/2), sc = fr.width / to.width;
  const spin = faceUp ? 180 : 0, tilt = (Math.random()*10 - 5).toFixed(1);
  const frames = from ? [
    {transform:`perspective(700px) translate(${dx}px,${dy}px) scale(${sc}) rotateY(${spin}deg) rotate(0deg)`},
    {transform:`perspective(700px) translate(${dx*.45}px,${dy*.45 - 26}px) scale(${Math.max(sc, 1)*1.18}) rotateY(${spin/2}deg) rotate(${tilt}deg)`, offset:.5},
    {transform:'perspective(700px) translate(0,0) scale(1) rotateY(0deg) rotate(0deg)'}
  ] : [
    {transform:'perspective(700px) translateY(0) scale(1) rotateY(180deg)'},
    {transform:'perspective(700px) translateY(-14px) scale(1.28) rotateY(90deg)', offset:.45},
    {transform:'perspective(700px) translateY(0) scale(1) rotateY(0deg)'}
  ];
  setTimeout(() => { if(FLYING.get(k)===an) { sfx('flip'); buzz(6); } }, delay);
  const an = fly.animate(frames, {duration: from ? 620 : 560, delay, easing:'cubic-bezier(.22,1,.36,1)', fill:'both'});
  FLYING.set(k, an);
  const done = () => {
    FLYING.delete(k); fly.remove();
    document.querySelectorAll(`[data-deal="${k}"]`).forEach(e => { e.style.visibility = ''; if(faceUp){ e.classList.remove('shine'); void e.offsetWidth; e.classList.add('shine'); } });
  };
  an.onfinish = done; an.oncancel = done;
}
// jouw kaart vliegt naar de kaart in de piramide en verdwijnt erin
function layCard(el, target, delay){
  const fr = el.getBoundingClientRect(), to = target.getBoundingClientRect(); if(!fr.width || !to.width) return;
  const fly = document.createElement('div'); fly.className = 'flyc';
  fly.style.cssText = `left:${fr.left}px;top:${fr.top}px;width:${fr.width}px;height:${fr.height}px`;
  const c = cloneCard(el); c.classList.add('f'); fly.append(c); document.body.appendChild(fly);
  if(delay > 1000){ fly.style.visibility = 'hidden'; setTimeout(() => { fly.style.visibility = ''; }, delay); }
  const dx = (to.left + to.width/2) - (fr.left + fr.width/2), dy = (to.top + to.height/2) - (fr.top + fr.height/2), sc = to.width / fr.width;
  setTimeout(() => { sfx('give'); buzz(12); }, delay + 520);
  const an = fly.animate([
    {transform:'translate(0,0) scale(1) rotate(0deg)', opacity:1},
    {transform:`translate(${dx*.5}px,${dy*.5 - 40}px) scale(1.25) rotate(-8deg)`, opacity:1, offset:.5},
    {transform:`translate(${dx}px,${dy}px) scale(${sc}) rotate(0deg)`, opacity:1, offset:.9},
    {transform:`translate(${dx}px,${dy}px) scale(${sc*.9})`, opacity:0}
  ], {duration:640, delay, easing:'cubic-bezier(.22,1,.36,1)', fill:'both'});
  const done = () => { fly.remove(); const t = document.querySelector('.pyr .pc.hl'); if(t){ t.classList.remove('hit'); void t.offsetWidth; t.classList.add('hit'); } };
  an.onfinish = done; an.oncancel = done;
}
function buzz(ms){ try{ if(!SND.on) return; const H = NPLUG('Haptics'); if(H){ ms >= 120 ? H.vibrate({duration:Math.min(ms, 400)}) : H.impact({style:ms >= 50 ? 'MEDIUM' : 'LIGHT'}); return; } if(navigator.vibrate) navigator.vibrate(ms); }catch(e){} }
// het getal op het viltje telt op naar de nieuwe stand
function tweenMine(){
  const el = $('.mine .n'); if(!el) return;
  const to = +el.dataset.v, from = ui.mineShown==null ? to : ui.mineShown; ui.mineShown = to;
  if(from===to) return;
  const box = el.parentNode, t0 = performance.now();
  el.textContent = from; box.classList.add('bump');
  const iv = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / 600), e = 1 - Math.pow(1 - k, 3);
    el.textContent = Math.round(from + (to - from) * e);
    if(k >= 1){ clearInterval(iv); box.classList.remove('bump'); }
  }, 30);
}
function updateTimers(){
  document.querySelectorAll('[data-dl]').forEach(el => {
    const rem = Math.max(0, +el.dataset.dl - hnow());
    if(el.dataset.tot) el.style.width = Math.min(100, rem / +el.dataset.tot * 100) + '%';
    else { const sec = Math.ceil(rem/1000); el.textContent = sec; if(sec<=3 && sec>0 && el.dataset.tk!=String(sec)){ el.dataset.tk = sec; sfx('tick'); fxTick(el); } }
    el.classList.toggle('urgent', rem>0 && rem<=5000);
  });
}
setInterval(updateTimers, 200);

function joinUrl(){ return location.origin + location.pathname + '?code=' + (S ? S.code : '') + (LOCAL ? '&net=local' : ''); }
const qrCache = {};
function qrSvg(url){
  if(qrCache[url]) return qrCache[url];
  if(typeof qrcode!=='function') return '';
  try{ const q = qrcode(0,'M'); q.addData(url); q.make(); return qrCache[url] = q.createSvgTag(5, 2); }catch(e){ return ''; }
}

function viewTop(){
  if(!role || !S) return '';
  const p = P(myId);
  let rd = '';
  if(S.phase==='lobby') rd = 'Lobby';
  else if(S.phase==='kb') rd = 'Koningsbel';
  else if(S.phase==='end') rd = 'Eindstand';
  else if(S.mode==='bus'){ const st = S.bus && S.bus.stage; rd = st==='guess' ? `Ronde ${S.n}/4` : st==='pyr' ? 'Piramide' : 'De bus'; }
  else if(S.mode==='vier') rd = `Kaart ${S.n}/${S.total}`;
  else if(S.mode==='br') rd = `Worp ${S.n}/${S.total}`;
  else if(S.mode==='bord') rd = S.bd ? `Ronde ${S.bd.round}/${S.bd.max}` : '';
  else if(S.mode==='ub') rd = `U-boot ${S.n}/${S.total}`;
  else rd = `${S.mode==='wof' ? 'Vraag' : S.mode==='dow' ? 'Beurt' : 'Ronde'} ${S.n}/${S.total}`;
  return `<div class="in topin">
    <button class="codechip" data-a="codeTap" aria-label="Spelcode ${S.code}"><i class="net ${netOk?'ok':''}"></i><span class="disp">${S.code}</span></button>
    <div class="rnd">${rd}</div>
    <button class="sndbtn" data-a="menu" aria-label="Menu">${ic('gear')}</button>
    ${(() => { const n = p ? p.drunk - (S.phase==='result' && S.res && S.res.revealAt > hnow() ? ((S.cur||{})[myId]||0) : 0) - (S.phase==='play' && S.r && S.r.type==='ride' && S.r.revealAt > hnow() && S.bus.driver===myId && S.bus.ride.fail ? S.bus.ride.fail.n : 0) : 0; return `<div class="mine" aria-label="Jouw slokken: ${n}"><b class="n" data-v="${n}">${n}</b>${p && p.drive ? DRV : ''}</div>`; })()}
  </div>`;
}

function viewApp(){
  if(!role) return viewHome();
  if(!S) return viewConnecting();
  let h = '';
  if(role==='player' && !netOk) h += `<div class="banner"><span>Verbinding kwijt, opnieuw verbinden…</span><button class="mini" data-a="leave">Verlaten</button></div>`;
  if(role==='host' && !netOk && !LOCAL) h += `<div class="banner"><span>Verbinden met de server…</span></div>`;
  h += weigerHtml() + giftHtml();
  if(S.giftFx && Date.now() - S.giftFx.at < 9000){ const G = S.giftFx; h += `<div class="weigerfx gift ${G.to===myId ? 'me' : ''}" data-anim="gf${G.at}">${ic('crown')} ${G.to===myId ? `${esc(nm(G.from))} geeft jou ${G.n} ${sl(G.n)}. Drinken!` : `${esc(nm(G.from))} geeft ${esc(nm(G.to))} ${G.n} ${sl(G.n)}`}</div>`; }
  if(S.weigerFx && Date.now() - S.weigerFx.at < 6000 && S.weigerFx.id!==myId) h += `<div class="weigerfx" data-anim="wf${S.weigerFx.at}">${ic('crown')} ${esc(nm(S.weigerFx.id))} speelt een VIP-weigerkaart: ${S.weigerFx.n} ${sl(S.weigerFx.n)} geweigerd</div>`;
  if(S.phase==='lobby') h += viewLobby();
  else if(S.phase==='play') h += viewPlay();
  else if(S.phase==='result') h += viewResult();
  else if(S.phase==='sum') h += viewSum();
  else if(S.phase==='end') h += viewEnd();
  else if(S.phase==='kb') h += viewKb();
  return h;
}

function profAv(p, cls){
  if(p && p.avatar && okAvatar(p.avatar)) return `<img class="av ${cls||''}" alt="" src="${p.avatar}">`;
  return `<i class="av ${cls||''}" style="background:var(--cream)">${ini(p ? p.name : '?')}</i>`;
}
/* eigen getekende spelplaatjes: crème lijnen op een vlakke kleur, in de stijl van het logo */
const ART_C = '#fcf2e1', ART_D = '#1c1510';
const ART = {
  bord: ['#3f6b35', `<path d="M24 98 C52 98 42 64 74 64 S98 40 112 40" stroke-dasharray="1 12"/><circle cx="24" cy="98" r="8" fill="${ART_C}" stroke="none"/><circle cx="74" cy="64" r="6" fill="${ART_C}" stroke="none"/><path d="M108 26 q3-9 11-5 q5-8 12-1 q7-4 9 6 v34 a4 4 0 0 1-4 4 h-24 a4 4 0 0 1-4-4z" fill="${ART_C}" stroke="none"/><path d="M140 34 h5 a6 6 0 0 1 0 12 h-5"/><path d="M118 38 v18 M128 38 v18" stroke="${ART_D}" stroke-width="4"/>`],
  vier: ['#24508f', [[36,14],[90,14],[36,64],[90,64]].map(([x,y],i) => `<rect x="${x}" y="${y}" width="34" height="44" rx="6" fill="${ART_C}" stroke="none" transform="rotate(${[-6,5,4,-5][i]} ${x+17} ${y+22})"/><path d="M${x+17} ${y+12} l7 10 -7 10 -7 -10z" fill="${i%2 ? '#d8402f' : ART_D}" stroke="none" transform="rotate(${[-6,5,4,-5][i]} ${x+17} ${y+22})"/>`).join('')],
  boer: ['#8c1d2c', `<ellipse cx="80" cy="80" rx="56" ry="13" fill="${ART_C}" stroke="none"/><path d="M50 78 C52 38 108 38 110 78z" fill="${ART_C}" stroke="none"/><path d="M52 68 h56" stroke="${ART_D}" stroke-width="8"/><path d="M62 48 q18 -8 36 0" stroke="${ART_D}" stroke-width="3" opacity=".35"/>`],
  bus:  ['#a8402a', `<rect x="42" y="14" width="76" height="84" rx="14" fill="${ART_C}" stroke="none"/><rect x="51" y="25" width="58" height="32" rx="5" fill="${ART_D}" stroke="none"/><circle cx="58" cy="78" r="6" fill="${ART_D}" stroke="none"/><circle cx="102" cy="78" r="6" fill="${ART_D}" stroke="none"/><path d="M70 78 h20" stroke="${ART_D}" stroke-width="4"/><path d="M56 98 v10 M104 98 v10" stroke-width="8"/>`],
  br:   ['#b9852a', [0,1,2,3,4,5].map(i => `<path d="M${16+i*22} 22 h16 l-2.5 30 h-11z" ${[1,4].includes(i) ? `fill="${ART_C}" stroke="none"` : ''}/>`).join('') + `<rect x="62" y="66" width="38" height="38" rx="8" fill="${ART_C}" stroke="none" transform="rotate(-10 81 85)"/><g fill="${ART_D}" transform="rotate(-10 81 85)"><circle cx="72" cy="76" r="4"/><circle cx="81" cy="85" r="4"/><circle cx="90" cy="94" r="4"/></g>`],
  ub:   ['#2b6a6e', `<path d="M48 14 h64 l-7 92 h-50z"/><path d="M52 40 h56" /><path d="M53 42 l-1 -0 h56 l-5 62 h-46z" fill="${ART_C}" opacity=".22" stroke="none"/><path d="M70 66 h20 l-3 24 h-14z" fill="${ART_C}" stroke="none" transform="rotate(18 80 78)"/><circle cx="66" cy="56" r="3" fill="${ART_C}" stroke="none"/><circle cx="94" cy="50" r="2.5" fill="${ART_C}" stroke="none"/><circle cx="88" cy="60" r="2" fill="${ART_C}" stroke="none"/>`],
  rad:  ['#57386f', `<circle cx="80" cy="64" r="42"/>` + [0,1,2,3,4,5,6,7].map(i => { const a = i*Math.PI/4; return `<path d="M80 64 L${(80+42*Math.cos(a)).toFixed(1)} ${(64+42*Math.sin(a)).toFixed(1)}" stroke-width="3"/>`; }).join('') + `<path d="M80 64 L${80+42*Math.cos(-Math.PI/8*3)} ${64+42*Math.sin(-Math.PI/8*3)} A42 42 0 0 1 ${80+42*Math.cos(-Math.PI/8)} ${64+42*Math.sin(-Math.PI/8)}z" fill="${ART_C}" stroke="none"/><circle cx="80" cy="64" r="9" fill="${ART_C}" stroke="none"/><path d="M80 30 l-8 -16 h16z" fill="${ART_D}" stroke="${ART_C}" stroke-width="3"/>`],
  wof:  ['#b5602a', `<circle cx="52" cy="60" r="30" fill="${ART_C}" stroke="none"/><path d="M39 60 l9 9 18 -19" stroke="${ART_D}" stroke-width="7"/><circle cx="110" cy="60" r="30"/><path d="M99 49 l22 22 M121 49 l-22 22" stroke-width="7"/>`],
  dow:  ['#7a1f3d', `<path d="M80 12 C98 38 114 52 106 82 C100 104 60 106 54 82 C48 62 64 54 68 38 C74 52 80 54 82 46 C86 36 80 24 80 12z" fill="${ART_C}" stroke="none"/><path d="M71 68 a9 9 0 1 1 13 8 c-3 2 -4 4 -4 7" stroke="${ART_D}" stroke-width="6"/><circle cx="80" cy="93" r="3.6" fill="${ART_D}" stroke="none"/>`],
  mini: ['#33507e', `<circle cx="80" cy="66" r="38"/><path d="M72 22 h16 M80 22 v6"/><path d="M80 66 L80 42" /><path d="M80 66 L98 76"/><circle cx="80" cy="66" r="5" fill="${ART_C}" stroke="none"/><path d="M122 30 l-12 18 h10 l-8 16" stroke-width="5"/>`],
  snap: ['#5b6e2a', `<circle cx="66" cy="66" r="40" fill="${ART_C}" stroke="none"/><path d="M66 50 l15 11 -6 18 h-18 l-6 -18z" fill="${ART_D}" stroke="none"/><path d="M66 50 v-16 M81 61 l15 -5 M75 79 l9 13 M57 79 l-9 13 M51 61 l-15 -5" stroke="${ART_D}" stroke-width="3"/><path d="M108 26 a14 14 0 1 1 20 12 c-5 3 -6 6 -6 11" stroke-width="7"/><circle cx="122" cy="64" r="4.5" fill="${ART_C}" stroke="none"/>`],
  classic:['#9c3446', `<rect x="30" y="70" width="32" height="36" rx="4" fill="${ART_C}" stroke="none" opacity=".75"/><rect x="64" y="50" width="32" height="56" rx="4" fill="${ART_C}" stroke="none"/><rect x="98" y="80" width="32" height="26" rx="4" fill="${ART_C}" stroke="none" opacity=".55"/><path d="M80 14 l5 10 11 1.5 -8 7.5 2 11 -10 -5.5 -10 5.5 2 -11 -8 -7.5 11 -1.5z" fill="${ART_C}" stroke="none"/><text x="80" y="88" text-anchor="middle" font-size="22" font-weight="800" fill="${ART_D}" stroke="none" font-family="Grenze, serif">1</text>`]
};
const PICS = ['vals','kroeg','hof','kist','veil','rt','bord','vier','snap','rad','bus','ub','br','boer','wof','dow','mini','classic'];
function gArt(k, cls=''){
  if(PICS.includes(k)) return `<span class="gart pic ${cls}"><img src="img/g-${k}.webp?v=2" alt="" loading="lazy" width="440" height="443"></span>`;
  const a = ART[k] || ['#444', ''];
  return `<span class="gart art ${cls}" style="--tone:${a[0]}"><svg viewBox="0 0 160 120" aria-hidden="true"><g fill="none" stroke="${ART_C}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${a[1]}</g></svg></span>`;
}
// meest gespeeld: komt van de server (zelfde telling als de beheerpagina), het eerste spel dat jij kunt spelen staat bovenaan
const TOP_NIET = ['mini']; // deze komen nooit bovenaan
// startvolgorde (speeltelling van 28-12-2026), tot de server de verse telling geeft
const TOP_START = ['bus','mini','classic','rad','vier','br','dow','wof','snap','xq','bord','veil','ub','rt','hs','kist','vals','boer','kroeg','hof'].map(k => [k]);
let TOPG = (() => { try{ const t = JSON.parse(localStorage.getItem('slokkie-top') || '[]'); return t.length ? t : TOP_START; }catch(e){ return TOP_START; } })();
// Bussen staat voor altijd bovenaan als meest gespeelde spel
const TOP_VAST = 'bus';
const topMode = () => { if(TOP_VAST && MODES[TOP_VAST]) return TOP_VAST; const byL = {}; Object.keys(MODES).forEach(k => byL[MODES[k].l] = k);
  for(const [l] of TOPG){ const k = MODES[l] ? l : byL[l]; if(k && !TOP_NIET.includes(k) && !vipEarly(k) && !anyLocked(k)) return k; } return 'vier'; };
function loadTop(){ fetch(ACC_API + '/top', {method:'POST', headers:{'content-type':'application/json'}, body:'{}'}).then(r => r.json()).then(d => {
  if(!d || !Array.isArray(d.top)) return; const was = TOPG.map(a => a[0]).join(); TOPG = d.top; try{ localStorage.setItem('slokkie-top', JSON.stringify(TOPG)); }catch(e){} if(TOPG.map(a => a[0]).join()!==was) render(); }).catch(() => {}); }
setTimeout(loadTop, 1500);
// aftellen naar de volgende grote update, alleen op het homescherm
const UPD_AT = Date.parse('2026-12-22T00:00:00+01:00');
const updLeft = () => { const t = Math.max(0, UPD_AT - Date.now()), d = Math.floor(t / 864e5), h = Math.floor(t / 36e5) % 24, m = Math.floor(t / 6e4) % 60, sec = Math.floor(t / 1e3) % 60, z = n => String(n).padStart(2, '0');
  return [[d, 'dagen'], [z(h), 'uur'], [z(m), 'min'], [z(sec), 'sec']]; };
const updCountdown = () => Date.now() >= UPD_AT ? '' : `<div class="updcd"><div class="updcd-t"><small>Nieuwe update</small><b>22 december</b><span>Het Hof, De Schatkist en De Veiling voor iedereen</span></div><div class="updcd-n">${updLeft().map(([v, l]) => `<span><b>${v}</b><i>${l}</i></span>`).join('')}</div></div>`;
setInterval(() => { const el = document.querySelector('.updcd-n'); if(!el) return; if(Date.now() >= UPD_AT){ render(); return; } updLeft().forEach(([v], i) => { const b = el.children[i] && el.children[i].firstChild; if(b && b.textContent!==String(v)) b.textContent = v; }); }, 1000);
function gameCard(k, on, act){
  const M = MODES[k], vl = vipLocked(k), pl = premLocked(k), early = vipEarly(k);
  const badge = vl && !premOpen(k) ? `<span class="gbadge vip"><img src="img/vipkoning.webp?v=1" alt="">VIP</span>`
    : vl || pl ? `<span class="gbadge prem"><img src="img/ridder.webp?v=1" alt="">Premium</span>`
    : early ? `<span class="gbadge early">${ic('star')}Vroeg</span>` : trialOk(k) ? `<span class="gbadge early">${ic('star')}1x gratis</span>` : '';
  const lock = vl || pl ? `<span class="glock">${ic('lock')}</span>` : '';
  const when = early ? `<span class="gvip ${vl ? (premOpen(k) ? 'prem' : 'vip') : 'mine'}">${vl ? (premOpen(k) ? 'Nu voor Premium en VIP' : 'Nu alleen voor VIP') : 'Jij speelt hem al'} · iedereen vanaf ${vipDate(M.vip)}</span>`
    : pl ? `<span class="gvip prem">Met Premium of VIP</span>` : trialOk(k) ? `<span class="gvip prem">Probeer 1 keer gratis</span>` : '';
  return `<button class="gcard ${on ? 'on' : ''} ${vl || pl ? 'locked' : ''} ${vl && !premOpen(k) ? 'isvip' : vl || pl ? 'isprem' : ''}" ${act} style="--tone:${M.tone}">${badge}${lock}${gArt(k)}${M.tag && !vl && !pl ? `<span class="gtag">${M.tag}</span>` : ''}<span class="gtick">${ic('check')}</span><span class="gtxt"><b class="${M.l.length > 12 && !M.l.includes(' ') ? 'long' : ''}">${M.l}</b>${gMeta(k)}<small>${M.d}</small>${when}</span></button>`;
}
// spellen als banners onder elkaar, per soort spel; nieuwe VIP-spellen bovenaan in de koninklijke zaal
// middeleeuws hangslot: dicht zonder Premium, open met Premium
const SLOT = open => `<svg viewBox="0 -6 40 52" aria-hidden="true"><path d="${open ? 'M12 21V5a8 8 0 0 1 16 0v1' : 'M12 21v-7a8 8 0 0 1 16 0v7'}" fill="none" stroke="#3a2a18" stroke-width="5.5" stroke-linecap="round"/><path d="${open ? 'M12 21V5a8 8 0 0 1 16 0v1' : 'M12 21v-7a8 8 0 0 1 16 0v7'}" fill="none" stroke="${open ? '#e9c56b' : '#8d8273'}" stroke-width="2.2" stroke-linecap="round"/><path d="M6 20h28a2 2 0 0 1 2 2v9c0 7.5-7 12.5-16 13.5C11 43.5 4 38.5 4 31v-9a2 2 0 0 1 2-2z" fill="${open ? '#e0ac45' : '#b8862a'}" stroke="#3a2a18" stroke-width="2.2" stroke-linejoin="round"/><path d="M5 20.5h30v4H5z" fill="${open ? '#c9973e' : '#8e5f16'}"/><circle cx="9.5" cy="28" r="1.6" fill="#3a2a18"/><circle cx="30.5" cy="28" r="1.6" fill="#3a2a18"/><circle cx="20" cy="30" r="3.2" fill="#2a1f14"/><path d="M18.4 31.5 17.6 38h4.8l-.8-6.5z" fill="#2a1f14"/></svg>`;
const POP = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7.5" r="4" fill="currentColor"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8z" fill="currentColor"/></svg>';
const KLOK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M12 7v5l3.5 2.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// een spel als banner: plaatje met naam en uitleg, spelers en duur op een plaatje eronder
function bannerCard(k, on, act, top){
  const M = MODES[k], m = GMETA[k] || [], prem = PREMIUM.modes.includes(k), dicht = prem && !isPrem() && !owns(k);
  const slot = prem ? `<span class="sbslot ${dicht ? 'dicht' : 'open'}">${SLOT(!dicht)}<i>${dicht ? (trialOk(k) ? '1x gratis' : 'Premium') : 'Premium'}</i></span>` : '';
  return `<button class="sbcard ${on ? 'on' : ''} ${dicht ? 'locked' : ''} ${top ? 'istop' : ''}" ${act} aria-label="${M.l}${dicht ? ', alleen met Premium' : ''}"><img src="img/ban/${k}.webp?v=1" alt="" width="900" height="205">${top ? `<span class="sbtop">${ic('crown')}Nr. 1 meest gespeeld</span>` : ''}${slot}<span class="sbplate">${on ? `${ic('check')}<b>Gekozen</b><i></i>` : ''}${POP}<b>${m[0]}-${m[1]}</b><i></i>${KLOK}<b>${m[2]} min</b></span></button>`;
}
// Winterspecial bovenaan de spellen, tot en met 6 januari. Daarna staat de Kerstquiz weer gewoon tussen de rest
const WINTER = {k:'xq', tot:Date.parse('2027-01-07T00:00:00+01:00')};
const winterOn = () => Date.now() < WINTER.tot;
const winterVak = kaart => `<section class="wint" aria-label="Winterspecial"><i class="wint-s" aria-hidden="true"></i><i class="wint-s b" aria-hidden="true"></i><div class="wint-h"><b>Proost op de winter</b><small>Hoeveel weet jij van drank en kerst? Te spelen tot en met 6 januari</small></div>${kaart}</section>`;
function gameList(act, sel, top){
  const pan = k => !role && ui.gpan===k ? gamePanel(k) : '';
  const wint = winterOn() && MODES[WINTER.k], all = ALLG().filter(k => k!==top && !(wint && k===WINTER.k)), nieuw = all.filter(k => vipEarly(k));
  // binnen elk blok op volgorde van hoe vaak ze gespeeld zijn (telling van de server), ongespeelde onderaan
  const naam = {Slokkie:'classic'}; Object.keys(MODES).forEach(k => naam[MODES[k].l] = k);
  const plek = {}; TOPG.forEach(([l], i) => { const k = MODES[l] ? l : naam[l]; if(k && !(k in plek)) plek[k] = i; });
  const opVolgorde = ks => ks.map((k, i) => [k, plek[k] ?? 999 + i]).sort((a, b) => a[1] - b[1]).map(a => a[0]);
  const sec = (t, sub, ks) => (ks = opVolgorde(ks)).length ? `<h3 class="sbcat" id="sec-${t.toLowerCase()}">${t}${sub ? `<small>${sub}</small>` : ''}</h3><div class="sblist">${ks.map(k => bannerCard(k, sel===k, act(k)) + pan(k)).join('')}</div>` : '';
  return (wint ? winterVak(bannerCard(WINTER.k, sel===WINTER.k, act(WINTER.k)) + pan(WINTER.k)) : '') + (top ? `<h3 class="sbcat gold" id="sec-top">${ic('crown')}Meest gespeeld</h3><div class="sblist">${bannerCard(top, sel===top, act(top), 1) + pan(top)}</div>` : '') + sec('Nieuw', 'VIP speelt ze nu al', nieuw) + sec('Gratis', 'Altijd te spelen', all.filter(k => !nieuw.includes(k) && !PREMIUM.modes.includes(k))) + sec('Premium', isPrem() ? 'Jij speelt ze allemaal' : 'Met Premium speel je ze allemaal', all.filter(k => !nieuw.includes(k) && PREMIUM.modes.includes(k)));
}
function catalog(sel){
  return gameList(k => `data-a="set" data-k="mode" data-v="${k}"`, sel);
}
const floaties = () => [['beer','f1'],['shots','f2'],['cards','f3'],['dice','f4']].map(([n,c]) => `<img class="fl ${c}" src="img/${n}.webp" alt="" aria-hidden="true">`).join('');
function viewAuth(){
  const ps = Object.values(profiles()).sort((a,b) => (b.used||0)-(a.used||0));
  const f = ui.form || (ui.form = {name:'', pass:'', avatar:''});
  const err = ui.err ? `<p class="err">${esc(ui.err)}</p>` : '';
  const top = (t, sub) => `<div class="atop"><button class="aback" data-a="authBack" aria-label="Terug">${ic('left')}</button><img src="logo.webp?v=4" alt="" width="56" height="50"></div><h2 class="atitle">${t}</h2><p class="asub">${sub}</p>`;
  if(ui.auth==='new'){
    return `<section class="auth aform">${top('Account maken', 'Kies een naam en een foto, dan kun je meteen spelen.')}
      <label class="avpick">${f.avatar ? `<img class="av xl" alt="" src="${f.avatar}">` : `<i class="av xl apick">${ic('camera')}</i>`}<span>${f.avatar ? 'Andere foto' : 'Foto kiezen'}</span><input type="file" accept="image/*" data-file="new" hidden></label>
      <div class="acard">
        <label class="lbl" for="pname">Naam</label>
        <input id="pname" class="inp" maxlength="16" autocomplete="username" placeholder="Bijv. Sanne" value="${esc(f.name)}">
        <label class="lbl" for="pmail">E-mailadres</label>
        <input id="pmail" class="inp" type="email" inputmode="email" maxlength="120" autocomplete="email" autocapitalize="off" spellcheck="false" placeholder="jij@voorbeeld.nl" value="${esc(f.email || '')}">
        <p class="mailnote">Om je wachtwoord terug te zetten en om je persoonlijk te mailen als dat nodig is. Geen reclame, tenzij je dat hieronder aanvinkt. <button class="alink" data-a="ckOpen">Privacy en cookies</button></p>
        <label class="lbl" for="ppass">Wachtwoord</label>
        <input id="ppass" class="inp" type="password" autocomplete="new-password" placeholder="Minstens 4 tekens" value="${esc(f.pass)}">
        <label class="lbl">Ik ben</label>
        <div class="seg">${['boy','girl'].map(g => `<button class="${f.gender===g ? 'on' : ''}" data-a="formGender" data-v="${g}">${GENL[g]}</button>`).join('')}</div>
        <div class="chks"><button class="chk ${f.adult ? 'on' : ''}" data-a="formAdult" role="checkbox" aria-checked="${!!f.adult}"><i>${ic('check')}</i><span>Ik ben 18 jaar of ouder</span></button><button class="chk ${f.news ? 'on' : ''}" data-a="formNews" role="checkbox" aria-checked="${!!f.news}"><i>${ic('check')}</i><span>Stuur me nieuws en acties per mail<small>Mag, hoeft niet. Uitzetten kan altijd onder Meer</small></span></button></div>
      </div>${err}${freeChips(ui.nameFree)}
      <button class="btn cream" data-a="doCreate" ${ui.busy ? 'disabled' : ''}>${ui.busy || 'Account maken'}</button>
      <p class="hint center">Al een account? <button class="alink" data-a="loginForm">Inloggen</button></p></section>`;
  }
  if(ui.auth==='login'){
    let h = `<section class="auth aform">${top('Welkom terug', 'Log in met je naam of e-mailadres en je wachtwoord, ook op een andere telefoon.')}`;
    if(ps.length) h += `<p class="lbl">Op deze telefoon</p><div class="aprofs">${ps.map(p => `<button data-a="pickProfile" data-id="${p.id}">${profAv(p,'lg')}<span>${esc(p.name)}</span></button>`).join('')}</div>`;
    return h + `<div class="acard">
        <label class="lbl" for="lname">Naam of e-mailadres</label>
        <input id="lname" class="inp" maxlength="120" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="Je naam of jij@voorbeeld.nl" value="${esc(f.name)}">
        <label class="lbl" for="lpass">Wachtwoord</label>
        <input id="lpass" class="inp" type="password" autocomplete="current-password" placeholder="Wachtwoord" value="${esc(f.pass)}">
      </div>${err}
      <button class="btn cream" data-a="doLoginName" ${ui.busy ? 'disabled' : ''}>${ui.busy || 'Inloggen'}</button>
      <p class="hint center"><button class="alink" data-a="forgotForm">Wachtwoord vergeten?</button></p>
      <p class="hint center">Nog geen account? <button class="alink" data-a="newProfile">Account maken</button></p></section>`;
  }
  if(ui.auth==='forgot'){
    if(ui.fsent) return `<section class="auth aform">${top('Check je mail', 'Bestaat er een account met deze naam of dit e-mailadres, dan staat er binnen een paar minuten een mail voor je klaar.')}
      <div class="acard"><p class="mailnote">Klik op de knop in de mail en kies een nieuw wachtwoord. De link werkt een uur. Niks gekregen? Kijk ook in je spam of ongewenste mail.</p></div>
      <button class="btn cream" data-a="loginForm">Terug naar inloggen</button></section>`;
    return `<section class="auth aform">${top('Wachtwoord vergeten', 'Vul je naam of e-mailadres in. Je krijgt een mail met een link om een nieuw wachtwoord te kiezen.')}
      <div class="acard"><label class="lbl" for="fwho">Naam of e-mailadres</label>
        <input id="fwho" class="inp" maxlength="120" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="Je naam of jij@voorbeeld.nl" value="${esc(f.who || '')}">
        <p class="mailnote">Heb je nooit een e-mailadres toegevoegd? Dan kan je wachtwoord niet worden teruggezet.</p></div>${err}
      <button class="btn cream" data-a="sendForgot" ${ui.busy ? 'disabled' : ''}>${ui.busy || 'Stuur me een link'}</button>
      <p class="hint center"><button class="alink" data-a="loginForm">Terug naar inloggen</button></p></section>`;
  }
  if(ui.auth==='reset'){
    const r = ui.reset || {};
    if(!r.name) return `<section class="auth aform">${top('Nieuw wachtwoord', r.err ? '' : 'Even kijken of je link nog werkt...')}${r.err ? `<p class="err">${esc(r.err)}</p><button class="btn cream" data-a="forgotForm">Nieuwe link aanvragen</button>` : ''}</section>`;
    return `<section class="auth aform">${top('Nieuw wachtwoord', 'Kies een nieuw wachtwoord voor ' + esc(r.name) + '. Je statistieken, vrienden en aankopen blijven bewaard.')}
      <div class="acard"><label class="lbl" for="rpass">Nieuw wachtwoord</label>
        <input id="rpass" class="inp" type="password" autocomplete="new-password" placeholder="Minstens 4 tekens" value="${esc(f.pass || '')}">
        <label class="lbl" for="rpass2">Nog een keer</label>
        <input id="rpass2" class="inp" type="password" autocomplete="new-password" placeholder="Zelfde wachtwoord" value="${esc(f.pass2 || '')}"></div>${err}
      <button class="btn cream" data-a="doReset" ${ui.busy ? 'disabled' : ''}>${ui.busy || 'Wachtwoord opslaan'}</button></section>`;
  }
  if(ui.auth && ui.auth.login){
    const p = profiles()[ui.auth.login];
    return `<section class="auth aform">${top('Hoi '+esc(p ? p.name : ''), 'Vul je wachtwoord in om verder te gaan.')}
      <div class="center">${profAv(p,'xl')}</div>
      <div class="acard"><label class="lbl" for="lpass">Wachtwoord</label>
        <input id="lpass" class="inp" type="password" autocomplete="current-password" placeholder="Wachtwoord" value="${esc(f.pass)}"></div>${err}
      <button class="btn cream" data-a="doLogin">Inloggen</button>
      <p class="hint center"><button class="alink" data-a="forgotForm">Wachtwoord vergeten?</button></p></section>`;
  }
  const ks = ALLG(), lo = Math.min(...ks.map(k => (GMETA[k] || [2])[0])), hi = Math.max(...ks.map(k => (GMETA[k] || [0, 2])[1]));
  const phone = (src, cls) => `<div class="wlph ${cls}"><img src="img/shot-${src}.webp?v=2" alt="" width="420" height="862" decoding="async"></div>`;
  return `<section class="auth astart wl">
    <div class="wltop">
      <div class="wlbg" aria-hidden="true"><video src="img/viering-3000.mp4?v=1" poster="img/viering-3000.jpg?v=1" autoplay muted loop playsinline preload="auto" width="854" height="480"></video></div>
      <header class="wlbar"><img src="logo.webp?v=4" alt="" width="40" height="36"><b>Slokske</b><button class="wllog" data-a="loginForm">Inloggen</button></header>
      <div class="wlcopy">
        <p class="wleye">De drankspel-app voor je vriendengroep</p>
        <h1 class="wlt">Drankspellen voor de <em>niet nuchtere</em> avonden</h1>
        <p class="wlsub">Iedereen speelt mee op zijn eigen telefoon. Geen kaarten, geen dobbelstenen, geen gedoe.</p>
      </div>
      <div class="wlphones" aria-hidden="true">${phone('home', 'l')}${phone('kies', 'm')}${phone('lobby', 'r')}</div>
      <ul class="wlfacts"><li><b>${ks.length}</b><span>spellen</span></li><li><b>Gratis</b><span>te spelen</span></li><li><b>${lo}-${hi}</b><span>spelers</span></li></ul>
    </div>
    <div class="wlend">
      <img class="wlk" src="img/vipkoning.webp" alt="" width="260" height="360" loading="lazy">
      <div><h2>Klaar voor de eerste ronde?</h2><p>Maak gratis een account en start vanavond nog je eerste spel</p></div>
    </div>
    <div class="wlcta">${err}<button class="btn cream" data-a="newProfile">Account maken</button><button class="btn ghost" data-a="loginForm">Ik heb al een account</button></div>
    ${langPick()}
    <p class="foot">Log op elke telefoon in met je naam en wachtwoord.<br>Een app van <a class="mdx" href="https://muldex.nl" target="_blank" rel="noopener">Muldex</a> · 18+ · Drink bewust</p></section>`;
}

