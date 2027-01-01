'use strict';
/* ---------- Doen of Waarheid ---------- */
const DW = window.SLOKKIE_DOW || {waarheidNormaal:[], doenNormaal:[], waarheidSpicy:[], doenSpicy:[]};
// strafslokken bij overslaan: hoe pittiger hoe meer, maximaal 12 (alleen een opdracht die zelf hoger staat, mag daarboven)
const dowCost = n => Math.max(1, Math.min(Math.max(12, n || 2), sip(n || 2)));
function dowPool(kind, spicy){ return kind==='doen' ? (spicy ? DW.doenSpicy : DW.doenNormaal) : (spicy ? DW.waarheidSpicy : DW.waarheidNormaal); }
// volgende actieve speler in vaste volgorde
function dowNextPlayer(){
  const list = S.players; if(!list.length) return myId;
  let i = S.dowIdx==null ? -1 : S.dowIdx;
  for(let k=0;k<list.length;k++){ i = (i+1) % list.length; if(list[i].on){ S.dowIdx = i; return list[i].id; } }
  S.dowIdx = 0; return list[0].id;
}
function makeDow(ids, t0){
  const who = dowNextPlayer(); S.tstreak = S.tstreak || {};
  return {type:'dow', ids, ans:{}, t0, who, stage:'choose', lock:(S.tstreak[who]||0) >= 2, spicy:S.set.dow==='spicy'};
}
// wie het rad kan kiezen: iemand van het andere geslacht, anders iedereen behalve jezelf
function dowTargets(who){
  const p = P(who), others = active().filter(q => q.id!==who);
  const opp = p && p.g ? others.filter(q => q.g && q.g!==p.g) : [];
  return opp.length ? {list:opp.map(q => q.id), opp:true} : {list:others.map(q => q.id), opp:false};
}
function dowAnswer(id, m, r){
  if(id!==r.who && !(id===myId && proxy())) return;   // alleen een VIP-host mag namens de speler kiezen
  const v = m.v, now = Date.now();
  if(r.stage==='choose' && (v==='doen' || v==='waarheid')){
    if(v==='waarheid' && r.lock) return;
    S.tstreak = S.tstreak || {};
    r.ps = S.tstreak[r.who] || 0;
    S.tstreak[r.who] = v==='waarheid' ? r.ps + 1 : 0;
    const pool = dowPool(v, r.spicy);
    const q = pool.length ? draw('dow-'+(r.spicy ? 's' : 'n')+'-'+v, pool) : {id:'leeg', t:'Er zijn geen vragen gevonden.'};
    r.kind = v; r.q = q.t; r.qid = q.id; r.cost = dowCost(q.s);
    if(S.cm){ S.cm.label = (v==='doen' ? 'Doen' : 'Waarheid')+' · '+nm(r.who); S.cm.text = q.t; }
    if(q.kies){
      const tg = dowTargets(r.who);
      if(tg.list.length){ r.pool = tg.list; r.opp = tg.opp; r.stage = 'pick'; r.ts = now; push(); return; }
    }
    if(q.rad){
      const tg = dowTargets(r.who);
      if(tg.list.length){
        r.target = pick(tg.list); r.opp = tg.opp;
        const reel = []; for(let k=0;k<6;k++) reel.push(...shuffle(tg.list.slice()));
        reel.push(r.target); r.reel = reel.slice(-22);
        r.stage = 'wheel'; r.ts = now; r.until = now + 3200; push(); return;
      }
    }
    r.stage = 'card'; r.ts = now; push(); return;
  }
  if(r.stage==='pick' && v==='pick'){
    if(!(r.pool || []).includes(m.who) || !P(m.who)) return;
    r.target = m.who; r.picked = true; r.stage = 'card'; r.ts = now; push(); return;
  }
  if(r.stage==='card' && (v==='done' || v==='skip')){
    r.stage = v; r.ts = now; r.next = now + (v==='skip' ? 3400 : 2000);
    if(v==='skip'){
      r.pen = addSips(r.who, r.cost || dowCost(2));
      S.pen = S.pen || {}; S.curP = S.curP || {};
      S.pen[r.who] = (S.pen[r.who]||0) + 1; S.curP[r.who] = (S.curP[r.who]||0) + 1;
    }
    if(S.cm) S.cm.note = (v==='done' ? 'Voltooid' : 'Overgeslagen') + (r.target ? ' · met '+nm(r.target) : '');
    push();
  }
}
function dowTick(r, now){
  if(r.stage==='wheel' && now>=r.until){ r.stage = 'card'; r.ts = now; push(); return 1; }
  if((r.stage==='done' || r.stage==='skip') && now>=r.next){ nextRound(); return 1; }
  return 2;
}


/* ---------- Doen of Waarheid: schermen ---------- */
const GENL = {boy:'Jongen', girl:'Meisje'};
const gIcon = g => g==='boy' ? ' <span class="gender">jongen</span>' : g==='girl' ? ' <span class="gender">meisje</span>' : '';
function dowCardHtml(r){
  const stamp = r.stage==='skip' ? `<div class="stamp">OVERGESLAGEN</div>` : r.stage==='done' ? `<div class="stamp ok">VOLTOOID</div>` : '';
  return `<div class="dowcard ${r.spicy ? 'spicy' : ''} ${r.kind} ${r.stage==='skip' ? 'skipped' : ''}" data-anim="dc${r.t0}">
    <div class="dc-top"><span class="dc-kind">${r.kind==='doen' ? 'DOEN' : 'WAARHEID'}</span>${r.cost ? `<span class="dc-heat ${r.cost>12 ? 'max' : ''}" title="Overslaan kost ${r.cost} ${sl(r.cost)}">${ic('fire').repeat(r.cost<=3 ? 1 : r.cost<=6 ? 2 : r.cost<=9 ? 3 : r.cost<=12 ? 4 : 5)}<b>${r.cost}</b></span>` : ''}</div>
    <div class="dc-who">${av(r.who)}<b>${esc(nm(r.who))}</b>${r.target ? `<span class="dc-with">met</span>${av(r.target)}<b>${esc(nm(r.target))}</b>` : ''}</div>
    <div class="dc-q">${esc(r.q)}</div>${stamp}</div>`;
}
function viewDow(r){
  const who = r.who, isMe = who===myId, can = isMe || proxy();
  let h = `<div class="rhead"><span class="pill">${ic('target')} ${r.spicy ? 'Spicy' : 'Normaal'}</span><span class="pill">Beurt ${S.n}/${S.total}</span></div>`;
  if(r.stage==='choose'){
    h += `<div class="dowturn">${av(who,'xl')}<div class="disp">${isMe ? 'Jij bent aan de beurt' : esc(nm(who))+' is aan de beurt'}</div></div>`;
    if(can){
      if(!isMe) h += `<p class="sub center">Als VIP-host kun je kiezen namens ${esc(nm(who))}.</p>`;
      h += `<div class="dowpick"><button class="dowbtn doen" data-a="ans" data-v="doen">${ic('fire')}DOEN</button><button class="dowbtn waar" ${r.lock ? 'disabled' : 'data-a="ans" data-v="waarheid"'}>${ic(r.lock ? 'lock' : 'question')}WAARHEID</button></div>`;
      if(r.lock) h += `<p class="lockmsg">${ic('lock')}<span>${isMe ? 'Je koos' : esc(nm(who))+' koos'} twee keer achter elkaar waarheid. Nu is het doen</span></p>`;
    } else h += waitBox(esc(nm(who))+' kiest…', r.lock ? 'Waarheid zit op slot, dus het wordt doen' : 'Doen of waarheid?');
    return h;
  }
  if(r.stage==='pick'){
    h += `<div class="dowturn" style="margin-bottom:6px"><div class="disp" style="font-size:22px">${isMe ? 'Jij kiest doen' : esc(nm(who))+' kiest doen'}</div></div>`;
    h += `<div class="dowcard ${r.spicy ? 'spicy' : ''} doen" data-anim="dk${r.t0}"><div class="dc-top"><span class="dc-kind">DOEN</span></div><div class="dc-q">${esc(r.q)}</div></div>`;
    if(can) h += `<h3>${isMe ? 'Wie vind jij het knapst?' : 'Kies namens '+esc(nm(who))}</h3><div class="pgrid">${r.pool.map(id => `<button class="pbtn" data-a="dowPick" data-id="${id}">${av(id)}<span>${vn(id)}</span></button>`).join('')}</div>${r.opp ? '' : '<p class="hint">Er is niemand van het andere geslacht online, dus je kiest uit iedereen.</p>'}`;
    else h += waitBox(esc(nm(who))+' kiest de knapste persoon…', 'Spannend');
    return h;
  }
  if(r.stage==='wheel'){
    const el = Math.max(0, Math.min(2600, hnow() - r.ts));
    return h + `<div class="dowturn" style="margin-bottom:0"><div class="disp" style="font-size:22px">${esc(nm(who))} kiest doen</div></div>
      <div class="slot"><div class="slot-win"><div class="reel" style="--to:-${(r.reel.length-1)*72}px;animation-delay:-${Math.round(el/100)*100}ms">${r.reel.map(id => `<div class="si">${av(id)}<span>${vn(id)}</span></div>`).join('')}</div></div>
      <p>${r.opp ? 'Het rad kiest iemand van het andere geslacht…' : 'Het rad kiest een speler…'}</p></div>`;
  }
  h += dowCardHtml(r);
  if(r.stage==='card'){
    if(can) h += `<div class="dowact"><button class="btn green" data-a="ans" data-v="done">${ic('check')} VOLTOOID</button><button class="btn red" data-a="ans" data-v="skip">${ic('cross')} OVERSLAAN (${r.cost || dowCost(2)})</button></div><p class="sub center">Overslaan kost ${r.cost || dowCost(2)} ${sl(r.cost || dowCost(2))} en een strafpunt. Hoe pittiger, hoe meer slokken.</p>`;
    else h += waitBox(r.target===myId ? 'Jij doet mee met '+esc(nm(who))+'!' : 'Wachten op '+esc(nm(who))+'…', 'Voltooid of overgeslagen?');
  } else if(r.stage==='done') h += `<div class="dowres ok">${ic('thumbup')} Voltooid. Op naar de volgende beurt.</div>`;
  else h += `<div class="dowres ko">${ic('beer')} ${esc(nm(who))} sloeg over: ${r.pen ? '+'+r.pen+' '+sl(r.pen) : DRV+' maximum bereikt'} en een strafpunt</div>`;
  return h;
}
function dowLobby(host){
  const s = S.set, p = P(myId);
  let h = `<div class="dowhead"><div class="disp">DOEN OF WAARHEID</div><p>Hoe goed durf jij je vrienden écht te leren kennen?</p></div>`;
  if(host) h += `<div class="dowmodes">
      <button class="dowmode normaal ${s.dow==='normaal' || !s.dow ? 'on' : ''}" data-a="set" data-k="dow" data-v="normaal"><b>Normaal</b><small>Persoonlijk, confronterend en soms behoorlijk ongemakkelijk.</small></button>
      <button class="dowmode spicy ${s.dow==='spicy' ? 'on' : ''}" data-a="set" data-k="dow" data-v="spicy">${dowxLocked() ? '<span class="gprem dowp"><img src="img/ridder.webp?v=1" alt=""> Premium</span>' : ''}<i class="age">18+</i><b>Spicy</b><small>Geen makkelijke vragen. Geheimen, relaties en ongemakkelijke opdrachten.</small></button>
    </div>`;
  h += `<h3>Ik ben</h3><div class="seg">${['boy','girl'].map(g => `<button class="${p && p.g===g ? 'on' : ''}" data-a="gender" data-v="${g}">${GENL[g]}</button>`).join('')}</div>`;
  const miss = S.players.filter(q => q.on && !q.g);
  h += miss.length ? `<p class="hint">Nog kiezen: ${miss.map(q => esc(q.name)).join(', ')}. Het rad koppelt bij opdrachten iemand van het andere geslacht.</p>` : `<p class="hint">Iedereen heeft gekozen. Het rad koppelt bij opdrachten iemand van het andere geslacht.</p>`;
  return h;
}

function viewBar(){
  if(role!=='host' || !S) return '';
  let prim = null, sec = null, stop = true;
  const r = S.r;
  if(S.phase==='lobby'){ prim = ['start',ic('party')+' Start','pulse']; stop = false; }
  else if(S.phase==='play'){
    if(r.type==='pyr') prim = rowDone(S.bus) ? ['sum',`Overzicht rij ${rowOf(S.bus.flip-1)}`] : ['flip',`Draai kaart ${S.bus.flip+1}/${pyrN(S.bus)}`];
    else if(r.type==='ride') prim = S.bus.ride.st==='win' ? ['sum','Overzicht'] : null;
    else if(r.type==='bd') prim = null;
    else if(r.type==='br') prim = r.st==='shown' ? ['brNext', S.n>=S.total ? ic('flag')+' Naar eindstand' : 'Volgende worp'] : null;
    else if(r.type==='ub') prim = r.st==='sunk' ? ['ubNext', S.n>=S.total ? ic('flag')+' Naar eindstand' : 'Nieuwe U-boot'] : null;
    else if(r.type==='vk') prim = r.st==='shown' ? ['vkNext', vkFull() && S.vk.sq>=vkSquares() ? ic('flag')+' Naar eindstand' : vkFull() ? 'Nieuw vierkant' : r.streak>=2 ? 'Pot doorgeven' : 'Volgende kaart'] : null;
    else if(r.type==='rad' && r.stage==='dare') prim = null;
    else if(r.type==='bom') prim = null;
    else if(r.type==='dow') prim = null;
    else if(NEWG[r.type]) prim = NEWG[r.type].prim(r);
    else if(r.type==='rt') prim = r.stage==='ready' ? ['rtGo', 'Start de 40 seconden'] : ['rtStop', 'Beurt afronden'];
    else if(r.type==='snap') prim = r.stage==='deal' ? ['snapNext','Iedereen heeft gekeken'] : r.stage==='talk' ? ['snapNext','Naar het stemmen'] : ['snapNext','Stemmen afsluiten'];
    else if(r.type==='boer') prim = r.stage==='deal' ? ['boerNext','Start de geheime fase'] : null;
    else if(r.type==='cat') prim = r.used.length ? ['catReject','Laatste antwoord afkeuren'] : ['stopTime','Stop de ronde'];
    else if(r.type==='verb') prim = ['stopTime','Niemand zei het'];
    else if(['wbi','rps'].includes(r.type)) prim = ['stopTime','Stop de ronde'];
    else prim = ['stopTime','Stop de tijd'];
  } else if(S.phase==='result'){
    const pend = S.res && S.res.gives.some(g => g.left>0);
    if(S.res && S.res.type==='bq' && S.res.revealAt > hnow()) prim = null;
    else if(pend) prim = ['skipGives','Uitdelen overslaan'];
    else if(S.mode==='bus') prim = ['sum','Overzicht'];
    else prim = ['next', S.n>=S.total ? ic('flag')+' Naar eindstand' : S.mode==='wof' ? 'Volgende vraag' : 'Volgende ronde'];
    if(!pend && S.mode!=='bus') sec = ['restart', ic('refresh'), 'sq'];
  } else if(S.phase==='sum'){
    const B = S.bus;
    if(S.res && S.res.gives && S.res.gives.some(g => g.left>0)) prim = ['skipGives','Uitdelen overslaan'];
    else if(B.stage==='guess') prim = ['next', S.r.q<4 ? 'Volgende kaart' : 'Naar de piramide'];
    else if(B.stage==='pyr') prim = ['next', B.sumRow<pyrRows(B) ? 'Naar rij '+(B.sumRow+1) : 'Wie moet de bus in?'];
    else prim = ['next',ic('flag')+' Naar eindstand'];
  } else if(S.phase==='end'){ prim = ['again',ic('refresh')+' Nog een potje','pulse']; sec = ['close','Afsluiten']; stop = false; }
  else return '';
  return `<div class="in barin">
    ${stop ? `<button class="btn stop" data-a="stop">Stop</button>` : ''}
    ${sec ? (sec[2]==='sq' ? `<button class="btn ghost sq" data-a="${sec[0]}" aria-label="Ronde opnieuw">${sec[1]}</button>` : `<button class="btn ghost" style="width:auto;flex:1" data-a="${sec[0]}">${sec[1]}</button>`) : ''}
    ${prim ? `<button class="btn cream ${prim[2]||''}" style="flex:1.4" data-a="${prim[0]}">${prim[1]}</button>` : ''}
  </div>`;
}

