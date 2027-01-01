'use strict';
/* ---------- Vrienden: vriendencode, online zien, uitnodigen en statistieken ----------
   Zonder eigen server. Elk account zet een kaartje (retained) op slokkie/v1/u/<code>/p met naam, online en
   de statistieken per dag. Uitnodigingen en verzoeken gaan naar slokkie/v1/u/<code>/i */
Object.assign(ICONS, {users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>', share:'<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M16 6l-4-4-4 4"/><path d="M12 2v13"/>'});
Object.assign(ICONS, {right:'<path d="M9 5l7 7-7 7"/>'});
const FTOP = c => 'slokkie/v1/u/' + c;
const FR = {mq:null, code:'', info:{}, seen:{}, inv:[], got:{}, beat:null, rt:null, key:'', last:null};
const FR_ON = 120000;
function myFc(){
  if(!PROF) return '';
  if(!PROF.fc) updateProfile(p => { p.fc = Array.from(crypto.getRandomValues(new Uint8Array(6)), b => LETTERS[b % LETTERS.length]).join(''); });
  return PROF.fc || '';
}
const friends = () => (PROF && PROF.friends) || [];
const dkey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
// na elk potje: dag bijhouden (potjes, slokken); maximaal 90 dagen
function statAdd(drunk){
  updateProfile(p => { const D = p.days = p.days || {}, k = dkey(); D[k] = D[k] || [0, 0]; D[k][0]++; D[k][1] += drunk || 0; const ks = Object.keys(D).sort(); while(ks.length > 90) delete D[ks.shift()]; });
  frPublish();
}
function myCard(on){
  const st = PROF.stats || {games:0, drunk:0};
  const lobby = on && S && S.phase==='lobby' && S.code ? {c:S.code, m:(MODES[S.mode] || {}).l || ''} : null;
  return {n:PROF.name, v:isVip() ? 1 : 0, o:isOwn() ? 1 : 0, pr:isPrem() ? 1 : 0, on:on ? 1 : 0, t:Date.now(), g:st.games || 0, s:st.drunk || 0, d:PROF.days || {}, l:lobby, p:!!(S && S.phase && S.phase!=='lobby')};
}
function frPublish(only){
  if(!FR.mq || !PROF || PROF.fc!==FR.code) return;
  const on = document.visibilityState!=='hidden', card = myCard(on), msg = JSON.stringify(card);
  FR.last = card;
  (only ? [only] : FR.mq).forEach(c => { try{ if(c.connected) c.publish(FTOP(FR.code) + '/p', msg, {retain:true}); }catch(e){} });
}
// afsluiten (uitloggen of ander account): eerst laten weten dat je offline bent
function frClose(){
  clearInterval(FR.beat);
  const off = FR.last && FR.code ? JSON.stringify(Object.assign({}, FR.last, {on:0, l:null, p:false, t:Date.now()})) : '';
  (FR.mq || []).forEach(c => { try{ if(off && c.connected) c.publish(FTOP(FR.code) + '/p', off, {retain:true}, () => c.end()); else c.end(true); setTimeout(() => { try{ c.end(true); }catch(e){} }, 3000); }catch(e){} });
  FR.mq = null; FR.code = ''; FR.info = {}; FR.seen = {}; FR.last = null;
}
function frConnect(){
  if(LOCAL || false || !PROF) return;
  const me = myFc(); if(!me || (FR.mq && FR.code===me)) return;
  if(FR.mq) frClose();
  FR.code = me;
  FR.mq = BROKERS.map(url => {
    const c = mqConnect(url, MQOPT());
    c.on('connect', () => { c.subscribe([FTOP(me) + '/i', FTOP(me) + '/r/+']); friends().forEach(f => c.subscribe(FTOP(f) + '/p')); frPublish(c); accPush(); });
    c.on('message', (t, buf, pk) => frMsg(t, buf, pk));
    c.on('error', () => {});
    return c;
  });
  clearInterval(FR.beat); FR.beat = setInterval(() => frPublish(), 45000);
}
function frMsg(t, buf, pk){
  let m; try{ m = JSON.parse(buf.toString()); }catch(e){ return; }
  const parts = t.split('/'), code = parts[3], kind = parts[4];
  if(kind==='p'){
    if(!m || !m.n || !friends().includes(code)) return;
    const old = FR.info[code]; if(old && old.t > m.t) return;
    FR.info[code] = m;
    if(m.on && !(pk && pk.retain)) FR.seen[code] = Date.now(); else if(m.on && Date.now() - m.t < FR_ON) FR.seen[code] = Date.now() - Math.max(0, Date.now() - m.t);
    frRender(); return;
  }
  if(kind==='r'){
    const from = parts[5];
    if(m && m.f===from && /^[A-Z]{6}$/.test(from)) frGot(from, m.n);
    // verzoek verwerkt: weghalen
    if(from && FR.code) (FR.mq || []).forEach(c => { try{ if(c.connected) c.publish(t, '', {retain:true}); }catch(e){} });
    return;
  }
  if(kind==='i' && m && m.t==='add' && /^[A-Z]{6}$/.test(m.f || '')){ frGot(m.f, m.n); return; }
  if(kind==='i' && m && m.f && m.at){
    const id = m.f + ':' + m.at; if(FR.got[id]) return; FR.got[id] = 1;
    if(Date.now() - m.at > 15 * 60000) return;
    if(m.t==='inv' && /^[A-Z]{4}$/.test(m.code || '')){ FR.inv = [m].concat(FR.inv.filter(x => x.f!==m.f)).slice(0, 5); toast(m.n + ' nodigt je uit voor ' + (m.mode || 'een spel')); }
    if(m.t==='add' && !friends().includes(m.f)){ FR.inv = [m].concat(FR.inv.filter(x => !(x.f===m.f && x.t==='add'))).slice(0, 5); toast(m.n + ' heeft je toegevoegd als vriend'); }
    frRender();
  }
}
function frGot(code, name){
  if(!PROF || code===PROF.fc || friends().includes(code)) return;
  updateProfile(p => { p.friends = (p.friends || []).concat(code); });
  (FR.mq || []).forEach(c => { try{ c.subscribe(FTOP(code) + '/p'); }catch(e){} });
  FR.inv = FR.inv.filter(x => x.f!==code);
  toast((name || 'Iemand') + ' is nu je vriend');
  frRender();
}
// verzoek blijft staan tot de ander de app opent
function frRequest(code){ const msg = JSON.stringify({f:FR.code, n:PROF.name, at:Date.now()}); (FR.mq || []).forEach(c => { try{ if(c.connected) c.publish(FTOP(code) + '/r/' + FR.code, msg, {retain:true, qos:1}); }catch(e){} }); }
// opnieuw tekenen, maar niet terwijl iemand een code typt
function frRender(){ clearTimeout(FR.rt); FR.rt = setTimeout(() => { const a = document.activeElement; if(a && (a.id==='frcode' || a.id==='frname' || a.id==='rnname' || a.id==='rnpass') && a.value){ FR.pend = 1; return; } FR.pend = 0; if(!role || (S && S.phase==='lobby')) render(); }, 250); }
document.addEventListener('focusout', e => { if(e.target && ['frcode', 'frname', 'rnname', 'rnpass'].includes(e.target.id) && FR.pend) frRender(); });
function frSend(code, m){ const msg = JSON.stringify(Object.assign({f:FR.code, n:PROF.name, at:Date.now()}, m)); (FR.mq || []).forEach(c => { try{ if(c.connected) c.publish(FTOP(code) + '/i', msg); }catch(e){} }); }
const frOnline = c => { const i = FR.info[c]; return !!(i && i.on && FR.seen[c] && Date.now() - FR.seen[c] < FR_ON); };
function ago(t){ const m = Math.round((Date.now() - t) / 60000); if(m < 2) return 'net nog'; if(m < 60) return m + ' min geleden'; const h = Math.round(m / 60); if(h < 24) return h + ' uur geleden'; const d = Math.round(h / 24); return d===1 ? 'gisteren' : d + ' dagen geleden'; }
// bij elke nieuwe stand: kaartje bijwerken als de lobby of het spel verandert
function frSync(){ const k = (S ? S.code + S.phase + S.mode : '') + role; if(k!==FR.key){ FR.key = k; frPublish(); } }
document.addEventListener('visibilitychange', () => { frPublish(); if(document.visibilityState==='visible' && PROF && !FR.mq) frConnect(); });

// lijngrafiek per dag: potjes en slokken
function statChart(days, n){
  const D = days || {}, xs = [];
  for(let i = n - 1; i >= 0; i--){ const d = new Date(); d.setDate(d.getDate() - i); const v = D[dkey(d)] || [0, 0]; xs.push({d, g:v[0], s:v[1]}); }
  const W = 320, Hh = 120, pl = 26, pr = 8, pt = 10, pb = 22, mx = Math.max(4, ...xs.map(x => x.s), ...xs.map(x => x.g));
  const X = i => pl + i * (W - pl - pr) / Math.max(1, n - 1), Y = v => pt + (Hh - pt - pb) * (1 - v / mx);
  const line = k => xs.map((x, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(x[k]).toFixed(1)).join(' ');
  const area = k => line(k) + ' L' + X(n - 1).toFixed(1) + ' ' + Y(0) + ' L' + X(0).toFixed(1) + ' ' + Y(0) + ' Z';
  const grid = [0, .5, 1].map(f => { const v = Math.round(mx * f), y = Y(v); return '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y + '" y2="' + y + '"/><text x="' + (pl - 5) + '" y="' + (y + 3.5) + '" text-anchor="end">' + v + '</text>'; }).join('');
  const step = n > 14 ? 7 : n > 7 ? 2 : 1;
  const lab = xs.map((x, i) => (i % step===0 || i===n - 1) && (i===n - 1 || n - 1 - i >= step / 2) ? '<text x="' + X(i).toFixed(1) + '" y="' + (Hh - 6) + '" text-anchor="middle">' + (i===n - 1 ? 'nu' : x.d.getDate() + '/' + (x.d.getMonth() + 1)) + '</text>' : '').join('');
  const dots = k => xs.map((x, i) => x[k] ? '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(x[k]).toFixed(1) + '" r="2.6"/>' : '').join('');
  const tot = k => xs.reduce((a, x) => a + x[k], 0);
  return '<div class="schart"><div class="slegend"><span class="ls">Slokken <b>' + tot('s') + '</b></span><span class="lg">Potjes <b>' + tot('g') + '</b></span></div><svg viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="Slokken en potjes per dag"><g class="sgrid">' + grid + '</g><path class="sa" d="' + area('s') + '"/><path class="sl s" d="' + line('s') + '"/><path class="sl g" d="' + line('g') + '"/><g class="sd s">' + dots('s') + '</g><g class="sd g">' + dots('g') + '</g><g class="sx">' + lab + '</g></svg></div>';
}
function statBlock(card, open){
  const n = ui.frRange || 7;
  return '<div class="sblock"><div class="snums"><span><b>' + (card.g || 0) + '</b><small>potjes</small></span><span><b>' + (card.s || 0) + '</b><small>slokken</small></span><span><b>' + (card.g ? (card.s / card.g).toFixed(1).replace('.', ',') : '0') + '</b><small>per potje</small></span></div>' + (open ? statChart(card.d, n) : '') + '</div>';
}
function frInvites(){
  if(!FR.inv.length) return '';
  return FR.inv.map(m => m.t==='inv'
    ? '<div class="frinv"><span><b>' + esc(m.n) + '</b> nodigt je uit' + (m.mode ? ' voor ' + esc(m.mode) : '') + '</span><button class="btn cream" data-a="frJoin" data-v="' + esc(m.code) + '">Meedoen</button><button class="frx" data-a="frDismiss" data-v="' + esc(m.f) + '" aria-label="Weg">' + ic('cross') + '</button></div>'
    : '<div class="frinv"><span><b>' + esc(m.n) + '</b> heeft je toegevoegd als vriend</span><button class="btn cream" data-a="frAddBack" data-v="' + esc(m.f) + '">Terug toevoegen</button><button class="frx" data-a="frDismiss" data-v="' + esc(m.f) + '" aria-label="Weg">' + ic('cross') + '</button></div>').join('');
}
function homeVrienden(){
  const me = myFc(), fs = friends(), n = ui.frRange || 7;
  const sorted = fs.slice().sort((a, b) => frOnline(b) - frOnline(a) || ((FR.info[a] || {}).n || '').localeCompare((FR.info[b] || {}).n || ''));
  const row = c => { const i = FR.info[c], on = frOnline(c), op = ui.frOpen===c, pn = (PROF.frn || {})[c], nmx = i ? esc(i.n) : pn ? esc(pn) : 'Code ' + c;
    const st = !i ? 'Verzoek verstuurd · komt erbij zodra die Slokske opent' : on ? (i.l ? 'In de lobby van ' + esc(i.l.m) : i.p ? 'Is aan het spelen' : 'Online') : 'Laatst online ' + ago(i.t);
    return '<div class="frrow ' + (on ? 'on' : '') + '"><button class="frmain" data-a="frOpen" data-v="' + c + '"><i class="fav ' + (i ? kransVan(i.v || i.o, i.pr) : '') + '">' + ini(i ? i.n : pn || '?') + '<em></em></i><span><b class="' + (i && i.o ? 'ownname' : i && i.v ? 'vipname' : '') + '">' + nmx + (i && i.o ? '<i class="owntag">' + ic('crown') + 'Eigenaar</i>' : i && i.v ? '<img class="vipk" src="img/vipkoning.webp?v=1" alt="VIP">' : '') + '</b>' + rangTag(frRang(i)) + '<small>' + st + '</small></span></button>'
      + (on && i.l ? '<button class="btn cream frjoin" data-a="frJoin" data-v="' + esc(i.l.c) + '">Meedoen</button>' : '')
      + (op ? (i ? statBlock(i, true) : '<p class="sub">Klopt de code niet? Verwijder hem en vraag de juiste code.</p>') + '<button class="link" data-a="frDel" data-v="' + c + '">Vriend verwijderen</button>' : '') + '</div>'; };
  const list = '<h2 class="hsec">Je vrienden' + (fs.length ? ' (' + fs.filter(frOnline).length + ' online)' : '') + '</h2>'
    + (fs.length ? '<div class="frlist">' + sorted.map(row).join('') + '</div>' : '<p class="sub">Nog geen vrienden. Deel je code of vul de code van een vriend in.</p>');
  const add = '<h2 class="hsec">Vriend toevoegen</h2><div class="frme"><small>Jouw vriendencode</small><div class="frcode"><b>' + me + '</b><button class="btn ghost" data-a="frShare">' + ic('share') + ' Delen</button></div><p>Geef deze code aan je vrienden. Dan zie je elkaar online en kun je elkaar uitnodigen, zonder QR-code.</p></div>'
    + '<label class="lbl" for="frname">Zoek op naam</label><div class="fradd"><input id="frname" class="inp" data-keep="frname" data-enter="frFind" maxlength="16" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Naam van je vriend" value="' + esc(ui.val.frname || '') + '"><button class="btn cream" data-a="frFind" ' + (ui.busy ? 'disabled' : '') + '>' + ic('search') + ' Zoeken</button></div>'
    + (ui.frHit ? '<div class="frhit"><i class="fav">' + ini(ui.frHit.nm) + '</i><b>' + esc(ui.frHit.nm) + '</b>' + (friends().includes(ui.frHit.fc) ? '<small>Al je vriend</small>' : ui.frHit.fc===myFc() ? '<small>Dat ben jij</small>' : '<button class="btn cream" data-a="frAddHit">Toevoegen</button>') + '</div>' : '')
    + '<label class="lbl" for="frcode">Of vul een vriendencode in</label><div class="fradd"><input id="frcode" class="inp" data-enter="frAdd" maxlength="6" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="ABCDEF" aria-label="Vriendencode"><button class="btn cream" data-a="frAdd">Toevoegen</button></div>'
    + (ui.frErr ? '<p class="err">' + esc(ui.frErr) + '</p>' : '');
  const head = '<div class="hhead"><img src="logo.webp?v=4" alt="" width="44" height="40"><b>Vrienden</b></div>'
    + '<div class="seg frtabs">' + [['vr', 'Vrienden'], ['rl', 'Ranglijst']].map(([k, l]) => '<button class="' + ((ui.frTab || 'vr')===k ? 'on' : '') + '" data-a="frTab" data-v="' + k + '">' + l + '</button>').join('') + '</div>';
  if(ui.frTab==='rl') return head + frInvites() + ranglijst();
  return head + frInvites() + (fs.length ? list + add : add + list)
    + '<h2 class="hsec">Jouw statistieken</h2><div class="seg frseg">' + [[7, 'Week'], [30, 'Maand'], [90, '3 maanden']].map(([k, l]) => '<button class="' + (n===k ? 'on' : '') + '" data-a="frRange" data-v="' + k + '">' + l + '</button>').join('') + '</div>'
    + '<div class="frstat">' + statBlock(myCard(true), true) + '</div>'
    + '<p class="foot">Je naam en statistieken zijn zichtbaar voor wie jouw code heeft.</p>';
}
// potjes in de laatste n dagen (n = 0: altijd)
function potjesIn(card, n){
  if(!n) return card.g || 0;
  let t = 0; for(let k = 0; k < n; k++){ const d = new Date(); d.setDate(d.getDate() - k); t += ((card.d || {})[dkey(d)] || [0])[0] || 0; }
  return t;
}
// Ranglijst: jij en je vrienden, wie speelt de meeste potjes
function ranglijst(){
  const n = ui.rlRange===undefined ? 7 : ui.rlRange, me = Object.assign(myCard(true), {me:1});
  const all = [me].concat(friends().map(c => FR.info[c]).filter(Boolean)).map(x => ({x, n:potjesIn(x, n)})).sort((a, b) => b.n - a.n || (b.x.g || 0) - (a.x.g || 0));
  const row = ({x, n:v}, k) => '<div class="rlrow' + (x.me ? ' me' : '') + (v && k < 3 ? ' top' + (k + 1) : '') + '"><i class="rlpos">' + (k + 1) + '</i>'
    + '<i class="fav ' + kransVan(x.v || x.o, x.pr) + '">' + ini(x.n) + '</i>'
    + '<span class="rlname"><b>' + esc(x.n) + (x.me ? ' <small>(jij)</small>' : '') + '</b>' + (rangTag(x.me ? mijnRang() : frRang(x)) || '<small class="rlfree">Geen titel</small>') + '</span>'
    + '<span class="rlnum"><b>' + v + '</b><small>' + (v===1 ? 'potje' : 'potjes') + '</small></span></div>';
  return titelKaart()
    + '<h2 class="hsec">Meeste potjes</h2><div class="seg frseg">' + [[7, 'Week'], [30, 'Maand'], [0, 'Altijd']].map(([k, l]) => '<button class="' + (n===k ? 'on' : '') + '" data-a="rlRange" data-v="' + k + '">' + l + '</button>').join('') + '</div>'
    + '<div class="rllist">' + all.map(row).join('') + '</div>'
    + (friends().length ? '' : '<p class="sub">Voeg vrienden toe om te zien wie van jullie het meest speelt.</p>')
    + '<p class="foot">In de ranglijst sta jij met je vrienden.</p>';
}
// jouw titel met voortgang, of een uitnodiging voor Premium
function titelKaart(){
  const g = (PROF.stats || {}).games || 0, i = rangVan(g), nx = RANGEN[i + 1];
  const ladder = mine => '<div class="tkladder">' + RANGEN.map((r, k) => '<span class="' + (mine >= k ? 'ok' : '') + '">' + rangIc(k) + '<small>' + r[1] + '</small></span>').join('') + '</div>';
  if(!isPrem()) return '<div class="tkaart locked"><span class="tkic">' + rangIc(2, 'lg') + '</span><span class="tktxt"><small>Titels</small><b>Word Ridder, Graaf of Hertog</b><span class="tksub">Met Premium of VIP verdien je een titel met elk potje dat je speelt, en krijg je een krans om je profiel</span><button class="btn cream" data-a="endPrem">Bekijk Premium</button></span></div>' + ladder(-1);
  const pct = nx ? Math.round((g - RANGEN[i][0]) / (nx[0] - RANGEN[i][0]) * 100) : 100, rest = nx ? nx[0] - g : 0;
  return '<div class="tkaart rkc' + i + '"><span class="tkic">' + rangIc(i, 'lg') + '</span><span class="tktxt"><small>Jouw titel</small><b>' + RANGEN[i][1] + '</b><span class="tkbar"><i style="width:' + pct + '%"></i></span><span class="tksub">' + (nx ? 'Nog ' + rest + ' ' + (rest===1 ? 'potje' : 'potjes') + ' tot ' + nx[1] : 'Je hebt de hoogste titel. Lang leve de Hertog') + '</span></span></div>' + ladder(i);
}
// in de lobby: online vrienden uitnodigen
function frLobby(){
  if(!PROF || !friends().length || !S || !S.code) return '';
  const inGame = new Set(S.players.map(p => p.name));
  const on = friends().filter(c => frOnline(c) && !inGame.has((FR.info[c] || {}).n));
  if(!on.length) return '<p class="hint frhint">' + ic('users') + ' Geen vrienden online om uit te nodigen.</p>';
  return '<h3>Vrienden uitnodigen</h3><div class="ubwho">' + on.map(c => { const sent = (ui.frSent || {})[c]===S.code; return '<button class="chip frinvb ' + (sent ? 'sent' : '') + '" data-a="frInvite" data-v="' + c + '" ' + (sent ? 'disabled' : '') + '><i class="fav sm">' + ini(FR.info[c].n) + '<em></em></i>' + esc(FR.info[c].n) + (sent ? ' · uitgenodigd' : '') + '</button>'; }).join('') + '</div>';
}

Object.assign(ICONS, {more:'<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>', chup:'<path d="m18 15-6-6-6 6"/>', chdn:'<path d="m6 9 6 6 6-6"/>', search:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>', pen:'<path d="M12 20h9"/><path d="M16.4 3.6a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>'});
function tabbar(){
  const T = [['home','home','Spelen'],['vrienden','users','Vrienden'],['uitleg','info','Uitleg']].concat(shopOpen() && !NATIVE ? [['shop','bag','Shop']] : [], [['meer','more','Meer']]);
  const cur = ui.tab==='updates' ? 'meer' : (ui.tab || 'home'), on = friends().filter(frOnline).length;
  return `<nav class="tabbar" aria-label="Menu">${T.map(([k,i,l]) => `<button class="${cur===k ? 'on' : ''}" data-a="tab" data-v="${k}" aria-label="${l}${k==='vrienden' && on ? ', ' + on + ' online' : ''}">${ic(i)}<span>${l}</span>${k==='vrienden' && on ? `<i class="tbdot">${on}</i>` : ''}</button>`).join('')}</nav>`;
}
function viewHome(){
  if(ui.auth==='reset') return viewAuth();
  if(!PROF) return viewAuth();
  const t = ui.tab || 'home';
  const nudge = t==='home' ? premNudge() : '';
  if(ui.kbOpen && kbInfo()) return `<section class="home">${viewKb()}</section>`;
  const body = (t==='home' ? kbBanner() : '') + (t==='vrienden' ? homeVrienden() : t==='uitleg' ? homeUitleg() : t==='shop' ? homeShop() : t==='updates' ? homeUpdates() : t==='meer' ? homeMeer() : homeMain());
  return `<section class="home">${body}${nudge && !ui.nudgeX ? '<div class="pn-space"></div>' : ''}</section>${nudge}`;
}
// kleine Premium-melding op het homescherm, alleen voor gratis accounts. Kruisje: klein, alleen de ridder links onder. Tik op de ridder: weer groot
function premNudge(){
  if(!PROF || isPrem() || !shopOpen()) return '';
  const wk = kortOn();
  if(ui.nudgeX) return `<button class="pnmini" data-a="nudgeShop" aria-label="Premium bekijken"><img src="img/ridder.webp?v=1" alt="" width="34" height="44"></button>`;
  return `<div class="pnudge ${ui.nudgeAgain ? 'again' : ''}" role="status"><img src="img/ridder.webp?v=1" alt="" width="40" height="52"><button class="pn-t" data-a="nudgeShop"><b>${wk ? (actieOn() && !welkomOn() ? 'Actie: Premium ' + PREMIUM.welkom.pct + '% korting, nog ' + actieUur() + ' uur' : 'Premium met ' + PREMIUM.welkom.pct + '% korting') : 'Haal Premium'}</b><small>Geen reclame en alle spellen, eenmalig ${esc(wk ? PREMIUM.welkom.price : PREMIUM.premium.price)}. Minder dan één biertje</small></button><button class="pn-x" data-a="nudgeX" aria-label="Sluiten">${ic('cross')}</button></div>`;
}
function homeMain(){
  const st = PROF.stats || {games:0, drunk:0, given:0};
  // via een QR-code of link: meteen meedoen, zonder venster. Het venster opent alleen met de knop bovenin
  if(ui.linkCode){ const c = ui.linkCode; ui.linkCode = ''; if(c.length===4) setTimeout(() => { ui.joinCode = c; ui.err = ''; C.wasIn = false; clientJoin(c); }, 0); }
  const F = topMode(), M = MODES[F];
  const howOpen = ui.howOpen ?? !st.games;
  // Slokske: het oude begin (logo, filmpje, Spel starten en Meedoen), daaronder de spelbanners op de lange handschrift-rol
  return `<div class="thuis"><div class="hhead"><img src="logo.webp?v=4" alt="" width="44" height="40"><b>Slokske</b>
      <button class="musbtn" data-a="music" aria-label="Muziek ${MUS.on ? 'uit' : 'aan'}zetten">${ic(MUS.on ? 'music' : 'mute')}</button>
      <label class="avpick small">${profAv(PROF,'lg')}<input type="file" accept="image/*" data-file="me" hidden></label></div>
    ${ui.err && !ui.join ? `<p class="err">${esc(ui.err)}</p>` : ''}
    ${frInvites()}
    <div class="viering"><div id="vierslot" role="img" aria-label="Proost op 3000+ gebruikers"></div></div>
    <div class="hacts">
      <button class="hact main" data-a="pickGame"><span class="hact-t"><small>Jij bent de host</small><b>Spel starten</b><i>Kies een spel ${ic('right')}</i></span><img class="hact-art" src="img/koning.webp?v=1" alt="" width="140" height="126"></button>
      <button class="hact" data-a="joinOpen"><span class="hact-t"><small>Start een vriend al?</small><b>Meedoen</b><i>Scan of typ de code ${ic('right')}</i></span><img class="hact-art r" src="img/ridder.webp?v=1" alt="" width="96" height="128"></button>
    </div>
    <div class="how ${howOpen ? 'open' : ''}"><button class="how-h" data-a="howToggle">${ic('info')}<b>Zo werkt Slokske</b><i>${ic(howOpen ? 'chup' : 'chdn')}</i></button>
      ${howOpen ? `<ol><li><b>Eén iemand start een spel</b><span>Kies hieronder een spel. Jij bent dan de host.</span></li><li><b>De rest doet mee</b><span>Vrienden scannen de QR-code of tikken op Meedoen en vullen de code in.</span></li><li><b>Iedereen speelt op zijn eigen telefoon</b><span>Slokske vertelt wie er moet drinken. Water mag altijd.</span></li></ol>` : ''}</div>
    ${PROF.email ? '' : `<button class="hlink mailnudge" data-a="tab" data-v="meer">${ic('info')}<span><b>Voeg je e-mailadres toe</b><small>Dan kun je je wachtwoord terugzetten als je het vergeet</small></span><i>${ic('right')}</i></button>`}
    <nav class="snel" aria-label="Snel naar">
      <button data-a="naarSec" data-v="sec-top">${ic('crown')}<span>Populair</span></button>
      <button data-a="naarSec" data-v="sec-gratis">${ic('cheers')}<span>Gratis</span></button>
      <button data-a="naarSec" data-v="sec-premium">${ic('star')}<span>Premium</span></button>
      <button data-a="tab" data-v="uitleg">${ic('info')}<span>Uitleg</span></button>
    </nav>
    <h2 class="hsec" id="spellen"><span>Kies een spel</span><small>${ALLG().length} spellen · tik voor uitleg</small></h2>
    ${gameList(k => `data-a="gpOpen" data-v="${k}" aria-expanded="${ui.gpan===k}"`, null, F)}
    <button class="hlink" data-a="tab" data-v="uitleg">${ic('info')}<span><b>Snap je een spel niet?</b><small>De koning legt elk spel stap voor stap uit</small></span><i>${ic('right')}</i></button>
    <footer class="voet"><div class="voet-merk"><img src="logo.webp?v=4" alt="" width="44" height="40"><b>Slokske</b></div>
      <p class="foot">Een app van <a class="mdx" href="https://muldex.nl" target="_blank" rel="noopener">Muldex</a> · 18+ · Drink bewust</p></footer></div>`;
}
const QRIC = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><rect x="7" y="7" width="4" height="4" rx=".5"/><rect x="13" y="13" width="4" height="4" rx=".5"/><path d="M13 7h4v2M7 15v2h2"/></svg>';
function viewDel(){
  return `<div class="sheetbg"><div class="sheet" role="dialog" aria-label="Account verwijderen"><h2>Account verwijderen?</h2>
    <p class="sub">Je account <b>${esc(PROF.name)}</b> gaat voorgoed weg: je naam, e-mailadres, munten, vrienden en statistieken. Dit kun je niet terugdraaien.</p>
    ${isPrem() ? '<p class="sub">Let op: je Premium of VIP gaat dan ook verloren.</p>' : ''}
    ${ui.delErr ? `<p class="err">${esc(ui.delErr)}</p>` : ''}
    <button class="btn cream" data-a="delGo" ${ui.delBusy ? 'disabled' : ''}>${ui.delBusy ? 'Bezig...' : 'Ja, verwijder mijn account'}</button>
    <button class="btn ghost" data-a="delClose">Annuleren</button></div></div>`;
}
function viewJoin(){
  const scan = ui.scan
    ? `<div class="scanbox" id="scanslot"><i class="scanframe"></i>${ui.scanErr ? `<p class="scanerr">${esc(ui.scanErr)}</p>` : '<p class="scanhint">Richt je camera op de QR-code van de host</p>'}</div><button class="btn ghost scanstop" data-a="scanClose">Stop met scannen</button><p class="scanof">of vul de code in</p>`
    : `<button class="btn scanbtn" data-a="scanOpen">${QRIC}Scan de QR-code</button><p class="scanof">of vul de code in</p>`;
  return `<div class="sheetbg"><div class="sheet joinsheet" role="dialog" aria-label="Meedoen"><h2>Meedoen</h2><p class="sub">Scan de QR-code op het scherm van de host, of vul de code in.</p>
    ${scan}
    <input id="code" class="inp code" maxlength="4" inputmode="text" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="ABCD" aria-label="Spelcode" value="${esc(ui.joinCode)}">
    ${ui.err ? `<p class="err">${esc(ui.err)}</p>` : ''}
    <button class="btn cream" data-a="join">${ic('cheers')} Meedoen</button><button class="btn ghost" data-a="joinClose">Annuleren</button></div></div>`;
}
/* QR-code scannen bij Meedoen. Android Chrome heeft een ingebouwde scanner (BarcodeDetector),
   op de iPhone laden we jsQR pas als iemand op Scannen tikt. */
const SCAN = {v:null, st:null, t:null, det:null, busy:0, cv:null, starting:0, warned:0};
let jsqrP = null;
const loadJsQR = () => jsqrP || (jsqrP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js'; s.onload = ok; s.onerror = () => { jsqrP = null; no(new Error('jsqr')); }; document.head.appendChild(s); }));
function scanMount(){
  const slot = document.getElementById('scanslot');
  if(!slot){ scanStop(); return; }
  if(!SCAN.v){ const v = SCAN.v = document.createElement('video'); v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.muted = true; v.autoplay = true; }
  if(SCAN.v.parentNode!==slot){ slot.prepend(SCAN.v); if(SCAN.st) SCAN.v.play().catch(() => {}); }
  if(!SCAN.st && !SCAN.starting && !ui.scanErr) scanStart();
}
async function scanStart(){
  SCAN.starting = 1;
  try{
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('geen');
    const st = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}, width:{ideal:1280}, height:{ideal:720}}, audio:false});
    if(!ui.scan || !ui.join){ st.getTracks().forEach(t => t.stop()); return; }
    SCAN.st = st; SCAN.v.srcObject = st; SCAN.v.play().catch(() => {});
    if(!SCAN.det && 'BarcodeDetector' in window){ try{ const f = await BarcodeDetector.getSupportedFormats(); if(f.includes('qr_code')) SCAN.det = new BarcodeDetector({formats:['qr_code']}); }catch(e){} }
    if(!SCAN.det) await loadJsQR();
    clearInterval(SCAN.t); SCAN.t = setInterval(scanTick, 200);
  }catch(e){
    scanStop();
    ui.scanErr = e && (e.name==='NotAllowedError' || e.name==='SecurityError') ? 'Slokske mag je camera niet gebruiken. Sta de camera toe in je browser, of vul de code hieronder in.' : e && e.message==='jsqr' ? 'De scanner kon niet laden. Vul de code hieronder in.' : 'Je camera werkt hier niet. Vul de code hieronder in.';
    render();
  } finally { SCAN.starting = 0; }
}
async function scanTick(){
  const v = SCAN.v; if(SCAN.busy || !v || v.readyState < 2 || !v.videoWidth) return;
  SCAN.busy = 1;
  try{
    let txt = null;
    if(SCAN.det){ const r = await SCAN.det.detect(v); if(r && r[0]) txt = r[0].rawValue; }
    else if(window.jsQR){
      const k = 640 / Math.max(v.videoWidth, v.videoHeight), w = Math.round(v.videoWidth * k), h = Math.round(v.videoHeight * k);
      const cv = SCAN.cv || (SCAN.cv = document.createElement('canvas')); cv.width = w; cv.height = h;
      const c = cv.getContext('2d', {willReadFrequently:true}); c.drawImage(v, 0, 0, w, h);
      const r = window.jsQR(c.getImageData(0, 0, w, h).data, w, h, {inversionAttempts:'dontInvert'}); if(r) txt = r.data;
    }
    if(txt) scanGot(txt);
  }catch(e){} finally { SCAN.busy = 0; }
}
// uit de QR-code van de host (een link met ?code=ABCD) of uit vier losse letters
function scanCode(txt){
  let c = String(txt || '').trim();
  try{ const u = new URL(c); c = u.searchParams.get('code') || ''; }catch(e){}
  c = c.toUpperCase().replace(/[^A-Z]/g, '');
  return c.length===4 ? c : '';
}
function scanGot(txt){
  const c = scanCode(txt);
  if(!c){ if(!SCAN.warned){ SCAN.warned = 1; toast('Dit is geen Slokske-code'); setTimeout(() => SCAN.warned = 0, 2500); } return; }
  scanStop(); buzz(60); ui.scan = false; ui.joinCode = c; ui.err = '';
  const ci = $('#code'); if(ci) ci.value = c;
  A.join();
}
function scanStop(){
  clearInterval(SCAN.t); SCAN.t = null;
  if(SCAN.st){ SCAN.st.getTracks().forEach(t => t.stop()); SCAN.st = null; }
  if(SCAN.v){ try{ SCAN.v.pause(); }catch(e){} SCAN.v.srcObject = null; }
}
if(NATIVE) document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href]'); if(!a) return;
  let u; try{ u = new URL(a.href, location.href); }catch(x){ return; }
  if(a.target==='_blank' || u.host!==location.host){ const B = NPLUG('Browser'); if(B){ e.preventDefault(); B.open({url:u.href}); } }
}, true);
document.addEventListener('visibilitychange', () => { if(document.hidden && ui.scan){ scanStop(); ui.scan = false; render(); } });
function mailBox(){
  const p = PROF, edit = ui.mailEdit || !p.email || p.mailErr;
  const nw = p.email ? `<button class="tog ${p.news ? 'on' : ''}" data-a="newsTog"><span>Nieuws en acties per mail<small>Af en toe een mail over nieuwe spellen en acties</small></span><i class="sw"></i></button>` : '';
  if(!edit) return `<div class="bewust mailbox"><b>E-mailadres</b><p>${esc(p.email)} · <button class="link" data-a="mailEdit">Wijzigen</button></p>${nw}</div>`;
  const e = ui.mailErr || p.mailErr;
  return `<div class="bewust mailbox"><b>${p.email ? 'E-mailadres wijzigen' : 'Voeg je e-mailadres toe'}</b><p>Dan kun je je wachtwoord terugzetten als je het vergeet. Geen reclame, tenzij je nieuws en acties aanzet.</p>
    <div class="fradd"><input id="memail" class="inp" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="120" data-keep="memail" data-enter="saveMail" placeholder="jij@voorbeeld.nl" value="${esc(ui.val.memail || p.email || '')}"><button class="btn cream" data-a="saveMail" ${ui.busy ? 'disabled' : ''}>Opslaan</button></div>
    ${e ? `<p class="err">${esc(e)}</p>` : ''}</div>`;
}
function freeChips(list, act){
  return list && list.length ? `<div class="namefree"><small>Deze namen zijn nog vrij:</small>${list.map(n => `<button class="chip" data-a="${act || 'pickName'}" data-v="${esc(n)}">${esc(n)}</button>`).join('')}</div>` : '';
}
function accountBox(){
  const st = PROF.stats || {}, ren = PROF.ren || 0, clash = PROF.nameFree, edit = ui.rename || !!clash;
  const tier = isOwn() ? `<i class="owntag">${ic('crown')}Eigenaar</i>` : isVip() ? `<i class="viptag"><img src="img/vipkoning.webp?v=1" alt="">VIP</i>` : isPrem() ? `<i class="viptag prem"><img src="img/ridder.webp?v=1" alt="">Premium</i>` : '<small>Gratis account</small>';
  const canFree = !ren || clash, need = !canFree && !isPrem();
  const form = !edit ? `<button class="accbtn" data-a="renameOpen">${ic('pen')}<span><b>Naam wijzigen</b><small>${clash ? 'Gratis, je naam is bezet' : canFree ? '1 keer gratis' : isPrem() ? 'Kan met je ' + (isVip() ? 'VIP' : 'Premium') : 'Nog een keer kan met Premium'}</small></span><i>${ic('right')}</i></button>`
    : `<div class="renbox">${clash ? `<p class="warn">Iemand anders heet ook al ${esc(PROF.name)}. Kies gratis een nieuwe naam, dan kunnen vrienden je vinden.</p>` : `<p class="sub">${canFree ? 'De eerste keer is gratis. Daarna kan het met Premium.' : 'Je hebt je gratis wijziging al gebruikt. Met Premium kan het altijd.'}</p>`}
      <label class="lbl" for="rnname">Nieuwe naam</label>
      <input id="rnname" class="inp" maxlength="16" autocomplete="off" data-keep="rnname" data-enter="doRename" placeholder="${esc(PROF.name)}" value="${esc(ui.val.rnname || '')}">
      <label class="lbl" for="rnpass">Je wachtwoord</label>
      <input id="rnpass" class="inp" type="password" autocomplete="current-password" data-keep="rnpass" data-enter="doRename" placeholder="Om te bevestigen dat jij het bent" value="${esc(ui.val.rnpass || '')}">
      ${ui.rnErr ? `<p class="err">${esc(ui.rnErr)}</p>` : ''}${freeChips(ui.rnFree || clash, 'pickName')}
      <div class="renrow"><button class="btn cream" data-a="doRename" ${ui.busy ? 'disabled' : ''}>${need ? 'Premium nemen' : 'Opslaan'}</button>${clash ? '' : '<button class="btn ghost" data-a="renameClose">Annuleren</button>'}</div></div>`;
  return `<div class="accbox">
    <div class="acc-h">${profAv(PROF, 'lg')}<div><b class="${isOwn() ? 'ownname' : isVip() ? 'vipname' : ''}">${esc(PROF.name)}</b>${tier}</div><button class="mini" data-a="logout">Uitloggen</button></div>
    <div class="acc-stats"><span><b>${st.games || 0}</b><small>${st.games===1 ? 'potje' : 'potjes'}</small></span><span><b>${st.drunk || 0}</b><small>slokken</small></span><span><b>${st.given || 0}</b><small>uitgedeeld</small></span><span class="c"><b><i class="coin"></i>${PROF.coins || 0}</b><small>munten</small></span></div>
    <button class="accbtn" data-a="tab" data-v="vrienden">${ic('users')}<span><b>Statistieken per dag</b><small>Je potjes en slokken in een grafiek</small></span><i>${ic('right')}</i></button>
    ${form}</div>`;
}
function weekendBox(){
  // ma t/m do: het komende weekend. vr, za en zo: dit weekend, met wat je hebt opgehaald of gemist
  const rw = PROF.rw || {}, n = nlNow(), DAY = 864e5, base = new Date(n.date + 'T12:00:00Z').getTime();
  const back = {Fri:0, Sat:1, Sun:2}[n.wd], ahead = {Mon:4, Tue:3, Wed:2, Thu:1}[n.wd];
  const friT = back!=null ? base - back*DAY : base + (ahead || 0)*DAY;
  const tile = (k, l, amt, off) => {
    const t = friT + off*DAY, d = new Date(t).toISOString().slice(0, 10), dd = Math.round((t - base) / DAY);
    const st = rw[k]===d ? 'got' : dd===0 ? 'now' : dd<0 ? 'mis' : '';
    const txt = st==='got' ? ic('check') + ' Opgehaald' : st==='now' ? 'Vandaag' : st==='mis' ? 'Gemist' : dd===1 ? 'Morgen' : 'Over ' + dd + ' dagen';
    return `<div class="wtile ${st}"><small>${l}</small><b><i class="coin"></i>+${amt}</b><span>${txt}</span></div>`; };
  const sub = n.wd==='Sun' ? 'Volgende vrijdag en zaterdag liggen er weer munten klaar.' : 'Open Slokske op vrijdag en zaterdag, dan staan de munten erbij.';
  return `<div class="wbox"><div class="wbox-h"><b>Weekendbeloning</b><small>${sub}</small></div>
    <div class="wtiles">${tile('Fri', 'Vrijdag', 20, 0)}${tile('Sat', 'Zaterdag', 10, 1)}</div>
    <button class="accbtn" ${NATIVE ? 'disabled' : 'data-a="tab" data-v="shop"'}><i class="coin big"></i><span><b>${PROF.coins || 0} munten</b><small>${owns('bord') || isPrem() ? 'Drinkopoly heb je al' : (PROF.coins || 0) >= 55 ? 'Genoeg voor Drinkopoly' : 'Nog ' + (55 - (PROF.coins || 0)) + ' tot Drinkopoly'}</small></span><i>${ic('right')}</i></button></div>`;
}
// taalkeuze: Nederlands, Vlaams, Engels of Brabants. De namen zelf worden nooit vertaald
const LANGAB = {nl:'NL', vl:'VL', en:'EN', bra:'NB'};
const FLAG = {
  vl:'<img src="img/vlag-vl.webp" alt="" width="45" height="30">',
  nl:'<svg viewBox="0 0 30 30" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="30" height="10" fill="#ae1c28"/><rect y="10" width="30" height="10" fill="#fff"/><rect y="20" width="30" height="10" fill="#21468b"/></svg>',
  en:'<svg viewBox="15 0 30 30" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><clipPath id="fuk"><path d="M30,15h30v15zv15h-30zh-30v-15zv-15h30z"/></clipPath><rect width="60" height="30" fill="#012169"/><path d="M0,0 60,30M60,0 0,30" stroke="#fff" stroke-width="6"/><path d="M0,0 60,30M60,0 0,30" clip-path="url(#fuk)" stroke="#c8102e" stroke-width="4"/><path d="M30,0v30M0,15h60" stroke="#fff" stroke-width="10"/><path d="M30,0v30M0,15h60" stroke="#c8102e" stroke-width="6"/></svg>',
  bra:'<svg viewBox="0 0 30 30" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><pattern id="fnb" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#fff"/><path d="M0 0h5v5H0zM5 5h5v5H5z" fill="#d40f14"/></pattern></defs><rect width="30" height="30" fill="url(#fnb)"/></svg>'
};
function langPick(){
  const I = window.SLK_I18N; if(!I) return '';
  return `<div class="langpick notr" role="group" aria-label="Taal / Language">${I.LANGS.map(l => `<button class="${I.lang===l ? 'on' : ''}" data-a="lang" data-v="${l}" aria-pressed="${I.lang===l}" aria-label="${I.names[l]}"><span class="fl">${FLAG[l]}</span><span>${LANGAB[l]}</span></button>`).join('')}</div>`;
}
function homeMeer(){
  const st = PROF.stats || {games:0, drunk:0, given:0};
  return `<div class="hhead"><img src="logo.webp?v=4" alt="" width="44" height="40"><b>Meer</b></div>
    ${accountBox()}
    ${weekendBox()}
    ${mailBox()}
    <h3 class="langh">Taal</h3>${langPick()}
    ${NATIVE ? '' : `<button class="hlink" data-a="instOpen">${ic('crown')}<span><b>Slokske als app</b><small>Zet Slokske op je telefoon, voor iPhone en Android</small></span><i>${ic('right')}</i></button>`}
    <button class="hlink" data-a="ckOpen">${ic('lock')}<span><b>Privacy en cookies</b><small>Wat Slokske bewaart en waarom</small></span><i>${ic('right')}</i></button>
    ${PROF ? `<button class="hlink" data-a="delOpen">${ic('cross')}<span><b>Account verwijderen</b><small>Je account en gegevens voorgoed weghalen</small></span><i>${ic('right')}</i></button>` : ''}
    <div class="mlist">
      <a class="hlink" href="/kroegen.html">${ic('beer')}<span><b>Slokske Kroegen</b><small>Loop een tocht door de stad en speel in elke kroeg een spel</small></span><i>${ic('right')}</i></a>
      ${NATIVE ? '' : `<button class="hlink" data-a="tab" data-v="shop">${ic('bag')}<span><b>Shop</b><small>Premium, VIP, cadeaukaarten en spullen</small></span><i>${ic('right')}</i></button>`}
      <button class="hlink" data-a="tab" data-v="vrienden">${ic('users')}<span><b>Mijn statistieken</b><small>Je potjes en slokken per dag</small></span><i>${ic('right')}</i></button>
      <button class="hlink" data-a="tab" data-v="updates">${ic('news')}<span><b>Updates</b><small>Wat er nieuw is in Slokske</small></span><i>${ic('right')}</i></button>
    </div>
    <div class="bewust"><b>18+ · Drink bewust</b><p>Slokske is alleen voor volwassenen. Niemand hoeft te drinken, je mag elke slok vervangen door een slok water en je rijdt nooit onder invloed.</p></div>
    <div class="hacc"><button class="link" data-a="delProfile">Profiel verwijderen</button></div>
    <p class="foot">Een app van <a class="mdx" href="https://muldex.nl" target="_blank" rel="noopener">Muldex</a> · 18+ · Drink bewust</p>`;
}
function homeShop(){
  return `<h1 class="htitle">Shop</h1><p class="hsub">Eén keer betalen, geen abonnement.</p>${shopHtml()}`;
}
function homeUpdates(){
  const nx = NEXT_UPDATE(), days = Math.ceil((nx - new Date()) / 864e5);
  return `<button class="backlink" data-a="tab" data-v="meer">${ic('left')} Meer</button><h1 class="htitle">Updates</h1>
    <div class="nextup"><small>Volgende update</small><b>${datum(nx)}</b><span>Nog ${days} ${days===1 ? 'dag' : 'dagen'}. ${isVip() ? 'Als VIP speel je nieuwe dingen al eerder.' : 'VIP-leden spelen nieuwe dingen al eerder.'}</span>${isVip() ? '' : `${NATIVE ? '' : '<button class="mini" data-a="tab" data-v="shop">Word VIP</button>'}`}</div>
    <div class="credits"><div class="crmaker"><small>Gemaakt door</small><b><a class="mdx" href="https://muldex.nl" target="_blank" rel="noopener">Muldex</a></b><p>Slokske is bedacht, ontworpen en gebouwd door Muldex. Kijk op <a href="https://muldex.nl" target="_blank" rel="noopener">muldex.nl</a></p></div><small>Met dank aan</small><b>Onze VIP-supporters</b>${VIP_CREDITS.length ? `<div class="crnames">${VIP_CREDITS.map(n => `<span>${esc(n)}</span>`).join('')}</div>` : `<p>Hier komen de namen van iedereen die Slokske als VIP steunt.</p>`}${isVip() && PROF && !VIP_CREDITS.includes(PROF.name) ? `<p class="crme">Jij bent VIP: jouw naam komt erbij in de volgende update.</p>` : ''}</div>
    <div class="ulog">${UPDATES.map(u => `<article><time>${datum(u.d)}</time><h2>${esc(u.t)}</h2><ul>${u.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></article>`).join('')}</div>`;
}
function viewConnecting(){
  return `<section class="center" style="padding-top:80px">
    <div class="spinner"></div>
    <p style="font-weight:700;margin:18px 0 26px">Verbinden met <span class="disp">${esc(ui.code)}</span>…</p>
    ${C.zoek ? `<p class="hint" style="margin:-12px 0 26px">Nog niet gevonden. Vraag de host om Slokske open te houden. Klopt de code?</p>` : ''}
    <button class="btn ghost" data-a="leaveNow">Annuleren</button>
  </section>`;
}

// Premium-host: iedereen in de lobby ziet dat alle spellen en vragen openstaan dankzij de host (reclame hangt af van je eigen account)
function hpBanner(host){
  const hn = S.hid && P(S.hid) ? P(S.hid).name : 'de host';
  if(S.hp) return `<div class="hpban"><img src="img/ridder.webp?v=1" alt="" width="40" height="52"><span><b>Premium-potje</b><small>${host ? 'Dankzij jouw Premium speelt de hele groep alle spellen en vragen' : `Alle spellen en vragen staan open dankzij ${esc(hn)}`}</small></span></div>`;
  if(host && shopOpen() && !NATIVE) return `<button class="hpban free" data-a="endPrem"><img src="img/ridder.webp?v=1" alt="" width="40" height="52"><span><b>Speel zonder reclame</b><small>Met Premium zie jij geen reclame meer en speelt de hele groep alle spellen. Minder dan één biertje</small></span>${ic('right')}</button>`;
  return '';
}
function viewLobby(){
  const host = role==='host', s = S.set;
  const p = P(myId);
  let h = `<div class="codecard">
    <div class="lbl">Spelcode</div>
    <div class="bigcode disp">${S.code}</div>
    <div class="qr">${qrSvg(joinUrl())}</div>
    <p>Scan de QR-code of vul de code in op Slokske</p>
    ${navigator.share ? `<button class="mini" data-a="share">Link delen</button>` : `<button class="mini" data-a="copy">Link kopiëren</button>`}
    ${host ? `<p class="openhou">Houd Slokske open tot iedereen binnen is</p>` : ''}
  </div>
  ${hpBanner(host)}
  <h3>Spelers (${S.players.length})</h3>
  <div class="chips">${S.players.map(q => `<button class="chip ${q.on?'':'off'} ${q.id===myId?'self':''}" data-anim="pl-${S.code}-${q.id}" ${host && q.id!==myId ? `data-a="kick" data-id="${q.id}"` : ''}>${av(q.id)}${S.hp && q.id===S.hid ? `<img class="hpchip" src="img/ridder.webp?v=1" alt="Premium-host" title="Premium-host">` : ''}${q.own ? `<span class="ownname">${esc(q.name)}</span><i class="owntag">${ic('crown')}Eigenaar</i>` : q.vip ? `<span class="vipname">${esc(q.name)}</span><i class="viptag"><img src="img/vipkoning.webp?v=1" alt="">VIP</i>` : esc(q.name)}${rangIc(q.rk, 'sm')}${q.drive?' '+DRV:''}${S.mode==='dow' ? gIcon(q.g) : ''}</button>`).join('')}</div>${frLobby()}
  ${host && S.players.length>1 ? `<p class="hint">Tik op een speler om die uit het spel te halen.</p>` : ''}
  <div style="height:12px"></div>
  <button class="tog ${p && p.drive ? 'on' : ''}" data-a="drive"><span>${DRV} Ik moet nog rijden<small>Rustig aan: max 4 slokken per ronde, in de piramide van Bussen max 10. Moet je echt nog rijden? Drink dan fris.</small></span><i class="sw"></i></button>`;
  // Koninklijk Bevel hoog in de lobby: de host kiest, iedereen kan meldingen aanzetten
  if(S.mode==='kb') h += kbMeld();
  else if(xqGeen()) h += '';
  else if(host) h += `<h3>Koninklijk Bevel</h3><div class="seg">${[['uit','Uit'],['soms','Soms'],['vaak','Vaak']].map(([k,l]) => `<button class="${bevelSet()===k?'on':''}" data-a="set" data-k="bevel" data-v="${k}">${l}</button>`).join('')}</div><p class="hint">${bevelSet()==='uit' ? 'Geen bevelen van het Hof.' : `Ongeveer elke ${bevelSet()==='vaak' ? '4 tot 8' : '9 tot 16'} minuten roept het Hof iemand. De heraut blaast op zijn trompet en de Koning vertelt wat er moet gebeuren. Alleen de Koning geeft bevelen: een atje, of bij Rustig een paar slokken. Wie nog moet rijden, wordt nooit geroepen.`}</p>${bevelMeld()}`;
  else if(bevelSet()!=='uit') h += `<h3>Koninklijk Bevel</h3><p class="hint">${bevelSet()==='vaak' ? 'Vaak' : 'Af en toe'} roept de Koning iemand voor een atje.</p>${bevelMeld()}`;
  if(host){
    h += `<h3>Spelvorm</h3>` + catalog(S.mode) + `<h3>${MODES[S.mode].l}: instellingen</h3>` + (RULES[S.mode] ? `<button class="rulesbtn" data-a="rules" data-v="${S.mode}">${ic('info')} Hoe werkt ${MODES[S.mode].l}?</button>` : '');
    if(S.mode==='boer') h += boerLobby();
    if(S.mode==='snap') h += snapLobby();
    if(S.mode==='kb') h += kbLobby();
    if(S.mode==='hs') h += hsLobby();
    if(S.mode==='xq') h += `<h3>Slokken</h3><div class="seg">${[['slokken','Met slokken'],['punten','Zonder slokken']].map(([k, l]) => `<button class="${(xqGeen() ? 'punten' : 'slokken')===k ? 'on' : ''}" data-a="set" data-k="xq" data-v="${k}">${l}</button>`).join('')}</div>`;
    if(NEWG[S.mode]) h += `<p class="hint">${xqGeen() ? XQ_HINT0 : NEWG[S.mode].hint}</p>${vipEarly(S.mode) ? `<p class="vipnote">Vroege toegang: ${vipStage(S.mode).replace(/^Nu/, 'nu')}</p>` : ''}`;
    if(S.mode==='rt') h += `<p class="hint">Iedereen speelt mee in een toernooischema. Per duel omschrijven twee ridders om de beurt 5 woorden in 40 seconden, de rest van de tafel raadt. Wie de meeste woorden haalt, gaat door. Minimaal 3 spelers.</p>${vipEarly('rt') ? `<p class="vipnote">Vroege toegang: nu alleen voor VIP's, officieel uit op ${vipDate(MODES.rt.vip)}</p>` : ''}`;
    if(S.mode==='dow') h += dowLobby(true) + `<p class="hint">Wie twee keer achter elkaar waarheid kiest, moet daarna doen. Overslaan kost 1 tot 12 slokken, afhankelijk van hoe pittig de vraag is, plus een strafpunt.</p>`;
    if(S.mode==='bord'){ const c = bdCfg();
      h += `<h3>Maximaal aantal rondes</h3><div class="seg">${[15,25,40].map(n => `<button class="${c.rounds===n?'on':''}" data-a="set" data-k="bdr" data-v="${n}">${n}</button>`).join('')}</div><p class="hint">Wie als eerste ${BD_TR_WIN} trofeeën heeft en daarna Start haalt, speelt de finale. Lukt het niemand binnen deze rondes, dan wint wie de meeste trofeeën heeft.</p>`;
      h += `<h3>Slokken</h3><div class="seg">${Object.keys(BD_SLOKSET).map(k => `<button class="${c.slok===k?'on':''}" data-a="set" data-k="bds" data-v="${k}">${BD_SLOKSET[k].l}</button>`).join('')}</div><p class="hint">${c.slok==='punten' ? 'Niemand drinkt: elke slok in een opdracht kost 5 munten, die in de kotspot gaan.' : c.slok==='rustig' ? 'Gemiddeld ongeveer 3 kleine slokjes per speler per ronde.' : 'Gemiddeld ongeveer 5 kleine slokjes per speler per ronde. De ene ronde wat meer, de andere wat minder.'} Het aantal slokken is een spelwaarde: alcoholvrij drinken mag altijd, en elke slok kun je afkopen voor 5 munten. Heb je sterke drank? Houd het bij kleine slokjes.</p>`;
      h += `<h3>Slokmomenten</h3><div class="seg">${[['vaak', 'Vaak, kleine slokjes'], ['soms', 'Minder vaak, iets meer']].map(([k, l]) => `<button class="${c.freq===k?'on':''}" data-a="set" data-k="bdf" data-v="${k}">${l}</button>`).join('')}</div>`;
      h += `<h3>Drankvoorraad</h3><p class="hint">Tik aan wat jullie in huis hebben. Alleen deze dranken komen voor in de drankkaarten en op de drankvakjes. Drinken is nooit verplicht.</p>` + Object.keys(BD_DR).map(k => { const D = BD_DR[k], sel = c.stock[k] || [];
        return `<div class="bdcat ${sel.length ? 'on' : ''}" style="--c:${D.c}"><button class="tog ${sel.length===D.items.length ? 'on' : ''}" data-a="set" data-k="bdc" data-v="${k}"><span>${ic(D.i)} ${D.l}<small>${D.s} · ${sel.length} van ${D.items.length}</small></span><i class="sw"></i></button><div class="bdits">${D.items.map(it => `<button class="chip ${sel.includes(it[0]) ? 'on' : ''}" data-a="set" data-k="bdi" data-v="${k}|${esc(it[0])}">${esc(it[0])}</button>`).join('')}</div></div>`; }).join('');
    }
    if(S.mode==='ub') h += `<h3>Aantal U-boten</h3><div class="seg">${[3,5,8].map(n => `<button class="${ubSet()===n?'on':''}" data-a="set" data-k="ub" data-v="${n}">${n}</button>`).join('')}</div><p class="hint">Iedereen schenkt om en om bij in het drijvende shotje, gewoon aan tafel. Zinkt hij of schenkt iemand ernaast, dan meld je dat in de app. Die persoon drinkt de U-boot leeg en er komt een nieuwe.</p>`;
    if(S.mode==='br') h += `<p class="hint">Zet zes glazen op een rij, genummerd 1 tot en met 6. Leeg glas gegooid: vullen. Vol glas gegooid: leegdrinken.</p>`;
    if(S.mode==='vier') h += `<h3>Aantal vierkanten</h3><div class="seg">${[1,2,3].map(n => `<button class="${vkSquares()===n?'on':''}" data-a="set" data-k="vk" data-v="${n}">${n}</button>`).join('')}</div><p class="hint">Elk vierkant heeft 12 kaarten om te raden. Naast een hoek raad je hoger of lager, de middelste kaart van een zijde is binnen of buiten. Je blijft aan de beurt tot je er twee achter elkaar goed hebt. Fout: ${sip(1)===1 ? 'één slok' : sip(1)+' slokken'} per open kaart.</p>`;
    if(S.mode!=='bus' && S.mode!=='vier' && S.mode!=='ub' && S.mode!=='bord' && S.mode!=='kb' && S.mode!=='hs' && S.mode!=='xq') h += `<h3>${S.mode==='br' ? 'Aantal worpen' : S.mode==='wof' ? 'Aantal vragen' : S.mode==='dow' ? 'Aantal beurten' : 'Aantal rondes'}</h3><div class="seg">${[10,15,20,30].map(n => `<button class="${s.rounds===n?'on':''}" data-a="set" data-k="rounds" data-v="${n}">${n}</button>`).join('')}</div>`;
    if(S.mode!=='kb' && !xqGeen()) h += `<h3>Intensiteit</h3><div class="seg">${[['rustig','Rustig'],['normal','Normaal'],['pittig','Extreem']].map(([k,l]) => `<button class="${(intLocked(s.intensity) ? 'normal' : s.intensity)===k?'on':''} ${intLocked(k) ? 'locked' : ''}" data-a="set" data-k="intensity" data-v="${k}">${intLocked(k) ? ic('lock') : ''}${l}</button>`).join('')}</div>
      <p class="hint">${s.intensity==='rustig' ? 'Alle slokken gehalveerd, minimaal 1.' : s.intensity==='pittig' ? 'Overal 1 slok extra.' : 'De standaard slokken.'}${freeLim() ? ' Rustig en Extreem zitten in Premium.' : ''}</p>`;
    if(S.mode==='mini') h += `<h3>Minigames</h3>${Object.keys(MINI).map(k => `<button class="tog ${(s.mini||{})[k]?'on':''}" data-a="set" data-k="mini" data-v="${k}"><span>${MINI[k].e} ${MINI[k].l}<small>${MINI[k].d}</small></span><i class="sw"></i></button>`).join('')}<p class="hint">Bij elke minigame drinkt de verliezer. Bij een gelijke uitslag drinken alle verliezers.</p>`;
    if(S.mode==='wof') h += `<p class="hint">${MV.welOfNiet.length} spannende stellingen over relaties, geheimen en vriendschap. Iedereen kiest stiekem JA of NEE. De minderheid krijgt een strafpunt (${sip(1)} ${sl(sip(1))}). Bij gelijke verdeling niemand. Geen vraag komt twee keer.</p>`;
    if(S.mode==='classic') h += `<h3>Rondetypes</h3>${Object.keys(TYPES).map(k => `<button class="tog ${s.types[k]?'on':''}" data-a="set" data-k="type" data-v="${k}"><span>${TYPES[k].e} ${TYPES[k].l}</span><i class="sw"></i></button>`).join('')}`;
    if(S.mode==='rad') h += `<h3>Opdrachten</h3>
      <button class="tog ${s.rad.flirt?'on':''}" data-a="set" data-k="rad" data-v="flirt"><span>${ic('heart')} Flirt<small>Opdracht 1 t/m 50</small></span><i class="sw"></i></button>
      <button class="tog ${s.rad.drama?'on':''}" data-a="set" data-k="rad" data-v="drama"><span>${ic('fire')} Drama & chaos<small>Opdracht 51 t/m 100</small></span><i class="sw"></i></button>
      <p class="hint">Het rad kiest een speler. Doe de opdracht, of drink ${sip(2)} ${sl(sip(2))}. Wie de opdracht doet, deelt ${sip(1)} uit.</p>`;
    if(S.mode==='bus') h += `<h3>Variant</h3><button class="tog ${s.uc ? 'on' : ''}" data-a="set" data-k="uc"><span>${ic('lock')} Undercover<small>Niemand ziet wie wie slokken geeft. Je ziet alleen wat je zelf moet drinken</small></span><i class="sw"></i></button><p class="hint">Ronde 1 t/m 4: goed geraden is het rondenummer uitdelen, fout is het zelf drinken. Daarna de piramide, en wie de meeste kaarten overhoudt moet de bus in. Met meer dan ${BUS_MAX} spelers komt er een tweede kaartspel bij en wordt de piramide 6 rijen hoog, tot 6 slokken per kaart.</p>`;
    h += `<button class="link" data-a="close">Spel annuleren</button>`;
  } else {
    const M = MODES[S.mode];
    if(S.mode==='dow') h += dowLobby(false);
    if(RULES[S.mode]) h += `<button class="rulesbtn" data-a="rules" data-v="${S.mode}">${ic('info')} Hoe werkt ${MODES[S.mode].l}?</button>`;
    h += `<h3>Instellingen</h3><div class="summary">
      Spelvorm: <b>${M.l}${S.mode==='dow' ? (s.dow==='spicy' ? ' · Spicy' : ' · Normaal') : ''}</b><br>
      ${S.mode==='bord' ? `Maximaal: <b>${bdCfg().rounds} rondes</b><br>Drank: <b>${bdStock().map(x => BD_DR[x.k].l).join(', ')}</b><br>Slokken: <b>${BD_SLOKSET[bdCfg().slok].l}</b><br>` : S.mode==='vier' ? `Vierkanten: <b>${vkSquares()}</b><br>` : S.mode==='ub' ? `U-boten: <b>${ubSet()}</b><br>` : S.mode==='br' ? `Worpen: <b>${s.rounds}</b><br>` : S.mode!=='bus' ? `Rondes: <b>${s.rounds}</b><br>` : ''}
      Intensiteit: <b>${{rustig:'Rustig',normal:'Normaal',pittig:'Extreem'}[intLocked(s.intensity) ? 'normal' : s.intensity]}</b>
    </div>
    <div class="waitbox"><div class="spinner"></div><b>Wachten op de host</b><span>Het spel begint zodra de host op Start tikt.</span></div>
    <button class="link" data-a="leave">Spel verlaten</button>`;
  }
  return h;
}

