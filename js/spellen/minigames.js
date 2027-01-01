'use strict';
/* ---------- Minigames en Wel of Niet ---------- */
const norm = s => String(s==null?'':s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
function lev(a, b){
  if(a===b) return 0; if(!a.length) return b.length; if(!b.length) return a.length;
  let prev = Array.from({length:b.length+1}, (_,i) => i);
  for(let i=1;i<=a.length;i++){
    const cur = [i];
    for(let j=1;j<=b.length;j++) cur[j] = Math.min(prev[j]+1, cur[j-1]+1, prev[j-1] + (a[i-1]===b[j-1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
// klopt een antwoord (kleine typfouten en een extra woordje mogen)
function matches(guess, answers){
  const g = norm(guess); if(!g) return false;
  return answers.some(a => {
    const x = norm(a); if(!x) return false;
    if(g===x) return 1;
    if(x.length>=5 && lev(g, x) <= (x.length>=9 ? 2 : 1)) return 1;
    return x.length>=4 && (' '+g+' ').includes(' '+x+' ');
  });
}
const nearWord = (a, b) => a===b || (b.length>=5 && lev(a, b)<=1);
const curTurn = r => r.order[r.turn % r.order.length];
function nextTurn(r, ms){
  for(let k=0;k<r.order.length;k++){
    r.turn++;
    const p = P(curTurn(r));
    if(p && p.on) break;
  }
  r.tdl = Date.now() + (ms || 15000);
}
const eligible = r => r.ids.filter(id => { const p = P(id); return p && p.on; });

function makeMini(type, ids, t0){
  const r = {type, ids, ans:{}, t0};
  if(type==='snel'){ r.stage = 'ready'; r.ready = {}; r.dl = t0 + 40000; }
  else if(type==='react'){ r.cd = t0 + 3000; r.goAt = r.cd + 1500 + Math.random()*4000; r.dl = r.goAt + 6000; r.col = pick(['#3ddc84','#ffc93c','#4cc9f0','#ff9f1c']); }
  else if(type==='getal'){ r.num = 1 + Math.floor(Math.random()*20); r.dl = t0 + 25000; }
  else if(type==='cat'){ r.cat = draw('cat', MV.categorie); r.order = shuffle(ids.slice()); r.turn = 0; r.used = []; r.tdl = t0 + 20000; r.msg = ''; }
  else if(type==='verb'){ r.word = draw('verb', MV.verboden); r.variant = ids.length>2 && Math.random()<.5 ? 'speler' : 'groep'; if(r.variant==='speler') r.target = pick(ids); }
  else if(type==='wbi'){ const q = draw('wbi', MV.wieBenIk); r.n = q.n; r.a = q.a; r.h = q.h; r.shown = 1; r.order = shuffle(ids.slice()); r.turn = 0; r.guesses = []; r.max = 4 + ids.length; r.tdl = t0 + 25000; }
  else if(type==='mem'){ r.words = shuffle(MV.geheugen.slice()).slice(0,10); r.stage = 'show'; r.dl = t0 + 15000; }
  else if(type==='emo'){ const q = draw('emo', MV.emoji); r.e = q.e; r.c = q.c; r.a = q.a; r.al = q.al; r.dl = t0 + 45000; }
  else if(type==='rps'){ r.alive = ids.slice(); r.sub = 1; r.stage = 'pick'; r.dl = t0 + 15000; r.rounds = []; }
  else if(type==='wnw'){ const q = draw('wnw', MV.waarNiet); r.f = q.f; r.w = q.w; r.x = q.x; r.dl = t0 + 20000; }
  else if(type==='wof'){ r.q = draw('wof', MV.welOfNiet); r.dl = t0 + 45000; }
  else if(['reken','stroop','vlag'].includes(type)) makeQuick(type, r);
  else if(type==='schat'){ const q = draw('schat', MV.schatten || []); r.q = q.q; r.a = q.a; r.u = q.u; r.dl = t0 + 30000; }
  return r;
}
function miniText(r){
  return {snel:'Wie tikt het langzaamst?', react:'Tik als het scherm van kleur verandert', getal:'Raad het getal tussen 1 en 20 (het was '+r.num+')',
    cat:r.cat, verb:'Verboden woord: '+r.word, wbi:r.n, mem:'Onthoud 10 woorden', emo:r.e+' · '+r.c, rps:'Tot er één winnaar over is',
    wnw:r.f, wof:r.q, reken:'Rekenrace', stroop:'Kleurtest', vlag:'Vlaggenquiz', schat:r.q}[r.type] || '';
}

/* 1 = afgehandeld (gepusht of afgelopen), 2 = niets gedaan maar geen standaard-deadline, 0 = standaard */
function miniTick(r, now){
  if(r.type==='snel' && r.stage==='ready'){
    const el = eligible(r);
    if(now>=r.dl || (el.length && el.every(id => r.ready[id]))){ snelGo(r); push(); return 1; }
    return 0;
  }
  if(r.type==='mem' && r.stage==='show' && now>=r.dl){ r.stage = 'type'; r.ts = now; r.dl = now + 60000; push(); return 1; }
  if(r.type==='cat' || r.type==='wbi'){
    if(r.out || r.winner) return 2;
    const cur = curTurn(r), p = P(cur);
    if(now>=r.tdl){
      if(r.type==='cat'){ r.out = {id:cur, why:'De tijd was om'}; endRound(); }
      else wbiGuess(r, cur, '', true);
      return 1;
    }
    if(!p || !p.on){ if(eligible(r).length){ nextTurn(r); push(); return 1; } return 2; }
    return 2;
  }
  if(r.type==='rps'){
    if(r.stage==='pick' && now>=r.dl){ rpsResolve(r); return 1; }
    if(r.stage==='show' && now>=r.next){
      if(r.alive.length<=1 || r.sub>=15){ endRound(); return 1; }
      r.sub++; r.ans = {}; r.stage = 'pick'; r.dl = now + 15000; push(); return 1;
    }
    return 2;
  }
  return 0;
}
function snelGo(r){ r.stage = 'go'; r.goAt = Date.now() + 2000 + Math.random()*5000; r.dl = r.goAt + 6000; }

function miniAnswer(id, m, r){
  if(!r.ids.includes(id)) return;
  const v = m.v;
  switch(r.type){
    case 'snel': case 'react': {
      if(r.type==='snel' && r.stage==='ready'){
        if(v==='ready'){ r.ready[id] = 1; const el = eligible(r); if(el.every(x => r.ready[x])) snelGo(r); push(); }
        return;
      }
      if(v!=='tap' || r.ans[id]) return;
      const at = Math.min(Number(m.at)||Date.now(), Date.now());
      r.ans[id] = {t:at, early: at < r.goAt};
      break;
    }
    case 'getal': { const n = Math.round(Number(v)); if(r.ans[id] || !(n>=1 && n<=20)) return; r.ans[id] = {v:n}; break; }
    case 'reken': case 'stroop': case 'vlag': { if(r.ans[id] || ![0,1,2,3].includes(v)) return; r.ans[id] = {v, t:Date.now()-r.t0}; break; }
    case 'schat': { if(r.ans[id]) return; const n = parseNum(v); if(!isFinite(n)) return; r.ans[id] = {v:n}; break; }
    case 'wnw': case 'wof': { if(r.ans[id] || (v!==0 && v!==1)) return; r.ans[id] = {v, t:Date.now()-r.t0}; break; }
    case 'emo': {
      if(r.ans[id] || typeof v!=='string') return;
      const g = v.trim().slice(0,60); if(!g) return;
      r.ans[id] = {v:g, ok:matches(g, [r.a].concat(r.al||[])), t:Date.now()-r.t0};
      break;
    }
    case 'mem': {
      if(r.stage!=='type' || r.ans[id] || !Array.isArray(v)) return;
      const words = [...new Set(v.slice(0,25).map(x => norm(x).slice(0,30)).filter(Boolean))];
      const hit = r.words.filter(w => words.some(x => nearWord(x, norm(w))));
      r.ans[id] = {v:words, ok:hit.length, hit};
      break;
    }
    case 'cat': {
      if(r.out || id!==curTurn(r)) return;
      if(v==='pass'){ r.out = {id, why:'Wist niets meer'}; endRound(); return; }
      if(typeof v!=='string') return;
      const w = v.trim().replace(/\s+/g,' ').slice(0,40); if(!norm(w)) return;
      if(r.used.some(u => norm(u.w)===norm(w))){ r.msg = '"'+w+'" is al genoemd. Probeer iets anders'; push(); return; }
      r.used.push({id, w}); r.msg = ''; nextTurn(r, 12000); push(); return;
    }
    case 'verb': {
      if(r.out || v!=='said') return;
      const who = m.who; if(!r.ids.includes(who) || !P(who)) return;
      if(r.variant==='speler' && (who!==r.target || id===r.target)) return;
      r.out = {id:who, by:id}; endRound(); return;
    }
    case 'wbi': {
      if(r.winner || id!==curTurn(r) || typeof v!=='string') return;
      const g = v.trim().slice(0,50); if(!g) return;
      wbiGuess(r, id, g); return;
    }
    case 'rps': {
      if(r.stage!=='pick' || !r.alive.includes(id) || r.ans[id] || ![0,1,2].includes(v)) return;
      r.ans[id] = {v};
      if(r.alive.every(x => r.ans[x] || !(P(x) && P(x).on))) rpsResolve(r); else push();
      return;
    }
    default: return;
  }
  if(allIn(r)) endRound(); else push();
}
function wbiGuess(r, id, g, timeout){
  const ok = !timeout && matches(g, [r.n].concat(r.a));
  r.guesses.push({id, g: timeout ? '' : g, ok});
  if(ok){ r.winner = id; endRound(); return; }
  r.shown = Math.min(r.h.length, r.shown + 1);
  if(r.guesses.length >= r.max){ endRound(); return; }
  nextTurn(r, 25000); push();
}
const BEATS = (a, b) => (a===0 && b===2) || (a===1 && b===0) || (a===2 && b===1);
function rpsResolve(r){
  const answered = r.alive.filter(x => r.ans[x]);
  if(!answered.length){ endRound(); return; }
  let out = r.alive.filter(x => !r.ans[x]);
  const kinds = [...new Set(answered.map(x => r.ans[x].v))];
  if(kinds.length===2){ const win = BEATS(kinds[0], kinds[1]) ? kinds[0] : kinds[1]; out = out.concat(answered.filter(x => r.ans[x].v!==win)); }
  const picks = {}; answered.forEach(x => picks[x] = r.ans[x].v);
  r.rounds.push({picks, out, all:r.alive.slice()});
  r.alive = r.alive.filter(x => !out.includes(x));
  r.stage = 'show'; r.next = Date.now() + 3800; r.dl = r.next;
  push();
}

/* uitslag van een minigame of Wel of Niet */
function miniResult(r, res, D, G, on){
  const A = r.ans || {};
  res.mini = true;
  switch(r.type){
    case 'snel': case 'react': {
      const valid = [], lose = [];
      r.ids.forEach(id => {
        const a = A[id];
        if(!a){ if(on(id)) lose.push([id,'Niet getikt']); return; }
        if(a.early) lose.push([id,'Te vroeg getikt']); else valid.push({id, t:Math.max(0, a.t - r.goAt)});
      });
      valid.sort((a,b) => a.t-b.t);
      if(!lose.length && valid.length>1) lose.push([valid[valid.length-1].id, r.type==='react' ? 'Langzaamste reactie' : 'Langzaamste vinger']);
      lose.forEach(([id,why]) => D(id, 2, why));
      res.bars = valid.map((v,i) => ({label:nm(v.id), n:v.t, txt:secs(v.t), hi:i===0, color:(P(v.id)||{}).color, id:v.id}));
      res.note = lose.length ? lose.map(l => nm(l[0])).join(', ')+(lose.length>1 ? ' verliezen.' : ' verliest.') : (valid.length ? nm(valid[0].id)+' was het snelst' : 'Niemand tikte.');
      break;
    }
    case 'getal': {
      res.num = r.num; const rows = [];
      r.ids.forEach(id => { const a = A[id]; if(a) rows.push({id, v:a.v, d:Math.abs(a.v - r.num)}); });
      const max = rows.length ? Math.max(...rows.map(x => x.d)) : 0;
      const losers = rows.filter(x => x.d===max && rows.length>1).map(x => x.id);
      r.ids.forEach(id => { if(!A[id] && on(id)) D(id, 2, 'Niets geraden'); });
      losers.forEach(id => D(id, 2, max===1 ? 'Er 1 naast' : 'Er '+max+' naast'));
      rows.filter(x => x.d===0).forEach(x => G(x.id, 2, 'Precies goed'));
      res.rows = rows.sort((a,b) => a.d-b.d);
      res.note = losers.length>1 ? 'Gelijkspel: '+losers.map(nm).join(' en ')+' zaten er het verst naast.' : losers.length ? nm(losers[0])+' zat er het verst naast.' : rows.length ? 'Iedereen zat er even ver naast' : 'Niemand heeft geraden.';
      break;
    }
    case 'cat': {
      res.cat = r.cat; res.used = r.used;
      if(r.out){ D(r.out.id, 2, r.out.why); res.out = r.out; res.note = nm(r.out.id)+' ligt eruit: '+r.out.why.charAt(0).toLowerCase()+r.out.why.slice(1)+'.'; }
      else res.note = 'De ronde is gestopt. Niemand verliest.';
      break;
    }
    case 'verb': {
      res.word = r.word; res.variant = r.variant; res.target = r.target;
      if(r.out){ D(r.out.id, 2, 'Zei "'+r.word+'"'); res.out = r.out; res.note = nm(r.out.id)+' zei het verboden woord'; }
      else res.note = 'Niemand zei het woord. Knap';
      break;
    }
    case 'wbi': {
      res.n = r.n; res.h = r.h.slice(0, r.shown); res.guesses = r.guesses; res.winner = r.winner || null;
      if(r.winner){ G(r.winner, 3, 'Raadde '+r.n); res.note = nm(r.winner)+' raadde het na '+res.h.length+' '+(res.h.length===1?'hint':'hints')+'!'; }
      else { r.ids.filter(on).forEach(id => D(id, 1, 'Niemand raadde het')); res.note = 'Niemand raadde het. Iedereen drinkt.'; }
      break;
    }
    case 'mem': {
      res.words = r.words;
      const rows = r.ids.filter(id => A[id] || on(id)).map(id => ({id, ok:A[id] ? A[id].ok : 0, hit:A[id] ? A[id].hit : []}));
      if(rows.length){
        const min = Math.min(...rows.map(x => x.ok)), max = Math.max(...rows.map(x => x.ok));
        if(rows.length>1 && min!==max){
          rows.filter(x => x.ok===min).forEach(x => D(x.id, 2, min===1 ? '1 woord onthouden' : min+' woorden onthouden'));
          const top = rows.filter(x => x.ok===max); if(top.length===1) G(top[0].id, 1, 'Beste geheugen');
          res.note = rows.filter(x => x.ok===min).map(x => nm(x.id)).join(' en ')+' wist het minst.';
        } else res.note = rows.length>1 ? 'Gelijkspel: iedereen wist er evenveel.' : '';
      }
      res.rows = rows.sort((a,b) => b.ok-a.ok);
      break;
    }
    case 'reken': case 'stroop': case 'vlag': quickResult(r, res, D, G, on); break;
    case 'schat': schatResult(r, res, D, G, on); break;
    case 'emo': {
      res.e = r.e; res.c = r.c; res.a = r.a;
      const good = r.ids.filter(id => A[id] && A[id].ok).sort((a,b) => A[a].t - A[b].t);
      r.ids.forEach(id => { const a = A[id]; if(a && !a.ok) D(id, 1, 'Fout geraden'); else if(!a && on(id)) D(id, 1, 'Niets geraden'); });
      if(good.length) G(good[0], 2, 'Snelste goede antwoord');
      res.rows = r.ids.filter(id => A[id]).map(id => ({id, v:A[id].v, ok:A[id].ok}));
      res.note = good.length ? nm(good[0])+' had het als eerste goed' : 'Niemand had het goed.';
      break;
    }
    case 'rps': {
      res.rounds = r.rounds; const w = r.alive.length===1 ? r.alive[0] : null; res.winner = w;
      if(w){ r.ids.filter(id => id!==w && (on(id) || r.rounds.some(x => x.all.includes(id)))).forEach(id => D(id, 1, 'Verloren bij steen-papier-schaar')); G(w, 2, 'Winnaar'); res.note = nm(w)+' wint steen-papier-schaar'; }
      else res.note = 'Geen winnaar deze keer.';
      break;
    }
    case 'wnw': {
      res.f = r.f; res.w = r.w; res.x = r.x; S.score = S.score || {}; S.curS = S.curS || {};
      let ok = 0, bad = 0;
      r.ids.forEach(id => {
        const a = A[id];
        if(a && (a.v===0)===r.w){ ok++; S.score[id] = (S.score[id]||0) + 1; S.curS[id] = (S.curS[id]||0) + 1; }
        else if(a){ bad++; D(id, 1, 'Fout gegokt'); }
        else if(on(id)) D(id, 1, 'Niets gekozen');
      });
      res.board = S.players.map(p => ({id:p.id, s:S.score[p.id]||0})).sort((a,b) => b.s-a.s);
      res.note = ok ? ok+(ok===1?' speler had':' spelers hadden')+' het goed.' : 'Niemand had het goed';
      break;
    }
    case 'wof': {
      res.q = r.q; S.pen = S.pen || {}; S.curP = S.curP || {};
      const ja = r.ids.filter(id => A[id] && A[id].v===0), nee = r.ids.filter(id => A[id] && A[id].v===1);
      res.ja = ja; res.nee = nee;
      const minority = ja.length===nee.length ? null : (ja.length < nee.length ? 'ja' : 'nee');
      res.minority = minority;
      const pen = minority ? (minority==='ja' ? ja : nee) : [];
      pen.forEach(id => { S.pen[id] = (S.pen[id]||0) + 1; S.curP[id] = (S.curP[id]||0) + 1; D(id, 1, 'Strafpunt: minderheid'); });
      r.ids.forEach(id => { if(!A[id] && on(id)){ S.pen[id] = (S.pen[id]||0) + 1; S.curP[id] = (S.curP[id]||0) + 1; D(id, 1, 'Strafpunt: geen antwoord'); } });
      res.revealAt = Date.now() + 3000;
      res.note = !ja.length && !nee.length ? 'Niemand heeft gekozen.' : minority ? 'De '+minority.toUpperCase()+'-groep is de minderheid en krijgt een strafpunt.' : 'Precies gelijk verdeeld: niemand krijgt een strafpunt.';
      break;
    }
  }
}

/* ronde opnieuw: slokken, uitdelingen en punten van deze ronde terugdraaien */
function restartRound(){
  if(!S.r || S.mode==='bus' || ['vier','br','ub','bord'].includes(S.mode) || !['play','result'].includes(S.phase)) return;
  const back = (map, f) => Object.entries(map||{}).forEach(([id,n]) => { const p = P(id); if(p) f(p, id, n); });
  back(S.cur, (p,id,n) => p.drunk = Math.max(0, p.drunk - n));
  back(S.curG, (p,id,n) => p.given = Math.max(0, p.given - n));
  back(S.curS, (p,id,n) => S.score[id] = Math.max(0, (S.score[id]||0) - n));
  back(S.curP, (p,id,n) => S.pen[id] = Math.max(0, (S.pen[id]||0) - n));
  if(S.r.type==='dow'){ const r = S.r; if(r.ps!=null && S.tstreak) S.tstreak[r.who] = r.ps; if(S.players.length) S.dowIdx = ((S.dowIdx==null ? 0 : S.dowIdx) - 1 + S.players.length) % S.players.length; }
  const type = S.r.type;
  S.cm = null; resetCur(); S.res = null;
  startRound(type === 'rad' ? 'rad' : type);
}


/* ---------- nieuwe minigames: rekenrace, kleurtest, vlaggenquiz, schatten ---------- */
const KLEUREN = [['Rood','#e5484d'],['Groen','#4cc38a'],['Blauw','#4c8ef7'],['Geel','#f2c94c'],['Paars','#a78bfa'],['Oranje','#f2994a']];
function makeQuick(type, r){
  if(type==='reken'){
    const op = pick(['+','-','x']); let a, b, x;
    if(op==='+'){ a = 12 + Math.floor(Math.random()*78); b = 12 + Math.floor(Math.random()*78); x = a + b; }
    else if(op==='-'){ a = 40 + Math.floor(Math.random()*60); b = 11 + Math.floor(Math.random()*29); x = a - b; }
    else { a = 3 + Math.floor(Math.random()*10); b = 3 + Math.floor(Math.random()*10); x = a * b; }
    const opts = new Set([x]); const d = [1,2,10,-1,-2,-10,3,11,-11];
    while(opts.size < 4){ const y = x + pick(d); if(y > 0) opts.add(y); }
    r.q = a+' '+(op==='x' ? '×' : op)+' '+b; r.opts = shuffle([...opts]).map(String); r.ok = r.opts.indexOf(String(x));
  } else if(type==='stroop'){
    const w = Math.floor(Math.random()*KLEUREN.length); let ink = w;
    while(ink===w) ink = Math.floor(Math.random()*KLEUREN.length);
    const opts = new Set([ink, w]); while(opts.size < 4) opts.add(Math.floor(Math.random()*KLEUREN.length));
    const o = shuffle([...opts]); r.word = w; r.ink = ink; r.opts = o.map(i => KLEUREN[i][0]); r.ok = o.indexOf(ink);
  } else if(type==='vlag'){
    const list = MV.vlaggen || []; const f = draw('vlag', list);
    const opts = new Set([f[1]]); while(opts.size < 4) opts.add(pick(list)[1]);
    r.flag = f[0]; r.opts = shuffle([...opts]); r.ok = r.opts.indexOf(f[1]);
  }
  r.dl = r.t0 + 15000;
  return r;
}
// snel en goed: fout of niets is 1 slok, de snelste goede deelt 2 uit
function quickResult(r, res, D, G, on){
  const A = r.ans || {};
  const good = r.ids.filter(id => A[id] && A[id].v===r.ok).sort((a,b) => A[a].t - A[b].t);
  r.ids.forEach(id => { const a = A[id]; if(a && a.v!==r.ok) D(id, 1, 'Fout'); else if(!a && on(id)) D(id, 1, 'Te laat'); });
  if(good.length) G(good[0], 2, 'Snelste goede antwoord');
  res.answer = r.opts[r.ok]; res.q = r.q; res.flag = r.flag; res.word = r.word; res.ink = r.ink;
  res.rows = r.ids.filter(id => A[id]).map(id => ({id, v:r.opts[A[id].v], ok:A[id].v===r.ok, t:A[id].t})).sort((a,b) => (b.ok - a.ok) || (a.t - b.t));
  res.note = good.length ? nm(good[0])+' was het snelst met het goede antwoord.' : 'Niemand had het goed.';
}
function parseNum(v){ const s = String(v).replace(/\s|\./g, '').replace(',', '.'); const n = Number(s); return isFinite(n) ? n : NaN; }
function schatResult(r, res, D, G, on){
  const A = r.ans || {};
  const rows = r.ids.filter(id => A[id]).map(id => ({id, v:A[id].v, d:Math.abs(A[id].v - r.a) / Math.max(1, Math.abs(r.a))}));
  r.ids.forEach(id => { if(!A[id] && on(id)) D(id, 2, 'Niets geschat'); });
  if(rows.length > 1){
    const max = Math.max(...rows.map(x => x.d)), min = Math.min(...rows.map(x => x.d));
    if(max !== min){
      rows.filter(x => x.d===max).forEach(x => D(x.id, 2, 'Er het verst naast'));
      const best = rows.filter(x => x.d===min); if(best.length===1) G(best[0].id, 2, 'Het dichtst bij');
    }
  }
  res.q = r.q; res.a = r.a; res.u = r.u; res.rows = rows.sort((a,b) => a.d - b.d);
  res.note = rows.length ? nm(res.rows[0].id)+' zat het dichtst bij.' : 'Niemand heeft geschat.';
}
const fmtNum = n => Number(n).toLocaleString('nl-NL');


/* ---------- minigames en Wel of Niet: schermen ---------- */
const RPS = [['✊','Steen'],['✋','Papier'],['✌️','Schaar']];
function inBox(id, ph, action, max){
  const k = id+'|'+rkey();
  return `<div class="inrow"><input id="${id}" class="inp" data-keep="${k}" data-enter="${action}" maxlength="${max||40}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="send" placeholder="${ph}" ${id==='schatin' ? 'inputmode="decimal"' : ''} value="${esc(ui.val[k]||'')}"><button class="btn cream" data-a="${action}" data-in="${id}" aria-label="Versturen">${ic('check')}</button></div>`;
}
function timerHead(label, dl, tot, extra){
  return `<div class="rhead"><span class="pill">${label}</span>${extra||''}<span class="tnum disp" data-dl="${dl}"></span></div><div class="tbar"><i data-dl="${dl}" data-tot="${tot}"></i></div>`;
}
function turnLine(id){ return `<div class="turn">${av(id)}<span>${id===myId ? 'Jij bent aan de beurt' : esc(nm(id))+' is aan de beurt'}</span></div>`; }
function usedList(list, rev){
  const l = rev ? list.slice().reverse() : list;
  return `<div class="used">${l.map(u => `<span class="${u.ok ? 'okg' : ''}">${u.w!=null ? esc(u.w) : (u.g ? esc(u.g) : '(geen gok)')} <small>· ${esc(nm(u.id))}</small></span>`).join('')}</div>`;
}
const RT = {l:'Riddertoernooi', e:ic('trophy')};
function modeInfo(t){ return t==='wof' ? WOF : t==='boer' ? BOER : t==='snap' ? SNAP : t==='rt' ? RT : NEWG[t] ? NEWG[t] : MINI[t]; }

function viewMini(r){
  const M = modeInfo(r.type), label = `${M.e} ${M.l}`;
  const inR = r.ids.includes(myId), mine = inR ? myAns() : null, T = hnow();
  if(!inR) return head(label, r) + waitBox('Even wachten', 'Je doet vanaf de volgende ronde mee.');
  let h = '';
  switch(r.type){
    case 'snel': {
      if(r.stage==='ready'){
        const el = eligible(r), n = el.filter(id => r.ready[id]).length;
        h = head(label, r) + `<div class="q center" style="margin-top:18px">Vinger klaar?</div><p class="sub center">Als iedereen klaar is, komt er na 2 tot 7 seconden een signaal. Wie het langzaamst tikt, verliest.</p>`;
        h += r.ready[myId] ? waitBox('Jij bent klaar', 'Wachten tot iedereen klaar is…') : `<button class="btn cream pulse" data-a="ready">${ic('thumbup')} Ik ben klaar</button>`;
        return h + `<h3>Klaar (${n}/${el.length})</h3><div class="chips">${r.ids.map(id => `<span class="chip ${r.ready[id] ? '' : 'off'}">${av(id)}${vn(id)}${r.ready[id] ? ' ✓' : ''}</span>`).join('')}</div>`;
      }
      const go = T >= r.goAt;
      h = head(label, {});
      if(mine) h += `<button class="tapbtn done">${mine.early ? 'Te vroeg' : 'Getikt'}</button>`;
      else h += `<button class="tapbtn ${go ? 'go' : 'wait'}" data-tap="1">${go ? 'NU' : 'Wacht…'}</button>`;
      return h + `<p class="sub center">Tik zodra de knop groen wordt. Te vroeg tikken is ook verliezen.</p>` + countLine(r);
    }
    case 'react': {
      h = head(label, {});
      if(mine) return h + `<button class="tapbtn done">${mine.early ? 'Te vroeg' : 'Getikt'}</button>` + countLine(r);
      if(T < r.cd) return h + `<div class="cdown"><span data-dl="${r.cd}"></span></div><p class="sub center">Maak je klaar. Tik zodra het scherm van kleur verandert</p>`;
      if(T < r.goAt) return h + `<div class="waitpad" data-tap="1">Wacht op de kleur…</div><p class="sub center">Nog niet tikken</p>`;
      return h + `<div class="react" data-tap="1" style="background:${r.col}">TIK</div>`;
    }
    case 'getal': {
      h = head(label, r) + `<div class="q center" style="margin-top:14px">Welk getal tussen 1 en 20?</div><p class="sub center">Wie er het verst naast zit, verliest. Precies goed? Dan mag je uitdelen.</p>`;
      if(mine) h += `<div class="bigreveal"><div class="n disp">${esc(mine.v)}</div><small>jouw gok</small></div>` + waitBox('Gok binnen');
      else h += `<div class="numgrid">${Array.from({length:20}, (_,i) => `<button data-a="ans" data-v="${i+1}">${i+1}</button>`).join('')}</div>`;
      return h + countLine(r);
    }
    case 'cat': {
      const cur = curTurn(r);
      h = timerHead(label, r.tdl, r.used.length ? 12000 : 20000);
      h += `<p class="pre center">Categorie</p><div class="q center">${esc(r.cat)}</div>` + turnLine(cur);
      if(cur===myId){
        if(r.msg) h += `<p class="err">${esc(r.msg)}</p>`;
        h += inBox('catin', 'Jouw antwoord…', 'sendText', 40) + `<button class="link" data-a="catPass">Ik weet niks meer</button>`;
      } else h += `<p class="sub center">Om de beurt een antwoord. Wie niks meer weet of te laat is, verliest.</p>`;
      return h + `<h3>Al genoemd (${r.used.length})</h3>` + (r.used.length ? usedList(r.used, true) : `<div class="empty">Nog niets genoemd</div>`);
    }
    case 'verb': {
      h = head(label, {});
      const sp = r.variant==='speler';
      if(sp && r.target===myId) return h + `<div class="bigword">${ic('lock')} ? ? ?</div><div class="q center">Er is een verboden woord voor jou</div><p class="sub center">De rest probeert jou dat woord te laten zeggen. Let goed op je woorden.</p>`;
      h += `<p class="pre center">${sp ? 'Het verboden woord voor '+esc(nm(r.target)) : 'Het verboden woord is'}</p><div class="bigword">${ic('mute')} ${esc(r.word)}</div>`;
      h += `<p class="sub center">${sp ? 'Laat '+esc(nm(r.target))+' dit woord zeggen zonder dat het opvalt. '+esc(nm(r.target))+' ziet het woord niet.' : 'Niemand mag dit woord zeggen. Praat gewoon verder… Wie het zegt, verliest.'}</p>`;
      if(sp) h += `<button class="btn red" data-a="said" data-id="${r.target}">${ic('cross')} ${esc(nm(r.target))} zei het</button>`;
      else if(ui.verbPick===rkey()) h += `<h3>Wie zei het?</h3><div class="pgrid">${r.ids.map(id => `<button class="pbtn" data-a="said" data-id="${id}">${av(id)}<span>${vn(id)}</span></button>`).join('')}</div><button class="link" data-a="verbPick">Annuleren</button>`;
      else h += `<button class="btn red" data-a="verbPick">${ic('cross')} Iemand zei het</button>`;
      return h;
    }
    case 'wbi': {
      const cur = curTurn(r), left = r.max - r.guesses.length;
      h = timerHead(label, r.tdl, 25000);
      h += `<div class="hints">${r.h.slice(0, r.shown).map((t,i) => `<div class="hint-c" data-anim="h${r.t0}-${i}"><b>${i+1}</b><span>${esc(t)}</span></div>`).join('')}</div>`;
      h += `<p class="sub center">Hint ${r.shown} van ${r.h.length} · nog ${left} ${left===1 ? 'gok' : 'gokken'}</p>` + turnLine(cur);
      if(cur===myId) h += inBox('wbiin', 'Wie is het?', 'sendText', 50);
      if(r.guesses.length) h += `<h3>Fout geraden</h3>` + usedList(r.guesses, true);
      return h;
    }
    case 'mem': {
      if(r.stage==='show') return head(label, r) + `<div class="q center" style="margin-top:12px">Onthoud deze woorden</div><div class="wordgrid">${r.words.map((w,i) => `<div class="word" style="animation-delay:${i*.05}s">${esc(w)}</div>`).join('')}</div>`;
      h = head(label, r, r.ts);
      if(mine) return h + waitBox('Ingeleverd', `Je hebt ${mine.v.length} ${mine.v.length===1 ? 'woord' : 'woorden'} ingevuld. Wachten op de rest…`) + countLine(r);
      const list = ui.mem[rkey()] || [];
      h += `<div class="q center" style="margin-top:12px">Welke woorden weet je nog?</div>` + inBox('memin', 'Typ een woord…', 'memAdd', 40);
      h += list.length ? `<div class="used">${list.map((w,i) => `<button class="tagx" data-a="memDel" data-i="${i}">${esc(w)} ✕</button>`).join('')}</div>` : `<p class="sub center">Typ een woord en druk op enter. Meerdere woorden tegelijk mag ook.</p>`;
      return h + `<button class="btn cream" data-a="memSend" ${list.length ? '' : 'disabled'}>${ic('check')} Inleveren (${list.length})</button>` + countLine(r);
    }
    case 'reken': case 'stroop': case 'vlag': {
      h = head(label, r);
      if(r.type==='reken') h += `<div class="qbig">${esc(r.q)} = ?</div>`;
      else if(r.type==='stroop') h += `<div class="stroop" style="color:${KLEUREN[r.ink][1]}">${KLEUREN[r.word][0].toUpperCase()}</div><p class="sub center">Tik op de kleur van de letters, niet op het woord</p>`;
      else h += `<div class="flag">${r.flag}</div><p class="sub center">Van welk land is deze vlag?</p>`;
      h += mine ? waitBox('Antwoord binnen', 'Jij koos: '+esc(r.opts[mine.v])) : `<div class="qopts">${r.opts.map((o,i) => `<button data-a="ans" data-v="${i}">${esc(o)}</button>`).join('')}</div>`;
      return h + countLine(r);
    }
    case 'schat': {
      h = head(label, r) + `<div class="q center" style="margin-top:16px">${esc(r.q)}</div><p class="sub center">Typ je schatting${r.u ? ' in '+esc(r.u) : ''}. Wie er het verst naast zit, drinkt.</p>`;
      h += mine ? waitBox('Schatting binnen', 'Jij zei: '+esc(fmtNum(mine.v))) : inBox('schatin', 'Jouw schatting', 'sendText', 12);
      return h + countLine(r);
    }
    case 'emo': {
      h = head(label, r) + `<div class="center" style="margin-top:12px"><span class="pill">${esc(r.c)}</span></div><div class="emo">${esc(r.e)}</div>`;
      h += mine ? waitBox('Gok binnen', 'Jij zei: '+esc(mine.v)) : inBox('emoin', 'Wat is het?', 'sendText', 60);
      return h + countLine(r);
    }
    case 'rps': {
      h = `<div class="rhead"><span class="pill">${label}</span><span class="pill">Worp ${r.sub}</span>${r.stage==='pick' ? `<span class="tnum disp" data-dl="${r.dl}"></span>` : ''}</div>`;
      if(r.stage==='show'){
        const L = r.rounds[r.rounds.length-1];
        h += `<div class="q center" style="margin-top:16px">${L.out.length ? (L.out.length===1 ? esc(nm(L.out[0]))+' ligt eruit' : L.out.length+' spelers liggen eruit') : 'Gelijkspel, nog een keer'}</div>`;
        return h + `<div class="rpsrev">${L.all.map((id,i) => `<div class="${L.out.includes(id) ? 'out' : ''}" style="animation-delay:${i*.12}s"><span>${L.picks[id]!=null ? RPS[L.picks[id]][0] : '–'}</span>${esc(nm(id))}</div>`).join('')}</div>`;
      }
      if(!r.alive.includes(myId)) h += waitBox('Je ligt eruit', 'Kijk maar wie er wint…');
      else if(mine) h += waitBox(`${RPS[mine.v][0]} ${RPS[mine.v][1]}`, 'Wachten op de rest…');
      else h += `<div class="q center" style="margin-top:14px">Kies</div><div class="rps">${RPS.map((x,i) => `<button data-a="ans" data-v="${i}"><span>${x[0]}</span>${x[1]}</button>`).join('')}</div>`;
      return h + `<h3>Nog in het spel (${r.alive.length})</h3><div class="chips">${r.alive.map(id => `<span class="chip">${av(id)}${vn(id)}${r.ans[id] ? ' ✓' : ''}</span>`).join('')}</div>`;
    }
    case 'wnw': {
      h = head(label, r) + `<div class="fact">${esc(r.f)}</div>`;
      h += mine ? waitBox(mine.v===0 ? 'Jij zegt: waar' : 'Jij zegt: niet waar') : `<div class="two" style="grid-template-columns:1fr 1fr"><button class="bigopt o-green" data-a="ans" data-v="0">${ic('check')} Waar</button><button class="bigopt o-red" data-a="ans" data-v="1">${ic('cross')} Niet waar</button></div>`;
      return h + countLine(r);
    }
    case 'wof': {
      h = head(label, r) + `<div class="wofq"><span class="tagl">${ic('fire')} Spice Edition</span><div>${esc(r.q)}</div></div>`;
      h += `<div class="yn">${['JA','NEE'].map((t,i) => `<button class="${i ? 'nee' : 'ja'} ${mine ? (mine.v===i ? 'sel' : 'dim') : ''}" ${mine ? 'disabled' : `data-a="ans" data-v="${i}"`}>${t}</button>`).join('')}</div>`;
      return h + `<p class="sub center" style="margin-top:16px">${mine ? 'Je antwoord blijft geheim tot iedereen gekozen heeft.' : 'Niemand ziet je antwoord tot iedereen gekozen heeft.'}</p>` + countLine(r);
    }
  }
  return h;
}

function miniResView(res){
  const rows = (list, f) => `<div class="dl">${list.map(f).join('')}</div>`;
  switch(res.type){
    case 'snel': case 'react': return `<h3>Reactietijden</h3>` + (res.bars.length ? barsHtml(res.bars) : `<div class="empty">Niemand tikte op tijd</div>`);
    case 'getal': return `<div class="bigreveal"><small>Het getal was</small><div class="n disp">${res.num}</div></div><h3>Gokken</h3>` +
      (res.rows.length ? rows(res.rows, x => `<div class="row">${av(x.id)}<div class="nm">${esc(nm(x.id))}<small>${x.d===0 ? 'Precies goed' : x.d+' ernaast'}</small></div><div class="n" style="color:var(--cream)">${x.v}</div></div>`) : `<div class="empty">Niemand heeft geraden</div>`);
    case 'cat': return `<p class="pre center">Categorie</p><div class="q center">${esc(res.cat)}</div><h3>Genoemd (${res.used.length})</h3>` + (res.used.length ? usedList(res.used) : `<div class="empty">Niets genoemd</div>`);
    case 'verb': return `<p class="pre center">Het verboden woord was</p><div class="bigword">${ic('mute')} ${esc(res.word)}</div>` +
      (res.out ? `<div class="turn">${av(res.out.id)}<span>${esc(nm(res.out.id))} zei het${res.out.by && res.out.by!==res.out.id ? ' (gemeld door '+esc(nm(res.out.by))+')' : ''}</span></div>` : '');
    case 'wbi': return `<p class="pre center">Het was</p><div class="bigword cream">${esc(res.n)}</div><div class="hints">${res.h.map((t,i) => `<div class="hint-c"><b>${i+1}</b><span>${esc(t)}</span></div>`).join('')}</div>` +
      (res.guesses.length ? `<h3>Gokken</h3>` + usedList(res.guesses) : '');
    case 'mem': return `<h3>De woorden</h3><div class="wordgrid">${res.words.map(w => `<div class="word">${esc(w)}</div>`).join('')}</div><h3>Onthouden</h3>` +
      rows(res.rows, x => `<div class="row">${av(x.id)}<div class="nm">${esc(nm(x.id))}<small>${esc(x.hit.join(', ') || 'geen enkele')}</small></div><div class="n" style="color:var(--cream)">${x.ok}</div></div>`);
    case 'emo': return `<div class="center" style="margin-top:12px"><span class="pill">${esc(res.c)}</span></div><div class="emo">${esc(res.e)}</div><div class="verdict t">${esc(res.a)}</div>` +
      (res.rows.length ? `<h3>Gokken</h3>` + rows(res.rows, x => `<div class="row">${av(x.id)}<div class="nm">${esc(nm(x.id))}<small>${esc(x.v)}</small></div><span class="${x.ok ? 'ok' : 'ko'}">${x.ok ? '✓' : '✗'}</span></div>`) : '');
    case 'rps': return (res.winner ? `<div class="turn" style="margin-top:14px">${av(res.winner,'lg')}<span>${esc(nm(res.winner))} wint ${ic('trophy')}</span></div>` : '') + `<h3>Alle worpen</h3>` +
      rows(res.rounds, (x,i) => `<div class="row"><div class="nm">Worp ${i+1}<small>${x.all.map(id => (x.picks[id]!=null ? RPS[x.picks[id]][0] : '–')+' '+esc(nm(id))).join(' · ')}</small></div><span class="${x.out.length ? 'ko' : 'ok'}" style="font-size:14px;text-align:right">${x.out.length ? x.out.map(id => esc(nm(id))).join(', ')+' eruit' : 'gelijk'}</span></div>`);
    case 'wnw': return `<div class="fact">${esc(res.f)}</div><div class="verdict ${res.w ? 't' : 'f'}">${res.w ? 'Waar' : 'Niet waar'}</div><p class="sub">${esc(res.x)}</p><h3>Scorebord waar of niet waar</h3>` +
      rows(res.board, x => `<div class="row">${av(x.id)}<div class="nm">${esc(nm(x.id))}</div><div class="n" style="color:var(--green)">${x.s}</div></div>`);
    case 'boer': return boerResView(res);
    case 'snap': return snapResView(res);
    case 'rt': return rtResView(res);
    case 'hs': case 'hof': case 'kist': case 'veil': case 'kroeg': case 'vals': case 'xq': return NEWG[res.type].rv(res);
    case 'reken': case 'stroop': case 'vlag': return (res.flag ? `<div class="flag">${res.flag}</div>` : res.q ? `<div class="qbig">${esc(res.q)}</div>` : `<div class="stroop" style="color:${KLEUREN[res.ink][1]}">${KLEUREN[res.word][0].toUpperCase()}</div>`) + `<div class="verdict t">${esc(res.answer)}</div>` +
      (res.rows.length ? `<h3>Antwoorden</h3>` + rows(res.rows, x => `<div class="row">${av(x.id)}<div class="nm">${esc(nm(x.id))}<small>${esc(x.v)} · ${secs(x.t)}</small></div><span class="${x.ok ? 'ok' : 'ko'}">${x.ok ? '✓' : '✗'}</span></div>`) : '');
    case 'schat': return `<div class="q center" style="margin-top:12px">${esc(res.q)}</div><div class="bigreveal"><small>Het antwoord</small><div class="n disp">${fmtNum(res.a)}</div><small>${esc(res.u)}</small></div>` +
      (res.rows.length ? `<h3>Schattingen</h3>` + rows(res.rows, x => `<div class="row">${av(x.id)}<div class="nm">${esc(nm(x.id))}<small>${Math.round(x.d*100)}% ernaast</small></div><div class="n" style="color:var(--cream)">${fmtNum(x.v)}</div></div>`) : '');
    case 'wof': {
      if(res.revealAt && hnow() < res.revealAt) return `<div class="wofq"><span class="tagl">${ic('fire')} Spice Edition</span><div>${esc(res.q)}</div></div><div class="reveal-c"><p class="pre">Iedereen heeft gekozen. De onthulling over…</p><div class="cd disp" data-dl="${res.revealAt}"></div></div>`;
      const n = res.ja.length + res.nee.length, pj = n ? Math.round(res.ja.length/n*100) : 0, pn = n ? 100 - pj : 0;
      const tag = k => res.minority===k ? `<i class="minor">MINDERHEID</i>` : '';
      let h = `<div class="wofq small"><div>${esc(res.q)}</div></div>`;
      h += `<div class="splitlbl"><span>JA · ${res.ja.length} (${pj}%) ${tag('ja')}</span><span>${tag('nee')} NEE · ${res.nee.length} (${pn}%)</span></div>`;
      h += `<div class="split">${pj ? `<div class="ja" style="flex:${pj}">${pj}%</div>` : ''}${pn ? `<div class="nee" style="flex:${pn}">${pn}%</div>` : ''}${!n ? '<div class="none">Geen stemmen</div>' : ''}</div>`;
      const all = res.ja.map(id => [id,'ja']).concat(res.nee.map(id => [id,'nee']));
      return h + `<div class="votes">${all.map(([id,k],i) => `<div class="vote ${k} ${res.minority===k ? 'min' : ''}" style="animation-delay:${.35+i*.12}s">${av(id)}<span>${vn(id)}</span><b>${k.toUpperCase()}</b></div>`).join('')}</div>`;
    }
  }
  return '';
}

