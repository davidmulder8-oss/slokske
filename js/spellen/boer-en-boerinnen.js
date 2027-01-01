'use strict';
/* ---------- Boer en Boerinnen (Slokske Original) ---------- */
const BOER = {l:'Boer en Boerinnen', e:ic('ace')};
const boerCfg = () => Object.assign({n:'auto', inzet:'slokken', tijd:15}, S.set.boer || {});
function boerCount(n){
  const c = boerCfg(); let k = c.n==='auto' ? (n>=8 ? 2 : 1) : +c.n;
  return Math.max(1, Math.min(k, n - 2));
}
const boerWord = id => (P(id) || {}).g==='girl' ? 'Boerin' : 'Boer';
function boerRole(r, id){ return id===r.teller ? 'Teller' : r.boeren.includes(id) ? boerWord(id) : 'Burger'; }
function boerActie(inzet){
  return inzet==='water' ? 'een slok water te nemen' : inzet==='punten' ? 'een slok van je drankje te nemen, alcoholvrij mag ook' : 'je drankje te drinken';
}
function boerNextTeller(){
  const list = S.players; let i = S.boerIdx==null ? -1 : S.boerIdx;
  for(let k=0;k<list.length;k++){ i = (i+1) % list.length; if(list[i].on){ S.boerIdx = i; return list[i].id; } }
  return list[0].id;
}
function makeBoer(ids, t0){
  const c = boerCfg(), teller = boerNextTeller();
  const rest = shuffle(ids.filter(id => id!==teller));
  return {type:'boer', ids, ans:{}, t0, teller, boeren:rest.slice(0, boerCount(ids.length)), seen:{}, stage:'deal', until:t0 + 60000, inzet:c.inzet, tijd:+c.tijd || 15};
}
function boerAdvance(r){
  const now = Date.now();
  if(r.stage==='deal'){ r.stage = 'eyes'; r.until = now + 4000; }
  else if(r.stage==='eyes'){ r.stage = 'drink'; r.until = now + r.tijd*1000; }
  else if(r.stage==='drink'){ r.stage = 'guess'; r.until = now + 60000; }
  r.ts = now; push();
}
function boerTick(r, now){
  if(r.stage==='deal'){
    const el = r.ids.filter(id => { const p = P(id); return p && p.on; });
    if(now>=r.until || (el.length && el.every(id => r.seen[id]))){ boerAdvance(r); return 1; }
    return 2;
  }
  if((r.stage==='eyes' || r.stage==='drink') && now>=r.until){ boerAdvance(r); return 1; }
  if(r.stage==='guess' && now>=r.until){ endRound(); return 1; }
  return 2;
}
function boerAnswer(id, m, r){
  if(!r.ids.includes(id) && id!==myId) return;
  if(r.stage==='deal' && m.v==='seen'){ r.seen[id] = 1; const el = r.ids.filter(x => { const p = P(x); return p && p.on; }); if(el.every(x => r.seen[x])) boerAdvance(r); else push(); return; }
  if(r.stage==='guess' && m.v==='pick'){
    const tellerOff = !(P(r.teller) && P(r.teller).on);
    if(id!==r.teller && !(id===myId && tellerOff)) return;
    if(!r.ids.includes(m.who) || m.who===r.teller) return;
    r.pick = m.who; endRound();
  }
}
function boerResult(r, res, D, G, on){
  res.mini = true; res.teller = r.teller; res.boeren = r.boeren.slice(); res.pick = r.pick || null; res.inzet = r.inzet;
  res.roles = r.ids.map(id => ({id, role:boerRole(r, id)}));
  S.score = S.score || {}; S.pen = S.pen || {}; S.curS = S.curS || {}; S.curP = S.curP || {};
  const point = (map, cur, id) => { map[id] = (map[id]||0) + 1; cur[id] = (cur[id]||0) + 1; };
  const ok = !!r.pick && r.boeren.includes(r.pick);
  res.ok = ok;
  if(ok){
    point(S.score, S.curS, r.teller);
    res.note = nm(r.teller)+' had het goed: '+nm(r.pick)+' was de '+boerWord(r.pick)+'.';
  } else {
    point(S.pen, S.curP, r.teller);
    if(r.inzet!=='punten') D(r.teller, 2, r.pick ? 'Verkeerd aangewezen' : 'Niemand aangewezen');
    r.boeren.forEach(id => point(S.score, S.curS, id));
    res.note = r.pick ? nm(r.pick)+' was een Burger. '+r.boeren.map(id => nm(id)).join(' en ')+(r.boeren.length>1 ? ' komen' : ' komt')+' ermee weg.' : 'De Teller koos niemand. '+r.boeren.map(id => nm(id)).join(' en ')+(r.boeren.length>1 ? ' komen' : ' komt')+' ermee weg.';
  }
  res.board = S.players.map(p => ({id:p.id, s:S.score[p.id]||0, p:S.pen[p.id]||0})).sort((a,b) => b.s-a.s || a.p-b.p);
  res.revealAt = Date.now() + 3000;
}


/* ---------- Boer en Boerinnen: schermen ---------- */
function boerRoleCard(r, id){
  const role = boerRole(r, id), isBoer = role==='Boer' || role==='Boerin';
  const txt = role==='Teller' ? 'Jij moet de geheime drinker ontmaskeren. Zo meteen kijk je weg. Daarna wijs je één speler aan.'
    : isBoer ? `Jij bent de geheime drinker. Zo meteen heb je ${r.tijd} seconden om ongemerkt ${boerActie(r.inzet)}. Laat niets merken.`
    : 'Je hebt geen speciale rol. Doe normaal, of juist een beetje verdacht, en zet de Teller op het verkeerde been.';
  const open = ui.boerOpen===rkey();
  return `<button class="bcard ${open ? 'open' : ''}" data-a="boerFlip" aria-label="Je rol">
    <span class="bface bback"><img src="logo.webp?v=4" alt=""><small>Tik om je rol te bekijken</small></span>
    <span class="bface bfront ${isBoer ? 'gold' : ''}"><small>Jouw rol</small><b>${role==='Teller' ? 'De Teller' : isBoer ? 'De '+role : 'Burger'}</b><span>${txt}</span><small>Tik om de kaart weer om te draaien</small></span>
  </button>`;
}
function viewBoer(r){
  const isT = r.teller===myId, inR = r.ids.includes(myId), host = role==='host';
  let h = `<div class="rhead"><span class="pill">${ic('ace')} Boer en Boerinnen</span><span class="pill">Ronde ${S.n}/${S.total}</span></div>`;
  if(!inR) return h + waitBox('Je kijkt mee', 'Volgende ronde doe je mee.');
  if(r.stage==='deal'){
    const el = r.ids.filter(id => { const p = P(id); return p && p.on; }), n = el.filter(id => r.seen[id]).length;
    h += `<p class="sub center" style="margin-top:16px">Bekijk je geheime rol. Laat niemand meekijken.</p>` + boerRoleCard(r, myId);
    h += r.seen[myId] ? waitBox('Rol gezien', `Wachten op de rest (${n}/${el.length})`) : `<button class="btn cream" data-a="ans" data-v="seen">${ic('check')} Ik heb mijn rol gezien</button><p class="count">${n}/${el.length} klaar</p>`;
    return h;
  }
  if(r.stage==='eyes'){
    if(isT) return h + `<div class="bstage"><div class="bbig">Draai je om</div><p>Sluit je ogen of kijk de andere kant op. De geheime fase begint over</p><div class="btimer disp" data-dl="${r.until}"></div></div>`;
    return h + `<div class="bstage"><p>${esc(nm(r.teller))} is de Teller</p><div class="bbig">De Teller draait zich om</div><p>De geheime fase begint over</p><div class="btimer disp" data-dl="${r.until}"></div></div>`;
  }
  if(r.stage==='drink'){
    if(isT) return h + `<div class="bdark"><b>Niet kijken</b><span class="disp" data-dl="${r.until}"></span></div>`;
    const isBoer = r.boeren.includes(myId);
    return h + `<div class="bstage"><div class="bring"><span class="btimer disp" data-dl="${r.until}"></span></div><div class="bbig">Stil</div><p>${isBoer ? 'Jij bent de geheime drinker. Nu ongemerkt '+({water:'een slok water nemen', punten:'een slok van je drankje nemen'}[r.inzet] || 'je drankje drinken')+'.' : 'Doe gewoon normaal. Of juist een beetje verdacht.'}</p></div>`;
  }
  if(r.stage==='guess'){
    const tellerOff = !(P(r.teller) && P(r.teller).on);
    if(isT || (host && tellerOff)){
      const opts = r.ids.filter(id => id!==r.teller);
      return h + `<div class="q center" style="margin-top:16px">Wie is de geheime drinker?</div><p class="sub center">${r.boeren.length>1 ? 'Er zijn '+r.boeren.length+' geheime drinkers. Wijs er één aan.' : 'Wijs één speler aan.'}${!isT ? ' De Teller is offline, dus jij kiest als host.' : ''}</p>
        <div class="pgrid">${opts.map(id => `<button class="pbtn" data-a="boerPick" data-id="${id}">${av(id)}<span>${vn(id)}</span></button>`).join('')}</div>
        <p class="count"><span data-dl="${r.until}"></span> seconden</p>`;
    }
    return h + `<div class="bstage"><div class="bbig">${esc(nm(r.teller))} kiest</div><p>Wie heeft er stiekem gedronken? Houd je gezicht in de plooi.</p><div class="btimer disp" data-dl="${r.until}"></div></div>`;
  }
  return h;
}
function boerResView(res){
  if(res.revealAt && hnow() < res.revealAt) return `<div class="bstage"><p>${res.pick ? esc(nm(res.teller))+' wijst '+esc(nm(res.pick))+' aan' : 'De tijd is om'}</p><div class="bbig">De ontmaskering</div><div class="btimer disp" data-dl="${res.revealAt}"></div></div>`;
  let h = `<div class="verdict ${res.ok ? 't' : 'f'}">${res.ok ? 'Ontmaskerd' : 'Ontsnapt'}</div>`;
  h += `<div class="bgrid">${res.roles.map((x,i) => { const gold = x.role==='Boer' || x.role==='Boerin';
    return `<div class="bmini ${gold ? 'gold' : ''} ${res.pick===x.id ? 'picked' : ''}" style="animation-delay:${.1+i*.09}s">${av(x.id)}<b>${esc(nm(x.id))}</b><small>${x.role}${res.pick===x.id ? ' · aangewezen' : ''}</small></div>`; }).join('')}</div>`;
  h += `<h3>Stand</h3><div class="dl">${res.board.map(x => `<div class="row">${av(x.id)}<div class="nm">${esc(nm(x.id))}<small>${x.p} ${x.p===1 ? 'strafpunt' : 'strafpunten'}</small></div><div class="n" style="color:var(--acc)">${x.s}</div></div>`).join('')}</div>`;
  return h;
}

