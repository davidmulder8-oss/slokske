'use strict';
/* ================= Host: spelregels ================= */
const active = () => S.players.filter(p => p.on);
function draw(kind, arr){
  let d = H.decks[kind];
  const lim = freeLim() && !kind.startsWith('bd') && arr.length >= 10;
  if(!d || !d.length || d.some(i => i>=arr.length || (lim && !freeIdx(i)))) d = H.decks[kind] = shuffle([...arr.keys()].filter(i => !lim || freeIdx(i)));
  return arr[d.pop()];
}
function radList(){
  const l = [];
  if(S.set.rad.flirt) (V.rad.flirt||[]).forEach((t,i) => l.push({t, c:'Flirt', nr:i+1}));
  if(S.set.rad.drama) (V.rad.drama||[]).forEach((t,i) => l.push({t, c:'Drama & chaos', nr:i+51}));
  return l;
}
/* slokken toekennen, met de limiet van de rijmodus; houdt ook de ronde-geschiedenis bij */
function addSips(id, n){
  const p = P(id); if(!p) return 0;
  n = Math.min(n, capLeft(id)); if(n<=0) return 0;
  p.drunk += n;
  S.cur = S.cur || {}; S.cur[id] = (S.cur[id]||0) + n;
  if(p.vip){ S.lastS = S.lastS || {}; S.lastS[id] = {n, k:wkey()}; }
  if(S.mode==='bus' && S.bus && S.bus.stage==='pyr'){ S.bus.pyrDrunk = S.bus.pyrDrunk || {}; S.bus.pyrDrunk[id] = (S.bus.pyrDrunk[id]||0) + n; }
  return n;
}
function drink(res, id, n, why){
  const k = addSips(id, n);
  if(k>0) res.drinks.push({id, n:k, why});
  else if(P(id) && P(id).drive && n>0) res.drinks.push({id, n:0, why:why+' (max bereikt, rijdt)'});
  return k;
}
function resetCur(){ S.cur = {}; S.curG = {}; S.curS = {}; S.curP = {}; }
function bucket(label, text){ archive(); S.cm = {n:S.n, label, text:text||'', note:''}; resetCur(); }
function archive(){
  if(S.cm){ S.hist = S.hist || []; S.hist.push(Object.assign({}, S.cm, {d:S.cur || {}})); }
  S.cm = null; resetCur();
}
function goEnd(){ archive(); S.phase = 'end'; nachtTel(); push(); }
function allIn(r){
  if(!r || !['quiz','likely','never','tot','tap','kent','hl','duel','bq','getal','emo','wnw','wof','mem','snel','react','reken','stroop','vlag','schat'].includes(r.type)) return false;
  const elig = r.ids.filter(id => { const p = P(id); return p && p.on; });
  return elig.length>0 && elig.every(id => r.ans[id]);
}

function hostStart(){
  try{ if(!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) accApi('/play', {mode:(MODES[S.mode] || {}).l || S.mode, name:PROF ? PROF.name : '', ck:PROF ? PROF.ck || '' : '', n:S.players.filter(p => p.on).length, ps:S.players.filter(p => p.on).map(p => p.name), lang:window.SLK_I18N ? SLK_I18N.lang : 'nl'}).catch(() => {}); }catch(e){}
  S.players.forEach(p => { p.drunk = 0; p.given = 0; });
  S.n = 0; S.r = null; S.res = null; S.bus = null; S.last = null;
  S.hist = []; S.cm = null; resetCur(); S.gid = rid(4); S.t0 = Date.now(); S.score = {}; S.pen = {}; S.boerIdx = Math.floor(Math.random()*Math.max(1, S.players.length)) - 1; S.tstreak = {}; S.dowIdx = Math.floor(Math.random()*Math.max(1, S.players.length)) - 1;
  if(S.mode==='bus') busStart();
  else if(S.mode==='vier') vierStart();
  else if(S.mode==='br') brStart();
  else if(S.mode==='ub') ubStart();
  else if(S.mode==='bord') bdStart();
  else if(S.mode==='rt') rtStart();
  else if(S.mode==='kb') kbStart();
  else if(NEWG[S.mode]) NEWG[S.mode].start();
  else { S.total = S.mode==='wof' ? Math.min(S.set.rounds, MV.welOfNiet.length || 20) : S.set.rounds; nextRound(); }
}

function nextRound(){
  if(S.n >= S.total){ goEnd(); return; }
  S.n++; S.res = null;
  startRound(pickType());
}
function pickType(){
  if(S.mode==='rad') return 'rad';
  if(S.mode==='wof') return 'wof';
  if(S.mode==='dow') return 'dow';
  if(S.mode==='boer') return 'boer';
  if(S.mode==='snap') return 'snap';
  if(S.mode==='rt') return 'rt';
  if(NEWG[S.mode]) return S.mode;
  const mini = S.mode==='mini', src = mini ? (S.set.mini || allMini()) : S.set.types;
  const nOn = active().length;
  let types = Object.keys(mini ? MINI : TYPES).filter(k => src[k] && (mini || !TYPES[k].min || nOn >= TYPES[k].min));
  if(!types.length) types = [mini ? 'getal' : 'quiz'];
  if(types.length>1) types = types.filter(t => t!==S.last);
  const t = pick(types); S.last = t; return t;
}
function startRound(type){
  const ids = active().map(p => p.id);
  const t0 = Date.now();
  if(type==='rad'){
    const list = radList();
    const d = draw('rad-'+(S.set.rad.flirt?'f':'')+(S.set.rad.drama?'d':''), list);
    S.r = {type:'rad', ids, ans:{}, who:pick(ids), dare:d.t, cat:d.c, nr:d.nr, n:2, stage:'spin', t0, dl:t0+4300};
    bucket('Het Rad', d.t);
    S.phase = 'play'; push(); return;
  }
  if(NEWG[type]){
    const r = NEWG[type].make(ids, t0);
    bucket(NEWG[type].l, r.log || '');
    S.r = r; S.phase = 'play'; push(); return;
  }
  if(type==='rt'){
    const r = makeRt(ids, t0);
    if(!r){ goEnd(); return; }
    bucket('Riddertoernooi', r.label + ': ' + nm(r.a) + ' tegen ' + nm(r.b));
    S.r = r; S.phase = 'play'; push(); return;
  }
  if(type==='snap'){
    const r = makeSnap(ids, t0);
    bucket('Imposteren', r.w);
    S.r = r; S.phase = 'play'; push(); return;
  }
  if(type==='boer'){
    const r = makeBoer(ids, t0);
    bucket('Boer en Boerinnen', '');
    S.r = r; S.phase = 'play'; push(); return;
  }
  if(type==='dow'){
    const r = makeDow(ids, t0);
    bucket('Doen of Waarheid', '');
    S.r = r; S.phase = 'play'; push(); return;
  }
  if(MINI[type] || type==='wof'){
    const r = makeMini(type, ids, t0);
    bucket(modeInfo(type).l, miniText(r));
    S.r = r; S.phase = 'play'; push(); return;
  }
  const r = {type, ids, ans:{}, t0};
  if(type==='quiz'){
    const q = draw('quiz', V.quiz); const order = shuffle([0,1,2,3]);
    r.q = q[0]; r.opts = order.map(i => q[i+1]); r.ok = order.indexOf(0); r.dl = t0+20000;
  } else if(type==='likely'){ r.q = draw('likely', V.likely); r.dl = t0+20000; }
  else if(type==='never'){ r.q = draw('never', V.never); r.opts = ['Wel gedaan','Nooit gedaan']; r.dl = t0+15000; }
  else if(type==='tot'){ r.opts = draw('tot', V.thisorthat).slice(); r.dl = t0+12000; }
  else if(type==='tap'){ r.goAt = t0 + 2500 + Math.random()*3500; r.dl = r.goAt + 7000; }
  else if(type==='wheel'){ r.who = pick(ids); r.out = pick(['drink','give','buddy','all','safe']); r.dl = t0+4500; }
  else if(type==='bom'){ r.holder = pick(ids); r.prev = null; r.sub = 0; r.passes = 0; r.boom = t0 + RS_MS + 9000 + Math.random()*14000; r.dl = r.boom; }
  else if(type==='kent'){ r.who = pick(ids); r.opts = draw('tot', V.thisorthat).slice(); r.dl = t0 + RS_MS + 20000; }
  else if(type==='hl'){ const d = newDeck(); r.card = d.find(c => cv(c) > 3 && cv(c) < 13); r.next = d.find(c => c !== r.card); r.dl = t0 + RS_MS + 14000; }
  else if(type==='duel'){ const two = shuffle(ids.slice()).slice(0, 2); r.a = two[0]; r.b = two[1]; const q = draw('quiz', V.quiz), order = shuffle([0,1,2,3]); r.q = q[0]; r.opts = order.map(i => q[i+1]); r.ok = order.indexOf(0); r.dl = t0 + RS_MS + 20000; }
  const txt = type==='bom' ? 'De bom gaat rond' : type==='kent' ? `Wat kiest ${nm(r.who)}: ${r.opts[0]} of ${r.opts[1]}?` : type==='hl' ? `Hoger of lager dan ${cardName(r.card)}?` : type==='duel' ? `${nm(r.a)} tegen ${nm(r.b)}: ${r.q}` : type==='likely' ? `Wie is het meest waarschijnlijk om ${r.q}?` : type==='never' ? `Ik heb nog nooit ${r.q}` : type==='tot' ? `${r.opts[0]} of ${r.opts[1]}?` : (r.q || '');
  bucket(TYPES[type].l, txt);
  S.r = r; S.phase = 'play'; push();
}

function onAnswer(id, m){
  if(S.phase!=='play' || !S.r) return;
  const r = S.r;
  if(r.type==='rad'){
    if(r.stage!=='dare' || r.dec) return;
    if(id!==r.who && !(id===myId && proxy())) return;
    r.dec = m.v==='done' ? 'done' : 'drink';
    endRound(); return;
  }
  if(r.type==='dow'){ dowAnswer(id, m, r); return; }
  if(r.type==='boer'){ boerAnswer(id, m, r); return; }
  if(r.type==='snap'){ snapAnswer(id, m, r); return; }
  if(r.type==='rt'){ rtAnswer(id, m, r); return; }
  if(NEWG[r.type]){ NEWG[r.type].ans(id, m, r); return; }
  if(MINI[r.type] || r.type==='wof'){ miniAnswer(id, m, r); return; }
  if(r.type==='ride'){ if((id===S.bus.driver || (id===myId && proxy()))) rideAct(m.v); return; }
  if(r.type==='vk'){ vkAct(id, m.v); return; }
  if(r.type==='br'){ brAct(id, m.v); return; }
  if(r.type==='bd'){ bdAct(id, m.v); return; }
  if(r.type==='ub'){ ubAct(id, m.v); return; }
  if(r.type==='bom'){
    if(id!==r.holder || m.v!=='pass' || Date.now() >= r.boom) return;
    const others = r.ids.filter(x => x!==id && (P(x)||{}).on); if(!others.length) return;
    r.prev = id; r.holder = pick(others); r.sub++; r.passes++; push(); return;
  }
  if(r.type==='duel'){
    if(!r.ids.includes(id) || r.ans[id]) return;
    let v = m.v;
    if(id===r.a || id===r.b){ v = Number(v); if(!(v>=0 && v<4)) return; } else if(v!==r.a && v!==r.b) return;
    r.ans[id] = {v, t:Date.now()-r.t0}; if(allIn(r)) endRound(); else push(); return;
  }
  if(!r.ids || !r.ids.includes(id) || r.ans[id]) return;
  if(r.type==='tap'){
    const at = Math.min(Number(m.at)||Date.now(), Date.now());
    r.ans[id] = {t:at, early: at < r.goAt};
  } else {
    let v = m.v;
    if(r.type==='likely'){ if(!P(v)) return; }
    else { v = Number(v); if(!(v>=0 && v<(r.type==='quiz'?4:r.type==='bq'&&r.q===4?3:2))) return; }
    // Disco kan niet als je al twee kaarten van dezelfde soort hebt
    if(r.type==='bq' && r.q===4 && v===2 && S.bus && !discoKan(S.bus.hands[id])) return;
    r.ans[id] = {v, t:Date.now()-r.t0};
  }
  if(allIn(r)) endRound(); else push();
}

function onGive(id, to){
  const res = S.res; if(!res || !res.gives) return;
  const g = res.gives.find(g => g.id===id && g.left>0);
  if(!g || to===id || !P(to)) return;
  if(capLeft(to) <= 0) return; // rijdt nog en zit aan het maximum
  const from = P(id);
  if(g.mode==='buddy'){ drink(res, to, g.n, 'Drinkmaatje van '+from.name); g.left = 0; g.to = to; }
  else { g.left--; drink(res, to, 1, busUc() ? 'Undercover uitgedeeld' : 'Van '+from.name); from.given++; S.curG = S.curG || {}; S.curG[id] = (S.curG[id]||0) + 1; }
  push();
}

function endRound(){
  const r = S.r; if(!r || S.phase!=='play') return;
  const res = {type:r.type, drinks:[], gives:[], note:''};
  S.res = res;
  const on = id => { const p = P(id); return p && p.on; };
  const D = (id,n,why) => drink(res, id, sip(n), why);
  const G = (id,n,why,mode) => { const k = sip(n); res.gives.push({id, n:k, left:mode==='buddy'?1:k, why, mode:mode||'give'}); };
  const A = r.ans || {};
  switch(r.type){
    case 'quiz': {
      const cnt=[0,0,0,0]; let best=null;
      r.ids.forEach(id => {
        const a = A[id];
        if(!a){ if(on(id)) D(id,2,'Geen antwoord'); return; }
        cnt[a.v]++;
        if(a.v!==r.ok) D(id,2,'Fout antwoord');
        else if(!best || a.t<best.t) best = {id, t:a.t};
      });
      if(best) G(best.id,3,'Snelste goede antwoord');
      // reeks: drie keer op rij goed levert extra uitdelen op
      S.streak = S.streak || {}; res.streaks = [];
      r.ids.forEach(id => { const a = A[id]; S.streak[id] = a && a.v===r.ok ? (S.streak[id] || 0) + 1 : 0; if(S.streak[id] >= 3 && S.streak[id] % 3 === 0){ G(id, 2, `${S.streak[id]} keer op rij goed`); res.streaks.push(id); } });
      res.q = r.q; res.bars = r.opts.map((o,i) => ({label:o, n:cnt[i], hi:i===r.ok, k:i}));
      res.note = best ? `${nm(best.id)} was het snelst met het goede antwoord (${secs(best.t)})` : 'Niemand had het goed';
      break;
    }
    case 'likely': {
      const t = {};
      r.ids.forEach(id => { const a = A[id]; if(a && P(a.v)) t[a.v] = (t[a.v]||0) + 1; });
      const max = Math.max(0, ...Object.values(t));
      if(!max){ res.note = 'Niemand heeft gestemd, dus iedereen drinkt 1.'; r.ids.filter(on).forEach(id => D(id,1,'Niemand stemde')); }
      else {
        const top = Object.keys(t).filter(id => t[id]===max);
        top.forEach(id => D(id, Math.min(max+1,4), `${max} ${max===1?'stem':'stemmen'}`));
        res.note = top.length>1 ? 'Gelijkspel. Ze drinken allemaal.' : `${nm(top[0])} kreeg de meeste stemmen.`;
      }
      res.q = r.q;
      res.bars = Object.keys(t).sort((a,b) => t[b]-t[a]).map(id => ({label:nm(id), n:t[id], hi:t[id]===max, color:(P(id)||{}).color, id}));
      break;
    }
    case 'never': {
      let wel=0, nooit=0;
      r.ids.forEach(id => { const a = A[id]; if(!a){ if(on(id)) D(id,1,'Geen antwoord'); return; } if(a.v===0){ wel++; D(id,1,'Wel gedaan'); } else nooit++; });
      res.q = r.q; res.bars = [{label:'Wel gedaan', n:wel, color:'#ff4d5e'}, {label:'Nooit gedaan', n:nooit, color:'#3ddc84'}];
      res.note = wel ? `${wel} ${wel===1?'speler heeft':'spelers hebben'} het wel gedaan.` : 'Wat een heilige boontjes';
      break;
    }
    case 'tot': {
      const g = [[],[]];
      r.ids.forEach(id => { const a = A[id]; if(!a){ if(on(id)) D(id,2,'Geen keuze'); return; } g[a.v].push(id); });
      if(g[0].length===g[1].length){ if(g[0].length){ g[0].concat(g[1]).forEach(id => D(id,1,'Gelijkspel')); res.note = 'Gelijkspel: iedereen drinkt 1.'; } else res.note = 'Niemand koos iets.'; }
      else {
        const small = g[0].length < g[1].length ? 0 : 1;
        if(g[small].length){ g[small].forEach(id => D(id,2,'Kleinste groep')); res.note = `De kleinste groep (${r.opts[small]}) drinkt.`; }
        else res.note = 'Iedereen koos hetzelfde, dus niemand drinkt.';
      }
      res.q = `${r.opts[0]} of ${r.opts[1]}?`;
      res.bars = r.opts.map((o,i) => ({label:o, n:g[i].length, color:i ? '#2f7de1' : '#f08a24'}));
      break;
    }
    case 'tap': {
      const valid = [];
      r.ids.forEach(id => { const a = A[id]; if(!a){ if(on(id)) D(id,2,'Niet getikt'); return; } if(a.early) D(id,1,'Te vroeg getikt'); else valid.push({id, t:Math.max(0,a.t-r.goAt)}); });
      valid.sort((a,b) => a.t-b.t);
      if(valid.length){ G(valid[0].id,2,'Snelste tikker'); if(valid.length>1) D(valid[valid.length-1].id,2,'Laatste tikker'); }
      res.bars = valid.map((v,i) => ({label:nm(v.id), n:v.t, txt:secs(v.t), hi:i===0, color:(P(v.id)||{}).color}));
      res.note = valid.length ? `${nm(valid[0].id)} was het snelst` : 'Niemand tikte op tijd.';
      break;
    }
    case 'bom': {
      res.who = r.holder; res.passes = r.passes;
      D(r.holder, 3, 'De bom ontplofte');
      if(r.prev) G(r.prev, 1, 'Gaf de bom op tijd door');
      res.note = `BOEM! De bom ontplofte bij ${nm(r.holder)}` + (r.passes ? ` na ${r.passes} keer doorgeven.` : '.');
      break;
    }
    case 'kent': {
      const w = r.who, keus = A[w]; res.who = w; res.q = `Wat kiest ${nm(w)}?`;
      const cnt = [0, 0]; let goed = 0, gegokt = 0;
      r.ids.filter(id => id!==w).forEach(id => { const a = A[id]; if(!a){ if(on(id)) D(id, 1, 'Geen gok'); return; } cnt[a.v]++; gegokt++; if(keus && a.v===keus.v) goed++; else if(keus) D(id, 2, `Je kent ${nm(w)} niet`); });
      if(!keus){ D(w, 2, 'Geen keuze gemaakt'); res.note = `${nm(w)} koos niks en drinkt.`; }
      else if(gegokt && !goed){ G(w, 3, 'Niemand kent je'); res.note = `Niemand wist dat ${nm(w)} voor ${r.opts[keus.v]} gaat.`; }
      else res.note = `${nm(w)} kiest ${r.opts[keus.v]}. ${goed} van de ${gegokt} wist het.`;
      res.bars = r.opts.map((o, i) => ({label:o, n:cnt[i], hi:keus && keus.v===i, color:i ? '#2f7de1' : '#f08a24'}));
      break;
    }
    case 'hl': {
      const a = cv(r.card), b = cv(r.next), juist = b > a ? 0 : b < a ? 1 : -1; res.card = r.card; res.next = r.next;
      const cnt = [0, 0];
      r.ids.forEach(id => { const x = A[id]; if(!x){ if(on(id)) D(id, 2, 'Geen keuze'); return; } cnt[x.v]++; if(juist===-1) D(id, 1, 'Gelijke kaart'); else if(x.v!==juist) D(id, 2, 'Verkeerd geraden'); });
      res.note = juist===-1 ? `Allebei een ${VAL(a)}: iedereen drinkt 1.` : `De kaart was ${cardName(r.next)}: ${juist ? 'lager' : 'hoger'}.`;
      res.bars = [{label:'Hoger', n:cnt[0], hi:juist===0, color:'#3a9a4a'}, {label:'Lager', n:cnt[1], hi:juist===1, color:'#c0392b'}];
      break;
    }
    case 'duel': {
      const x = A[r.a], y = A[r.b], ok = q => q && q.v===r.ok;
      let win = null;
      if(ok(x) && ok(y)) win = x.t <= y.t ? r.a : r.b; else if(ok(x)) win = r.a; else if(ok(y)) win = r.b;
      if(win){ const los = win===r.a ? r.b : r.a; D(los, 3, 'Duel verloren'); G(win, 2, 'Duel gewonnen'); res.note = `${nm(win)} wint het duel van ${nm(los)}.`; }
      else { D(r.a, 2, 'Geen van beiden goed'); D(r.b, 2, 'Geen van beiden goed'); res.note = 'Allebei fout: ze drinken allebei.'; }
      r.ids.filter(id => id!==r.a && id!==r.b).forEach(id => { const g = A[id]; if(!g){ if(on(id)) D(id, 1, 'Niet gegokt'); return; } if(win && g.v!==win) D(id, 1, 'Op de verliezer gegokt'); });
      res.q = r.q; res.duel = {a:r.a, b:r.b, win, ta:x ? x.t : null, tb:y ? y.t : null, oa:ok(x), ob:ok(y)}; res.ans = r.opts[r.ok];
      break;
    }
    case 'wheel': {
      const w = r.who; res.who = w; res.out = r.out;
      if(r.out==='drink'){ D(w,2,'Het slokkenrad'); res.note = `Het rad wijst ${nm(w)} aan: drinken`; }
      else if(r.out==='give'){ G(w,3,'Het slokkenrad'); res.note = `${nm(w)} mag uitdelen.`; }
      else if(r.out==='buddy'){ D(w,2,'Drinkmaatje kiezen'); G(w,2,'Kies een drinkmaatje','buddy'); res.note = `${nm(w)} kiest een drinkmaatje. Jullie drinken allebei.`; }
      else if(r.out==='all'){ r.ids.filter(on).forEach(id => D(id,1,'Het slokkenrad')); res.note = 'Het rad zegt: iedereen drinkt'; }
      else { G(w,1,'Veilig, deelt 1 uit'); res.note = `${nm(w)} is veilig en deelt 1 uit.`; }
      break;
    }
    case 'rad': {
      res.who = r.who; res.dare = r.dare; res.cat = r.cat; res.nr = r.nr; res.dec = r.dec || 'time';
      if(r.dec==='done'){ G(r.who,1,'Opdracht uitgevoerd'); res.note = `${nm(r.who)} deed de opdracht`; }
      else { D(r.who, r.n, r.dec==='drink' ? 'Opdracht geweigerd' : 'Tijd om'); res.note = r.dec==='drink' ? `${nm(r.who)} durfde niet en drinkt.` : 'De tijd is om, dus drinken'; }
      break;
    }
    case 'bq': {
      const B = S.bus; res.cards = {}; res.q = r.q; res.revealAt = Date.now() + BZ_REV;
      r.ids.forEach(id => {
        const c = busDraw(B); if(!c) return;
        const hand = B.hands[id] || (B.hands[id] = []);
        const a = A[id];
        const ok = a ? busCheck(r.q, hand.map(h => h.c), c, a.v) : false;
        hand.push({c, u:0});
        res.cards[id] = {c, ok, v:a ? a.v : null};
        if(a && r.q===4 && a.v===2){ if(ok){ r.ids.filter(o => o!==id && on(o)).forEach(o => D(o, sip(5), 'Disco van ' + nm(id))); res.note = (res.note ? res.note + ' ' : '') + nm(id) + ' heeft Disco! Iedereen behalve ' + nm(id) + ' drinkt ' + sip(5) + '.'; } else D(id, sip(5), 'Disco fout'); }
        else if(ok) G(id, r.q, 'Goed geraden');
        else if(a || on(id)) D(id, r.q, a ? 'Fout geraden' : 'Geen antwoord');
      });
      break;
    }
    default: if(r.type==='boer') boerResult(r, res, D, G, on); else if(r.type==='snap') snapResult(r, res, D, G); else if(r.type==='rt') rtResult(r, res, D, G); else if(NEWG[r.type]) NEWG[r.type].res(r, res, D, G); else miniResult(r, res, D, G, on);
  }
  if(S.players.length<2) res.gives.forEach(g => g.left = 0);
  if(S.cm){ S.cm.note = res.note || ''; if(r.type==='rad') S.cm.who = r.who; }
  S.phase = 'result'; push();
}


/* ---------- beurten ---------- */
// volgende speler die meedoet, na plek i in de spelerslijst
function nextOn(i){ const L = S.players; for(let k=1;k<=L.length;k++){ const j = (i + k + L.length) % L.length; if(L[j] && L[j].on) return j; } return 0; }

