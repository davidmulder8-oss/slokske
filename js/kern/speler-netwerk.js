'use strict';
/* ================= Speler: netwerk ================= */
const C = { peer:null, conn:null, chan:null, cid:rid(6), lastMsg:0, lastPing:0, lastRe:0, welcomed:false, wasIn:false, retryT:null, joinT:null, zoek:0 };

function clientJoin(code){
  role = 'player'; S = null; myId = null; ui.code = code; C.welcomed = false; netOk = false; lastDrunk = null;
  store.set('last', {role:'player', code, at:Date.now(), pid:PROF && PROF.id});
  clientNet(); render();
}
// Eigenaar veranderd terwijl je al in een potje zit: meteen doorgeven, zonder opnieuw te joinen
function ownSync(){
  try{
    if(role==='host' && S && myId){ const p = P(myId); S.hp = isPrem(); if(p){ if(isOwn()) p.own = 1; else delete p.own; push(); } }
    else if(role==='player' && S) csend(joinMsg());
  }catch(e){}
  render();
}
function joinMsg(){ return {t:'join', name:me.name, g:me.gender || '', drive:me.drive, av:me.avatar || '', vip:isVip(), own:isOwn(), pr:isPrem() ? 1 : 0, rk:mijnRang(), pu:pushAanStaat() ? 1 : 0}; }
// de host kan even weg zijn, bijvoorbeeld om de code te appen: blijf elke 3 seconden aankloppen, tot ongeveer 90 seconden.
// Tellen in pogingen en niet in kloktijd, zodat een telefoon die even in slaap was niet meteen opgeeft
const JOIN_KEER = 26;
function joinZoek(ms){
  if(C.welcomed || C.wasIn || C.joinT) return;
  C.joinT = setTimeout(() => {
    C.joinT = null;
    if(role!=='player' || C.welcomed || C.wasIn) return;
    if(++C.zoek > JOIN_KEER){ fail('Geen spel gevonden met code '+ui.code+'.'); return; }
    if(C.zoek===1) render();
    csend(joinMsg()); joinZoek(3000);
  }, ms);
}
function clientNet(){
  if(role!=='player') return;
  if(LOCAL){
    if(!C.chan){
      C.chan = new BroadcastChannel('slokkie-local-'+ui.code);
      C.chan.onmessage = e => { const d = e.data; if(d && (d.to===C.cid || d.to==='*')) clientMsg(d.m); };
    }
    csend(joinMsg());
    joinZoek(3500);
    return;
  }
  clientRelay();
  joinZoek(12000);
  if(typeof Peer !== 'function'){ retry(); return; }
  if(!C.peer || C.peer.destroyed){ makePeer(); return; }
  if(C.peer.disconnected){ try{ C.peer.reconnect(); }catch(e){ try{ C.peer.destroy(); }catch(_){} makePeer(); } return; }
  if(C.peer.open) cconnect();
}
function makePeer(){
  const peer = C.peer = new Peer({debug:1});
  peer.on('open', () => { if(C.peer===peer) cconnect(); });
  peer.on('disconnected', () => { if(C.peer===peer && !peer.destroyed) setTimeout(() => { try{ if(peer.disconnected && !peer.destroyed) peer.reconnect(); }catch(e){} }, 1500); });
  peer.on('error', err => {
    if(C.peer!==peer) return;
    // de relay kan nog werken, dus hier niet opgeven; de join-timer beslist of het spel bestaat
    if(err.type==='peer-unavailable'){ retry(5000); return; }
    if(['network','server-error','socket-error','socket-closed','browser-incompatible'].includes(err.type)){ try{ peer.destroy(); }catch(e){} retry(); }
  });
}
function cconnect(){
  if(role!=='player' || !C.peer) return;
  if(C.conn){ const old = C.conn; C.conn = null; try{ old.close(); }catch(e){} }
  const conn = C.conn = C.peer.connect(PREFIX+ui.code, {serialization:'json', reliable:true});
  if(!conn){ retry(); return; }
  conn.on('open', () => { if(C.conn===conn) csend(joinMsg()); });
  conn.on('data', d => { if(C.conn===conn) clientMsg(d); });
  conn.on('close', () => { if(C.conn===conn){ C.conn = null; csend({t:'ping'}); retry(4000); } });
  conn.on('error', () => {});
  // WebRTC over verschillende netwerken kan traag zijn; de relay houdt het spel intussen gaande
  setTimeout(() => { if(C.conn===conn && !conn.open) retry(); }, 25000);
}
function retry(ms){ clearTimeout(C.retryT); C.retryT = setTimeout(clientNet, ms||2500); }
function clientRelay(){
  if(LOCAL || C.mq || false) return;
  const code = ui.code, cid = C.cid;
  C.mq = BROKERS.map(url => {
    const c = mqConnect(relayFor(url, code), MQOPT());
    c.on('connect', () => {
      c.subscribe(TOP(code)+'/c/'+cid, () => {
        if(!(C.conn && C.conn.open)) c.publish(TOP(code)+'/h', JSON.stringify({from:cid, m:Object.assign(joinMsg(), {token:TOKEN})}));
      });
    });
    c.on('message', (t, buf) => { let m; try{ m = JSON.parse(buf.toString()); }catch(e){ return; } C.via = c; clientMsg(m); });
    c.on('error', () => {});
    return c;
  });
}
function csend(m){
  m.token = TOKEN;
  if(LOCAL){ if(C.chan) C.chan.postMessage({to:'host', from:C.cid, m}); return; }
  try{
    if(C.conn && C.conn.open){ C.conn.send(m); return; }
    const c = (C.via && C.via.connected) ? C.via : (C.mq || []).find(x => x.connected);
    if(c) c.publish(TOP(ui.code)+'/h', JSON.stringify({from:C.cid, m}));
  }catch(e){}
}
function clientMsg(m){
  if(!m || role!=='player') return;
  C.lastMsg = Date.now();
  if(m.t==='you'){ myId = m.id; C.welcomed = true; C.wasIn = true; clearTimeout(C.joinT); C.joinT = null; C.zoek = 0; if(GAD.ok && !isPrem() && Date.now() - (ui.adAt || 0) > 600000) setTimeout(() => { if(role==='player' && S && S.phase==='lobby' && !ui.ad) gadBreak('meedoen', v => { if(v) ui.adAt = Date.now(); }); }, 1500); return; }
  if(m.t==='who'){ csend(joinMsg()); return; }
  if(m.t==='avs'){ if(m.a && typeof m.a==='object'){ if(!m.more) AVS = {}; Object.keys(m.a).forEach(k => { if(okAvatar(m.a[k])) AVS[k] = m.a[k]; }); last.app = null; render(); } return; }
  if(m.t==='state'){
    if(!myId || !m.s) return; // eerst welkom afwachten
    if(S && m.s.code===S.code && (m.s.seq||0) < (S.seq||0)) return; // oud bericht via de andere route
    offset = m.now - Date.now(); S = m.s; netOk = true;
    if(S.phase==='closed'){ leave(); toast('De host heeft het spel afgesloten.'); return; }
    if(S.code!==ui.code) ui.code = S.code;
    store.set('last', {role:'player', code:ui.code, at:Date.now(), pid:PROF && PROF.id});
    onState(); render();
  }
}
function clientTeardown(){
  clearTimeout(C.retryT); clearTimeout(C.joinT);
  try{ if(C.conn) C.conn.close(); }catch(e){}
  try{ if(C.peer) C.peer.destroy(); }catch(e){}
  try{ if(C.chan) C.chan.close(); }catch(e){}
  (C.mq || []).forEach(c => { try{ c.end(true); }catch(e){} });
  C.conn = null; C.peer = null; C.chan = null; C.mq = null; C.via = null; C.joinT = null; C.zoek = 0; C.welcomed = false; C.wasIn = false;
}
function leave(){
  clientTeardown(); store.del('last');
  role = null; S = null; myId = null; netOk = false; lastDrunk = null; AVS = {};
  render();
}
function fail(msg){ leave(); ui.err = msg; render(); }

setInterval(() => {
  if(role!=='player') return;
  const now = Date.now();
  if(C.welcomed && now - C.lastPing > 4000){ C.lastPing = now; csend({t:'ping'}); }
  if((C.welcomed || C.wasIn) && now - C.lastMsg > 12000 && now - C.lastRe > 6000){
    C.lastRe = now; netOk = false; render();
    if(LOCAL) csend(joinMsg());
    else if(C.peer && !C.peer.destroyed && C.peer.open) cconnect();
    else clientNet();
  }
}, 1000);

/* acties: host verwerkt ze zelf, spelers sturen ze op */
function act(m){
  if(role==='host') hostMsg(null, Object.assign({}, m, {token:TOKEN}));
  else if(role==='player') csend(m);
}

