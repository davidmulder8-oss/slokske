'use strict';
/* ---------- ronde ---------- */
function rkey(){ const r = S && S.r; return r ? r.type+'-'+r.t0+'-'+(r.stage||'')+'-'+(r.sub||'') : ''; }
function myAns(){
  const r = S.r; if(!r) return null;
  if(r.ans && r.ans[myId]) return r.ans[myId];
  return ui.sent && ui.sent.k===rkey() ? ui.sent : null;
}
function head(label, r, from){
  if(!r.dl) return `<div class="rhead"><span class="pill">${label}</span></div>`;
  const tot = r.dl - (from || r.t0);
  return `<div class="rhead"><span class="pill">${label}</span><span class="tnum disp" data-dl="${r.dl}"></span></div><div class="tbar"><i data-dl="${r.dl}" data-tot="${tot}"></i></div>`;
}
function countLine(r){
  const elig = r.ids.filter(id => { const p = P(id); return p && p.on; });
  const done = elig.filter(id => r.ans[id]).length;
  return `<p class="count">${done}/${elig.length} gekozen</p>`;
}
function waitBox(title, extra){
  return `<div class="waitbox"><div class="spinner"></div><b>${title || 'Antwoord binnen'}</b><span>${extra || 'Wachten op de rest…'}</span></div>`;
}
function wheelHtml(ids, who, start){
  const n = Math.max(1, ids.length), seg = 360/n;
  const grad = ids.map((id,i) => `${(P(id)||{}).color || '#777'} ${i*seg}deg ${(i+1)*seg}deg`).join(',');
  const i = Math.max(0, ids.indexOf(who));
  const end = 360*6 - (i+0.5)*seg;
  const el = Math.max(0, Math.min(3800, hnow() - start));
  return `<div class="wheelwrap"><div class="pointer"></div>
    <div class="wheel" style="--end:${end}deg;background:conic-gradient(${grad});animation-delay:-${Math.round(el/100)*100}ms">
      ${ids.map((id,k) => `<span style="transform:rotate(${(k+0.5)*seg}deg)"><b>${ini(nm(id))}</b></span>`).join('')}
    </div><div class="hub">${art('beer')}</div></div>`;
}

function viewPlay(){
  const r = S.r; if(!r) return '';
  if(r.type==='pyr') return viewPyr();
  if(r.type==='ride') return viewRide();
  if(r.type==='vk') return viewVk(r);
  if(r.type==='br') return viewBr(r);
  if(r.type==='bd') return viewBd(r);
  if(r.type==='ub') return viewUb(r);
  if(r.type==='rad') return viewRad(r);
  if(r.type==='bq') return viewBusQ(r);
  if(r.type==='dow') return viewDow(r);
  if(r.type==='boer') return viewBoer(r);
  if(r.type==='snap') return viewSnap(r);
  if(r.type==='rt') return viewRt(r);
  if(NEWG[r.type]) return NEWG[r.type].view(r);
  if(MINI[r.type] || r.type==='wof') return viewMini(r);
  const T = TYPES[r.type];
  const inR = r.ids.includes(myId);
  const mine = inR ? myAns() : null;
  let h = head(`${T.e} ${T.l}`, r.type==='bom' ? {} : r);
  if(r.type==='wheel') return h + wheelHtml(r.ids, r.who, r.t0) + `<p class="count">Het slokkenrad draait…</p>`;
  if(!inR) return h + waitBox('Even wachten', 'Je doet vanaf de volgende ronde mee.');
  if(r.type==='bom'){
    const mijn = r.holder===myId, sp = Math.max(.2, .9 - r.passes * .07 - (hnow() - r.t0) / 40000);
    h += `<div class="bom ${mijn ? 'mijn' : ''}" style="--sp:${sp.toFixed(2)}s"><div class="bom-bal"></div><i class="bom-lont"></i><i class="bom-vonk"></i></div>`;
    return h + (mijn ? `<button class="bigopt o-red bompass" data-a="ans" data-v="pass">${ic('fire')} Gooi door!</button><p class="sub center">Snel, voor hij ontploft</p>`
      : `<div class="turn" style="margin-top:6px">${av(r.holder)}<span>${esc(nm(r.holder))} heeft de bom</span></div><p class="sub center">Hoop maar dat hij niet bij jou komt</p>`);
  }
  if(r.type==='kent'){
    const ik = r.who===myId;
    h += ik ? `<p class="pre">Jij ligt onder het vergrootglas</p><div class="q">Wat kies jij?</div><p class="sub">De rest raadt wat jij kiest. Weet niemand het, dan deel jij uit.</p>`
      : `<p class="pre">Hoe goed ken je ${esc(nm(r.who))}?</p><div class="q">Wat kiest ${esc(nm(r.who))}?</div>`;
    h += mine ? waitBox(esc(r.opts[mine.v])) : `<div class="two"><button class="bigopt o-org" data-a="ans" data-v="0">${esc(r.opts[0])}</button><div class="vs">of</div><button class="bigopt o-blue" data-a="ans" data-v="1">${esc(r.opts[1])}</button></div>`;
    return h + countLine(r);
  }
  if(r.type==='hl'){
    h += `<p class="pre center">Is de volgende kaart hoger of lager?</p><div class="hlkaart">${cardHtml(r.card, 'big')}<div class="hlvraag">?</div></div>`;
    h += mine ? waitBox(mine.v ? 'Lager' : 'Hoger') : `<div class="two two-h"><button class="bigopt o-green" data-a="ans" data-v="0">${ic('up')} Hoger</button><button class="bigopt o-red" data-a="ans" data-v="1">${ic('down')} Lager</button></div><p class="sub center">Gelijke kaart? Dan drinkt iedereen 1.</p>`;
    return h + countLine(r);
  }
  if(r.type==='duel'){
    const ik = myId===r.a || myId===r.b, tegen = myId===r.a ? r.b : r.a;
    h += `<div class="duelkop">${av(r.a, 'lg')}<b>VS</b>${av(r.b, 'lg')}</div><p class="center duelnm">${esc(nm(r.a))} tegen ${esc(nm(r.b))}</p>`;
    if(ik) h += `<div class="q">${esc(r.q)}</div>` + (mine ? waitBox('Antwoord binnen', `Hopelijk ben je sneller dan ${esc(nm(tegen))}`) : `<div class="tiles">${r.opts.map((o,i) => `<button class="tile k${i}" data-a="ans" data-v="${i}">${SHAPES[i]}<span>${esc(o)}</span></button>`).join('')}</div>`);
    else h += `<div class="q">Wie wint het duel?</div><p class="sub">De vraag: ${esc(r.q)}</p>` + (mine ? waitBox(`Je gokt op ${esc(nm(mine.v))}`, 'Fout gegokt is 1 slok.') : `<div class="pgrid">${[r.a, r.b].map(id => `<button class="pbtn" data-a="ans" data-v="${id}">${av(id)}<span>${vn(id)}</span></button>`).join('')}</div>`);
    return h + countLine(r);
  }
  if(r.type==='quiz'){
    h += `<div class="q">${esc(r.q)}</div>`;
    if(mine) h += `<div class="tiles"><div class="tile k${mine.v}" style="grid-column:1/-1;min-height:80px">${SHAPES[mine.v]}<span>${esc(r.opts[mine.v])}</span></div></div>` + waitBox();
    else h += `<div class="tiles">${r.opts.map((o,i) => `<button class="tile k${i}" data-a="ans" data-v="${i}">${SHAPES[i]}<span>${esc(o)}</span></button>`).join('')}</div>`;
  } else if(r.type==='likely'){
    h += `<p class="pre">Wie is het meest waarschijnlijk om…</p><div class="q">${esc(r.q)}?</div>`;
    if(mine) h += waitBox('Gestemd', `Je stemde op ${esc(nm(mine.v))}. Wachten op de rest…`);
    else h += `<div class="pgrid">${r.ids.map(id => `<button class="pbtn" data-a="ans" data-v="${id}">${av(id)}<span>${vn(id)}</span></button>`).join('')}</div>`;
  } else if(r.type==='never'){
    h += `<p class="pre">Ik heb nog nooit…</p><div class="q">${esc(r.q)}</div>`;
    if(mine) h += waitBox(mine.v===0 ? 'Wel gedaan' : 'Nooit gedaan');
    else h += `<div class="two"><button class="bigopt o-red" data-a="ans" data-v="0">${ic('beer')} Wel gedaan</button><button class="bigopt o-green" data-a="ans" data-v="1">${ic('check')} Nooit gedaan</button></div>`;
  } else if(r.type==='tot'){
    h += `<div class="q center" style="margin-top:20px">Dit of dat?</div>`;
    if(mine) h += waitBox(esc(r.opts[mine.v]), 'De kleinste groep drinkt. Wachten op de rest…');
    else h += `<div class="two"><button class="bigopt o-org" data-a="ans" data-v="0">${esc(r.opts[0])}</button><div class="vs">of</div><button class="bigopt o-blue" data-a="ans" data-v="1">${esc(r.opts[1])}</button></div>`;
  } else if(r.type==='tap'){
    const go = hnow() >= r.goAt;
    if(mine) h += `<button class="tapbtn done">${mine.early ? 'Te vroeg' : 'Getikt'}</button>`;
    else h += `<button class="tapbtn ${go?'go':'wait'}" data-tap="1">${go ? 'TIK' : 'Wacht…'}</button>`;
    h += `<p class="sub center">Tik zodra de knop groen wordt. Te vroeg is 1 slok, de laatste drinkt 2.</p>`;
  }
  return h + countLine(r);
}

// extra tijd voor de ronde-intro bij de nieuwe Slokske-rondes
const RS_MS = 1400;
function viewRad(r){
  const isMe = r.who===myId, host = proxy();
  if(r.stage==='spin') return head(ic('refresh')+' Het Rad', {}) + wheelHtml(r.ids, r.who, r.t0) + `<p class="count">Wie is er aan de beurt…</p>`;
  let h = head(ic('refresh')+' Het Rad', r, r.ts);
  h += `<div class="dare"><span class="tagl">${ic(r.cat==='Flirt' ? 'heart' : 'fire')} ${esc(r.cat)} · #${r.nr}</span><div class="txt">${esc(r.dare)}</div></div>`;
  h += `<div class="turn">${av(r.who)}<span>${isMe ? 'Jij bent aan de beurt' : esc(nm(r.who))+' is aan de beurt'}</span></div>`;
  const n = sip(r.n);
  if(isMe || host){
    if(!isMe) h += `<p class="sub">Als VIP-host kun je kiezen namens ${esc(nm(r.who))}:</p>`;
    h += `<div class="two"><button class="btn green" data-a="ans" data-v="done">${ic('check')} Gedaan</button><button class="btn red" data-a="ans" data-v="drink">${ic('beer')} Liever drinken (${n})</button></div>`;
  } else h += waitBox('Doet de opdracht of drinkt?', `Weigeren kost ${n} ${sl(n)}.`);
  return h;
}

function viewBusQ(r){
  const B = S.bus, Q = BUSQ[r.q-1];
  const inR = r.ids.includes(myId), mine = inR ? myAns() : null;
  const n = sip(r.q);
  let h = '<div class="bzw">' + head(`${ic('cards')} Bussen · vraag ${r.q}/4`, r);
  if(!inR) return h + waitBox('Je kijkt mee', 'Dit potje Bussen was al begonnen. Volgende keer doe je mee') + '</div>';
  const hand = B.hands[myId] || [];
  const nh = hand.length;
  h += `<div class="bzst ${r.q===4 ? 'laag' : ''}">${potHtml(B.deck.length)}<div class="bzfan">${hand.map((x, i) => `<i style="--r:${(i - nh/2) * 5}deg;--y:${Math.round(Math.pow(i - nh/2, 2) * 2)}px">${cardHtml(x.c)}</i>`).join('')}<i class="raad"><b>${cardHtml(null, 'big', '', 'pot:bzr' + S.gid + r.q)}</b></i></div></div>`;
  h += `<div class="bzq">${Q.t}</div><p class="sub center">${Q.h}</p><div class="bzinz"><span class="g">Goed: deel ${n} uit</span><span class="f">Fout: drink ${n}</span></div>`;
  const geenDisco = r.q===4 && !discoKan(hand);
  h += `<div class="bzks ${mine ? 'vast' : ''}">${Q.o.map((o, i) => { const uit = geenDisco && i===2; return `<button class="bzk1 ${BZ_KL[r.q-1][i]} ${mine && +mine.v===i ? 'sel' : ''} ${uit ? 'kannie' : ''}" data-a="ans" data-v="${i}" ${mine || uit ? 'disabled' : ''}${uit ? ' style="filter:grayscale(1);opacity:.45"' : ''}>${bzArt(r.q, i, hand)}<b>${o}${r.q===4 && i===2 ? (uit ? `<small>Kan niet: je hebt al twee dezelfde soort</small>` : `<small>Goed: iedereen behalve jij drinkt ${sip(5)}<br>Fout: jij drinkt ${sip(5)}</small>`) : ''}</b></button>`; }).join('')}</div>`;
  h += `<div class="bzwie">${r.ids.filter(id => (P(id) || {}).on).map(id => `<span class="${r.ans[id] ? 'ja' : ''}">${av(id)}</span>`).join('')}</div>`;
  if(mine) h += `<p class="sub center" style="margin-top:12px">Wachten tot iedereen gekozen heeft…</p>`;
  return h + countLine(r) + '</div>';
}

function viewPyr(){
  const B = S.bus, res = S.res;
  const NR = pyrRows(B), ends = rowEnds(B), nu = B.flip ? rowOf(rowDone(B) || B.flip===ends[rowOf(B.flip-1, B)-1] && B.sumRow<rowOf(B.flip-1, B) ? B.flip-1 : Math.min(B.flip, pyrN(B)-1), B) : 1;
  const at = B.flipAt || 0, dl = bzDuur(res), na = at ? ` data-bzat="${at}" style="--dl:${dl}ms"` : '';
  let h = `<div class="bzw"><div class="rhead"><span class="pill">${ic('ace')} De piramide</span><span class="pill">${B.flip}/${pyrN(B)}</span></div>`;
  h += `<div class="pyr r${NR}">${potHtml(B.deck.length)}<div class="bzvlak">${Array.from({length:NR}, (_, k) => NR-1-k).map(row => {
    const size = NR-row, start = ends[row]-size;
    let cards = '';
    for(let i=start;i<start+size;i++) cards += !B.pyr[i] ? '' : i < B.flip ? (i===B.flip-1 && at ? cardHtml(B.pyr[i], 'hl bznew').replace('<div class="pc', `<div data-bzat="${at}" class="pc`).replace('style="', `style="--dl:${dl}ms;`) : cardHtml(B.pyr[i], i===B.flip-1 ? 'hl' : '')) : cardHtml(null, '', '', 'pot:pd'+S.gid+i);
    return `<div class="prow ${row+1===nu ? 'nu' : ''}"><span class="x">×${row+1}</span>${cards}</div>`;
  }).join('')}</div></div>`;
  const hand = B.hands[myId], lay = res && res.laid.some(l => l.id===myId) ? cv(res.c) : 0;
  const mijn = hand ? `<div class="bzhand">${hand.map((x, i) => { const nu = x.u && cv(x.c)===lay, k = nu ? ` data-lay="ly${S.gid}${B.flip}${x.c}"` : ''; return `<i class="${nu ? 'leg' : ''}" style="--r:${(i-1.5)*6}deg;--y:${[7,0,0,7][i] || 0}px">` + cardHtml(x.c, x.u ? 'used' : '').replace('<div class="pc', '<div'+k+' class="pc') + '</i>'; }).join('')}</div>` : '';
  if(!res) h += mijn + `<p class="sub center">De host draait de kaarten één voor één om, van onder naar boven. Heb je dezelfde waarde in je hand? Dan deel je slokken uit: rij 1 is 1 slok, de top is ${NR}.${B.decks>1 ? ' Er liggen twee kaartspellen, dus elke kaart kan twee keer voorkomen.' : ''}</p>`;
  else {
    const nl = res.laid.reduce((t, l) => t + l.k, 0), open = res.gives.some(g => g.id===myId && g.left>0);
    h += `<div class="${at ? 'bzna' : ''}"${na}><p class="note center">Rij ${res.row}: ${cardName(res.c)} · ${!res.laid.length ? 'niemand heeft deze kaart' : busUc() ? `${nl} ${nl===1 ? 'kaart' : 'kaarten'} gelegd, door wie blijft geheim` : res.laid.map(l => `${esc(nm(l.id))} legt ${l.k}×`).join(', ')}</p>`;
    if(open) h += personal(res, true);
    h += '</div>' + mijn + `<div class="${at ? 'bzna' : ''}"${na}>`;
    if(!open) h += personal(res, true);
    h += pendingOthers(res);
    if(res.drinks.length) h += `<h3>Wie drinkt er</h3>` + drinkList(res);
    h += '</div>';
  }
  h += busUc() ? `<p class="sub center">${ic('lock')} Undercover: wie hoeveel kaarten over heeft, zie je pas bij de bus.</p>` : `<h3>Kaarten over</h3><div class="chips">${B.ids.filter(id => P(id)).map(id => `<span class="chip">${av(id)}${vn(id)} · ${(B.hands[id]||[]).filter(x => !x.u).length}</span>`).join('')}</div>`;
  return h + '</div>';
}

function viewRide(){
  const B = S.bus, R = B.ride, drv = B.driver;
  const isDrv = drv===myId, canAct = isDrv || proxy();
  const at = R.at || 0, halte = i => Math.max(-9, (i + .5) * 16.667 - 25);
  // waar de bus vandaan komt en waar hij heen rijdt
  const st = R.pos - 1, x1 = R.st==='win' ? 130 : R.st==='fail' ? halte(st) + 5 : halte(st), x0 = R.ev==='start' ? -95 : R.st==='win' ? halte(4) : R.st==='fail' ? halte(st) : halte(Math.max(0, st - 1));
  let h = `<div class="bzw"><div class="rhead"><span class="pill">${ic('bus')} De bus</span><span class="pill">Poging ${R.tries}</span></div>`;
  h += `<div class="bzq" style="margin-top:14px">${R.st==='win' ? 'Uit de bus' : isDrv ? 'Jij moet de bus in' : esc(nm(drv))+' moet de bus in'}</div>`;
  h += `<div class="bzrit ${R.st==='fail' ? 'mis' : ''}" data-bzat="${at}" style="--x0:${x0.toFixed(1)};--x1:${x1.toFixed(1)}"><i class="l land"></i><i class="l weg"></i><div class="bzhal">${R.cards.map((c,i) => {
    const open = i < R.pos || R.st==='win' || (R.st==='fail' && i===R.pos);
    const cur = R.st==='guess' && i===R.pos;
    const dl = i===0 ? 'pot:rs'+S.gid+R.tries : open ? 'self:ro'+S.gid+R.tries+'-'+i : 'pot:rb'+S.gid+R.tries+'-'+i;
    return `<div class="slot ${cur?'cur':''} ${R.st==='fail' && i===R.pos ? 'mis' : ''}">${cardHtml(open ? c : null, '', '', dl)}<span>${i===0 ? 'start' : sip(i)}</span></div>`;
  }).join('')}</div><div class="bzbaan">${bzBus(drv)}</div></div>`;
  const na = `class="bzna" data-bzat="${at}" style="--dl:1500ms"`;
  if(R.st==='guess'){
    h += `<p class="sub center" style="margin-top:14px">Is kaart ${R.pos} hoger of lager dan ${cardName(R.cards[R.pos-1])}? Gelijk is fout. Fout kost ${sip(R.pos)} ${sl(sip(R.pos))} en je begint opnieuw.</p>`;
    if(canAct){
      if(!isDrv) h += `<p class="sub center">Als VIP-host kun je kiezen namens ${esc(nm(drv))}.</p>`;
      h += `<div class="bzks"><button class="bzk1 goud" data-a="ans" data-v="hoger">${bzArt(2, 0)}<b>Hoger</b></button><button class="bzk1 blauw" data-a="ans" data-v="lager">${bzArt(2, 1)}<b>Lager</b></button></div>`;
    } else h += waitBox(`${esc(nm(drv))} raadt kaart ${R.pos}…`, 'Duimen maar.');
  } else if(R.st==='fail'){
    h += `<div ${na}><div class="me red"><div class="row"><div class="big">${R.fail.n}</div><div><b>${isDrv ? sl(R.fail.n)+' drinken' : esc(nm(drv))+' drinkt'}</b><small>${R.fail.capped ? DRV+' Rustig aan: maximum bereikt. ' : ''}Fout bij kaart ${R.fail.pos}: ${cardName(R.cards[R.fail.pos])}. Terug naar het begin</small></div></div></div>`;
    if(canAct) h += `<button class="btn cream" data-a="ans" data-v="again">Opnieuw beginnen</button>`;
    h += '</div>';
  } else {
    h += `<div ${na}><div class="me green"><div class="row"><div class="big">${art('party')}</div><div><b>${isDrv ? 'Je bent uit de bus' : esc(nm(drv))+' is uit de bus'}</b><small>Na ${R.tries} ${R.tries===1?'poging':'pogingen'} en ${R.total} ${sl(R.total)}.</small></div></div></div></div>`;
  }
  h += `<h3>Kaarten over na de piramide</h3><div class="chips">${B.ids.filter(id => P(id)).map(id => `<span class="chip">${av(id)}${vn(id)} · ${(B.hands[id]||[]).filter(x => !x.u).length}</span>`).join('')}</div>`;
  return h + '</div>';
}

