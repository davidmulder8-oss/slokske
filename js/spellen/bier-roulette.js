'use strict';
/* ---------- Bier Roulette ---------- */
const BR_GLAS = 5;   // een leeg gedronken glas telt in de stand als 5 slokken
const BR_ROLL = 1100; // zo lang rolt de dobbelsteen
const PIPS = {1:[4], 2:[0,8], 3:[0,4,8], 4:[0,2,6,8], 5:[0,2,4,6,8], 6:[0,2,3,5,6,8]};
const pips = n => Array.from({length:9}, (_, i) => `<i class="${(PIPS[n]||[]).includes(i) ? 'on' : ''}"></i>`).join('');
const dieHtml = (n, cls='') => `<div class="die ${cls}" data-v="${n||0}">${pips(n)}</div>`;
const glassHtml = (n, full, cls='') => `<div class="bg ${full ? 'full' : ''} ${cls}"><div class="gl"><i class="beer"></i></div><b>${n}</b></div>`;
function brStart(){ S.br = {full:[0,0,0,0,0,0], turn:-1}; S.total = S.set.rounds; brTurn(); }
function brTurn(){
  if(S.n >= S.total){ goEnd(); return; }
  S.n++;
  const B = S.br; B.turn = nextOn(B.turn);
  const who = S.players[B.turn].id;
  S.r = {type:'br', t0:Date.now(), who, st:'roll', ids:active().map(p => p.id)};
  S.res = null; S.phase = 'play';
  bucket(`Worp ${S.n} · ${nm(who)}`, '');
  push();
}
function brAct(id, v){
  const r = S.r, B = S.br; if(!r || r.type!=='br' || r.st!=='roll' || v!=='roll') return;
  if(id!==r.who && !(id===myId && proxy())) return;
  const d = 1 + Math.floor(Math.random()*6);
  r.d = d; r.st = 'shown'; r.key = S.gid+'-'+S.n; r.revealAt = Date.now() + BR_ROLL;
  if(B.full[d-1]){
    B.full[d-1] = 0; r.out = 'drink';
    const n = addSips(r.who, BR_GLAS); r.n = n; r.capped = n < BR_GLAS;
    if(S.cm) S.cm.note = `${nm(r.who)} gooit ${d}: glas ${d} leegdrinken`;
  } else {
    B.full[d-1] = 1; r.out = 'fill';
    if(S.cm) S.cm.note = `${nm(r.who)} gooit ${d}: glas ${d} vullen`;
  }
  r.full = B.full.slice();
  push();
}
const BRSEEN = new Set(), BRRUN = new Set();
function viewBr(r){
  const B = S.br; if(!B) return '';
  const isMe = r.who===myId, host = proxy(), shown = r.st==='shown';
  const pend = shown && !BRSEEN.has(r.key) && !calm();
  const full = shown ? r.full : B.full;
  let h = `<div class="rhead"><span class="pill">${ic('dice')} Bier Roulette</span><span class="pill">Worp ${S.n}/${S.total}</span></div>`;
  h += `<div class="br ${pend ? 'pend' : ''}" ${shown ? `data-brk="${r.key}"` : ''}>`;
  h += dieHtml(shown ? r.d : 5, shown ? '' : 'idle');
  h += `<div class="bglasses">${full.map((f, i) => glassHtml(i+1, f, shown && r.d===i+1 ? 'tgt '+(r.out==='fill' ? 'fill' : 'drain') : '')).join('')}</div>`;
  const cnt = full.filter(Boolean).length;
  h += `<p class="sub center brcnt">${cnt} van 6 glazen vol</p>`;
  if(!shown){
    h += `<div class="vwho center">${av(r.who)}<b>${isMe ? 'Jij bent' : esc(nm(r.who))+' is'} aan de beurt</b></div>`;
    if(isMe || host){
      if(!isMe) h += `<p class="sub center">Als VIP-host kun je gooien namens ${esc(nm(r.who))}.</p>`;
      h += `<button class="bigopt o-org wide" data-a="ans" data-v="roll">${ic('dice')} Gooi de dobbelsteen</button>`;
    } else h += waitBox(`${esc(nm(r.who))} gooit`, 'Leeg glas: vullen. Vol glas: leegdrinken.');
  } else {
    h += `<div class="brout">`;
    if(r.out==='fill') h += `<div class="me green"><div class="row"><div class="big">${r.d}</div><div><b>Glas ${r.d} vullen</b><small>${isMe ? 'Je gooit' : esc(nm(r.who))+' gooit'} ${r.d}. Het glas was leeg, dus vul het met bier. Niemand drinkt.</small></div></div></div>`;
    else h += `<div class="me red"><div class="row"><div class="big">${r.d}</div><div><b>${isMe ? 'Drink glas '+r.d+' leeg' : esc(nm(r.who))+' drinkt glas '+r.d+' leeg'}</b><small>${r.capped ? DRV+' Rustig aan: maximum bereikt. ' : ''}Het glas stond al vol. Daarna is het weer leeg. In de stand telt dit als ${BR_GLAS} slokken.</small></div></div></div>`;
    h += `</div>`;
  }
  return h + `</div>`;
}
// dobbelsteen laten rollen, daarna het glas vullen of leeg laten lopen
function brFx(a){
  a.querySelectorAll('.br.pend').forEach(el => {
    const k = el.dataset.brk; if(BRRUN.has(k)) return; BRRUN.add(k);
    const cur = sel => document.querySelector(`#app .br[data-brk="${k}"]${sel||''}`);
    sfx('dice');
    let t = 0;
    const iv = setInterval(() => {
      const d = cur(' .die'); if(d) d.innerHTML = pips(1 + Math.floor(Math.random()*6));
      if((t += 90) >= BR_ROLL - 100){
        clearInterval(iv); BRSEEN.add(k); BRRUN.delete(k);
        const b = cur(); if(!b) return;
        const dd = b.querySelector('.die'); if(dd) dd.innerHTML = pips(+dd.dataset.v);
        b.classList.remove('pend'); b.classList.add('go'); sfx(S.r && S.r.out==='drink' ? 'flip' : 'safe');
      }
    }, 90);
  });
}

