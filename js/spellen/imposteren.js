'use strict';
/* ---------- Imposteren ---------- */
const SNAP = {l:'Imposteren', e:ic('question')};
const SNAP_VAR = {
  imp:   ['Imposter', 'Eén speler krijgt geen woord, alleen de categorie. Die moet bluffen.'],
  mr:    ['Mr. Snap er geen bal van', 'Eén speler krijgt een woord dat erop lijkt, en weet zelf niet dat hij de vreemde eend is.'],
  beide: ['Allebei', 'Eén imposter én één Mr. Snap er geen bal van in dezelfde ronde. Vanaf 4 spelers.'],
  chaos: ['Chaos', 'Elke ronde een verrassing: imposter, Mr. Snap of allebei. Niemand weet wat er speelt.']
};
const snapVar = () => SNAP_VAR[S.set.snap] && !snapLocked(S.set.snap) ? S.set.snap : 'imp';
function makeSnap(ids, t0){
  let v = snapVar(); const n = ids.length;
  if(v==='chaos') v = pick(n>=4 ? ['imp','mr','beide'] : ['imp','mr']);
  if(v==='beide' && n<4) v = 'imp';
  const W = window.SLOKKIE_SNAP || [{w:'bier', s:'wijn', c:'Drinken'}];
  const d = draw('snap', W), flip = Math.random()<.5;
  const sh = shuffle(ids.slice());
  const imp = v==='imp' || v==='beide' ? sh[0] : null;
  const mr = v==='mr' ? sh[0] : v==='beide' ? sh[1] : null;
  const ok = ids.filter(id => id!==imp);
  const first = pick(ok), i0 = ids.indexOf(first);
  return {type:'snap', ids, ans:{}, t0, v, w:flip ? d.s : d.w, s:flip ? d.w : d.s, c:d.c, imp, mr, order:ids.slice(i0).concat(ids.slice(0, i0)), seen:{}, votes:{}, stage:'deal', until:t0 + 90000};
}
function snapWord(r, id){ return id===r.imp ? null : id===r.mr ? r.s : r.w; }
function snapGo(r){
  const now = Date.now();
  if(r.stage==='deal'){ r.stage = 'talk'; r.until = 0; }
  else if(r.stage==='talk'){ r.stage = 'vote'; r.until = now + 90000; }
  else if(r.stage==='vote'){ endRound(); return; }
  r.ts = now; push();
}
function snapTick(r, now){
  const el = r.ids.filter(id => { const p = P(id); return p && p.on; });
  if(r.stage==='deal' && (now>=r.until || (el.length && el.every(id => r.seen[id])))){ snapGo(r); return 1; }
  if(r.stage==='vote' && (now>=r.until || (el.length && el.every(id => r.votes[id])))){ endRound(); return 1; }
  return 2;
}
function snapAnswer(id, m, r){
  if(!r.ids.includes(id)) return;
  if(r.stage==='deal' && m.v==='seen'){ r.seen[id] = 1; push(); return; }
  if(r.stage==='vote' && m.v==='vote' && r.ids.includes(m.who) && m.who!==id){ r.votes[id] = m.who; push(); }
}
function snapResult(r, res, D, G){
  res.mini = true; res.w = r.w; res.s = r.s; res.c = r.c; res.imp = r.imp; res.mr = r.mr; res.v = r.v; res.votes = Object.assign({}, r.votes);
  const fakes = [r.imp, r.mr].filter(Boolean), cnt = {};
  Object.values(r.votes).forEach(t => cnt[t] = (cnt[t]||0) + 1);
  const max = Math.max(0, ...Object.values(cnt)), top = Object.keys(cnt).filter(k => cnt[k]===max);
  const caught = max>0 && top.length===1 && fakes.includes(top[0]) ? top[0] : null;
  res.cnt = cnt; res.caught = caught; res.top = top.length===1 ? top[0] : null;
  const rol = id => id===r.imp ? 'de imposter' : 'Mr. Snap er geen bal van';
  if(caught){
    D(caught, 3, 'Ontmaskerd als '+rol(caught));
    res.note = nm(caught)+' is ontmaskerd als '+rol(caught)+' en drinkt.';
  } else {
    r.ids.filter(id => !fakes.includes(r.votes[id]) && !fakes.includes(id)).forEach(id => D(id, 2, r.votes[id] ? 'Verkeerd gestemd' : 'Niet gestemd'));
    fakes.forEach(id => G(id, 2, 'Niet ontmaskerd'));
    res.note = (res.top ? nm(res.top)+' kreeg de meeste stemmen, maar snapte het gewoon. ' : 'Geen duidelijke winnaar bij het stemmen. ') + fakes.map(id => nm(id)).join(' en ')+(fakes.length>1 ? ' komen' : ' komt')+' ermee weg.';
  }
  res.revealAt = Date.now() + 3000;
}



/* ---------- Imposteren: schermen ---------- */
function snapLobby(){
  const v = snapVar();
  return `<h3>Spelvariant</h3>${Object.keys(SNAP_VAR).map(k => `<button class="tog radio ${v===k && !snapLocked(k) ? 'on' : ''} ${snapLocked(k) ? 'locked' : ''}" data-a="set" data-k="snap" data-v="${k}"><span>${SNAP_VAR[k][0]}${snapLocked(k) ? ' <i class="zb">Premium</i>' : ''}<small>${SNAP_VAR[k][1]}</small></span><i class="sw"></i></button>`).join('')}
    <p class="hint">Minimaal 3 spelers. Ruim 400 woorden, geen woord komt twee keer.</p>`;
}
function snapCard(r, id){
  const w = snapWord(r, id), open = ui.snapOpen==='snap'+r.t0+r.stage;
  const front = w==null ? `<small>Jij bent</small><b>De imposter</b><span>Jij hebt geen woord. De categorie is <i class="sc">${esc(r.c)}</i>. Luister goed en bluf mee.</span>`
    : `<small>Jouw woord</small><b>${esc(w)}</b><span>Zeg straks één woord dat hierbij past. Niet te makkelijk, maar ook niet te vaag.</span>`;
  return `<button class="bcard ${open ? 'open' : ''}" data-a="snapFlip" aria-label="Je woord">
    <span class="bface bback"><img src="logo.webp?v=4" alt=""><small>Tik om je woord te zien</small></span>
    <span class="bface bfront ${w==null ? 'gold' : ''}">${front}<small>Tik om de kaart weer om te draaien</small></span>
  </button>`;
}
function viewSnap(r){
  const inR = r.ids.includes(myId);
  let h = `<div class="rhead"><span class="pill">${ic('question')} Imposteren</span><span class="pill">Ronde ${S.n}/${S.total}</span></div>`;
  if(!inR) return h + waitBox('Je kijkt mee', 'Volgende ronde doe je mee.');
  if(r.stage==='deal'){
    const el = r.ids.filter(id => { const p = P(id); return p && p.on; }), n = el.filter(id => r.seen[id]).length;
    h += `<p class="sub center" style="margin-top:16px">Bekijk je woord. Laat niemand meekijken.</p>` + snapCard(r, myId);
    return h + (r.seen[myId] ? waitBox('Gezien', `Wachten op de rest (${n}/${el.length})`) : `<button class="btn cream" data-a="ans" data-v="seen">${ic('check')} Ik heb mijn woord gezien</button><p class="count">${n}/${el.length} klaar</p>`);
  }
  if(r.stage==='talk'){
    return h + `<div class="bstage"><p>Om de beurt zeg je hardop één woord dat bij jouw woord past</p><div class="bbig">${esc(nm(r.order[0]))} begint</div></div>
      <div class="snaporder">${r.order.map((id,i) => `<span>${i+1}. ${av(id)}${vn(id)}</span>`).join('')}</div>` + snapCard(r, myId) +
      `<p class="hint center">${role==='host' ? 'Is iedereen geweest? Tik op Naar het stemmen. Wil je nog een rondje, ga dan gewoon nog een keer de kring rond.' : 'De host start het stemmen.'}</p>`;
  }
  if(r.stage==='vote'){
    const el = r.ids.filter(id => { const p = P(id); return p && p.on; }), n = el.filter(id => r.votes[id]).length;
    if(r.votes[myId]) return h + waitBox('Stem binnen', `Je stemde op ${esc(nm(r.votes[myId]))}. Wachten op de rest (${n}/${el.length})`);
    return h + `<div class="q center" style="margin-top:16px">Wie snapt er geen bal van?</div><p class="sub center">Stem op de speler die volgens jou niet hetzelfde woord had.</p>
      <div class="pgrid">${r.ids.filter(id => id!==myId).map(id => `<button class="pbtn" data-a="snapVote" data-id="${id}">${av(id)}<span>${vn(id)}</span></button>`).join('')}</div>
      <p class="count">${n}/${el.length} gestemd · <span data-dl="${r.until}"></span> sec</p>`;
  }
  return h;
}
function snapResView(res){
  if(res.revealAt && hnow() < res.revealAt) return `<div class="bstage"><p>De stemmen zijn geteld</p><div class="bbig">Wie snapte er geen bal van?</div><div class="btimer disp" data-dl="${res.revealAt}"></div></div>`;
  const rol = id => id===res.imp ? 'Imposter' : id===res.mr ? 'Mr. Snap er geen bal van' : '';
  let h = `<div class="verdict ${res.caught ? 't' : 'f'}">${res.caught ? 'Ontmaskerd' : 'Ontsnapt'}</div>`;
  h += `<div class="snapwords"><div><small>Het woord</small><b>${esc(res.w)}</b></div>${res.mr ? `<div class="alt"><small>Mr. Snap had</small><b>${esc(res.s)}</b></div>` : ''}${res.imp ? `<div class="alt"><small>Imposter kreeg</small><b>${esc(res.c)}</b></div>` : ''}</div>`;
  const ids = Object.keys(res.cnt).concat([res.imp, res.mr].filter(x => x && !res.cnt[x]));
  h += `<h3>Stemmen</h3><div class="dl">${S.players.filter(p => ids.includes(p.id) || Object.keys(res.votes).includes(p.id)).sort((a,b) => (res.cnt[b.id]||0)-(res.cnt[a.id]||0)).map(p => `<div class="row">${av(p.id)}<div class="nm">${esc(p.name)}<small>${rol(p.id) || 'Snapte het'}${res.votes[p.id] ? ' · stemde op '+esc(nm(res.votes[p.id])) : ''}</small></div><div class="n" style="color:${rol(p.id) ? 'var(--acc)' : 'var(--cream)'}">${res.cnt[p.id]||0}</div></div>`).join('')}</div>`;
  return h;
}


