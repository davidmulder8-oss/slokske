'use strict';
/* ================= Effecten: elk moment een eigen animatie ================= */
let fxN = 0;
function fxLayer(){ let d = document.getElementById('fx'); if(!d){ d = document.createElement('div'); d.id = 'fx'; document.body.appendChild(d); } return d; }
function fxEl(cls, html, ms){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const e = document.createElement('div'); e.className = 'fx ' + cls; e.innerHTML = html || '';
  fxLayer().appendChild(e); setTimeout(() => e.remove(), ms); return e;
}
const rnd = (a, b) => a + Math.random()*(b - a);
// vonkjes die vanuit een punt wegschieten
function sparks(host, n, color, dist){
  for(let i=0;i<n;i++){
    const sp = document.createElement('i'); sp.className = 'spk';
    const ang = (i / n) * 360 + rnd(-8, 8);
    sp.style.setProperty('--a', ang+'deg'); sp.style.setProperty('--d', (dist * rnd(.8, 1.15))+'px');
    if(color) sp.style.background = color;
    host.appendChild(sp);
  }
}

// nieuwe ronde: dunne lijn schiet open, rondenummer en spelnaam schuiven erdoor
function fxRound(big, small, cls){
  fxEl('round ' + (cls || ''), `<div class="ri"><small>${esc(small || '')}</small><b>${esc(big)}</b><i class="ln"></i></div>`, 1300);
}

// drinken: een glas kantelt en loopt leeg, het aantal slokken vliegt naar je viltje
function fxDrink(n){
  const id = 'gc' + (++fxN);
  const glass = `<svg class="glass" viewBox="0 0 90 110" aria-hidden="true">
    <defs><clipPath id="${id}"><path d="M16 14h50l-6 82a6 6 0 0 1-6 5H28a6 6 0 0 1-6-5z"/></clipPath></defs>
    <g clip-path="url(#${id})"><g class="beer"><rect x="0" y="30" width="90" height="90" fill="#f2a541"/><rect x="0" y="30" width="90" height="10" fill="#f6d28b"/>
      <circle class="bb" cx="34" cy="90" r="2.2"/><circle class="bb b2" cx="48" cy="96" r="1.6"/><circle class="bb b3" cx="56" cy="84" r="2"/></g>
      <g class="foam"><circle cx="22" cy="28" r="9"/><circle cx="36" cy="24" r="11"/><circle cx="52" cy="26" r="10"/><circle cx="64" cy="29" r="8"/></g></g>
    <path d="M16 14h50l-6 82a6 6 0 0 1-6 5H28a6 6 0 0 1-6-5z" fill="none" stroke="#efe9de" stroke-width="3" stroke-linejoin="round"/>
    <path d="M64 36h8a10 10 0 0 1 10 10v14a10 10 0 0 1-10 10h-10" fill="none" stroke="#efe9de" stroke-width="3" stroke-linecap="round"/></svg>`;
  const e = fxEl('drink', `<div class="vig"></div><div class="dg">${glass}</div><b class="dn">+${n}</b><small class="dl">${n===1 ? 'slok' : 'slokken'}</small>`, 1900);
  if(!e) return;
  const num = e.querySelector('.dn'), m = $('.mine');
  if(m && num.animate){
    const r = m.getBoundingClientRect(), q = num.getBoundingClientRect();
    const dx = (r.left + r.width/2) - (q.left + q.width/2), dy = (r.top + r.height/2) - (q.top + q.height/2);
    num.animate([
      {transform:'translate(0,0) scale(.4)', opacity:0},
      {transform:'translate(0,0) scale(1.12)', opacity:1, offset:.18},
      {transform:'translate(0,0) scale(1)', opacity:1, offset:.55},
      {transform:`translate(${dx}px,${dy}px) scale(.25)`, opacity:.9, offset:.92},
      {transform:`translate(${dx}px,${dy}px) scale(.2)`, opacity:0}
    ].map(f => Object.assign(f, {easing:'cubic-bezier(.22,1,.36,1)'})), {duration:1700, easing:'linear', fill:'both'});
    setTimeout(() => { const mm = $('.mine'); if(mm){ mm.classList.remove('gulp'); void mm.offsetWidth; mm.classList.add('gulp'); } }, 1560);
  }
}

// veilig: een cirkel tekent zichzelf, dan het vinkje, dan vonkjes
function fxSafe(label){
  const e = fxEl('safe', `<div class="sf"><svg viewBox="0 0 64 64" aria-hidden="true"><circle class="c" cx="32" cy="32" r="28"/><path class="k" d="M20 33l8 8 16-17"/></svg><b>${esc(label || 'Veilig')}</b></div>`, 1500);
  if(e) setTimeout(() => sparks(e.querySelector('.sf'), 10, '#8fd6a8', 70), 380);
}

// uitdelen: een slok schiet vanaf je vinger omhoog naar de ander
function fxGive(x, y){
  if(x==null){ x = innerWidth/2; y = innerHeight*.6; }
  const e = fxEl('give', '', 1100); if(!e) return;
  for(let i=0;i<3;i++){
    const d = document.createElement('i'); d.className = 'drop';
    d.innerHTML = '<svg viewBox="0 0 20 26" aria-hidden="true"><path d="M10 1C10 1 2 11 2 16.5a8 8 0 0 0 16 0C18 11 10 1 10 1z"/></svg>';
    d.style.left = x+'px'; d.style.top = y+'px'; e.appendChild(d);
    const dx = rnd(-70, 70), up = rnd(140, 220);
    d.animate([
      {transform:'translate(-50%,-50%) scale(.3)', opacity:0},
      {transform:`translate(calc(-50% + ${dx*.5}px), calc(-50% - ${up*.7}px)) scale(1)`, opacity:1, offset:.45},
      {transform:`translate(calc(-50% + ${dx}px), calc(-50% - ${up}px)) scale(.6)`, opacity:0}
    ], {duration:820, delay:i*90, easing:'cubic-bezier(.22,1,.36,1)', fill:'both'});
  }
  const b = document.createElement('b'); b.className = 'gv'; b.textContent = '+1'; b.style.left = x+'px'; b.style.top = y+'px'; e.appendChild(b);
}

// startsignaal: schokgolf vanuit het midden
function fxGo(){ fxEl('go', '<i class="ring"></i><i class="ring r2"></i><i class="ring r3"></i>', 1000); }

// laatste seconden: een ring tikt weg rond de timer
function fxTick(el){
  if(!el) return; const r = el.getBoundingClientRect(); if(!r.width) return;
  const e = fxEl('tick', '<i></i>', 700); if(!e) return;
  const i = e.firstChild; i.style.left = (r.left + r.width/2)+'px'; i.style.top = (r.top + r.height/2)+'px';
}

// iemand komt binnen: rimpeling rond zijn naam
function fxJoin(){
  const chips = document.querySelectorAll('#app .chips .chip'); const c = chips[chips.length - 1]; if(!c) return;
  const r = c.getBoundingClientRect(); const e = fxEl('join', '<i></i>', 900); if(!e) return;
  const i = e.firstChild; i.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
}

// onthulling: lichtbundel vanuit het midden
function fxReveal(){ const e = fxEl('reveal', '<i class="glow"></i><i class="rays"></i>', 1200); }

// winnaar: stralen achter het scherm en gouden confetti
function fxWin(){ fxEl('win', '<i class="rays"></i>', 3200); confetti(42); }

// uit de bus: de bus rijdt het scherm over
function fxBus(){
  const e = fxEl('busfx', `<div class="road"><div class="bus">${ic('bus')}<i class="puff"></i><i class="puff p2"></i><i class="puff p3"></i></div></div><b>Uit de bus</b>`, 2300);
  confetti(24);
}

// knoppen: een rimpeling vanaf je vinger, binnen de vorm van de knop
function fxPress(btn, x, y){
  const r = btn.getBoundingClientRect(); if(!r.width) return;
  const e = fxEl('press', '<i></i>', 650); if(!e) return;
  e.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(btn).borderRadius}`;
  const i = e.firstChild, size = Math.max(r.width, r.height) * 2.2;
  i.style.cssText = `left:${x - r.left}px;top:${y - r.top}px;width:${size}px;height:${size}px`;
  if(btn.matches('.btn.cream, .btn.green, .bigopt, .chip.self')) i.classList.add('dk');
}
function roundTitle(){
  const r = S.r || {};
  if(S.mode==='bus'){
    const st = S.bus && S.bus.stage;
    if(st==='guess') return ['Vraag '+S.n, (BUSQ[S.n-1] || {}).t || 'Bussen'];
    if(st==='pyr') return ['Rij '+Math.max(1, S.n-4), 'De piramide'];
    return ['De bus', S.bus && S.bus.driver ? nm(S.bus.driver)+' moet erin' : ''];
  }
  if(S.mode==='bord') return S.bd && S.bd.ti===0 && !r.extra && r.st==='roll' ? ['Ronde '+S.bd.round, 'Drinkopoly'] : null;
  if(S.mode==='br') return S.n===1 ? ['Bier Roulette', 'Zet zes glazen klaar'] : null;
  if(S.mode==='rt') return r.type==='rt' && r.turn==='a' && r.stage==='ready' ? [r.label, nm(r.a) + ' tegen ' + nm(r.b)] : null;
  if(S.mode==='ub') return r.fresh ? ['U-boot '+S.n, 'Zet een nieuwe U-boot klaar'] : null;
  if(S.mode==='vier') return r.first && S.vk ? ['Vierkant '+S.vk.sq, 'Vier Kanten'] : null;
  const lab = (TYPES[r.type] || MINI[r.type] || {}).l || (MODES[S.mode] || {}).l || '';
  const word = S.mode==='wof' ? 'Vraag' : S.mode==='dow' ? 'Beurt' : 'Ronde';
  return [word+' '+S.n, S.mode==='dow' && r.who ? nm(r.who) : lab];
}
function toast(t){ const el=$('#toast'); el.textContent=t; el.classList.add('show'); clearTimeout(toast.t); toast.t=setTimeout(()=>el.classList.remove('show'), 2600); }

