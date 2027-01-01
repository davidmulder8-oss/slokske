'use strict';
/* ================= Acties ================= */
const isHost = () => role==='host' && S;
// namens een ander klikken: alleen een VIP-host, en nooit in het Bordspel
const proxy = () => role==='host' && !!S && S.mode!=='bord' && isVip();
const A = {
  join(){
    if(!PROF) return;
    const ci = $('#code');
    if(ci) ui.joinCode = ci.value.toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);
    if(ui.joinCode.length!==4){ ui.err = 'Vul een code van 4 letters in.'; render(); return; }
    ui.err = ''; C.wasIn = false; clientJoin(ui.joinCode);
  },
  createWith(d){ if(!PROF || !MODES[d.v]) return; if(vipLocked(d.v)){ ui.vipOnly = d.v; render(); return; } if(anyLocked(d.v)){ ui.prem = true; render(); return; } ui.err = ''; hostCreate(); if(S){ S.mode = d.v; if(d.v==='wof' && S.set.rounds>20) S.set.rounds = 20; push(); } },
  create(){ if(!PROF) return; ui.err = ''; hostCreate(); },
  // profielen
  newProfile(){ ui.auth = 'new'; ui.form = {name:'', pass:'', avatar:'', gender:''}; ui.err = ''; render(); },
  pickProfile(d){ ui.auth = {login:d.id}; ui.form = {name:'', pass:'', avatar:''}; ui.err = ''; render(); const i = $('#lpass'); if(i) i.focus(); },
  loginForm(){ ui.auth = 'login'; ui.form = {name:'', pass:'', avatar:''}; ui.err = ''; ui.fsent = false; render(); },
  forgotForm(){ ui.auth = 'forgot'; ui.fsent = false; ui.form = {who:(ui.form && ui.form.name) || ''}; ui.err = ''; render(); const i = $('#fwho'); if(i) i.focus(); },
  async sendForgot(){
    const who = ((ui.form && ui.form.who) || '').trim();
    if(!who){ ui.err = 'Vul je naam of e-mailadres in.'; render(); return; }
    if(ui.busy) return; ui.busy = 'Versturen...'; ui.err = ''; render();
    try{ await accApi('/forgot', {who}); ui.fsent = true; }
    catch(e){ ui.err = e.message==='vol' ? 'Er kan vandaag even geen mail meer de deur uit. Mail ons op info.muldex@gmail.com met je naam, dan sturen we je zelf een link om je wachtwoord te veranderen.' : e.message; }
    ui.busy = ''; render();
  },
  async doReset(){
    const f = ui.form || {}, r = ui.reset || {}, pass = f.pass || '';
    if(pass.length < 4){ ui.err = 'Kies een wachtwoord van minstens 4 tekens.'; render(); return; }
    if(pass!==(f.pass2 || '')){ ui.err = 'De twee wachtwoorden zijn niet hetzelfde.'; render(); return; }
    if(ui.busy || !r.token) return; ui.busy = 'Opslaan...'; ui.err = ''; render();
    try{
      const ck = await accKey(r.name, pass);
      const j = await accApi('/reset', {token:r.token, ck});
      ui.busy = 'Je account ophalen...'; render();
      const d = await accFetch(j.old);
      ui.busy = ''; ui.reset = null;
      if(d){ await A.accRestore(d, ck, pass); updateProfile(q => { q.oldck = j.old; q.mailOk = 1; }); accPush(true); toast('Je wachtwoord is veranderd'); return; }
      const ps = profiles(), loc = Object.values(ps).find(q => q.name.toLowerCase()===String(j.name).toLowerCase());
      if(loc){ loc.salt = rid(16); loc.hash = await hashPw(pass, loc.salt); loc.oldck = loc.ck; loc.ck = ck; loc.mailOk = 1; loc.used = Date.now(); saveProfiles(ps); ui.auth = null; ui.form = null; setProfile(loc); render(); accPush(true); toast('Je wachtwoord is veranderd'); return; }
      ui.auth = 'login'; ui.form = {name:j.name, pass:'', avatar:''}; ui.err = 'Je wachtwoord is veranderd. Log nu in met je nieuwe wachtwoord.'; render();
    }catch(e){ ui.busy = ''; ui.err = e.message; render(); }
  },
  mailEdit(){ ui.mailEdit = true; ui.mailErr = ''; render(); const i = $('#memail'); if(i) i.focus(); },
  async saveMail(){
    const v = (ui.val.memail || (PROF && PROF.email) || '').trim().toLowerCase();
    if(!okMail(v)){ ui.mailErr = 'Vul een geldig e-mailadres in.'; render(); return; }
    if(!PROF || !PROF.ck){ ui.mailErr = 'Log even opnieuw in, dan kun je je e-mailadres toevoegen.'; render(); return; }
    if(ui.busy) return; ui.busy = 1; ui.mailErr = ''; render();
    try{ await accApi('/register', {name:PROF.name, email:v, ck:PROF.ck}); updateProfile(q => { q.email = v; q.mailOk = 1; delete q.mailErr; }); ui.mailEdit = false; ui.val.memail = ''; toast('E-mailadres opgeslagen'); }
    catch(e){ ui.mailErr = e.message; }
    ui.busy = ''; render();
  },
  async doLoginName(){
    const f = ui.form || {}; let name = (f.name||'').trim().toLowerCase();
    if(!name){ ui.err = 'Vul je naam of e-mailadres in.'; render(); return; }
    // inloggen met je e-mailadres: eerst kijken welke naam erbij hoort (op deze telefoon of op de server)
    if(name.includes('@')){
      const loc = Object.values(profiles()).find(q => (q.email || '').toLowerCase()===name);
      if(loc){ name = loc.name.toLowerCase(); f.name = loc.name; }
      else{
        if(!okMail(name)){ ui.err = 'Vul een geldig e-mailadres in.'; render(); return; }
        if(!f.pass){ ui.err = 'Vul je wachtwoord in.'; render(); return; }
        if(ui.busy) return;
        ui.busy = 'Account zoeken...'; ui.err = ''; render();
        try{ const j = await accApi('/who', {email:name}); f.name = j.name; name = j.name.toLowerCase(); }
        catch(e){ ui.busy = ''; ui.err = e.net ? e.message : 'Geen account gevonden met dit e-mailadres en dit wachtwoord. Nog geen account? Maak er een.'; if(ui.form) ui.form.pass = ''; render(); return; }
        ui.busy = '';
      }
    }
    const p = Object.values(profiles()).find(q => q.name.toLowerCase()===name);
    if(p){ ui.auth = {login:p.id}; return A.doLogin(true); }
    // niet op deze telefoon: account uit de cloud halen
    const pass = f.pass || '';
    if(!pass){ ui.err = 'Vul je wachtwoord in.'; render(); return; }
    if(ui.busy) return;
    ui.busy = 'Account zoeken...'; ui.err = ''; render();
    let d = null, ck = '';
    try{ ck = await accKey(f.name, pass); d = await accFetch(ck); }catch(e){}
    ui.busy = '';
    if(!d){ ui.err = 'Geen account gevonden met deze naam en dit wachtwoord. Nog geen account? Maak er een.'; if(ui.form) ui.form.pass = ''; render(); return; }
    A.accRestore(d, ck, pass);
  },
  authBack(){ ui.auth = null; ui.form = null; ui.err = ''; render(); },
  async doCreate(){
    const f = ui.form || {}; const name = (f.name||'').trim().slice(0,16), pass = f.pass || '';
    if(!name){ ui.err = 'Vul je naam in.'; render(); return; }
    const email = (f.email || '').trim().toLowerCase();
    if(!okMail(email)){ ui.err = 'Vul je e-mailadres in, dan kun je je wachtwoord terugzetten als je het vergeet.'; render(); return; }
    if(pass.length < 4){ ui.err = 'Kies een wachtwoord van minstens 4 tekens.'; render(); return; }
    if(f.gender!=='boy' && f.gender!=='girl'){ ui.err = 'Kies of je een jongen of een meisje bent.'; render(); return; }
    if(!f.adult){ ui.err = 'Slokske is alleen voor 18+. Vink aan dat je 18 jaar of ouder bent.'; render(); return; }
    const ps = profiles();
    if(Object.values(ps).some(p => p.name.toLowerCase()===name.toLowerCase())){ ui.err = 'Er is al een profiel met die naam op deze telefoon. Log daarmee in.'; render(); return; }
    if(ui.busy) return;
    try{
      ui.busy = 'Account maken...'; ui.err = ''; render();
      const ck = await accKey(name, pass);
      // bestaat dit account (zelfde naam en wachtwoord) al op een andere telefoon? Dan terugzetten
      const ex = await accFetch(ck);
      ui.busy = '';
      if(ex){ await A.accRestore(ex, ck, pass); if(!PROF.email) updateProfile(q => { q.email = email; }); consentSet(!!f.news, true); accMailSync(); return; }
      let chk = null; try{ chk = await accApi('/check', {name, ck}); }catch(e){}
      if(chk && chk.taken && !chk.mine){ ui.err = 'Deze naam is al in gebruik. Kies een andere naam, of log in als dit jouw account is.'; ui.nameFree = chk.free || []; render(); return; }
      ui.nameFree = null;
      const salt = rid(16), id = 'u'+rid(6);
      const p = {id, name, email, salt, hash:await hashPw(pass, salt), ck, upd:Date.now(), avatar:f.avatar || '', gender:f.gender, token:rid(12), drive:false, stats:{games:0, drunk:0, given:0}, counted:[], used:Date.now(), wk:Date.now(), adult:Date.now(), news:f.news ? 1 : 0, newsAt:Date.now()};
      ps[id] = p; saveProfiles(ps);
      ui.auth = null; ui.form = null; ui.err = ''; setProfile(p); ui.welkom = true; render();
      toast('Welkom, '+name); accMailSync();
    }catch(e){ ui.busy = ''; ui.err = 'Profiel maken lukte niet in deze browser.'; render(); }
  },
  async doLogin(byName){
    if(ui.auth==='login' && byName!==true) return A.doLoginName();
    const p = profiles()[ui.auth && ui.auth.login]; if(!p) return A.authBack();
    const pass = (ui.form && ui.form.pass) || '';
    if(!pass){ ui.err = 'Vul je wachtwoord in.'; render(); return; }
    let ok = false; try{ ok = (await hashPw(pass, p.salt))===p.hash; }catch(e){}
    if(!ok){ ui.err = 'Wachtwoord klopt niet.'; ui.form.pass = ''; render(); return; }
    const ps = profiles(); ps[p.id].used = Date.now();
    if(!ps[p.id].ck){ try{ ps[p.id].ck = await accKey(p.name, pass); }catch(e){} }
    saveProfiles(ps);
    ui.auth = null; ui.form = null; ui.err = ''; setProfile(ps[p.id]); render();
    accPull();
  },
  // account van een andere telefoon op deze telefoon zetten
  async accRestore(d, ck, pass){
    const ps = profiles();
    Object.values(ps).forEach(q => { if(q.id!==d.id && q.name.toLowerCase()===d.name.toLowerCase()) delete ps[q.id]; });
    const old = ps[d.id];
    const salt = rid(16), p = old ? accMerge(old, d) : Object.assign({}, d);
    p.id = d.id; p.salt = salt; p.hash = await hashPw(pass, salt); p.ck = ck; p.used = Date.now();
    if(!p.token) p.token = rid(12);
    if(!p.stats) p.stats = {games:0, drunk:0, given:0};
    if(!p.counted) p.counted = [];
    ps[p.id] = p; saveProfiles(ps);
    ui.auth = null; ui.form = null; ui.err = ''; setProfile(p); render();
    toast('Welkom terug, ' + p.name);
  },
  // bezwaar tegen een blokkade
  bzwOpen(){ ui.bzw = {open:1}; render(); const t = $('#bzwt'); if(t) t.focus(); },
  async bzwSend(){
    const z = ui.bzw || {}; if(z.busy) return;
    const t = (($('#bzwt') || {}).value || '').trim(), m = (($('#bzwm') || {}).value || '').trim();
    const fout = err => { ui.bzw = {open:1, t, m, err}; render(); };
    if(t.length < 10) return fout('Leg in een paar zinnen uit waarom de blokkade niet klopt.');
    if(m && !okMail(m)) return fout('Dat e-mailadres klopt niet.');
    ui.bzw = {open:1, t, m, busy:1}; render();
    try{ const j = await accApi('/bezwaar', {name:PROF.name, ck:PROF.ck, tekst:t, email:m}); ui.bzw = null; updateProfile(q => { q.bzw = j.at; }); render(); }
    catch(e){
      if(e.j && e.j.at){ ui.bzw = null; updateProfile(q => { q.bzw = e.j.at; }); return render(); }
      if(e.j && e.j.vrij){ ui.bzw = null; updateProfile(q => { delete q.blk; delete q.bzw; }); toast('Je account is weer open'); return render(); }
      fout(e.st===404 ? 'Bezwaar maken kan nu even niet. Mail ons met de knop hierboven.' : e.message);
    }
  },
  logout(){ ui.bzw = null; setProfile(null); ui.err = ''; render(); },
  delProfile(){
    if(!PROF || !confirm('Profiel "'+PROF.name+'" en de statistieken van deze telefoon verwijderen?')) return;
    const ps = profiles(); delete ps[PROF.id]; saveProfiles(ps); setProfile(null); render();
  },
  leave(){ if(confirm('Weet je zeker dat je het spel wilt verlaten?')) leave(); },
  leaveNow(){ leave(); },
  codeTap(){ if(role==='player') A.leave(); else if(S) toast('Spelcode: '+S.code); },
  share(){ if(navigator.share) navigator.share({title:'Slokske', text:'Doe mee met Slokske. Code: '+S.code, url:joinUrl()}).catch(() => {}); },
  copy(){ try{ navigator.clipboard.writeText(joinUrl()).then(() => toast('Link gekopieerd')); }catch(e){ toast(joinUrl()); } },
  drive(){ const p = P(myId); const on = !(p && p.drive); updateProfile(q => q.drive = on); act({t:'drive', on}); },
  ans(d){
    if(!S || !S.r) return;
    const v = /^\d+$/.test(d.v) ? +d.v : d.v;
    if(!['ride','rad','dow','vk','br','ub','bd'].includes(S.r.type)) ui.sent = {k:rkey(), v};
    act({t:'answer', v}); render();
  },
  tap(){
    const r = S && S.r;
    if(!r || !['tap','snel','react'].includes(r.type) || S.phase!=='play' || !r.ids.includes(myId) || myAns()) return;
    if(r.type==='snel' && r.stage!=='go') return;
    const at = hnow();
    ui.sent = {k:rkey(), v:'tap', early: at < r.goAt};
    try{ navigator.vibrate && navigator.vibrate(30); }catch(e){}
    act({t:'answer', v:'tap', at}); render();
  },
  give(d){ act({t:'give', to:d.id}); },
  ready(){ act({t:'answer', v:'ready'}); },
  sendText(d, el){
    const inp = document.getElementById(d.in || (el && el.id)); if(!inp) return;
    const v = inp.value.trim(); if(!v) return;
    ui.val[inp.dataset.keep] = ''; inp.value = '';
    if(S.r && S.r.type==='emo') ui.sent = {k:rkey(), v};
    if(S.r && S.r.type==='schat') ui.sent = {k:rkey(), v:parseNum(v)};
    act({t:'answer', v}); render();
    const again = document.getElementById(inp.id); if(again) again.focus();
  },
  catPass(){ if(confirm('Weet je echt niks meer? Dan lig je eruit.')) act({t:'answer', v:'pass'}); },
  verbPick(){ ui.verbPick = ui.verbPick===rkey() ? null : rkey(); render(); },
  said(d){ act({t:'answer', v:'said', who:d.id}); ui.verbPick = null; render(); },
  memAdd(d, el){
    const inp = document.getElementById(d.in || (el && el.id)); if(!inp) return;
    const k = rkey(), list = ui.mem[k] || (ui.mem[k] = []);
    inp.value.split(/[,;\s]+/).map(w => w.trim().toLowerCase().slice(0,30)).filter(Boolean).forEach(w => { if(!list.includes(w) && list.length<20) list.push(w); });
    inp.value = ''; ui.val[inp.dataset.keep] = ''; render();
    const again = document.getElementById('memin'); if(again) again.focus();
  },
  memDel(d){ const l = ui.mem[rkey()]; if(l){ l.splice(+d.i, 1); render(); } },
  memSend(){ const l = ui.mem[rkey()] || []; if(!l.length) return; ui.sent = {k:rkey(), v:l.slice()}; act({t:'answer', v:l.slice()}); render(); },
  catReject(){
    if(!isHost() || !S.r || S.r.type!=='cat' || !S.r.used.length) return;
    const u = S.r.used[S.r.used.length-1];
    if(!confirm('"'+u.w+'" van '+nm(u.id)+' afkeuren? Dan ligt '+nm(u.id)+' eruit.')) return;
    S.r.out = {id:u.id, why:'"'+u.w+'" werd afgekeurd'}; endRound();
  },
  boerFlip(){ ui.boerOpen = ui.boerOpen===rkey() ? null : rkey(); render(); },
  boerPick(d){ if(confirm('Weet je het zeker? Je wijst '+nm(d.id)+' aan.')) act({t:'answer', v:'pick', who:d.id}); },
  hofCard(d){ ui.hofCard = +d.i; render(); },
  valsEerlijk(){ act({t:'answer', v:'eerlijk'}); },
  valsOpen(){ const r = S && S.r; ui.vals = r && r.roll && r.roll[myId] ? r.roll[myId].slice() : [3, 3]; render(); },
  valsTerug(){ ui.vals = null; render(); },
  valsZet(d){ if(!ui.vals) return; const i = +d.i ? 1 : 0; ui.vals[i] = Math.min(6, Math.max(1, ui.vals[i] + (+d.d > 0 ? 1 : -1))); render(); },
  valsKlaar(){ if(!ui.vals) return; act({t:'answer', v:'vals', a:ui.vals[0], b:ui.vals[1]}); ui.vals = null; },
  valsKies(d){ ui.vacc = ui.vacc===d.id ? null : d.id; render(); },
  valsBeschuldig(){ if(!ui.vacc) return; act({t:'answer', v:'acc', who:ui.vacc}); ui.vacc = null; },
  valsGeloof(){ act({t:'answer', v:'acc', who:null}); ui.vacc = null; },
  kroegSpiek(){ act({t:'answer', v:'spiek'}); },
  kroegBetOpen(){ ui.kbet = !ui.kbet; render(); },
  kroegBet(d){ act({t:'answer', v:'bet', who:d.id}); ui.kbet = false; toast(nm(d.id) + ' betrapt'); render(); },
  kroegBlik(d){ act({t:'answer', v:'blik', i:+d.v}); },
  hofClaim(d){ if(ui.hofCard==null) return; act({t:'answer', v:'give', i:ui.hofCard, c:d.c}); ui.hofCard = null; render(); },
  hofJudge(d){ act({t:'answer', v:'judge', ok:d.v==='in'}); },
  kistGrab(){ act({t:'answer', v:'grab'}); },
  kistStop(){ act({t:'answer', v:'stop'}); },
  veilBid(d){ act({t:'answer', v:'bid', n:+d.v}); },
  rtGo(){ act({t:'answer', v:'go'}); },
  rtGot(d){ act({t:'answer', v:'got', i:+d.i}); },
  rtStop(){ if(isHost() && S.r && S.r.type==='rt' && S.r.stage==='go') rtTurnEnd(S.r); },
  snapNext(){ if(isHost() && S.r && S.r.type==='snap' && S.phase==='play') snapGo(S.r); },
  snapFlip(){ const k = 'snap'+S.r.t0+S.r.stage; ui.snapOpen = ui.snapOpen===k ? null : k; render(); },
  snapVote(d){ act({t:'answer', v:'vote', who:d.id}); },
  boerNext(){ if(isHost() && S.r && S.r.type==='boer' && S.r.stage==='deal') boerAdvance(S.r); },
  rules(d){ ui.rules = d.v || S.mode; ui.menu = true; render(); },
  restart(){ if(isHost() && confirm('Deze ronde opnieuw starten? De slokken van deze ronde vervallen.')) restartRound(); },
  toLobby(){ if(isHost() && confirm('Terug naar de lobby? Het huidige spel stopt en de stand wordt gewist.')) A.again(true); },
  menu(){ ui.menu = !ui.menu; render(); },
  menuClose(){ ui.menu = false; ui.prem = null; render(); },
  prem(){ ui.prem = true; render(); },
  delOpen(){ ui.del = true; ui.delErr = ''; render(); },
  delClose(){ ui.del = false; ui.delErr = ''; render(); },
  async delGo(){
    if(!PROF || ui.delBusy) return; ui.delBusy = true; ui.delErr = ''; render();
    try{
      await accApi('/delete', {name:PROF.name, ck:PROF.ck, zeker:1});
      const ck = PROF.ck; (FR.mq || []).filter(c => c.connected).forEach(c => { try{ c.publish(accTopic(ck), '', {retain:true, qos:1}); }catch(x){} });   // ook de versleutelde reservekopie weg
      const id = PROF.id, ps = profiles(); delete ps[id]; saveProfiles(ps);
      ui.del = false; setProfile(null); toast('Je account is verwijderd');
    }catch(e){ ui.delErr = e.message; }
    ui.delBusy = false; render();
  },
  joinOpen(){ ui.join = true; ui.err = ''; render(); const i = $('#code'); if(i) i.focus(); },
  joinClose(){ scanStop(); ui.scan = false; ui.scanErr = ''; ui.join = false; ui.err = ''; render(); },
  scanOpen(){ ui.scan = true; ui.scanErr = ''; ui.err = ''; render(); },
  scanClose(){ scanStop(); ui.scan = false; ui.scanErr = ''; render(); },
  premClose(){ ui.prem = null; render(); },
  endPrem(){ ui.prem = true; render(); },
  nudgeX(){ ui.nudgeX = true; render(); },
  nudgeOpen(){ ui.nudgeX = false; ui.nudgeAgain = true; render(); },
  nudgeShop(){ if(NATIVE){ ui.prem = true; render(); return; } ui.tab = 'shop'; ui.prem = null; render(); scrollTo(0,0); },
  cmpToggle(){ ui.cmpOpen = !ui.cmpOpen; render(); },
  welkomClose(){ ui.welkom = false; render(); },
  soon(d){ ui.soon = +d.v || 0; render(); },
  soonClose(){ ui.soon = null; render(); },
  gjump(d){ const el = document.getElementById('gs-' + d.v); if(el) el.scrollIntoView({behavior:'smooth', block:'start'}); },
  soonShop(){ ui.soon = null; ui.vipOnly = null; ui.prem = true; render(); },
  vipOnlyClose(){ ui.vipOnly = null; render(); },
  bevelMeld(){ if(NATIVE){ toast('Meldingen in de app komen binnenkort'); return; } if(pushKan() && !(isIOS() && !isApp())){ pushAan(); return; } if(isIOS()){ ui.inst = 'ios'; ui.instS = 0; } else ui.bvUitleg = 1; render(); },
  instOpen(d){ ui.inst = (d && d.v) || (isIOS() ? 'ios' : 'and'); ui.instS = 0; render(); },
  instTab(d){ ui.inst = d.v==='ios' ? 'ios' : 'and'; ui.instS = 0; render(); },
  instStap(d){ const n = INST_STAP[ui.inst].length; ui.instS = Math.max(0, Math.min(n - 1, (ui.instS || 0) + (+d.v))); render(); },
  instGa(d){ ui.instS = +d.v || 0; render(); },
  instClose(){ ui.inst = 0; render(); },
  instNu(){ const e = INST.ev; if(!e) return; e.prompt(); e.userChoice.then(c => { if(c && c.outcome==='accepted'){ INST.ev = null; ui.instS = INST_STAP.and.length - 1; render(); } }).catch(() => {}); },
  instDeel(){ const url = location.origin + '/?app'; if(navigator.share) navigator.share({title:'Slokske als app', url}).catch(() => {}); else { try{ navigator.clipboard.writeText(url); toast('Link gekopieerd'); }catch(e){} } },
  hsKies(d){ act({t:'answer', v:'kies', i:+d.v}); },
  hsKleur(d){ ui.hsC = +d.v; render(); },
  hsDik(d){ ui.hsW = +d.v; render(); },
  hsUndo(){ hsFlush(); act({t:'answer', v:'undo'}); },
  hsWis(){ hsFlush(); act({t:'answer', v:'wis'}); },
  hsGok(d, el){ const inp = document.getElementById(d.in || 'hsgok'); if(!inp) return; const v = inp.value.trim(); if(!v) return; ui.val[inp.dataset.keep] = ''; inp.value = ''; act({t:'answer', v:'gok', t2:v}); },
  hsZin(d, el){ const inp = document.getElementById(d.in || 'hszin'); if(!inp) return; const v = inp.value.trim(); if(!v) return; ui.val[inp.dataset.keep] = ''; inp.value = ''; act({t:'answer', v:'zin', t2:v}); },
  hsKlaar(){ hsFlush(); act({t:'answer', v:'klaar'}); },
  hsStem(d){ act({t:'answer', v:'stem', who:d.id}); },
  hsBest(d){ act({t:'answer', v:'best', who:d.id}); },
  hsVerder(){ if(isHost() && S.r && S.r.type==='hs') boodVerder(S.r, Date.now()); },
  kbOpen(){ ui.kbOpen = 1; kbPoll(); render(); },
  kbDicht(){ ui.kbOpen = 0; render(); },
  kbNu(){ kbOp('nu').then(d => { if(d && d.wacht) toast('De Koning belde net al. Wacht een minuut'); else if(d && d.ok) toast('De Koning belt'); }); },
  kbStop(){ if(confirm('Het Hof sluiten? De Koning belt daarna niemand meer.')) kbOp('stop'); },
  kbZie(d){ const D = KB.d; if(!D) return; const b = D.bev.find(x => x.at===+d.v); if(b) bevelShow({at:b.at, k:'atje', x:5, nm:D.leden[b.i].nm, mij:b.i===D.ik, kb:1}); },
  bevelAan(){ pushAan(); },
  bevelUitlegClose(){ ui.bvUitleg = 0; render(); },
  pickName(d){ if(ui.form && ui.auth==='new'){ ui.form.name = d.v; ui.err = ''; ui.nameFree = null; render(); const i = $('#ppass'); if(i) i.focus(); return; } ui.val.rnname = d.v; ui.rnErr = ''; ui.rnFree = null; render(); const i = $('#rnpass'); if(i) i.focus(); },
  renameOpen(){ ui.rename = true; ui.rnErr = ''; ui.rnFree = null; ui.val.rnname = ''; ui.val.rnpass = ''; render(); const i = $('#rnname'); if(i) i.focus(); },
  renameClose(){ ui.rename = false; ui.rnErr = ''; ui.rnFree = null; ui.val.rnname = ''; ui.val.rnpass = ''; render(); },
  async doRename(){
    if(!PROF) return;
    const clash = !!PROF.nameFree, nn = String(ui.val.rnname || '').trim().replace(/\s+/g, ' ').slice(0, 16), pass = ui.val.rnpass || '';
    const fail = m => { ui.rnErr = m; render(); };
    ui.rnErr = ''; ui.rnFree = null;
    if(!clash && (PROF.ren || 0) >= 1 && !isPrem()){ ui.prem = true; render(); toast('Nog een keer je naam wijzigen kan met Premium'); return; }
    if(!nn) return fail('Vul een nieuwe naam in.');
    if(nn===PROF.name) return fail('Zo heet je al.');
    if(Object.values(profiles()).some(q => q.id!==PROF.id && q.name.toLowerCase()===nn.toLowerCase())) return fail('Er staat al een profiel met die naam op deze telefoon.');
    if(!pass) return fail('Vul je wachtwoord in.');
    let ok = false; try{ ok = (await hashPw(pass, PROF.salt))===PROF.hash; }catch(e){}
    if(!ok) return fail('Wachtwoord klopt niet.');
    if(!PROF.ck) return fail('Log even opnieuw in en probeer het dan nog eens.');
    if(ui.busy) return; ui.busy = 'Opslaan...'; render();
    try{
      const nck = await accKey(nn, pass);
      const j = clash ? await accApi('/register', {name:nn, ck:nck, email:PROF.email || '', fc:myFc()})
                      : await accApi('/rename', {name:PROF.name, ck:PROF.ck, newName:nn, newck:nck, prem:isPrem() ? 1 : 0});
      updateProfile(q => { q.oldck = q.ck; q.ck = nck; q.name = nn; delete q.nameFree; q.coins = j.coins; q.owned = j.owned || []; q.ren = j.ren || 0; q.rw = j.rw || {}; });
      ui.rename = false; ui.val.rnname = ''; ui.val.rnpass = '';
      accPush(true); frPublish(); toast('Je heet nu ' + nn);
    }catch(e){ ui.rnErr = e.message; if(e.j && e.j.free) ui.rnFree = e.j.free; if(e.j && e.j.prem) ui.prem = true; }
    ui.busy = ''; render();
  },
  async coinBuy(){
    if(!PROF || !PROF.ck || ui.busy) return;
    ui.busy = 1; render();
    try{ const j = await accApi('/buy', {name:PROF.name, ck:PROF.ck, item:'bord'}); accApply(j); toast('Drinkopoly is van jou. Veel plezier!'); }
    catch(e){ toast(e.message); }
    ui.busy = ''; render();
  },
  adClose(){ if(!ui.ad || Date.now() < ui.ad.end) return; const v = $('#advideo'); if(v) v.pause(); const na = ui.ad.na; ui.ad = null; ui.adAt = Date.now(); if(na){ render(); return; } ui.adSeen = true; A.start(); },
  adPrem(){ const v = $('#advideo'); if(v) v.pause(); ui.ad = null; ui.prem = true; render(); },
  adSound(){ const v = $('#advideo'), b = $('#adsnd'); if(!v) return; v.muted = !v.muted; if(!v.muted){ v.currentTime = v.currentTime; v.play().catch(() => {}); } if(b) b.innerHTML = v.muted ? SND_OFF + '<span>Tik voor geluid</span>' : SND_ON + '<span>Geluid uit</span>'; },
  async premCode(){
    const el = $('#premcode'), v = el ? el.value.trim() : '';
    if(!v){ toast('Vul je code in'); return; }
    const t = await premCheck(v);
    if(t){ premSet(t); ui.prem = 'ok'; render(); return; }
    // cadeaucodes (bijvoorbeeld 10 keer te gebruiken) controleert de server
    if(!PROF || !PROF.ck){ toast('Log in om je code te gebruiken'); return; }
    try{ const j = await accApi('/redeem', {code:v, name:PROF.name, ck:PROF.ck}); premSet(j.tier); ui.prem = 'ok'; render(); }
    catch(e){ toast(e.message); }
  },
  weiger(){ const n = canWeiger(); if(!n) return; store.set(ck('credits'), credits() - WEIGER_COST); act({t:'weiger'}); toast('Weigerkaart gespeeld: '+n+' '+sl(n)+' geweigerd'); },
  // de klik-afhandeling houdt links tegen, dus de Tikkie zelf openen
  cadOpen(d){ A.buyOpen(d); ui.buyGift = true; render(); },
  cadCopy(d){ const c = d && d.v ? (PROF.cads || []).find(x => x.code===d.v) : ui.cadOk; if(!c) return; navigator.clipboard.writeText(cadText(c)).then(() => toast('Gekopieerd'), () => prompt('Kopieer de code:', c.code)); },
  // een oude cadeaucode opnieuw als kaart openen
  cadToon(d){ const c = (PROF && PROF.cads || []).find(x => x.code===d.v); if(!c) return; ui.val = ui.val || {}; ui.val.ckvoor = ''; ui.val.ckvan = ''; ui.buy = c.tier==='vip' ? 'vip' : 'premium'; ui.cadOk = c; ui.cadOud = true; render(); },
  cadDicht(){ if(!ui.cadOud){ A.buyClose(); return; } ui.cadOud = false; ui.buy = null; ui.cadOk = null; render(); },
  // printen: een losse kopie van de kaart op een leeg blad
  cadPrint(){ const k = document.getElementById('cadkaart'), oud = document.getElementById('kprint'); if(!k) return; if(oud) oud.remove(); const n = document.createElement('div'), kopie = k.cloneNode(true); kopie.removeAttribute('id'); n.id = 'kprint'; n.append(kopie); document.body.append(n); addEventListener('afterprint', () => n.remove(), {once:true}); print(); },
  cadShare(){ const c = ui.cadOk; if(c && navigator.share) navigator.share({title:'Slokske cadeau', text:cadText(c)}).catch(() => {}); },
  buyOpen(d){ if(!PROF){ toast('Log eerst in'); return; } ui.welkom = false; ui.buyGift = false; ui.cadOk = null; ui.buy = d.v==='vip' ? 'vip' : 'premium'; ui.buyStep = 1; ui.buyId = ''; ui.buyErr = ''; ui.val = ui.val || {}; if(!ui.val.bem && PROF.email) ui.val.bem = PROF.email; render(); },
  buyClose(){ if(PROF && PROF.buyWait) updateProfile(p => { delete p.buyWait; }); ui.buyId = ''; ui.buy = null; ui.buyStep = 0; ui.buyErr = ''; ui.buyGift = false; ui.cadOk = null; ui.busy = ''; render(); },
  buyNext(){
    const v = ui.val || {}, f = k => String(v['b' + k] || '').trim();
    ui.buyErr = !f('bn') ? 'Vul de naam op je bankrekening in.' : !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f('em')) ? 'Vul een geldig e-mailadres in.' : !f('st') ? 'Vul je straat en huisnummer in.' : !f('pc') ? 'Vul je postcode en plaats in.' : '';
    if(ui.buyErr){ render(); return; }
    ui.buyStep = 2; render(); A.buyPay();
    // de bestelling meteen vastleggen, nog voor er betaald is. Herlaadt de telefoon tijdens het betalen, dan komt dit scherm terug
    const t = ui.buy, o = offer(t);
    // cadeau: onthouden dat we halverwege zijn, zodat 'Ik heb betaald' terugkomt als de telefoon Slokske herlaadt na de bankapp
    if(ui.buyGift) updateProfile(p => { p.buyWait = {gift:1, t, at:Date.now(), bn:f('bn'), em:f('em'), st:f('st'), pc:f('pc')}; });
    if(!ui.buyGift && PROF.ck && !ui.buyId) accApi('/order', {name:PROF.name, ck:PROF.ck, tier:t, pre:1, wk:o && o.wk ? 1 : 0, bn:f('bn'), email:f('em'), addr:f('st') + ', ' + f('pc')})
      .then(j => { if(!j.id) return; ui.buyId = j.id; updateProfile(p => { p.buyWait = {id:j.id, t, at:Date.now(), bn:f('bn'), em:f('em'), st:f('st'), pc:f('pc')}; }); }).catch(() => {});
  },
  buyPay(){ const o = offer(ui.buy); if(o && o.link) window.open(o.link, '_blank', 'noopener'); },
  async buyDone(){
    const t = ui.buy, o = ui.buyGift ? PREMIUM[t] : offer(t), v = ui.val || {}, f = k => String(v['b' + k] || '').trim(), L = t==='vip' ? 'Slokske VIP' : 'Slokske Premium';
    if(!o || !PROF) return;
    if(ui.buyGift){
      if(ui.busy) return;
      if(!PROF.ck){ ui.buyErr = 'Log in met je Slokske-account om een cadeaucode te maken. Je betaling raakt niet kwijt.'; render(); return; }
      ui.busy = 'Code maken...'; ui.buyErr = ''; render();
      try{
        const j = await accApi('/order', {name:PROF.name, ck:PROF.ck, tier:t, gift:1, bn:f('bn'), email:f('em'), addr:f('st') + ', ' + f('pc')});
        if(!j.code) throw new Error('Er kwam geen code terug. Tik nog een keer.');
        ui.busy = ''; const c = {code:j.code, tier:t, at:Date.now()};
        updateProfile(p => { p.email = p.email || f('em'); p.cads = (p.cads || []).concat(c).slice(-20); delete p.buyWait; });
        ui.cadOk = c; ui.cadOud = false; ui.val.ckvoor = ''; ui.val.ckvan = ''; render();
      }catch(e){ ui.busy = ''; ui.buyErr = e.st || /code/.test(e.message) ? e.message : 'De code maken lukte niet. Controleer je internet en tik nog een keer.'; render(); }
      return;
    }
    if(ui.busy) return;
    ui.busy = 'Bestelling versturen...'; ui.buyErr = ''; render();
    const wid = ui.buyId || (PROF.buyWait && PROF.buyWait.t===t ? PROF.buyWait.id : '');
    try{ if(PROF.ck) await accApi('/order', {name:PROF.name, ck:PROF.ck, tier:t, id:wid || undefined, wk:o.wk ? 1 : 0, bn:f('bn'), email:f('em'), addr:f('st') + ', ' + f('pc')}); }
    catch(e){ ui.busy = ''; ui.buyErr = 'Versturen lukte niet. Controleer je internet en tik nog een keer.'; render(); return; }
    ui.busy = '';
    ui.buyId = '';
    updateProfile(p => { p.email = f('em'); p.order = {t, at:Date.now()}; delete p.buyWait; });
    premSet(t);
    ui.buy = null; ui.buyStep = 0; ui.prem = 'ok'; render();
  },
  tikkieGo(d){ const o = PREMIUM[d.v==='VIP' ? 'vip' : 'premium']; if(o && o.link) window.open(o.link, '_blank', 'noopener'); },
  giftOpen(){ ui.gift = !ui.gift; ui.giftN = ui.giftN || 1; render(); },
  giftN(d){ ui.giftN = Math.min(GIFT_MAX, Math.max(1, +d.v || 1)); render(); },
  giftTo(d){
    if(!S || !isVip() || giftsLeft()<=0 || !P(d.id)) return;
    const n = Math.min(GIFT_MAX, ui.giftN || 1), w = weekKey(), g = store.get(ck('gifts'), {});
    store.set(ck('gifts'), {w, n:(g.w===w ? g.n : 0) + 1});
    act({t:'gift', to:d.id, n}); ui.gift = false;
    toast(`${nm(d.id)} krijgt ${n} ${sl(n)} van jou`); render();
  },
  weigerToggle(){ store.set('weigerOn', !weigerOn()); render(); },
  ulOpen(d){ ui.ul = d.v; ui.uli = 0; ui.said = null; render(); scrollTo(0,0); },
  ulClose(){ ui.ul = null; render(); },
  ulNext(){
    if(ui.saying){ clearInterval(ui.sayT); const el = $('.say'); if(el) el.textContent = el.dataset.t; ui.said = ui.saying; ui.saying = null; const k = $('.koning'); if(k) k.classList.remove('talk'); return; }
    const n = uitlegLines(ui.ul).length; if((ui.uli||0) < n-1){ ui.uli = (ui.uli||0) + 1; render(); }
  },
  ulPrev(){ if(ui.uli>0){ ui.uli--; ui.said = ui.ul+'-'+ui.uli; render(); } },
  async frFind(){
    const v = String(ui.val.frname || '').trim();
    ui.frErr = ''; ui.frHit = null;
    if(!v){ ui.frErr = 'Vul de naam van je vriend in.'; render(); return; }
    if(ui.busy) return; ui.busy = 1; render();
    try{ ui.frHit = await accApi('/find', {name:v}); }catch(e){ ui.frErr = e.message; }
    ui.busy = ''; render();
  },
  frAddHit(){ const h = ui.frHit; if(!h) return; const el = $('#frcode'); if(el) el.value = h.fc; ui.frHit = null; ui.val.frname = ''; A.frAdd(h.nm); },
  frAdd(nm){
    const el = $('#frcode'), c = (el ? el.value : '').toUpperCase().replace(/[^A-Z]/g, '');
    ui.frErr = '';
    if(c.length!==6) ui.frErr = 'Een vriendencode heeft 6 letters.';
    else if(c===myFc()) ui.frErr = 'Dat is je eigen code.';
    else if(friends().includes(c)) ui.frErr = 'Die vriend heb je al.';
    if(ui.frErr){ render(); return; }
    updateProfile(p => { p.friends = (p.friends || []).concat(c); if(typeof nm==='string') p.frn = Object.assign({}, p.frn, {[c]:nm.slice(0, 16)}); });
    (FR.mq || []).forEach(m => { try{ m.subscribe(FTOP(c) + '/p'); }catch(e){} });
    if(el){ el.value = ''; el.blur(); }
    frRequest(c); ui.frOpen = null; toast('Verzoek verstuurd naar ' + (typeof nm==='string' ? nm : c)); render();
  },
  frAddBack(d){ if(!/^[A-Z]{6}$/.test(d.v) || friends().includes(d.v)) return; updateProfile(p => { p.friends = (p.friends || []).concat(d.v); }); (FR.mq || []).forEach(m => { try{ m.subscribe(FTOP(d.v) + '/p'); }catch(e){} }); frRequest(d.v); FR.inv = FR.inv.filter(x => x.f!==d.v); toast('Vriend toegevoegd'); render(); },
  frDel(d){ if(!confirm('Deze vriend verwijderen?')) return; updateProfile(p => { p.friends = (p.friends || []).filter(x => x!==d.v); }); (FR.mq || []).forEach(m => { try{ m.unsubscribe(FTOP(d.v) + '/p'); }catch(e){} }); delete FR.info[d.v]; ui.frOpen = null; render(); },
  frOpen(d){ ui.frOpen = ui.frOpen===d.v ? null : d.v; render(); },
  frRange(d){ ui.frRange = +d.v || 7; render(); },
  frTab(d){ ui.frTab = d.v==='rl' ? 'rl' : 'vr'; render(); },
  rlRange(d){ ui.rlRange = +d.v || 0; render(); },
  frDismiss(d){ FR.inv = FR.inv.filter(x => x.f!==d.v); render(); },
  frJoin(d){ if(!PROF || !/^[A-Z]{4}$/.test(d.v || '')) return; FR.inv = FR.inv.filter(x => x.code!==d.v); ui.joinCode = d.v; ui.err = ''; C.wasIn = false; clientJoin(d.v); },
  frInvite(d){ if(!S || !S.code) return; frSend(d.v, {t:'inv', code:S.code, mode:(MODES[S.mode] || {}).l || ''}); ui.frSent = Object.assign(ui.frSent || {}, {[d.v]:S.code}); toast('Uitnodiging verstuurd'); render(); },
  async frShare(){ const c = myFc(), t = 'Voeg me toe op Slokske! Mijn vriendencode is ' + c + '. ' + location.origin + location.pathname; try{ if(navigator.share){ await navigator.share({text:t}); return; } }catch(e){ return; } try{ await navigator.clipboard.writeText(c); toast('Code gekopieerd'); }catch(e){ toast('Je code is ' + c); } },
  tab(d){ if(NATIVE && d.v==='shop') return; ui.tab = d.v; ui.prem = null; if(d.v==='uitleg') ui.ul = null; render(); scrollTo(0,0); },
  pickGame(){ const el = document.getElementById('spellen'); if(el) el.scrollIntoView({behavior:'smooth', block:'start'}); },
  naarSec(d){ const el = document.getElementById(d.v) || document.getElementById('spellen'); if(el) el.scrollIntoView({behavior:'smooth', block:'start'}); },
  howToggle(){ const st = (PROF && PROF.stats) || {}; ui.howOpen = !(ui.howOpen ?? !st.games); render(); },
  music(){ MUS.on = !MUS.on; store.set('music', MUS.on); musLast = null; musSync(); render(); },
  lang(d){ if(window.SLK_I18N){ SLK_I18N.set(d.v); last.app = null; last.menu = null; last.tabs = null; last.top = null; render(); } },
  sound(){ SND.on = !SND.on; store.set('sound', SND.on); if(SND.on){ ac(); setTimeout(() => sfx('join'), 30); } render(); },
  // host
  set(d){
    if(!isHost() || S.phase!=='lobby') return;
    const s = S.set;
    if(d.k==='mode' && vipLocked(d.v)){ ui.vipOnly = d.v; render(); return; }
    if(d.k==='mode' && anyLocked(d.v)){ ui.prem = true; render(); return; }
    if(d.k==='dow' && d.v==='spicy' && dowxLocked()){ ui.prem = true; render(); return; }
    if(d.k==='snap' && snapLocked(d.v)){ ui.prem = true; render(); return; }
    if(d.k==='intensity' && intLocked(d.v)){ ui.prem = true; render(); return; }
    if(d.k==='mode'){ S.mode = d.v; if(d.v==='wof' && s.rounds>20) s.rounds = 20; }
    else if(d.k==='rounds') s.rounds = +d.v;
    else if(d.k==='snap'){ if(SNAP_VAR[d.v]) s.snap = d.v; }
    else if(d.k==='bdr'){ s.bd = Object.assign(bdCfg(), {rounds:+d.v}); }
    else if(d.k==='bds'){ s.bd = Object.assign(bdCfg(), {slok:BD_SLOKSET[d.v] ? d.v : 'normaal'}); }
    else if(d.k==='bdf'){ s.bd = Object.assign(bdCfg(), {freq:d.v==='soms' ? 'soms' : 'vaak'}); }
    else if(d.k==='bdc' || d.k==='bdi'){
      const c = bdCfg(), st = Object.assign({}, c.stock);
      if(d.k==='bdc'){ const all = BD_DR[d.v].items.map(i => i[0]); st[d.v] = (st[d.v]||[]).length===all.length ? [] : all; }
      else { const [k, n] = d.v.split('|'); const cur = (st[k]||[]).slice(), i = cur.indexOf(n); if(i>=0) cur.splice(i, 1); else cur.push(n); st[k] = cur; }
      if(!Object.values(st).some(a => a.length)){ toast('Kies minstens één drank'); return; }
      s.bd = Object.assign(c, {stock:st});
    }
    else if(d.k==='uc') s.uc = s.uc ? 0 : 1;
    else if(d.k==='ub') s.ub = [3,5,8].includes(+d.v) ? +d.v : 5;
    else if(d.k==='vk') s.vk = Math.max(1, Math.min(3, +d.v || 1));
    else if(d.k==='intensity') s.intensity = d.v;
    else if(d.k==='xq') s.xq = d.v==='punten' ? 'punten' : 'slokken';
    else if(d.k==='bevel') s.bevel = d.v in BEVEL_FREQ ? d.v : 'soms';
    else if(d.k==='hs') s.hs = d.v==='bood' ? 'bood' : 'raad';
    else if(d.k==='hsr') s.hsr = d.v==='2' ? 2 : 1;
    else if(d.k==='kbu') s.kbu = [1, 2, 4].includes(+d.v) ? +d.v : 2;
    else if(d.k==='kbv') s.kbv = d.v==='vaak' ? 'vaak' : 'soms';
    else if(d.k==='type'){ s.types[d.v] = s.types[d.v] ? 0 : 1; if(!Object.values(s.types).some(Boolean)){ s.types[d.v] = 1; toast('Kies minstens één rondetype'); } }
    else if(d.k==='mini'){ s.mini = s.mini || allMini(); s.mini[d.v] = s.mini[d.v] ? 0 : 1; if(!Object.values(s.mini).some(Boolean)){ s.mini[d.v] = 1; toast('Kies minstens één minigame'); } }
    else if(d.k==='boer'){ s.boer = Object.assign(boerCfg(), {[d.f]: d.v}); }
    else if(d.k==='dow'){ s.dow = d.v==='spicy' ? 'spicy' : 'normaal'; }
    else if(d.k==='rad'){ s.rad[d.v] = s.rad[d.v] ? 0 : 1; if(!s.rad.flirt && !s.rad.drama){ s.rad[d.v] = 1; toast('Kies minstens één soort'); } }
    push();
  },
  kick(d){
    if(!isHost() || S.phase!=='lobby' || d.id===myId) return;
    if(!confirm(`${nm(d.id)} uit het spel halen?`)) return;
    S.players = S.players.filter(p => p.id!==d.id);
    Object.keys(H.tokens).forEach(t => { if(H.tokens[t]===d.id) delete H.tokens[t]; });
    H.conns.delete(d.id); push();
  },
  start(){
    if(!isHost() || S.phase!=='lobby') return;
    if(anyLocked(S.mode) || (S.mode==='dow' && S.set.dow==='spicy' && dowxLocked())){ ui.prem = true; render(); return; }
    if(NEWG[S.mode] && S.players.filter(p => p.on).length < NEWG[S.mode].min){ toast(NEWG[S.mode].l + ' speel je met minimaal ' + NEWG[S.mode].min + ' spelers'); return; }
    if(S.mode==='hs' && S.set.hs==='bood' && S.players.filter(p => p.on).length < 4){ toast('De Boodschapper speel je met minimaal 4 spelers'); return; }
    if(S.mode==='kb' && S.players.filter(p => p.on).length < 2){ toast('Koningsbel speel je met minimaal 2 spelers'); return; }
    if(S.mode==='rt' && S.players.filter(p => p.on).length < 3){ toast('Riddertoernooi speel je met minimaal 3 spelers'); return; }
    if(S.mode==='snap'){ const n = S.players.filter(p => p.on).length; if(n<3){ toast('Imposteren speel je met minimaal 3 spelers'); return; } if(snapVar()==='beide' && n<4){ toast('Allebei speel je met minimaal 4 spelers'); return; } }
    if(S.mode==='boer' && S.players.filter(p => p.on).length < 4){ toast('Boer en Boerinnen speel je met minimaal 4 spelers'); return; }
    if(S.mode==='bord'){ const n = S.players.filter(p => p.on).length; if(n<2){ toast('Drinkopoly speel je met minimaal 2 spelers'); return; } if(n>6){ toast('Drinkopoly speel je met maximaal 6 spelers'); return; } }
    if(S.mode==='bus' && S.players.filter(p => p.on).length > BUS_MAX2){ toast('Bussen speel je met maximaal '+BUS_MAX2+' spelers'); return; }
    if(S.mode==='dow'){ const miss = S.players.filter(p => p.on && !p.g); if(miss.length){ toast(miss.map(p => p.name).join(', ')+' moet nog jongen of meisje kiezen'); return; } }
    // gratis spelen = 10 seconden reclame voor het potje (niet als je net na het vorige potje reclame zag). Met Premium of VIP niet
    if(!isPrem() && !ui.adSeen && Date.now() - (ui.adAt || 0) > 120000){ adShow(); return; }
    ui.adSeen = false; S.hp = isPrem();
    if(trialOk(S.mode)){ const k = S.mode; updateProfile(q => { q.trial = (q.trial || []).filter(x => x!==k).concat(k); }); S.trial = k; toast('Je proefpotje van ' + MODES[k].l + ': 1 keer gratis'); } else delete S.trial;
    wake(); hostStart();
  },
  gender(d){ if(d.v!=='boy' && d.v!=='girl') return; updateProfile(q => q.gender = d.v); me.gender = d.v; act({t:'gender', g:d.v}); },
  dowPick(d){ act({t:'answer', v:'pick', who:d.id}); },
  formGender(d){ ui.form = ui.form || {}; ui.form.gender = d.v; ui.err = ''; render(); },
  formAdult(){ ui.form = ui.form || {}; ui.form.adult = !ui.form.adult; ui.err = ''; render(); },
  formNews(){ ui.form = ui.form || {}; ui.form.news = !ui.form.news; render(); },
  agAdult(){ ui.ag = ui.ag || {}; ui.ag.adult = !ui.ag.adult; render(); },
  agNews(){ ui.ag = ui.ag || {}; ui.ag.news = !ui.ag.news; render(); },
  agOk(){ const g = ui.ag || {}; if(!g.adult) return; consentSet(!!g.news, true); ui.ag = null; render(); },
  agNo(){ ui.ag = null; toast('Slokske is alleen voor 18+'); A.logout(); },
  newsTog(){ consentSet(!PROF.news, false); toast(PROF.news ? 'Je krijgt nieuws en acties per mail' : 'Geen nieuws en acties meer per mail'); render(); },
  stopTime(){ if(!isHost() || S.phase!=='play') return;
    const r = S.r;
    if(r.type==='rad' && r.stage==='spin'){ r.stage = 'dare'; r.ts = Date.now(); r.dl = r.ts + 60000; push(); return; }
    if(NEWG[r.type] && NEWG[r.type].stop && NEWG[r.type].stop(r)) return;
    endRound();
  },
  next(){ if(!isHost()) return;
    if(S.phase==='sum'){ busAfterSum(); return; }
    if(S.phase!=='result') return;
    if(S.mode==='bus') busSum();
    else nextRound();
  },
  skipGives(){ if(isHost() && S.res){ S.res.gives.forEach(g => g.left = 0); push(); } },
  flip(){ if(isHost()) busFlip(); },
  bdzoom(){ ui.bdAll = !ui.bdAll; render(); },
  bdtab(d){ ui.bdTab = ui.bdTab===d.v ? null : d.v; render(); },
  bdcell(d){ ui.bdSel = d.v==='x' || ui.bdSel===+d.v ? null : +d.v; render(); },
  brNext(){ if(isHost() && S.r && S.r.type==='br' && S.r.st==='shown') brTurn(); },
  ubNext(){ if(isHost() && S.r && S.r.type==='ub' && S.r.st==='sunk') ubBoot(); },
  vkNext(){ if(isHost() && S.r && S.r.type==='vk' && S.r.st==='shown') vkTurn(); },
  sum(){ if(isHost() && S.mode==='bus' && S.phase!=='sum') busSum(); },
  stop(){ if(isHost() && confirm('Spel stoppen en naar de eindstand?')) goEnd(); },
  again(){
    if(!isHost()) return;
    S.phase = 'lobby'; S.n = 0; S.r = null; S.res = null; S.bus = null; S.cm = null; S.hist = []; resetCur();
    S.players.forEach(p => { p.drunk = 0; p.given = 0; }); lastDrunk = null;
    push();
  },
  close(){
    if(!isHost() || !confirm('Het spel voor iedereen afsluiten?')) return;
    S.phase = 'closed'; push();
    setTimeout(hostTeardown, 700);
  }
};

document.addEventListener('click', e => {
  if(e.target.classList && e.target.classList.contains('sheetbg')){ ui.menu = false; ui.prem = null; ui.join = false; ui.buy = null; render(); return; }
  const tb = e.target.closest('[data-tut]'); if(tb){ sfx('tap'); tutStep(+tb.dataset.tut); return; }
  const inMenu = !!e.target.closest('#menu');
  const el = e.target.closest('[data-a]');
  if(!el || el.disabled) return;
  const f = A[el.dataset.a];
  if(f){ const a = el.dataset.a; sfx(a==='menu' ? 'open' : (a==='set' || a==='drive' || a==='gender' || a==='formGender') ? 'toggle' : 'tap'); }
  if(inMenu && el.dataset.a!=='menuClose' && el.dataset.a!=='sound' && el.dataset.a!=='rules'){ ui.menu = false; render(); }
  if(f){ e.preventDefault(); f(el.dataset, el); }
  wake();
});
document.addEventListener('pointerdown', e => {
  ui.tapX = e.clientX; ui.tapY = e.clientY;
  const b = e.target.closest('button, .btn, [data-a]');
  if(b && !b.disabled && !b.closest('#menu .sheetbg') && !b.matches('[data-tap]')) fxPress(b, e.clientX, e.clientY);
  const el = e.target.closest('[data-tap]');
  if(el){ e.preventDefault(); A.tap(); }
});
document.addEventListener('input', e => {
  const id = e.target.id;
  if(e.target.dataset && e.target.dataset.keep) ui.val[e.target.dataset.keep] = e.target.value;
  if(id==='ckvoor' || id==='ckvan'){ const k = document.querySelector('#cadkaart [data-ck="' + id + '"]'); if(k) k.innerHTML = cadNaam(id, e.target.value); }
  if(ui.form && (id==='pname' || id==='ppass' || id==='lpass' || id==='lname' || id==='rpass')){ if(id==='pname' || id==='lname') ui.form.name = e.target.value; else ui.form.pass = e.target.value; }
  if(ui.form && id==='pmail') ui.form.email = e.target.value;
  if(ui.form && id==='fwho') ui.form.who = e.target.value;
  if(ui.form && id==='rpass2') ui.form.pass2 = e.target.value;
  if(e.target.id==='code'){
    const v = e.target.value.toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);
    if(v!==e.target.value) e.target.value = v;
    ui.joinCode = v;
  }
});
document.addEventListener('keydown', e => {
  if(e.key==='Escape' && ui.menu){ ui.menu = false; render(); return; }
  if(e.key!=='Enter') return;
  const id = e.target.id;
  if(e.target.dataset && e.target.dataset.enter && A[e.target.dataset.enter]){ e.preventDefault(); A[e.target.dataset.enter]({in:id}, e.target); return; }
  if(id==='code'){ e.preventDefault(); A.join(); }
  else if(id==='lpass'){ e.preventDefault(); A.doLogin(); }
  else if(id==='ppass'){ e.preventDefault(); A.doCreate(); }
  else if(id==='lname' || id==='pname' || id==='pmail' || id==='rpass'){ e.preventDefault(); const nx = $({lname:'#lpass', pname:'#pmail', pmail:'#ppass', rpass:'#rpass2'}[id]); if(nx) nx.focus(); }
  else if(id==='fwho'){ e.preventDefault(); A.sendForgot(); }
  else if(id==='rpass2'){ e.preventDefault(); A.doReset(); }
});
document.addEventListener('change', async e => {
  const t = e.target.dataset && e.target.dataset.file; if(!t || !e.target.files || !e.target.files[0]) return;
  try{
    const img = await fileToAvatar(e.target.files[0]);
    if(t==='new'){ ui.form = ui.form || {}; ui.form.avatar = img; }
    else if(t==='me'){ updateProfile(p => p.avatar = img); toast('Foto bijgewerkt'); }
    ui.err = ''; render();
  }catch(err){ ui.err = 'Die foto kon niet gelezen worden.'; render(); }
});

