'use strict';
/* ================= Host: netwerk ================= */
const H = { tokens:{}, decks:{}, conns:new Map(), lconns:{}, mconns:{}, mq:[], seen:{}, peer:null, chan:null, loop:null, fresh:false, lastPush:0, restartT:null };

/* Relay via MQTT over WebSocket: werkt ook als WebRTC niet door de NAT komt (4G vs wifi).
   Spelers verbinden via PeerJS én de relay; wat het eerst werkt, wordt gebruikt. */
// eerst onze eigen relay op Cloudflare, een openbare server als reserve
const RELAY = params.get('relay') || 'wss://slokkie-acc.slokkie.workers.dev/mq';
const BROKERS = [RELAY, 'wss://broker.emqx.io:8084/mqtt'];
// eigen relay met dezelfde aanroepen als mqtt.js: on, subscribe, unsubscribe, publish, end, connected
function relayConnect(url, opt = {}){
  const ev = {}, subs = new Set(), cbs = {}; let ws = null, n = 0, dicht = false, pingT = 0;
  const emit = (e, ...a) => (ev[e] || []).forEach(f => { try{ f(...a); }catch(x){} });
  const reg = cb => { if(typeof cb !== 'function') return 0; const id = ++n; cbs[id] = cb; return id; };
  const send = o => { if(ws && ws.readyState === 1){ try{ ws.send(JSON.stringify(o)); return; }catch(e){} } if(o.id && cbs[o.id]){ const f = cbs[o.id]; delete cbs[o.id]; try{ f(new Error('offline')); }catch(e){} } };
  const c = {
    connected:false,
    on(e, f){ (ev[e] = ev[e] || []).push(f); return c; },
    subscribe(t, o, cb){ if(typeof o === 'function') cb = o; const ts = [].concat(t); ts.forEach(x => subs.add(x)); send({t:'s', id:reg(cb), topics:ts}); return c; },
    unsubscribe(t){ const ts = [].concat(t); ts.forEach(x => subs.delete(x)); send({t:'u', topics:ts}); return c; },
    publish(topic, m, o, cb){ if(typeof o === 'function'){ cb = o; o = {}; } o = o || {}; send({t:'p', id:reg(cb), topic, m:String(m), r:o.retain ? 1 : 0}); return c; },
    end(){ dicht = true; clearInterval(pingT); const was = c.connected; c.connected = false; try{ if(ws) ws.close(); }catch(e){} if(was) emit('close'); return c; }
  };
  function open(){
    if(dicht) return;
    let s; try{ s = new WebSocket(url); }catch(e){ emit('error', e); return later(); }
    ws = s; const to = setTimeout(() => { try{ s.close(); }catch(e){} }, opt.connectTimeout || 8000);
    s.onopen = () => { clearTimeout(to); if(dicht){ try{ s.close(); }catch(e){} return; } c.connected = true; if(subs.size) s.send(JSON.stringify({t:'s', id:0, topics:[...subs]})); emit('connect');
      clearInterval(pingT); pingT = setInterval(() => { try{ s.send('ping'); }catch(e){} }, (opt.keepalive || 30) * 1000); };
    s.onmessage = e => { if(e.data === 'pong') return; let d; try{ d = JSON.parse(e.data); }catch(x){ return; }
      if(d.t === 'a'){ const f = cbs[d.id]; delete cbs[d.id]; if(f) try{ f(null); }catch(x){} }
      else if(d.t === 'm') emit('message', d.topic, {toString:() => d.m}, {retain:!!d.r}); };
    s.onerror = () => {};
    s.onclose = () => { clearTimeout(to); clearInterval(pingT); if(ws !== s) return; const was = c.connected; c.connected = false; if(was) emit('close'); else emit('error', new Error('relay')); later(); };
  }
  function later(){ if(!dicht && opt.reconnectPeriod) setTimeout(open, opt.reconnectPeriod); }
  open(); return c;
}
// een potje krijgt zijn eigen relay (k = spelcode), zodat grote drukte bij andere groepen het spel niet ophoudt
const relayFor = (url, code) => url === RELAY ? RELAY + (RELAY.includes('?') ? '&' : '?') + 'k=' + code : url;
const mqConnect = (url, opt) => url.split('?')[0] === RELAY.split('?')[0] ? relayConnect(url, opt) : (typeof mqtt === 'undefined' ? relayConnect('wss://0.invalid', {}) : mqtt.connect(url, opt));
const TOP = code => 'slokkie/v1/' + code;
const MQOPT = () => ({clientId:'slk-'+rid(6), reconnectPeriod:2500, connectTimeout:8000, keepalive:30, clean:true});
function hostNetState(){
  netOk = LOCAL || !!(H.peer && H.peer.open) || H.mq.some(c => c.connected);
  render();
}
function hostRelay(){
  hostRelayStop();
  if(LOCAL || false || !S) return;
  const code = S.code;
  H.mq = BROKERS.map((url, bi) => {
    const c = mqConnect(relayFor(url, code), MQOPT());
    c.on('connect', () => { c.subscribe(TOP(code)+'/h'); hostNetState(); });
    c.on('close', hostNetState);
    c.on('error', () => {});
    c.on('message', (t, buf) => {
      let d; try{ d = JSON.parse(buf.toString()); }catch(e){ return; }
      if(!d || !d.from || !d.m) return;
      const key = bi+':'+d.from;
      const conn = H.mconns[key] || (H.mconns[key] = { open:true, send: m => { try{ if(c.connected) c.publish(TOP(code)+'/c/'+d.from, JSON.stringify(m)); }catch(e){} } });
      hostMsg(conn, d.m);
    });
    return c;
  });
}
function hostRelayStop(){
  H.mq.forEach(c => { try{ c.end(true); }catch(e){} });
  H.mq = []; H.mconns = {};
}

function hostNet(){
  if(LOCAL){
    if(H.chan) H.chan.close();
    H.chan = new BroadcastChannel('slokkie-local-'+S.code);
    H.chan.onmessage = e => {
      const d = e.data; if(!d || d.to!=='host') return;
      const conn = H.lconns[d.from] || (H.lconns[d.from] = { open:true, send: m => H.chan && H.chan.postMessage({to:d.from, m}) });
      hostMsg(conn, d.m);
    };
    netOk = true; render(); return;
  }
  if(typeof Peer !== 'function'){ hostNetState(); hostRestart(3000); return; }
  const peer = H.peer = new Peer(PREFIX+S.code, {debug:1});
  peer.on('open', () => { if(H.peer!==peer) return; H.fresh = false; hostNetState(); });
  peer.on('connection', conn => {
    conn.on('data', d => hostMsg(conn, d));
    conn.on('close', () => { if(conn._pid && H.conns.get(conn._pid)===conn) H.conns.delete(conn._pid); });
    conn.on('error', () => {});
  });
  peer.on('disconnected', () => {
    if(H.peer!==peer || peer.destroyed) return;
    hostNetState();
    setTimeout(() => { try{ if(H.peer===peer && !peer.destroyed && peer.disconnected) peer.reconnect(); }catch(e){ hostRestart(2000); } }, 1500);
  });
  peer.on('error', err => {
    if(H.peer!==peer) return;
    if(err.type==='peer-unavailable') return;
    hostNetState();
    if(err.type==='unavailable-id'){
      // code bezet: bij een gloednieuw spel een nieuwe code kiezen, anders (herladen) blijven proberen
      if(H.fresh && S.phase==='lobby' && S.players.length<=1){ S.code = genCode(); push(); hostRelay(); hostRestart(100); }
      else hostRestart(3000);
      return;
    }
    if(['network','server-error','socket-error','socket-closed','browser-incompatible'].includes(err.type)) hostRestart(3000);
  });
}
function hostRestart(ms){
  clearTimeout(H.restartT);
  H.restartT = setTimeout(() => {
    if(role!=='host' || !S) return;
    try{ if(H.peer) H.peer.destroy(); }catch(e){}
    H.peer = null; hostNet();
  }, ms);
}
function bcast(m){
  if(LOCAL){ if(H.chan) H.chan.postMessage({to:'*', m}); return; }
  H.conns.forEach(c => { try{ if(c.open) c.send(m); }catch(e){} });
}
function sendTo(conn, m){ try{ if(conn && conn.open) conn.send(m); }catch(e){} }

function push(){
  if(role!=='host' || !S) return;
  S.seq = (S.seq||0) + 1; H.lastPush = Date.now();
  try{ store.set('host', {S, tokens:H.tokens, decks:H.decks, avs:AVS}); }catch(e){}
  store.set('last', {role:'host', code:S.code, at:Date.now(), pid:PROF && PROF.id});
  bcast({t:'state', s:S, now:Date.now()});
  onState(); render();
}
const okAvatar = s => typeof s==='string' && s.length < 60000 && /^data:image\/(jpeg|png|webp);base64,/.test(s);
// profielfoto's in delen van hooguit 36.000 tekens: de relay gooit berichten boven 48.000 tekens stil weg.
// deel 2 en verder krijgt more:1, zodat de speler de eerdere delen niet weggooit. Ook een lege AVS gaat mee
const AVS_DEEL = 36000;
function avsMsgs(){
  const out = []; let a = {}, n = 0;
  Object.keys(AVS).forEach(k => {
    const len = JSON.stringify(AVS[k]).length + k.length + 4;
    if(n && n + len > AVS_DEEL){ out.push(a); a = {}; n = 0; }
    a[k] = AVS[k]; n += len;
  });
  if(n || !out.length) out.push(a);
  return out.map((x, i) => i ? {t:'avs', a:x, more:1} : {t:'avs', a:x});
}
const bcastAvs = () => avsMsgs().forEach(bcast);
const sendAvs = conn => avsMsgs().forEach(m => sendTo(conn, m));

function hostMsg(conn, m){
  if(!m || !m.t || !S) return;
  if(m.t==='join'){
    if(S.phase==='closed') return;
    const pid = addPlayer(m.token, m.name, m.drive, m.g, m.vip, m.own, m.pr, m.rk);
    P(pid).pu = m.pu ? 1 : 0;
    const newAv = okAvatar(m.av) ? m.av : null;
    const avChanged = (AVS[pid]||null) !== newAv;
    if(newAv) AVS[pid] = newAv; else delete AVS[pid];
    if(conn){ H.conns.set(pid, conn); conn._pid = pid; }
    H.seen[pid] = Date.now();
    sendTo(conn, {t:'you', id:pid});
    if(avChanged) bcastAvs(); else sendAvs(conn);
    push(); return;
  }
  const id = H.tokens[m.token];
  if(!id || !P(id)){ sendTo(conn, {t:'who'}); return; }
  if(conn && id!==myId && H.conns.get(id)!==conn){
    // speler wisselt van verbindingsroute: meteen de stand via de nieuwe route sturen
    H.conns.set(id, conn); conn._pid = id;
    sendAvs(conn);
    sendTo(conn, {t:'state', s:S, now:Date.now()});
  }
  H.seen[id] = Date.now();
  const p = P(id);
  let changed = false;
  if(!p.on){ p.on = true; changed = true; }
  if(m.t==='ping'){ if(changed) push(); return; }
  if(m.t==='drive'){ p.drive = !!m.on; push(); return; }
  if(m.t==='gender'){ if(m.g==='boy' || m.g==='girl'){ p.g = m.g; push(); } return; }
  if(m.t==='answer'){ onAnswer(id, m); if(changed && S.phase!=='result') push(); return; }
  if(m.t==='give'){ onGive(id, m.to); return; }
  if(m.t==='gift'){
    if(xqGeen()) return;
    const n = Math.min(GIFT_MAX, Math.max(1, Math.round(+m.n) || 1));
    if(!p.vip || !P(m.to) || m.to===id) return;
    const k = addSips(m.to, n); if(!k) return;
    S.giftFx = {from:id, to:m.to, n:k, at:Date.now()};
    push(); return;
  }
  if(m.t==='weiger'){
    const L = (S.lastS||{})[id]; S.refused = S.refused || {};
    if(!p.vip || !L || L.done || L.k!==wkey() || S.refused[id]===wkey()) return;
    L.done = true; S.refused[id] = wkey();
    p.drunk = Math.max(0, p.drunk - L.n);
    if(S.cur && S.cur[id]) S.cur[id] = Math.max(0, S.cur[id] - L.n);
    if(S.bus && S.bus.pyrDrunk && S.bus.pyrDrunk[id]) S.bus.pyrDrunk[id] = Math.max(0, S.bus.pyrDrunk[id] - L.n);
    S.weigerFx = {id, n:L.n, at:Date.now()};
    push(); return;
  }
  if(changed) push();
}

function uniqName(n, id){ const base=n; let k=2; while(S.players.some(p => p.id!==id && p.name.toLowerCase()===n.toLowerCase())) n = base+' '+(k++); return n; }
function addPlayer(token, name, drive, g, vip, own, pr, rk){
  g = g==='boy' || g==='girl' ? g : '';
  const tl = q => { if(pr && !vip) q.pr = 1; else delete q.pr; if((pr || vip || own) && okRang(rk)) q.rk = rk; else delete q.rk; return q; };
  name = String(name||'').trim().slice(0,16) || 'Speler';
  let id = H.tokens[token]; const p = id && P(id);
  if(p){ p.name = uniqName(name, id); p.drive = !!drive; if(g) p.g = g; p.vip = !!vip; if(own) p.own = 1; else delete p.own; tl(p); p.on = true; return id; }
  id = 'p'+rid(3);
  H.tokens[token] = id;
  const color = COLORS.find(c => !S.players.some(q => q.color===c)) || COLORS[S.players.length % COLORS.length];
  S.players.push(tl({id, name:uniqName(name,id), color, drive:!!drive, g, drunk:0, given:0, on:true, vip:!!vip, own:own ? 1 : 0}));
  return id;
}

function hostLoopStart(){
  clearInterval(H.loop);
  H.loop = setInterval(() => {
    if(role!=='host' || !S) return;
    const now = Date.now(); let ch = false;
    S.players.forEach(p => {
      if(p.id===myId){ if(!p.on){ p.on=true; ch=true; } return; }
      const on = now - (H.seen[p.id]||0) < 15000;
      if(p.on!==on){ p.on = on; ch = true; }
    });
    if(bevelTick(now)) return;
    if(S.phase==='play' && S.r){
      const r = S.r;
      if(r.type==='rad' && r.stage==='spin' && now>=r.dl){ r.stage='dare'; r.ts=now; r.dl=now+60000; push(); return; }
      if(r.type==='bd' && bdTick(r, now)) return;
      if(r.type==='vk' && r.st==='shown' && r.autoAt && now>=r.autoAt){ vkTurn(); return; }
      const mt = MINI[r.type] ? miniTick(r, now) : r.type==='dow' ? dowTick(r, now) : r.type==='boer' ? boerTick(r, now) : r.type==='snap' ? snapTick(r, now) : r.type==='rt' ? rtTick(r, now) : NEWG[r.type] ? NEWG[r.type].tick(r, now) : 0;
      if(mt===1) return;
      if(mt===2){ if(ch || now - H.lastPush > 4000) push(); return; }
      if(r.dl && now>=r.dl && !['pyr','ride'].includes(r.type)){ endRound(); return; }
      if(ch && allIn(r)){ endRound(); return; }
    }
    if(ch || now - H.lastPush > 4000) push();
  }, 250);
}

