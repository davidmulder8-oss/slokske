'use strict';
/* ---------- uitslag ---------- */
function personal(res, onlyGive){
  const myD = res.drinks.filter(d => d.id===myId);
  const n = myD.reduce((s,d) => s+d.n, 0);
  const why = [...new Set(myD.map(d => d.why))].join(', ');
  const open = res.gives.filter(g => g.id===myId && g.left>0);
  const done = res.gives.filter(g => g.id===myId && g.left===0);
  let h = '';
  if(n && !onlyGive) h += `<div class="me red"><div class="row"><div class="big">${n}</div><div><b>${sl(n)} drinken</b><small>${esc(why)}</small></div></div></div>`;
  if(open.length){
    const g = open[0], left = open.reduce((s,x) => s+x.left, 0);
    const others = S.players.filter(p => p.id!==myId);
    const buddy = g.mode==='buddy';
    h += `<div class="me yellow"><div class="row"><div class="big">${buddy ? art('cheers') : left}</div><div><b>${buddy ? 'Kies een drinkmaatje' : sl(left)+' uitdelen'}</b><small>${esc(g.why)} · ${buddy ? `jullie drinken allebei ${g.n}` : 'tik op een speler voor elke slok'}</small></div></div>
      <div class="givegrid">${others.map(p => capLeft(p.id)<=0 ? `<button class="givebtn" disabled>${av(p.id)}<span>${vn(p.id)}<small>${DRV} max bereikt</small></span></button>` : `<button class="givebtn" data-a="give" data-id="${p.id}">${av(p.id)}<span>${vn(p.id)}${p.drive?' '+DRV:''}</span></button>`).join('')}</div></div>`;
  } else if(done.length && !n){
    const g = done[0];
    h += `<div class="me yellow"><div class="row"><div class="big">✓</div><div><b>${g.mode==='buddy' ? 'Drinkmaatje gekozen' : 'Uitgedeeld'}</b><small>${esc(g.why)}</small></div></div></div>`;
  } else if(!n && !onlyGive){
    h += `<div class="me green"><div class="row"><div class="big">${art('thumbup')}</div><div><b>Je bent veilig</b><small>Geen slokken voor jou deze ronde.</small></div></div></div>`;
  }
  return h;
}
function pendingOthers(res){
  const pend = res.gives.filter(g => g.left>0 && g.id!==myId);
  if(busUc()){ const n = pend.reduce((t, g) => t + g.left, 0); return n ? `<p class="pending">${ic('stopwatch')} Er ${n===1 ? 'wordt' : 'worden'} nog ${n} ${sl(n)} uitgedeeld, door wie blijft geheim…</p>` : ''; }
  return pend.map(g => `<p class="pending">${ic('stopwatch')} ${esc(nm(g.id))} ${g.mode==='buddy' ? 'kiest een drinkmaatje' : 'deelt nog '+g.left+' '+sl(g.left)+' uit'}…</p>`).join('');
}
function drinkList(res){
  const m = new Map();
  res.drinks.forEach(d => { const e = m.get(d.id) || {n:0, why:[]}; e.n += d.n; if(!e.why.includes(d.why)) e.why.push(d.why); m.set(d.id, e); });
  if(!m.size) return `<div class="empty">Niemand drinkt deze ronde ${ic('party')}</div>`;
  return `<div class="dl">${[...m.entries()].sort((a,b) => b[1].n-a[1].n).map(([id,e]) =>
    `<div class="row">${av(id)}<div class="nm">${esc(nm(id))}${(P(id)||{}).drive?' '+DRV:''}<small>${esc(e.why.join(', '))}</small></div><div class="n">${e.n || DRV}</div></div>`).join('')}</div>`;
}
function barsHtml(bars, opts){
  if(!bars || !bars.length) return '';
  const max = Math.max(1, ...bars.map(b => b.n));
  return `<div class="bars">${bars.map(b => `<div class="barrow ${b.hi?'hi':''}">
    <div class="bl"><span>${b.k!=null ? `<i class="shape">${SHAPES[b.k]}</i>` : ''}${b.id ? av(b.id) : ''}${esc(b.label)}${b.hi && opts && opts.check ? ' ✓' : ''}</span><b>${b.txt!=null ? b.txt : b.n}</b></div>
    <div class="bt"><i style="width:${Math.round(b.n/max*100)}%;background:${b.k!=null ? `var(--k${b.k})` : (b.color || 'var(--mute)')}"></i></div></div>`).join('')}</div>`;
}

function viewResult(){
  const res = S.res, r = S.r; if(!res) return '';
  let label = '';
  if(res.type==='rad') label = ic('refresh')+' Het Rad';
  else if(res.type==='bq') label = `${ic('cards')} Bussen · ${BUSQ[res.q-1].t}`;
  else if(res.mini) label = `${modeInfo(res.type).e} ${modeInfo(res.type).l}`;
  else label = `${TYPES[res.type].e} ${TYPES[res.type].l}`;
  let h = `<div class="rhead"><span class="pill">${label}</span><span class="pill">Uitslag</span></div>`;
  if(res.mini){
    const bodyH = miniResView(res);
    if(res.revealAt && hnow() < res.revealAt) return h + bodyH;
    const first = ['wof','getal','emo','wnw','verb','wbi','boer','snap','schat','reken','stroop','vlag','xq'].includes(res.type);
    if(first) h += bodyH;
    if(res.note) h += `<p class="note">${esc(res.note)}</p>`;
    if(res.geen) return h;
    h += personal(res, false) + pendingOthers(res);
    if(!first) h += bodyH;
    return h + `<h3>${res.type==='wof' ? 'Strafpunten deze vraag' : 'Wie drinkt er'}</h3>` + drinkList(res);
  }
  if(res.type==='rad'){
    h += `<div class="dare"><span class="tagl">${ic(res.cat==='Flirt' ? 'heart' : 'fire')} ${esc(res.cat)} · #${res.nr}</span><div class="txt">${esc(res.dare)}</div></div>`;
  } else if(res.type==='quiz') h += `<div class="q">${esc(res.q)}</div>`;
  else if(res.type==='likely') h += `<p class="pre">Wie is het meest waarschijnlijk om…</p><div class="q">${esc(res.q)}?</div>`;
  else if(res.type==='never') h += `<p class="pre">Ik heb nog nooit…</p><div class="q">${esc(res.q)}</div>`;
  else if(res.type==='tot') h += `<div class="q">${esc(res.q)}</div>`;
  else if(res.type==='bom') h += `<div class="bom boem"><div class="bom-bal"></div><b class="boemtxt">BOEM!</b></div><div class="turn">${av(res.who)}<span>${esc(nm(res.who))}</span></div>`;
  else if(res.type==='kent') h += `<div class="q">${esc(res.q)}</div>`;
  else if(res.type==='hl') h += `<div class="hlkaart">${cardHtml(res.card, 'big')}${cardHtml(res.next, 'big')}</div>`;
  else if(res.type==='duel'){ const d = res.duel;
    h += `<div class="duelkop">${av(d.a, 'lg')}<b>VS</b>${av(d.b, 'lg')}</div><div class="q">${esc(res.q)}</div><p class="center">Antwoord: <b>${esc(res.ans)}</b></p><div class="dl">${[[d.a, d.oa, d.ta], [d.b, d.ob, d.tb]].map(([id, ok, t]) => `<div class="row">${av(id)}<div class="nm">${esc(nm(id))}<small>${t==null ? 'geen antwoord' : (ok ? 'goed' : 'fout') + ' · ' + secs(t)}</small></div>${d.win===id ? `<span class="ok">${ic('trophy')}</span>` : ''}</div>`).join('')}</div>`; }
  else if(res.type==='bq'){
    const c = res.cards[myId], wacht = res.revealAt > hnow();
    if(c) h += `<div class="bzw"><div class="bzrev ${c.ok ? 'goed' : 'fout'}" data-bzrev="${res.revealAt || 1}" data-bzat="${res.revealAt ? res.revealAt - BZ_REV : 0}"><i class="stral"></i><i class="schim b"></i><i class="schim a"></i><i class="bloom kern"></i><div class="bzk">${cardHtml(c.c, 'big')}${cardHtml(null, 'big')}</div><i class="bloom" style="--ci:${bzU(c.c)}"></i><div class="bzlint">${c.ok ? 'Goed geraden' : c.v==null ? 'Geen antwoord' : 'Fout geraden'}</div></div></div>`;
    if(wacht) return h + (c ? `<p class="bzkoos">${c.v==null ? 'Je koos niks' : 'Jij koos: <b>' + esc(BUSQ[res.q-1].o[c.v]) + '</b>'}</p>` : waitBox('De kaarten worden gedraaid', 'Even geduld'));
    h += '<div style="height:18px"></div>';
  } else if(res.type==='wheel'){
    const map = {drink:ic('beer')+' Drinken', give:ic('star')+' Uitdelen', buddy:ic('cheers')+' Drinkmaatje', all:ic('shots')+' Iedereen drinkt', safe:ic('thumbup')+' Veilig'};
    h += `<div class="turn" style="margin-top:16px">${av(res.who)}<span>${esc(nm(res.who))}: ${map[res.out]}</span></div>`;
  }
  if(res.note) h += `<p class="note">${esc(res.note)}</p>`;
  if(res.streaks && res.streaks.length) h += `<p class="streak">${ic('fire')} ${res.streaks.map(id => esc(nm(id))).join(', ')}: ${S.streak[res.streaks[0]]} keer op rij goed, deelt 2 extra uit</p>`;
  h += personal(res, false);
  h += pendingOthers(res);
  if(res.type==='quiz') h += `<h3>Antwoorden</h3>` + barsHtml(res.bars, {check:true});
  else if(res.type==='likely') h += `<h3>Stemmen</h3>` + (res.bars.length ? barsHtml(res.bars) : `<div class="empty">Geen stemmen</div>`);
  else if(['never', 'tot', 'kent', 'hl'].includes(res.type)) h += `<h3>${res.type==='kent' ? 'Gokken' : 'Antwoorden'}</h3>` + barsHtml(res.bars);
  else if(res.type==='tap') h += `<h3>Reactietijden</h3>` + (res.bars.length ? barsHtml(res.bars) : `<div class="empty">Niemand op tijd</div>`);
  else if(res.type==='bq' && !busUc()){
    h += `<h3>Getrokken kaarten</h3><div class="dl cardlist">${Object.keys(res.cards).map(id => { const c = res.cards[id];
      return `<div class="row">${av(id)}<div class="nm">${esc(nm(id))}<small>${c.v==null ? 'Geen antwoord' : esc(BUSQ[res.q-1].o[c.v])}</small></div>${cardHtml(c.c)}<span class="${c.ok?'ok':'ko'}">${c.ok?'✓':'✗'}</span></div>`; }).join('')}</div>`;
  }
  h += `<h3>Wie drinkt er</h3>` + drinkList(res);
  return h;
}

// eindscherm: Premium-tip voor gratis accounts. Na een proefpotje gaat hij over dat spel
function endPrem(){
  if(!PROF || isPrem() || !shopOpen() || !S) return '';
  const tk = S.trial && MODES[S.trial] && role==='host';
  return `<div class="endprem"><img src="img/ridder.webp?v=1" alt="" width="48" height="62"><div><b>${tk ? 'Lekker gespeeld? Speel ' + esc(MODES[S.trial].l) + ' altijd' : 'Volgende keer zonder reclame'}</b><small>Premium kost eenmalig ${esc(offer('premium').price)}, minder dan één biertje. Dan zie jij geen reclame meer.</small></div><button class="btn green" data-a="endPrem">Bekijk Premium</button></div>`;
}
// eindscherm van de Kerstquiz zonder slokken: alleen punten
function viewXqEnd(){
  const pt = id => (S.xq.pts || {})[id] || 0, rows = S.players.slice().sort((a, b) => pt(b.id) - pt(a.id)), top = rows.length ? pt(rows[0].id) : 0;
  const win = top ? rows.filter(p => pt(p.id)===top) : [];
  let h = win.length ? `<div class="king">${av(win[0].id, 'xl')}<div class="kcrown">${art('crown')}</div>
      <div class="klbl">Kerstquizkampioen</div><div class="kname">${win.map(p => esc(p.name)).join(' en ')}</div><div class="ksub">${top} ${top===1 ? 'punt' : 'punten'}</div></div>`
    : `<div class="crown">${art('trophy')}</div><div class="etitle">Eindstand</div>`;
  h += `<h3>Eindstand</h3><div class="dl">${rows.map((p, i) => `<div class="row">${av(p.id)}<div class="nm">${i + 1}. ${esc(p.name)}</div><div class="n">${pt(p.id)}</div></div>`).join('')}</div>` + endPrem();
  if(role!=='host') h += waitBox('Wachten op de host', 'Nog een potje of afsluiten?') + `<button class="link" data-a="leave">Spel verlaten</button>`;
  return h;
}
function viewEnd(){
  if(S.mode==='bord' && S.bd && S.bd.winner) return viewBdEnd() + viewNacht();
  if(xqGeen() && S.xq) return viewXqEnd() + viewNacht();
  const rows = S.players.slice().sort((a,b) => b.drunk-a.drunk || b.given-a.given);
  const king = rows[0], hist = S.hist || [];
  const total = rows.reduce((t,p) => t+p.drunk, 0);
  let h = '';
  if(king && king.drunk){
    h += koningVak(king.id, king.name, 'Slokkoning', `${king.drunk} ${sl(king.drunk)}, dat is ${bierTxt(king.drunk)}${S.night && S.night.g.length ? ' in '+tijdTxt(S.night.g[S.night.g.length-1].t) : ''}${king.drive ? ' '+DRV : ''}${rows[1] && rows[1].drunk===king.drunk ? '. Gedeeld met '+esc(rows[1].name) : ''}`);
  } else h += `<div class="crown">${art('trophy')}</div><div class="etitle">Eindstand</div>`;
  // prijzen
  const aw = [];
  const giver = S.players.slice().sort((a,b) => b.given-a.given)[0];
  if(giver && giver.given) aw.push([ic('star'),'Grootste uitdeler', esc(giver.name), giver.given+' uitgedeeld']);
  if(rows.length>1){ const low = rows[rows.length-1]; aw.push([ic('check'),'Heilig boontje', esc(low.name), low.drunk+' '+sl(low.drunk)]); }
  let heavy = null;
  hist.forEach(e => { const t = Object.values(e.d||{}).reduce((a,b) => a+b, 0); if(!heavy || t>heavy.t) heavy = {e, t}; });
  const sn = snelstWeg(); if(sn) aw.push([ic('cards'),'Snelst kaarten kwijt', esc(enLijst(sn.n)), wegTxt(sn)]);
  if(heavy && heavy.t) aw.push([ic('skull'),'Zwaarste ronde', esc(heavy.e.label), heavy.t+' '+sl(heavy.t)+(S.mode==='bus' || ['vier','br','ub','bord'].includes(S.mode) ? '' : ' · ronde '+heavy.e.n)]);
  aw.push([ic('beer'),'Totaal', total+' '+sl(total), hist.length+' '+(hist.length===1?'ronde':'rondes')+' gespeeld']);
  h += `<div class="awards">${aw.map(a => `<div class="award"><span class="ae">${a[0]}</span><small>${a[1]}</small><b>${a[2]}</b><span class="as">${a[3]}</span></div>`).join('')}</div>`;
  if(S.mode==='bus' && S.bus && S.bus.ride){
    const R = S.bus.ride;
    h += `<div class="busnote">${ic('bus')} ${esc(nm(S.bus.driver))} ${R.st==='win' ? `is uit de bus na ${R.tries} ${R.tries===1?'poging':'pogingen'} (${R.total} ${sl(R.total)})` : `zat nog in de bus (${R.total} ${sl(R.total)})`}</div>`;
  }
  h += viewNacht();
  h += `<h3>Eindstand</h3><div class="etab"><div class="erow th"><span>#</span><span>Speler</span><span class="center">Gedronken</span><span class="center">${S.mode==='boer' ? 'Punten' : ['wof','dow'].includes(S.mode) ? 'Straf­punten' : 'Uitgedeeld'}</span></div>
    ${rows.map((p,i) => `<div class="erow ${i===0 && p.drunk ? 'first' : ''}"><span class="rk">${i+1}</span><span class="who">${av(p.id)}${vn(p.id)}${p.drive?' '+DRV:''}</span><span class="num">${p.drunk}</span><span class="num g">${S.mode==='boer' ? ((S.score||{})[p.id]||0) : ['wof','dow'].includes(S.mode) ? ((S.pen||{})[p.id]||0) : p.given}</span></div>`).join('')}</div>`;
  if(hist.length){
    h += `<h3>Alles wat er gebeurd is</h3><div class="hist">${hist.map(e => {
      const d = Object.entries(e.d||{}).filter(x => x[1]>0).sort((a,b) => b[1]-a[1]);
      const t = d.reduce((a,x) => a+x[1], 0);
      return `<details><summary><span class="hn disp">${e.n}</span><span class="ht"><b>${esc(e.label)}</b><small>${esc(e.text || e.note || '')}</small></span><span class="hs">${t} ${ic('beer')}</span></summary>
        <div class="hd">${e.note && e.text ? `<p>${esc(e.note)}</p>` : ''}${d.length ? `<div class="chips">${d.map(([id,n]) => `<span class="chip">${av(id)}${vn(id)} · ${n}</span>`).join('')}</div>` : '<p>Niemand hoefde te drinken.</p>'}</div></details>`;
    }).join('')}</div>`;
  }
  h += endPrem();
  if(role!=='host') h += waitBox('Wachten op de host', 'Nog een potje of afsluiten?') + `<button class="link" data-a="leave">Spel verlaten</button>`;
  return h;
}

function viewSum(){
  const c = S.cm || {}, d = S.cur || {};
  const rows = Object.entries(d).filter(x => x[1]>0 && P(x[0])).sort((a,b) => b[1]-a[1]);
  const mine = d[myId] || 0, others = rows.filter(x => x[0]!==myId);
  let h = `<div class="rhead"><span class="pill">${ic('cards')} ${esc(c.label || 'Bussen')}</span><span class="pill">Overzicht</span></div>`;
  if(mine) h += `<div class="sumtop red" data-anim="sum-${S.gid}-${c.n}-${c.label}"><div class="coaster"><b>${mine}</b><small>${sl(mine)}</small></div><div class="t">Jij moet ${mine} ${sl(mine)} nemen</div><small>${(P(myId)||{}).drive ? DRV+' Rijmodus staat aan' : 'Proost'}</small></div>`;
  else h += `<div class="sumtop green" data-anim="sum-${S.gid}-${c.n}-${c.label}"><div class="n">${art('thumbup')}</div><div class="t">Jij hoeft niks te drinken</div><small>${rows.length ? 'Maar deze mensen wel:' : 'Deze ronde drinkt niemand.'}</small></div>`;
  if(S.res && S.res.gives){ if(S.res.gives.some(g => g.id===myId && g.left>0)) h += personal(S.res, true); h += pendingOthers(S.res); }
  if(others.length) h += `<h3>${mine ? 'Ook drinken' : 'Wie moet er drinken'}</h3><div class="pz-list">${others.map(([id,n]) => `<div class="pz-row">${av(id,'lg')}<span class="nm">${esc(nm(id))}${(P(id)||{}).drive?' '+DRV:''}</span><span class="n disp">${n}</span></div>`).join('')}</div>`;
  if(role!=='host') h += waitBox('Even drinken', 'De host gaat zo verder.');
  return h;
}
