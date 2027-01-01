'use strict';
/* ---------- Koninklijk Bevel ----------
   Op een willekeurig moment roept het Hof iemand. Op alle telefoons wordt het scherm zwart en rolt een perkamentrol uit.
   Wie Slokske dicht heeft, krijgt een pushmelding (sw.js, server /push-sub en /push-bevel).
   Een bevel met vid speelt dat filmpje af: de naam verschijnt op txt seconden, de knop op knop seconden. */
const VAPID_PUB = 'BDn7OQcw_p2h94MCG2rBWBtrKm-7qIWS3jKxPO7QWjga8OB0-K6F5fW9dlT4kVUNEeHssDz1XyO8zKNDesdCibU';                 // wordt ingevuld door tools/push-sleutels.mjs
const BEVEL_FREQ = {uit:null, soms:[9, 16], vaak:[4, 8]};   // minuten tussen twee bevelen
// alleen de Koning geeft bevelen, altijd met zijn filmpje. Meestal een atje, soms slokken op zijn gezondheid (bij Rustig iets vaker)
const BEVELEN = [
  {k:'atje', van:'de Koning', s:5, d:'wie', vid:'img/bevel-atje.mp4?v=1', poster:'img/bevel-atje.jpg?v=1', txt:2.6, knop:8, t:() => `doet een atje tot eer van de Koning`},
  {k:'koning', van:'de Koning', s:3, d:'wie', rustig:1, vid:'img/bevel-atje.mp4?v=1', poster:'img/bevel-atje.jpg?v=1', txt:2.6, knop:8, t:(n, x) => `drinkt ${x} ${sl(x)} op de gezondheid van de Koning`}
];
const bevelSet = () => xqGeen() ? 'uit' : (S && S.set && S.set.bevel) || 'soms';
const rndMin = ([a, b]) => (a + Math.random() * (b - a)) * 60000;
function bevelTick(now){
  const f = BEVEL_FREQ[bevelSet()];
  if(!f || !['play', 'result', 'sum'].includes(S.phase) || S.players.length < 2){ if(S.phase==='lobby') H.bevelAt = 0; return false; }
  if(!H.bevelAt){ H.bevelAt = now + rndMin(f) * .6; return false; }
  if(now < H.bevelAt) return false;
  H.bevelAt = now + rndMin(f);
  // wie nog moet rijden, wordt nooit geroepen
  // eerlijk: willekeurig uit wie het minst vaak geroepen is, en nooit twee keer achter elkaar dezelfde
  let kand = S.players.filter(q => !q.drive); if(!kand.length) return false;
  const bn = S.bevN = S.bevN || {}, vorige = S.bevel && S.bevel.to;
  if(kand.length > 1) kand = kand.filter(q => q.id !== vorige);
  const min = Math.min(...kand.map(q => bn[q.id] || 0)); kand = kand.filter(q => (bn[q.id] || 0) === min);
  const p = kand[Math.floor(Math.random() * kand.length)]; bn[p.id] = (bn[p.id] || 0) + 1;
  // eerst één keer loten, dan zoeken (lootte eerst per bevel opnieuw, zodat soms geen enkel bevel paste)
  const rus = S.set.intensity==='rustig' && !intLocked('rustig'), soort = Math.random() < (rus ? .4 : .15) ? 'koning' : 'atje', b = BEVELEN.find(o => o.k===soort) || BEVELEN[0], x = sip(b.s), m = null;
  addSips(p.id, x);
  S.bevel = {at:now, to:p.id, k:b.k, x, m:m ? m.id : null};
  push();
  if(p.id!==myId && !p.on) bevelPush(p.id);
  return true;
}
function bevelPush(id){
  const tk = Object.keys(H.tokens).find(t => H.tokens[t]===id); if(!tk) return;
  fetch(ACC_API + '/push-bevel', {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({tk})}).catch(() => {});
}
const BV = {seen:0, t:null};
function bevelCheck(){
  const b = S && S.bevel; if(!b || b.at===BV.seen) return;
  const age = hnow() - b.at, mij = b.to===myId;
  // wie via de melding binnenkomt, ziet het eigen bevel nog tot 10 minuten later. De rest alleen als het net gebeurt
  if(age > (mij ? 600000 : 30000) || (mij && store.get('bvSeen')===b.at)){ BV.seen = b.at; return; }
  BV.seen = b.at; bevelShow(b);
}
function bevelShow(b){
  const B = BEVELEN.find(x => x.k===b.k); if(!B) return;
  const mij = b.mij!=null ? b.mij : b.to===myId, n = b.nm || nm(b.to);
  BV.cur = Object.assign({}, b, {mij});
  let el = document.getElementById('bevel');
  if(!el){ el = document.createElement('div'); el.id = 'bevel'; document.body.appendChild(el);
    el.addEventListener('click', e => { if(e.target.closest('[data-bv]')){ if(BV.cur && BV.cur.kb && BV.cur.mij) kbOk(); bevelClose(); } }); }
  const vid = B.vid ? `<video class="bvvid" src="${B.vid}" poster="${B.poster || ''}" playsinline preload="auto"></video>` : '';
  el.className = (B.vid ? 'vid ' : '') + (mij ? 'mij' : '');
  el.innerHTML = `${vid}<div class="bvrol" role="dialog" aria-label="Koninklijk Bevel"><div class="bvstok"></div><div class="bvperk"><div class="bvin">
      <small>Bij bevel van ${esc(B.van)}</small><h2>${esc(n)}</h2><p>${esc(B.t(n, b.x, b.m ? nm(b.m) : ''))}</p>
      <div class="bvzegel">${ic('crown')}</div></div></div><div class="bvstok"></div></div>
    <button class="btn cream bvok" data-bv="ok">${mij ? 'Bevel uitgevoerd' : 'Proost'}</button>`;
  requestAnimationFrame(() => el.classList.add('on'));
  if(!B.vid) sfx('fanfare');
  if(mij && navigator.vibrate) try{ navigator.vibrate([300, 120, 300, 120, 700]); }catch(e){}
  const toon = () => el.classList.add('tekst'), knop = () => el.classList.add('knop');
  clearTimeout(BV.t);
  if(B.vid){ const v = el.querySelector('video'), los = () => { el.classList.remove('vid'); toon(); knop(); };
    v.addEventListener('timeupdate', () => { if(v.currentTime >= B.txt) toon(); if(v.currentTime >= B.knop) knop(); });
    v.addEventListener('ended', () => { toon(); knop(); if(!mij) BV.t = setTimeout(bevelClose, 2500); });
    v.addEventListener('error', los); v.play().catch(() => { v.muted = true; v.play().catch(los); }); }
  else { setTimeout(toon, 1500); setTimeout(knop, 1500); if(!mij) BV.t = setTimeout(bevelClose, 11000); }
  if(mij) store.set('bvSeen', b.at);
}
function bevelClose(){ clearTimeout(BV.t); const el = document.getElementById('bevel'); if(!el) return; el.classList.remove('on'); const v = el.querySelector('video'); if(v) v.pause(); setTimeout(() => { if(!el.classList.contains('on')) el.innerHTML = ''; }, 500); }
// meldingen
const pushKan = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints > 1);
// NATIVE: Slokske draait in de echte app uit de App Store of Google Play (Capacitor). Dan geen eigen betaalmanier en reclame via AdMob
const NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const NPLUG = n => NATIVE && window.Capacitor.Plugins ? window.Capacitor.Plugins[n] : null;
const isApp = () => NATIVE || matchMedia('(display-mode: standalone)').matches || navigator.standalone===true;
const pushAanStaat = () => pushKan() && Notification.permission==='granted' && !!store.get('push');
const urlKey = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
async function pushAbo(){
  const reg = await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if(!sub) sub = await reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:urlKey(VAPID_PUB)});
  const r = await fetch(ACC_API + '/push-sub', {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({tk:TOKEN, sub:sub.toJSON()})});
  if(!r.ok) throw new Error('server');
}
async function pushAan(){
  if(!VAPID_PUB || !TOKEN){ toast('Meldingen zijn er bijna. Probeer het later nog eens'); return; }
  let perm = 'default'; try{ perm = await Notification.requestPermission(); }catch(e){}
  if(perm!=='granted'){ toast('Meldingen staan uit in je instellingen'); return; }
  try{ await pushAbo(); store.set('push', 1); ui.bvUitleg = 0; toast('Meldingen staan aan'); if(role==='player') csend(joinMsg()); render(); }
  catch(e){ toast('Aanzetten lukte niet. Probeer het zo nog eens'); }
}
// bij het openen van de app het abonnement opnieuw doorgeven, voor het geval het token of het abonnement is veranderd
function pushSync(){ if(VAPID_PUB && TOKEN && pushAanStaat()) pushAbo().catch(() => {}); }
function bevelMeld(){
  if(!S || bevelSet()==='uit') return '';
  if(pushAanStaat()) return `<div class="bvmeld aan">${ic('check')}<span><b>Meldingen staan aan</b><small>Het Hof kan je bereiken, ook als Slokske dicht is</small></span></div>`;
  return `<button class="bvmeld" data-a="bevelMeld">${ic('crown')}<span><b>Zet meldingen aan</b><small>Dan krijg je het Koninklijk Bevel ook als Slokske dicht is</small></span></button>`;
}
function viewBevelUitleg(){
  const stap = (n, t, s) => `<li><i>${n}</i><span><b>${t}</b><small>${s}</small></span></li>`;
  const ios = isIOS() && !isApp();
  return `<div class="sheetbg"><div class="sheet prem bvsheet" role="dialog" aria-label="Meldingen aanzetten"><button class="sheetx" data-a="bevelUitlegClose" aria-label="Sluiten"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    <small class="premk">Koninklijk Bevel</small><h2>Het Hof roept je</h2>
    <p class="sub">Op een willekeurig moment krijgt iemand een bevel van de Koning. Zet meldingen aan, dan hoor je het ook als Slokske dicht is.</p>
    ${ios ? `<ol class="bvstap">${stap(1, 'Tik op Delen', 'Het vierkantje met het pijltje onderaan in Safari')}${stap(2, 'Kies Zet op beginscherm', 'Slokske staat dan als app op je telefoon')}${stap(3, 'Open Slokske vanaf je beginscherm', 'Log in, speel mee en tik daar op Zet meldingen aan')}</ol>
      <p class="hint">Op een iPhone kunnen alleen apps op het beginscherm meldingen krijgen. Zo werkt Apple.</p><button class="btn cream" data-a="bevelUitlegClose">Begrepen</button>`
    : pushKan() ? `<button class="btn cream" data-a="bevelAan">Meldingen aanzetten</button><button class="btn ghost" data-a="bevelUitlegClose">Niet nu</button>`
    : `<p class="hint">Deze browser kan geen meldingen ontvangen. Speel je mee in Chrome of Safari, dan kan het wel.</p><button class="btn cream" data-a="bevelUitlegClose">Sluiten</button>`}
  </div></div>`;
}

