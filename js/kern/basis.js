'use strict';

/* ================= Basis ================= */
const MV = window.SLOKKIE_MINI || {categorie:[],verboden:[],wieBenIk:[],geheugen:[],emoji:[],waarNiet:[],welOfNiet:[]};
const V = window.SLOKKIE_VRAGEN || {quiz:[],likely:[],never:[],thisorthat:[],rad:{flirt:[],drama:[]}};
const params = new URLSearchParams(location.search);
const LOCAL = params.get('net') === 'local';
const PREFIX = 'slokkie-v1-';
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ'; // zonder I, L en O
const COLORS = ['#ff5d73','#4cc9f0','#ffd23f','#7bd389','#c77dff','#ff9f1c','#f78fd0','#64dfdf','#b5e48c','#ff8c69','#a0c4ff','#e9c46a','#d0a8ff','#90e0ef'];
const SS = (()=>{ try{ return LOCAL ? window.sessionStorage : window.localStorage; }catch(e){ return null; } })();
const store = {
  get(k,d){ try{ const v = SS.getItem('slokkie-'+k); return v==null ? d : JSON.parse(v); }catch(e){ return d; } },
  set(k,v){ try{ SS.setItem('slokkie-'+k, JSON.stringify(v)); }catch(e){} },
  del(k){ try{ SS.removeItem('slokkie-'+k); }catch(e){} }
};
const rid = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2,'0')).join('');
/* ---------- profielen (alleen op dit toestel) ---------- */
const profiles = () => store.get('profiles', {});
const saveProfiles = ps => store.set('profiles', ps);
let PROF = null;           // ingelogd profiel
let TOKEN = null;          // vast token van het profiel, voor terugkomen in een spel
const hex = buf => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2,'0')).join('');
async function hashPw(pw, salt){
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({name:'PBKDF2', salt:enc.encode(salt), iterations:120000, hash:'SHA-256'}, key, 256));
}
function setProfile(p){
  PROF = p || null;
  TOKEN = p ? p.token : null;
  me.name = p ? p.name : ''; me.gender = p ? (p.gender || '') : ''; me.drive = p ? !!p.drive : false; me.avatar = p ? (p.avatar || '') : '';
  if(p) store.set('session', p.id); else store.del('session');
  setTimeout(() => { if(PROF){ frConnect(); accMailSync(); pushSync(); } else frClose(); }, 0);
  if(p){ premMigrate(p); premRevoke(); if(typeof vipCredits==="function") vipCredits(); }
}
function updateProfile(fn){
  if(!PROF) return;
  const ps = profiles(); const p = ps[PROF.id]; if(!p) return;
  fn(p); p.upd = Date.now(); saveProfiles(ps); PROF = p;
  me.name = p.name; me.gender = p.gender || ''; me.drive = !!p.drive; me.avatar = p.avatar || '';
  accPush();
}
/* ---------- account in de cloud: op elke telefoon inloggen met naam en wachtwoord ----------
   De sleutel komt uit naam + wachtwoord. Het profiel staat versleuteld (AES-GCM) als vast bericht op
   slokkie/v1/acc/<id>. Zonder het wachtwoord kan niemand het lezen. */
async function accKey(name, pass){
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({name:'PBKDF2', salt:enc.encode('slokkie-acc:' + name.trim().toLowerCase()), iterations:120000, hash:'SHA-256'}, key, 512));
}
const accTopic = k => 'slokkie/v1/acc/' + k.slice(0, 32);
/* e-mailadres en wachtwoord vergeten: kleine server (Cloudflare Worker, code in server/worker.js) */
const ACC_API = (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && params.get('accapi')) || 'https://slokkie-acc.slokkie.workers.dev';
const okMail = m => /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i.test(m);
async function accApi(path, body){
  let r; try{ r = await fetch(ACC_API + path, {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify(body)}); }catch(e){ throw Object.assign(new Error('Geen verbinding. Probeer het zo nog eens.'), {net:1}); }
  const j = await r.json().catch(() => ({}));
  if(!r.ok) throw Object.assign(new Error(j.err || 'Er ging iets mis. Probeer het zo nog eens.'), {st:r.status, j});
  return j;
}
// gegevens van de server (munten, gekochte spellen, aantal naamwijzigingen) in het profiel zetten
function accApply(j){
  if(!PROF || !j || typeof j.coins!=='number') return;
  const o = PROF, same = o.coins===j.coins && o.ren===j.ren && JSON.stringify(o.owned || [])===JSON.stringify(j.owned || []) && JSON.stringify(o.rw || {})===JSON.stringify(j.rw || {});
  if(!same) updateProfile(q => { q.coins = j.coins; q.owned = j.owned || []; q.ren = j.ren || 0; q.rw = j.rw || {}; });
  // niet betaald: de beheerder heeft het account geblokkeerd. Betaald: Premium of VIP van de server
  if(j.blk && !PROF.blk) updateProfile(q => { q.blk = j.blk; delete q.tier; });
  else if(!j.blk && PROF.blk) updateProfile(q => { delete q.blk; delete q.bzw; });
  if(j.blk && 'bzw' in j && (PROF.bzw || 0)!==j.bzw) updateProfile(q => { if(j.bzw) q.bzw = j.bzw; else delete q.bzw; });
  if(!j.blk && (j.tier==='vip' || j.tier==='premium') && PROF.tier!=='vip' && PROF.tier!==j.tier) updateProfile(q => { q.tier = j.tier; });
  // Eigenaar van Slokske: dat bepaalt de server
  if(!!j.own !== !!PROF.own){ updateProfile(q => { if(j.own) q.own = 1; else delete q.own; }); ownSync(); }
}
// Nederlandse datum en dag, voor de weekendbeloning
function nlNow(){
  const d = new Date();
  const date = new Intl.DateTimeFormat('en-CA', {timeZone:'Europe/Amsterdam', year:'numeric', month:'2-digit', day:'2-digit'}).format(d);
  const wd = new Intl.DateTimeFormat('en-US', {timeZone:'Europe/Amsterdam', weekday:'short'}).format(d);
  return {date, wd};
}
// toestemming: 18+ bevestigd en wel of geen nieuws en acties per mail. Gaat mee naar de server
function consentSet(news, adult){
  updateProfile(q => { if(adult && !q.adult) q.adult = Date.now(); if(news!=null && !!q.news !== !!news){ q.news = news ? 1 : 0; q.newsAt = Date.now(); } });
  const p = PROF; if(p && p.ck) accApi('/register', {name:p.name, ck:p.ck, email:p.email || '', fc:myFc(), lt:p.tier || '', news:p.news ? 1 : 0, adult:p.adult ? 1 : 0}).catch(() => {});
}
// bij inloggen en elke nieuwe dag: naam vastleggen (uniek), e-mailadres en vriendencode doorgeven, weekendbeloning ophalen
const accSyncDay = {};
async function accMailSync(){
  const p = PROF; if(!p || !p.ck) return;
  if(Date.now() - (accSyncDay[p.id] || 0) < 3e5) return; accSyncDay[p.id] = Date.now();
  try{
    const j = await accApi('/register', {name:p.name, ck:p.ck, email:p.email || '', fc:myFc(), lt:p.tier || '', news:p.news ? 1 : 0, adult:p.adult ? 1 : 0});
    if(!PROF || PROF.id!==p.id) return;
    accApply(j);
    if(p.email && !p.mailOk || p.mailErr || p.nameFree) updateProfile(q => { if(q.email) q.mailOk = 1; delete q.mailErr; delete q.nameFree; });
    const r = await accApi('/reward', {name:p.name, ck:p.ck});
    if(!PROF || PROF.id!==p.id) return;
    accApply(r);
    if(r.got){ toast('+' + r.got + ' munten: je weekendbeloning' + (r.day==='Fri' ? ' van vrijdag' : r.day==='Sat' ? ' van zaterdag' : '')); render(); }
  }catch(e){
    if(e.net){ delete accSyncDay[p.id]; return; }
    if(e.j && e.j.taken) updateProfile(q => { q.nameFree = e.j.free && e.j.free.length ? e.j.free : [q.name + '2']; });
    else if(p.email) updateProfile(q => { q.mailErr = e.message; });
    render();
  }
}
document.addEventListener('visibilitychange', () => { if(document.visibilityState==='visible') accMailSync(); });
const unhex = h => new Uint8Array((h.match(/../g) || []).map(x => parseInt(x, 16)));
async function accCrypt(k, data, dec){
  const key = await crypto.subtle.importKey('raw', unhex(k.slice(64)), 'AES-GCM', false, [dec ? 'decrypt' : 'encrypt']);
  if(dec){ const b = unhex(data); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM', iv:b.slice(0, 12)}, key, b.slice(12)))); }
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return hex(iv) + hex(await crypto.subtle.encrypt({name:'AES-GCM', iv}, key, new TextEncoder().encode(JSON.stringify(data))));
}
// profiel versleuteld wegzetten (via de vriendenverbinding, die staat altijd open als je ingelogd bent)
function accPush(now){
  clearTimeout(accPush.t);
  if(!PROF || !PROF.ck) return;
  accPush.t = setTimeout(async () => {
    const p = PROF; if(!p || !p.ck) return;
    const cs = (FR.mq || []).filter(c => c.connected); if(!cs.length) return;
    const d = Object.assign({}, p); delete d.salt; delete d.hash; delete d.ck; delete d.oldck;
    let msg; try{ msg = await accCrypt(p.ck, d); }catch(e){ return; }
    cs.forEach(c => { try{ c.publish(accTopic(p.ck), msg, {retain:true, qos:1}); }catch(e){} });
    // na een nieuw wachtwoord: de oude versleutelde kopie weghalen
    if(p.oldck){ const old = p.oldck; cs.forEach(c => { try{ c.publish(accTopic(old), '', {retain:true, qos:1}); }catch(e){} }); const ps = profiles(); if(ps[p.id]){ delete ps[p.id].oldck; saveProfiles(ps); } delete p.oldck; }
  }, now ? 0 : 2500);
}
// profiel ophalen; geeft null als er niks is
function accFetch(k){
  return new Promise(res => {
    if(LOCAL || false) return res(null);
    let best = null, left = BROKERS.length, end = false;
    const cs = [];
    const fin = () => { if(end) return; end = true; clearTimeout(to); cs.forEach(c => { try{ c.end(true); }catch(e){} }); res(best); };
    const to = setTimeout(fin, 8000);
    BROKERS.forEach(url => {
      let done = false; const one = () => { if(done) return; done = true; if(--left <= 0) fin(); };
      const c = mqConnect(url, Object.assign(MQOPT(), {reconnectPeriod:0}));
      cs.push(c);
      c.on('connect', () => c.subscribe(accTopic(k), () => setTimeout(one, 2500)));
      c.on('message', async (t, buf) => {
        try{ const d = await accCrypt(k, buf.toString(), true); if(d && d.id && d.name && (!best || (d.upd || 0) > (best.upd || 0))) best = d; }catch(e){}
        one();
      });
      c.on('error', one); c.on('close', () => setTimeout(one, 300));
    });
  });
}
// twee versies van hetzelfde account samenvoegen: nieuwste wint, tellers en vrienden gaan bij elkaar
function accMerge(a, b){
  const [n, o] = (a.upd || 0) >= (b.upd || 0) ? [a, b] : [b, a];
  const r = Object.assign({}, o, n);
  const sa = n.stats || {}, sb = o.stats || {};
  r.stats = {games:Math.max(sa.games || 0, sb.games || 0), drunk:Math.max(sa.drunk || 0, sb.drunk || 0), given:Math.max(sa.given || 0, sb.given || 0)};
  const D = Object.assign({}, o.days || {});
  Object.entries(n.days || {}).forEach(([k, v]) => { const w = D[k] || [0, 0]; D[k] = [Math.max(v[0], w[0]), Math.max(v[1], w[1])]; });
  r.days = D;
  r.friends = Array.from(new Set((n.friends || []).concat(o.friends || [])));
  r.counted = Array.from(new Set((n.counted || []).concat(o.counted || []))).slice(-200);
  const tr = Array.from(new Set((n.trial || []).concat(o.trial || []))); if(tr.length) r.trial = tr;
  const rank = t => t==='vip' ? 2 : t==='premium' ? 1 : 0;
  if(!n.revoked) r.tier = rank(n.tier) >= rank(o.tier) ? n.tier : o.tier;
  if(!r.tier) delete r.tier;
  return r;
}
// na inloggen: nieuwere versie van een andere telefoon binnenhalen
async function accPull(){
  const p = PROF; if(!p || !p.ck) return;
  const d = await accFetch(p.ck);
  if(!PROF || PROF.id!==p.id) return;
  if(!d){ accPush(true); return; }
  const ps = profiles(), cur = ps[p.id]; if(!cur) return;
  const m = accMerge(cur, d); m.id = cur.id; m.salt = cur.salt; m.hash = cur.hash; m.ck = cur.ck; m.upd = Math.max(cur.upd || 0, d.upd || 0);
  if(JSON.stringify(m)===JSON.stringify(cur)) return;
  ps[p.id] = m; saveProfiles(ps); setProfile(m); render();
  accPush(true);
}
function fileToAvatar(file){
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => {
      const s = 224, c = document.createElement('canvas'); c.width = c.height = s;
      const m = Math.min(img.naturalWidth, img.naturalHeight);
      c.getContext('2d').drawImage(img, (img.naturalWidth-m)/2, (img.naturalHeight-m)/2, m, m, 0, 0, s, s);
      URL.revokeObjectURL(url); let q = .8, u = c.toDataURL('image/jpeg', q); while(u.length > 26000 && q > .35){ q -= .1; u = c.toDataURL('image/jpeg', q); } res(u);   // past zo in een bericht van de relay
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Kon de foto niet lezen')); };
    img.src = url;
  });
}

const $ = s => document.querySelector(s);
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle = a => { for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random()*a.length)];
const genCode = () => Array.from({length:4}, () => pick(LETTERS)).join('');
const sl = n => n===1 ? 'slok' : 'slokken';
const secs = ms => (ms/1000).toFixed(2).replace('.',',')+' s';

const me = { name:'', drive:false, avatar:'' };
let AVS = {};   // profielfoto's per speler-id (los van de spelstand verstuurd)
let role = null;      // 'host' | 'player' | null
let S = null;         // spelstand
let myId = null;
let offset = 0;       // hosttijd - eigen tijd
let netOk = false;
const RESET_TOKEN = (params.get('reset') || '').replace(/[^0-9a-f]/g, '').slice(0, 64);
if(RESET_TOKEN){ try{ history.replaceState(null, '', location.pathname); }catch(e){} }
const ui = { err:'', joinCode:(params.get('code')||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4), linkCode:(params.get('code')||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4), code:'', sent:null, val:{}, mem:{}, menu:false, verbPick:null };
const hnow = () => Date.now() + offset;

const P = id => S && S.players.find(p => p.id===id);
const nm = id => { const p = P(id); return p ? p.name : '?'; };
const ini = n => esc(((n||'?').trim().charAt(0) || '?').toUpperCase());
const av = (id, cls='') => {
  const p = P(id), src = AVS[id], kr = p ? kransVan(p.vip || p.own, p.pr) : '';
  if(p && p.own) cls += ' own'; else if(p && p.vip) cls += ' vip';
  const a = src && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(src) ? `<img class="av ${cls}" alt="" src="${src}" style="border-color:${p?p.color:'#777'}">`
    : `<i class="av ${cls}" style="background:${p?p.color:'#777'}">${ini(p?p.name:'?')}</i>`;
  return kr ? `<span class="avk ${kr}">${a}</span>` : a;
};
/* Titels voor Premium en VIP: je klimt op met het aantal gespeelde potjes. Iconen: game-icons.net (Lorc en Delapouite, CC BY 3.0) */
const RANGEN = [[0, 'Schildknaap', 'schild'], [10, 'Jonkheer', 'zwaard'], [25, 'Ridder', 'helm'], [50, 'Baron', 'kasteel'], [100, 'Graaf', 'leeuw'], [200, 'Hertog', 'kroon']];
const rangVan = g => { let i = 0; RANGEN.forEach((r, k) => { if((g || 0) >= r[0]) i = k; }); return i; };
const mijnRang = () => PROF && isPrem() ? rangVan((PROF.stats || {}).games) : -1;
const okRang = r => Number.isInteger(r) && r >= 0 && r < RANGEN.length;
const rangIc = (i, cls='') => okRang(i) ? `<i class="rk rk${i} ${cls}" title="${RANGEN[i][1]}"><img src="img/rang/${RANGEN[i][2]}.svg" alt="" width="20" height="20"></i>` : '';
const rangTag = i => okRang(i) ? `<span class="rktag rkt${i}">${rangIc(i)}${RANGEN[i][1]}</span>` : '';
// krans om je profiel: goud voor VIP, zilver voor Premium
const kransVan = (vip, pr) => vip ? 'kr-goud' : pr ? 'kr-zilver' : '';
const frRang = i => i && (i.pr || i.v || i.o) ? rangVan(i.g) : -1;
const vn = id => { const p = P(id), n = esc(p ? p.name : '?'); if(p && p.own) return `<span class="ownname">${n}<i class="owntag">${ic('crown')}Eigenaar</i></span>`; return p && p.vip ? `<span class="vipname">${n}<img class="vipk" src="img/vipkoning.webp?v=1" alt="VIP"></span>` : n; };
const ICONS = {"left":"<path d=\"M15 5l-7 7 7 7\"/>","beer":"<path d=\"M17 11h1a3 3 0 0 1 0 6h-1\"/><path d=\"M9 12v6\"/><path d=\"M13 12v6\"/><path d=\"M14 7.5c-1 0-1.44.5-3 .5s-2-.5-3-.5-1.72.5-2.5.5a2.5 2.5 0 0 1 0-5c.78 0 1.57.5 2.5.5S9.44 2 11 2s2 1.5 3 1.5 1.72-.5 2.5-.5a2.5 2.5 0 0 1 0 5c-.78 0-1.5-.5-2.5-.5Z\"/><path d=\"M5 8v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8\"/>","check":"<path d=\"M20 6 9 17l-5-5\"/>","cross":"<path d=\"M18 6 6 18\"/><path d=\"m6 6 12 12\"/>","question":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3\"/><path d=\"M12 17h.01\"/>","thumbup":"<path d=\"M7 10v12\"/><path d=\"M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z\"/>","thumbdown":"<path d=\"M17 14V2\"/><path d=\"M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z\"/>","target":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><circle cx=\"12\" cy=\"12\" r=\"6\"/><circle cx=\"12\" cy=\"12\" r=\"2\"/>","trophy":"<path d=\"M6 9H4.5a2.5 2.5 0 0 1 0-5H6\"/><path d=\"M18 9h1.5a2.5 2.5 0 0 0 0-5H18\"/><path d=\"M4 22h16\"/><path d=\"M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22\"/><path d=\"M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22\"/><path d=\"M18 2H6v7a6 6 0 0 0 12 0V2Z\"/>","star":"<path d=\"M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z\"/>","fire":"<path d=\"M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z\"/>","skull":"<circle cx=\"9\" cy=\"12\" r=\"1\"/><circle cx=\"15\" cy=\"12\" r=\"1\"/><path d=\"M8 20v2h8v-2\"/><path d=\"m12.5 17-.5-1-.5 1h1z\"/><path d=\"M16 20a2 2 0 0 0 1.56-3.25 8 8 0 1 0-11.12 0A2 2 0 0 0 8 20\"/>","dice":"<rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"/><path d=\"M16 8h.01\"/><path d=\"M8 8h.01\"/><path d=\"M8 16h.01\"/><path d=\"M16 16h.01\"/><path d=\"M12 12h.01\"/>","ace":"<path d=\"M5 9c-1.5 1.5-3 3.2-3 5.5A5.5 5.5 0 0 0 7.5 20c1.8 0 3-.5 4.5-2 1.5 1.5 2.7 2 4.5 2a5.5 5.5 0 0 0 5.5-5.5c0-2.3-1.5-4-3-5.5l-7-7-7 7Z\"/><path d=\"M12 18v4\"/>","cards":"<rect x=\"3\" y=\"7\" width=\"13\" height=\"15\" rx=\"2\"/><path d=\"M8 3h11a2 2 0 0 1 2 2v13\"/>","stopwatch":"<path d=\"M10 2h4\"/><path d=\"m12 14 3-3\"/><circle cx=\"12\" cy=\"14\" r=\"8\"/>","gauge":"<path d=\"m12 14 4-4\"/><path d=\"M3.34 19a10 10 0 1 1 17.32 0\"/>","flag":"<path d=\"M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z\"/><path d=\"M4 22v-7\"/>","crown":"<path d=\"M11.56 3.27a.5.5 0 0 1 .88 0l2.95 5.6a1 1 0 0 0 1.52.29l4.27-3.66a.5.5 0 0 1 .8.52l-2.83 10.25a1 1 0 0 1-.96.73H5.81a1 1 0 0 1-.96-.73L2.02 6.02a.5.5 0 0 1 .8-.52l4.27 3.66a1 1 0 0 0 1.52-.29z\"/><path d=\"M5 21h14\"/>","lock":"<rect x=\"3\" y=\"11\" width=\"18\" height=\"11\" rx=\"2\"/><path d=\"M7 11V7a5 5 0 0 1 10 0v4\"/>","unlock":"<rect x=\"3\" y=\"11\" width=\"18\" height=\"11\" rx=\"2\"/><path d=\"M7 11V7a5 5 0 0 1 9.9-1\"/>","gear":"<path d=\"M4 6h10\"/><path d=\"M18 6h2\"/><path d=\"M4 12h4\"/><path d=\"M12 12h8\"/><path d=\"M4 18h12\"/><path d=\"M20 18h0\"/><circle cx=\"16\" cy=\"6\" r=\"2\"/><circle cx=\"10\" cy=\"12\" r=\"2\"/><circle cx=\"18\" cy=\"18\" r=\"2\"/>","sound":"<path d=\"M11 4.7a.7.7 0 0 0-1.2-.5L6.41 7.59A1.4 1.4 0 0 1 5.42 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.42a1.4 1.4 0 0 1 1 .41l3.38 3.39A.7.7 0 0 0 11 19.3z\"/><path d=\"M16 9a5 5 0 0 1 0 6\"/><path d=\"M19.36 18.36a9 9 0 0 0 0-12.73\"/>","mute":"<path d=\"M11 4.7a.7.7 0 0 0-1.2-.5L6.41 7.59A1.4 1.4 0 0 1 5.42 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.42a1.4 1.4 0 0 1 1 .41l3.38 3.39A.7.7 0 0 0 11 19.3z\"/><path d=\"m22 9-6 6\"/><path d=\"m16 9 6 6\"/>","shuffle":"<path d=\"m18 14 4 4-4 4\"/><path d=\"m18 2 4 4-4 4\"/><path d=\"M2 18h1.97a4 4 0 0 0 3.3-1.7l5.45-8.6a4 4 0 0 1 3.3-1.7H22\"/><path d=\"M2 6h1.97a4 4 0 0 1 3.6 2.2\"/><path d=\"M22 18h-6.04a4 4 0 0 1-3.3-1.8l-.36-.45\"/>","home":"<path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\"/><path d=\"M3 10a2 2 0 0 1 .71-1.53l7-6a2 2 0 0 1 2.58 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\"/>","info":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 16v-4\"/><path d=\"M12 8h.01\"/>","exit":"<path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\"/><path d=\"m16 17 5-5-5-5\"/><path d=\"M21 12H9\"/>","refresh":"<path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\"/><path d=\"M3 3v5h5\"/>","party":"<path d=\"M5.8 11.3 2 22l10.7-3.79\"/><path d=\"M4 3h.01\"/><path d=\"M22 8h.01\"/><path d=\"M15 2h.01\"/><path d=\"M22 20h.01\"/><path d=\"m22 2-2.24.75a2.9 2.9 0 0 0-1.96 3.12c.1.86-.57 1.63-1.45 1.63h-.38c-.86 0-1.6.6-1.76 1.44L14 10\"/><path d=\"M11 13c1.93 1.93 2.83 4.17 2 5-.83.83-3.07-.07-5-2-1.93-1.93-2.83-4.17-2-5 .83-.83 3.07.07 5 2Z\"/>","cheers":"<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><path d=\"M22 21v-2a4 4 0 0 0-3-3.87\"/><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"/>","shots":"<path d=\"M5.12 4.1A1 1 0 0 1 6.11 3h11.78a1 1 0 0 1 .99 1.1L17.19 20.21A2 2 0 0 1 15.2 22H8.8a2 2 0 0 1-1.99-1.79z\"/><path d=\"M6 12a5 5 0 0 1 6 0 5 5 0 0 0 6 0\"/>","car":"<path d=\"M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2\"/><circle cx=\"7\" cy=\"17\" r=\"2\"/><path d=\"M9 17h6\"/><circle cx=\"17\" cy=\"17\" r=\"2\"/>","camera":"<path d=\"M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z\"/><circle cx=\"12\" cy=\"13\" r=\"3\"/>","heart":"<path d=\"M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z\"/>","bus":"<path d=\"M8 6v6\"/><path d=\"M15 6v6\"/><path d=\"M2 12h19.6\"/><path d=\"M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3\"/><circle cx=\"7\" cy=\"18\" r=\"2\"/><path d=\"M9 18h5\"/><circle cx=\"16\" cy=\"18\" r=\"2\"/>","up":"<path d=\"m5 12 7-7 7 7\"/><path d=\"M12 19V5\"/>","down":"<path d=\"M12 5v14\"/><path d=\"m19 12-7 7-7-7\"/>","zip":"<rect x=\"3\" y=\"11\" width=\"18\" height=\"11\" rx=\"2\"/><path d=\"M7 11V7a5 5 0 0 1 10 0v4\"/>"};
Object.assign(ICONS, {
  scan:'<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
  coin:'<circle cx="12" cy="12" r="9"/><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.7 0-3 1-3 2.2s1.2 1.8 3 2.1c1.8.3 3 .9 3 2.2S13.7 16 12 16c-1.1 0-2.1-.5-2.6-1.5"/><path d="M12 6.5V8"/><path d="M12 16v1.5"/>',
  music:'<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  bolt:'<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  wine:'<path d="M8 22h8"/><path d="M12 15v7"/><path d="M7 3h10l-.5 6a4.5 4.5 0 0 1-9 0z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.9 4.9 1.4 1.4"/><path d="m17.7 17.7 1.4 1.4"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m4.9 19.1 1.4-1.4"/><path d="m17.7 6.3 1.4-1.4"/>',
  gift:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  bottle:'<path d="M10 2h4"/><path d="M10 2v4l-2 3v11a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V9l-2-3V2"/><path d="M8 13h8"/>',
  goblet:'<path d="M7 3h10v5a5 5 0 0 1-10 0z"/><path d="M12 13v7"/><path d="M8 21h8"/>',
  glass:'<path d="M6 3h12l-1.5 17a2 2 0 0 1-2 1.8h-5a2 2 0 0 1-2-1.8z"/><path d="M6.5 8h11"/>',
  drink:'<path d="M8 22h8"/><path d="M12 11v11"/><path d="m19 3-7 8-7-8Z"/><path d="M7.5 6h9"/>'
});
// lijn-icoon in de tekstkleur; de 3D-afbeeldingen (art) zijn voor de grote momenten
Object.assign(ICONS, {
  search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  bag:'<path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V7a3 3 0 0 1 6 0v1"/>',
  news:'<path d="M4 5h12v14H6a2 2 0 0 1-2-2z"/><path d="M16 9h4v8a2 2 0 0 1-2 2h-2"/><path d="M8 9h4"/><path d="M8 13h4"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 14a6 6 0 0 1 3 6"/>'
});
const ic = (n, cls='') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ICONS.info}</svg>`;
const art = (n, cls='') => `<img class="art ${cls}" src="img/${n}.webp" alt="" draggable="false">`;
const DRV = ic('car');
// "Ik moet nog rijden": rustig aan. Max 4 slokken per ronde; in de piramide van Bussen max 10 over de hele piramide
function capLeft(id){
  const p = P(id); if(!p || !p.drive) return Infinity;
  if(S.mode==='bus' && S.bus && S.bus.stage==='pyr') return Math.max(0, 10 - ((S.bus.pyrDrunk || {})[id] || 0));
  return Math.max(0, 4 - ((S.cur && S.cur[id]) || 0));
}

const TYPES = {
  quiz:  {l:'Quiz', e:ic('question')},
  likely:{l:'Wie is het meest waarschijnlijk', e:ic('target')},
  never: {l:'Ik heb nog nooit', e:ic('thumbdown')},
  tot:   {l:'Dit of dat', e:ic('shuffle')},
  tap:   {l:'Tik-race', e:ic('stopwatch')},
  wheel: {l:'Slokkenrad', e:ic('dice')},
  bom:   {l:'Hete bom', e:ic('fire'), min:2},
  kent:  {l:'Hoe goed ken je', e:ic('crown'), min:2},
  hl:    {l:'Hoger of lager', e:ic('cards')},
  duel:  {l:'Duel', e:ic('trophy'), min:3}
};
