'use strict';
/* ---------- Vier Kanten ---------- */
// 16 kaarten in een vierkant van 5 bij 5: plek 0 is linksboven, daarna met de klok mee
const VK_POS = [[0,0],[0,1],[0,2],[0,3],[0,4],[1,4],[2,4],[3,4],[4,4],[4,3],[4,2],[4,1],[4,0],[3,0],[2,0],[1,0]];
const VK_CORNERS = [0,4,8,12];
// je kiest zelf een dichte kaart die naast een open kaart ligt. Eén open buur: hoger of lager. Twee open buren: binnen of buiten
const vkNb = i => [(i + 15) % 16, (i + 1) % 16];
const vkCan = i => !S.vk.open[i] && vkNb(i).some(j => S.vk.open[j]);
const vkSquares = () => Math.max(1, Math.min(3, +((S.set && S.set.vk) || 1)));
function vierStart(){
  S.vk = {sq:0, turn:-1, deck:[], cards:[], open:[], cur:null, streak:0};
  S.total = 12 * vkSquares();
  vkTurn();
}
function vkSquare(){
  const V = S.vk;
  V.sq++; V.deck = newDeck(1);
  V.cards = []; while(V.cards.length<16){ const c = V.deck.pop(); if(!V.cards.includes(c)) V.cards.push(c); }
  V.open = V.cards.map((c, i) => VK_CORNERS.includes(i));
  V.lay = V.cards.map(() => 0);
}
// de open kaarten die aan elkaar vastzitten (langs de rand), samen met kaart pos
function vkChain(pos){
  const V = S.vk, out = [pos];
  if(V.open.every(Boolean)) return V.open.map((o, i) => i);
  for(let i = (pos + 15) % 16; V.open[i] && i!==pos; i = (i + 15) % 16) out.push(i);
  for(let i = (pos + 1) % 16; V.open[i] && i!==pos && !out.includes(i); i = (i + 1) % 16) out.push(i);
  return out;
}
// fout geraden: de kaarten die aan elkaar vastzaten krijgen een nieuwe kaart, dicht. Een hoek krijgt een nieuwe open kaart, zodat je daar weer vanaf kunt spelen
function vkRelay(chain){
  const V = S.vk;
  (chain || []).forEach(i => { if(!V.deck.length) V.deck = newDeck(1); V.cards[i] = V.deck.pop(); V.lay[i] = (V.lay[i]||0) + 1; V.open[i] = VK_CORNERS.includes(i); });
}
const vkFull = () => S.vk.open.every(Boolean);
function vkNextPlayer(){
  const list = S.players; if(!list.length) return myId;
  let i = S.vk.turn;
  for(let k=0;k<list.length;k++){ i = (i+1) % list.length; if(list[i].on){ S.vk.turn = i; return list[i].id; } }
  S.vk.turn = 0; return list[0].id;
}
const vkOpenCount = () => S.vk.open.filter(Boolean).length;
function vkTurn(){
  const V0 = S.vk;
  let first = false;
  if(S.r && S.r.type==='vk' && S.r.ok===false && S.r.fail) vkRelay(S.r.fail.chain);
  // vierkant vol open: volgend vierkant of klaar
  if(!V0.cards.length || vkFull()){ if(V0.sq >= vkSquares()){ goEnd(); return; } vkSquare(); first = true; }
  S.n++;
  const k = S.n - 1;
  S.total = S.n - 1 + V0.open.filter(o => !o).length + 12 * (vkSquares() - V0.sq);
  // je blijft aan de beurt tot je twee kaarten achter elkaar goed hebt, dan gaat de pot naar de volgende
  const V = S.vk, cp = V.cur && P(V.cur);
  if(!(cp && cp.on && V.streak < 2)){ V.cur = vkNextPlayer(); V.streak = 0; }
  const who = V.cur, t0 = Date.now();
  S.r = {type:'vk', t0, k, first, pos:null, kind:null, ref:[], who, st:'pick', streak:V.streak, ids:active().map(p => p.id)};
  S.res = null; S.phase = 'play';
  bucket(`Kaart ${k+1} · ${nm(who)}`, vkQuestion(S.r));
  push();
}
function vkQuestion(r){
  if(r.st==='pick') return 'Tik op een dichte kaart naast een open kaart';
  const V = S.vk, a = cardName(V.cards[r.ref[0]]);
  return r.kind==='hl' ? `Hoger of lager dan ${a}?` : `Binnen of buiten ${a} en ${cardName(V.cards[r.ref[1]])}?`;
}
function vkAct(id, v){
  const r = S.r, V = S.vk; if(!r || r.type!=='vk') return;
  if(id!==r.who && !(id===myId && proxy())) return;
  // eerst kiezen welke kaart je speelt
  if(r.st==='pick'){
    const i = +String(v).replace('pick:', '');
    if(!/^pick:\d+$/.test(String(v)) || i<0 || i>15 || !vkCan(i)) return;
    const on = vkNb(i).filter(j => V.open[j]);
    r.pos = i; r.ref = on; r.kind = on.length===2 ? 'bb' : 'hl'; r.st = 'guess';
    push(); return;
  }
  if(r.st!=='guess') return;
  const ok1 = r.kind==='hl' ? ['hoger','lager'] : ['binnen','buiten']; if(!ok1.includes(v)) return;
  const x = cv(V.cards[r.pos]);
  let ok;
  if(r.kind==='hl'){ const p = cv(V.cards[r.ref[0]]); ok = v==='hoger' ? x>p : x<p; }
  else { const a = cv(V.cards[r.ref[0]]), b = cv(V.cards[r.ref[1]]), lo = Math.min(a,b), hi = Math.max(a,b); ok = v==='binnen' ? (x>lo && x<hi) : (x<lo || x>hi); }
  V.open[r.pos] = true;
  r.v = v; r.ok = ok; r.st = 'shown';
  // automatisch door: goed na 2,5 seconde, fout na 4,5 zodat er tijd is om te drinken
  r.autoAt = Date.now() + (ok ? 2500 : 4500);
  V.streak = ok ? V.streak + 1 : 0; r.streak = V.streak;
  if(V.streak >= 2){ const L = S.players; r.pass = null; for(let j=1;j<=L.length;j++){ const p = L[(V.turn + j) % L.length]; if(p && p.on){ r.pass = p.id; break; } } }
  if(!ok){
    const chain = vkChain(r.pos), want = sip(chain.length), n = addSips(r.who, want);
    r.fail = {open:chain.length, chain, n, capped:n<want};
    if(S.cm) S.cm.note = `${nm(r.who)} fout bij ${cardName(V.cards[r.pos])}: ${n} ${sl(n)}`;
  } else if(S.cm) S.cm.note = `${nm(r.who)} goed bij ${cardName(V.cards[r.pos])}`;
  push();
}
function viewVk(r){
  const V = S.vk; if(!V || !V.cards.length) return '';
  const isMe = r.who===myId, host = proxy();
  let h = `<div class="rhead"><span class="pill">${ic('cards')} Vier Kanten</span><span class="pill">${vkSquares()>1 ? 'Vierkant '+V.sq+' · ' : ''}${V.open.filter(Boolean).length}/16 open</span></div>`;
  const cells = VK_POS.map(([row, col], i) => {
    const open = V.open[i], tgt = i===r.pos, ref = r.ref.includes(i);
    const cls = (tgt && r.st==='shown' ? (r.ok ? 'vok' : 'vko') : '') + (ref && r.st==='guess' ? ' hl' : '');
    const pick = r.st==='pick' && vkCan(i);
    const corner = VK_CORNERS.includes(i);
    const lay = (V.lay && V.lay[i]) || 0;
    const dl = open ? (lay ? `pot:vn${S.gid}${V.sq}-${i}-${lay}` : corner ? `pot:vc${S.gid}${V.sq}-${i}` : `self:vf${S.gid}${V.sq}-${i}`) : `pot:vd${S.gid}${V.sq}-${i}`;
    const card = cardHtml(open ? V.cards[i] : null, cls, '', dl);
    if(pick && (isMe || host)) return `<button class="vcell vpick" data-a="ans" data-v="pick:${i}" aria-label="Speel deze kaart" style="grid-area:${row+1}/${col+1}">${card}</button>`;
    return `<div class="vcell ${tgt && r.st==='guess' ? 'tgt' : ''} ${pick ? 'vcan' : ''}" style="grid-area:${row+1}/${col+1}">${card}</div>`;
  }).join('');
  let nextCost = 0;
  if(r.st==='guess'){ const was = V.open[r.pos]; V.open[r.pos] = true; nextCost = sip(vkChain(r.pos).length); V.open[r.pos] = was; }
  const dots = n => `<span class="vdots">${[0,1].map(i => `<i class="${i<n ? 'on' : ''}"></i>`).join('')}</span>`;
  let mid = `${potHtml(V.deck.length)}<div class="vwho">${av(r.who)}<b>${isMe ? 'Jij' : esc(nm(r.who))}</b>${dots(r.st==='shown' ? Math.min(2, r.streak) : r.streak)}</div>`;
  if(r.st==='pick') mid += `<p class="vq">${isMe || host ? 'Kies je kaart' : esc(nm(r.who)) + ' kiest een kaart'}</p><small class="vcost">Fout kost een slok per open kaart die eraan vastzit</small>`;
  if(r.st==='guess') mid += `<p class="vq">${vkQuestion(r)}</p><small class="vcost">Fout kost nu ${nextCost} ${sl(nextCost)}</small>`;
  const passTxt = r.st==='shown' ? (r.streak>=2 ? (r.pass ? `Twee goed: de pot gaat naar ${r.pass===myId ? 'jou' : esc(nm(r.pass))}` : 'Twee goed achter elkaar') : r.ok ? (isMe ? 'Nog één goed en je geeft de pot door' : 'Nog één goed en de pot gaat door') : (isMe ? 'Je blijft aan de beurt' : esc(nm(r.who))+' blijft aan de beurt')) : '';
  if(r.st==='shown'){
    const f = r.fail;
    mid += `<p class="vq ${r.ok ? 'ok' : 'ko'}">${r.ok ? 'Goed geraden' : 'Fout geraden'}</p>`;
    if(f) mid += `<b class="vbig">${f.n}</b><small class="vcost">${isMe ? sl(f.n)+' drinken' : esc(nm(r.who))+' drinkt'}${f.capped ? ', maximum bereikt' : ''}<br>${f.open} ${f.open===1 ? 'kaart' : 'kaarten'} aan elkaar, die gaan dicht</small>`;
    else mid += `<small class="vpass">${r.v==='hoger' ? 'Hoger' : r.v==='lager' ? 'Lager' : r.v==='binnen' ? 'Binnen' : 'Buiten'}: ${cardName(V.cards[r.pos])}</small>`;
    mid += `<small class="vpass">${passTxt}</small>`;
  }
  h += `<div class="vk">${cells}<div class="vmid">${mid}</div></div>`;
  if(r.st==='pick'){
    if(isMe || host) h += `<p class="sub center">${isMe ? 'Jij kiest' : 'Als VIP-host kies je namens ' + esc(nm(r.who))}: tik op een van de oplichtende kaarten. Ligt er aan twee kanten een open kaart, dan wordt het binnen of buiten.</p>`;
    else h += waitBox(`${esc(nm(r.who))} kiest een kaart`, 'Tik straks zelf op een dichte kaart naast een open kaart');
  }
  if(r.st==='guess'){
    if(isMe || host){
      if(!isMe) h += `<p class="sub center">Als VIP-host kun je kiezen namens ${esc(nm(r.who))}.</p>`;
      const o = r.kind==='hl' ? [['hoger', ic('up')+' Hoger', 'o-org'], ['lager', ic('down')+' Lager', 'o-blue']] : [['binnen', 'Binnen', 'o-org'], ['buiten', 'Buiten', 'o-blue']];
      h += `<div class="two" style="grid-template-columns:1fr 1fr">${o.map(([v, l, c]) => `<button class="bigopt ${c}" data-a="ans" data-v="${v}">${l}</button>`).join('')}</div>`;
      h += `<p class="sub center">${r.kind==='hl' ? 'Gelijk is fout.' : 'Binnen is ertussenin. Gelijk aan een van de twee is fout.'}</p>`;
    } else h += waitBox(`${esc(nm(r.who))} is aan de beurt`, vkQuestion(r));
  }
  return h;
}

