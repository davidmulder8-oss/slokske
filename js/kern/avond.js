'use strict';
/* ================= Spelkaart onder een spel, het avondoverzicht en de kaart voor je verhaal ================= */

/* ---------- 1. spel aantikken: korte animatie, uitleg en Speel ---------- */
// welke stappen van de uitleg samen het spel laten zien (hooguit drie)
const GP_STAP = {classic:[1,2,4], bus:[1,2,3], bord:[0,1,4], br:[1,2,3], ub:[1,2], vier:[0,1,4], dow:[0,3], boer:[0,1,2]};
const gpStappen = k => { const t = TUTS[k] || []; return (GP_STAP[k] || t.map((_, i) => i)).filter(i => t[i]).slice(0, 3).map(i => t[i]); };
// zo lang duurt een scène: tot het laatste onderdeel er staat, plus even kijken
function gpDuur(html){ let m = 0; for(const x of html.matchAll(/--(?:d|k):([\d.]+)s/g)) m = Math.max(m, +x[1]); return Math.round(Math.min(4.2, Math.max(2.4, m + 1.4)) * 1000); }
function gamePanel(k){
  const M = MODES[k], R = RULES[k] || {}, st = gpStappen(k);
  return `<div class="gpan" id="gpan" data-k="${k}">
    ${st.length ? `<div class="tut gpanim" aria-hidden="true"><div class="tstage">${st.map((s, i) => `<div class="st" data-i="${i}">${s[2]}</div>`).join('')}</div>
      <div class="gpcap">${st.map((s, i) => `<b data-i="${i}">${s[0]}</b>`).join('')}</div>
      <div class="gpdots">${st.map(() => '<i></i>').join('')}</div></div>` : ''}
    <p class="gpd">${esc(M.d)}.</p>
    ${R.kort ? `<ol class="gpk">${R.kort.map(t => `<li>${esc(t)}</li>`).join('')}</ol>` : ''}
    <button class="btn gpspeel" data-a="createWith" data-v="${k}">Speel ${M.l}</button>
    ${RULES[k] ? `<button class="alink gpmeer" data-a="gpMeer" data-v="${k}">Alle regels lezen</button>` : ''}</div>`;
}
const GP = {el:null, t:null};
function gpLoop(){
  const el = document.querySelector('#app .gpanim');
  if(!el){ clearTimeout(GP.t); GP.el = null; return; }
  if(GP.el===el) return;
  GP.el = el; clearTimeout(GP.t);
  const st = [...el.querySelectorAll('.st')], cap = [...el.querySelectorAll('.gpcap b')], dot = [...el.querySelectorAll('.gpdots i')];
  const ga = i => {
    if(!el.isConnected){ GP.el = null; return; }
    [st, cap, dot].forEach(l => l.forEach((x, j) => x.classList.toggle('on', j===i)));
    if(st.length > 1 && !calm()) GP.t = setTimeout(() => ga((i + 1) % st.length), gpDuur(st[i].innerHTML));
  };
  ga(0);
}
Object.assign(A, {
  gpOpen(d){
    ui.gpan = ui.gpan===d.v ? null : d.v; render();
    const p = document.getElementById('gpan'); if(!p) return;
    const kaart = p.previousElementSibling || p; kaart.scrollIntoView({behavior:calm() ? 'auto' : 'smooth', block:'start'});
  },
  gpMeer(d){ ui.menu = true; ui.rules = d.v; render(); }
});

/* ---------- 2. de avond bijhouden: loopt door over alle potjes met dezelfde groep ---------- */
const SLOK_BIER = 10;   // ongeveer 10 slokken in een glas bier van 25 cl
function bierTxt(n){
  const h = Math.round(n / SLOK_BIER * 2) / 2;
  if(!n) return 'geen biertjes';
  if(h < .5) return 'nog geen half biertje';
  if(h===.5) return 'een half biertje';
  return (h + '').replace('.', ',') + (h===1 ? ' biertje' : ' biertjes');
}
// Bussen: wie raakte de meeste kaarten kwijt in de piramide, en bij gelijk wie dat als eerste had
function snelstWeg(){
  const w = Object.entries((S.mode==='bus' && S.bus && S.bus.weg) || {}).filter(e => P(e[0])).sort((a, b) => b[1].k - a[1].k || a[1].f - b[1].f);
  return w.length ? {k:w[0][1].k, f:w[0][1].f, n:w.filter(e => e[1].k===w[0][1].k && e[1].f===w[0][1].f).map(e => nm(e[0]))} : null;
}
const wegTxt = s => s.k + (s.k===1 ? ' kaart' : ' kaarten') + ' weg na ' + s.f + ' keer draaien';
// speeltijd in gewone woorden
function tijdTxt(ms){
  const m = Math.max(1, Math.round((ms || 0) / 6e4)), u = Math.floor(m / 60);
  return !u ? m + (m===1 ? ' minuut' : ' minuten') : u + ' uur' + (m % 60 ? ' en ' + (m % 60) + ' min' : '');
}
// alleen de host telt, een keer per potje; de rest krijgt het mee in de spelstand
function nachtTel(){
  if(!S || !S.gid) return;
  const N = S.night = S.night || {g:[], p:{}, snel:null};
  if(N.gid===S.gid) return; N.gid = S.gid;
  const top = S.players.slice().sort((a, b) => b.drunk - a.drunk)[0];
  const ms = S.t0 ? Math.max(0, Date.now() - S.t0) : 0;
  N.t = (N.t || 0) + ms;
  N.g.push({t:ms, m:S.mode, d:S.players.reduce((t, p) => t + (p.drunk || 0), 0), g:S.players.reduce((t, p) => t + (p.given || 0), 0), k:top && top.drunk ? top.name : ''});
  N.g = N.g.slice(-30);
  S.players.forEach(p => { const q = N.p[p.id] = N.p[p.id] || {d:0, g:0, t:0}; q.n = p.name; q.t += ms; q.d += p.drunk || 0; q.g += p.given || 0; });
  const L = snelstWeg();
  if(L && (!N.snel || L.k > N.snel.k || (L.k===N.snel.k && L.f < N.snel.f))) N.snel = L;
}
const nachtTop = () => Object.entries((S.night || {}).p || {}).map(([id, q]) => Object.assign({id}, q)).sort((a, b) => b.d - a.d)[0];
const enLijst = l => l.length < 2 ? l[0] || '' : l.slice(0, -1).join(', ') + ' en ' + l[l.length - 1];
// extreem ver ingezoomde profielfoto; zonder foto de letter
function zoomFoto(id, naam){
  const src = AVS[id], p = P(id);
  return okAvatar(src || '') ? `<div class="zfoto" data-anim="zf-${S.gid}-${id}"><img src="${src}" alt="Ingezoomde foto van ${esc(naam)}"></div>`
    : `<div class="zfoto leeg" style="--c:${p ? p.color : '#8e2f24'}"><i>${ini(naam)}</i></div>`;
}
function koningVak(id, naam, titel, sub){
  return `<section class="kvak">${zoomFoto(id, naam)}<div class="kvlint"><small>${titel}</small><b>${esc(naam)}</b></div><p class="kvsub">${sub}</p></section>`;
}
function viewNacht(){
  const N = S.night; if(!N || !N.g.length) return '';
  const d = N.g.reduce((t, x) => t + x.d, 0), g = N.g.reduce((t, x) => t + x.g, 0), top = nachtTop();
  const vak = (i, n, t) => `<div><span>${ic(i)}</span><b>${n}</b><small>${t}</small></div>`;
  return `<section class="nacht"><h3>Jullie avond</h3>
    <div class="nvak">${vak('dice', N.g.length, N.g.length===1 ? 'spel gespeeld' : 'spellen gespeeld')}${vak('star', g, sl(g) + ' uitgedeeld')}${vak('beer', d, sl(d) + ' gedronken')}${vak('cheers', bierTxt(d), 'met z\'n allen')}</div>
    <p class="nregel ntijd">${KLOK}<span>Samen <b>${d} ${sl(d)} in ${tijdTxt(N.t)}</b> speeltijd</span></p>
    ${top && top.d && N.g.length > 1 ? `<p class="nregel">${ic('crown')}<span>Meeste slokken van de avond: <b>${esc(top.n)}</b>, ${top.d} ${sl(top.d)} (${bierTxt(top.d)}) in ${tijdTxt(top.t)}</span></p>` : ''}
    ${N.snel ? `<p class="nregel">${ic('cards')}<span>Snelst kaarten kwijt: <b>${esc(enLijst(N.snel.n))}</b>, ${wegTxt(N.snel)}</span></p>` : ''}
    <ol class="nspel">${N.g.map(x => `<li><b>${esc((MODES[x.m] || {l:x.m}).l)}</b><span>${x.d} ${sl(x.d)} in ${tijdTxt(x.t)}${x.k ? ' · ' + esc(x.k) + ' dronk het meest' : ''}</span></li>`).join('')}</ol>
    <p class="nnoot">Een biertje is hier ${SLOK_BIER} slokken.${top && top.d >= 3 * SLOK_BIER ? ' Neem tussendoor ook een glas water.' : ''}</p></section>
  <section class="vhvak"><div class="vhbeeld"><img id="vhimg" alt="Voorbeeld van jullie verhaal" hidden></div><div><h3>Zet het in je verhaal</h3><p>Tik op Delen en kies Snapchat. Je kaart staat er dan meteen in.</p>
    <button class="btn" data-a="verhaal">Delen</button><button class="alink" data-a="verhaalOp">Opslaan als foto</button></div></section>`;
}

/* ---------- 3. de kaart voor je verhaal: 1080 x 1920, getekend op je eigen telefoon ---------- */
const VH = {key:'', file:null, url:'', bezig:false};
const vhKey = () => S && S.phase==='end' && S.night ? S.gid + '|' + S.night.g.length + '|' + (AVS[(nachtTop() || {}).id] || '').length : '';
const laadBeeld = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
async function vhTeken(){
  const N = S.night, top = nachtTop(), d = N.g.reduce((t, x) => t + x.d, 0), g = N.g.reduce((t, x) => t + x.g, 0);
  const kleur = top && P(top.id) ? P(top.id).color : '#8e2f24', foto = top ? AVS[top.id] : '';
  const [rol, logo, kroon, sel] = await Promise.all(['bg.webp?v=5', 'logo.webp?v=4', 'img/crown.webp', okAvatar(foto || '') ? foto : ''].map(s => s ? laadBeeld(s) : null));
  try{ await Promise.all(['700 90px "Grenze Gotisch"', '700 40px Figtree', '800 40px Figtree'].map(f => document.fonts.load(f))); }catch(e){}
  const W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const rr = (a, b, w, h, r) => { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };
  // lettergrootte zakt tot de tekst past
  const tekst = (t, px, cx, y, max, font, kl, al = 'center') => { let s = px; do { x.font = font.replace('#', s); s -= 2; } while(x.measureText(t).width > max && s > 18); x.fillStyle = kl; x.textAlign = al; x.textBaseline = 'middle'; x.fillText(t, cx, y); };
  const G = '700 #px "Grenze Gotisch", serif', F = '700 #px Figtree, sans-serif', INK = '#2a1a0e', GOUD = '#e2b04f';
  x.fillStyle = '#dac496'; x.fillRect(0, 0, W, H);
  if(rol){ const f = Math.max(W / rol.width, H / rol.height); x.drawImage(rol, (W - rol.width * f) / 2, (H - rol.height * f) / 2, rol.width * f, rol.height * f); x.fillStyle = 'rgba(218,196,150,.72)'; x.fillRect(0, 0, W, H); }
  const vlak = (a, b, w, h, r, kl, rand) => { x.save(); x.shadowColor = 'rgba(30,16,4,.55)'; x.shadowBlur = 26; x.shadowOffsetY = 10; rr(a, b, w, h, r); x.fillStyle = kl; x.fill(); x.restore(); rr(a, b, w, h, r); x.lineWidth = 5; x.strokeStyle = rand; x.stroke(); };
  // merk
  vlak(250, 150, 580, 170, 30, '#f6ead0', GOUD);
  if(logo) x.drawImage(logo, 285, 172, 126 * logo.width / logo.height, 126);
  tekst('Slokske', 118, 440, 240, 360, G, INK, 'left');
  // ingezoomde foto
  const fx = 190, fy = 372, fs = 700;
  vlak(fx - 16, fy - 16, fs + 32, fs + 32, 30, '#2a1a0e', GOUD);
  x.save(); rr(fx, fy, fs, fs, 18); x.clip();
  if(sel){ const s = Math.min(sel.width, sel.height) / ZOOM; x.imageSmoothingQuality = 'high'; x.drawImage(sel, sel.width * .5 - s / 2, sel.height * .42 - s / 2, s, s, fx, fy, fs, fs); }
  else { x.fillStyle = kleur; x.fillRect(fx, fy, fs, fs); tekst((top ? top.n : 'S').trim().charAt(0).toUpperCase(), 620, fx + fs / 2, fy + fs / 2 + 20, fs, F, '#fff4d6'); }
  x.restore();
  if(kroon) x.drawImage(kroon, W / 2 - 75, 318, 150, 150 * kroon.height / kroon.width);
  // lint met de naam
  const ly = 1000; x.save(); x.shadowColor = 'rgba(30,16,4,.6)'; x.shadowBlur = 22; x.shadowOffsetY = 8; x.beginPath(); [[90, ly], [990, ly], [945, ly + 85], [990, ly + 170], [90, ly + 170], [135, ly + 85]].forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); const lg = x.createLinearGradient(0, ly, 0, ly + 170); lg.addColorStop(0, '#a8352c'); lg.addColorStop(1, '#7c211c'); x.fillStyle = lg; x.fill(); x.restore();
  tekst(top && top.d ? 'Slokkoning van de avond' : 'De avond is voorbij', 36, W / 2, ly + 42, 700, F, '#f3d9b6');
  tekst(top && top.d ? top.n : 'Niemand dronk', 92, W / 2, ly + 108, 700, G, '#fff3dc');
  if(top && top.d){ vlak(210, 1192, 660, 78, 20, '#1b2a54', GOUD); tekst(`${top.d} ${sl(top.d)} (${bierTxt(top.d)}) in ${tijdTxt(top.t)}`, 38, W / 2, 1232, 610, F, '#f8ebcb'); }
  // cijfers
  vlak(80, 1300, 920, 330, 34, '#f6ead0', '#6b4422');
  [[N.g.length, N.g.length===1 ? 'spel gespeeld' : 'spellen gespeeld'], [g, sl(g) + ' uitgedeeld'], [bierTxt(d).replace(/ biertjes?$/, ''), /biertjes?$/.test(bierTxt(d)) && !/half/.test(bierTxt(d)) ? 'biertjes samen' : 'biertje samen']].forEach(([n, t], i) => { const cx = 233 + i * 307; tekst(String(n), 84, cx, 1362, 270, G, '#8e2a24'); tekst(t, 32, cx, 1426, 280, F, INK); });
  x.fillStyle = 'rgba(107,68,34,.35)'; x.fillRect(130, 1462, 820, 3);
  tekst(enLijst([...new Set(N.g.map(q => (MODES[q.m] || {l:''}).l))]), 38, W / 2, 1506, 830, F, INK);
  tekst(N.snel ? 'Snelst kaarten kwijt: ' + enLijst(N.snel.n) : enLijst(Object.values(N.p).map(q => q.n)), 34, W / 2, 1574, 830, F, '#6b4422');
  // voet, boven de knoppen van Snapchat
  vlak(300, 1660, 480, 74, 37, '#8e2a24', GOUD); tekst('slokske.nl  ·  18+', 36, W / 2, 1698, 420, F, '#fff3dc');
  return new Promise(res => c.toBlob(res, 'image/jpeg', .9));
}
const ZOOM = 3.4;
// de kaart staat klaar voordat je tikt: een iPhone deelt alleen meteen na de tik
async function vhMaak(){
  const k = vhKey(); if(!k) return;
  const img = document.getElementById('vhimg'); if(VH.key===k && VH.url){ if(img){ img.src = VH.url; img.hidden = false; } return; }
  if(VH.bezig) return; VH.bezig = true; let b = null;
  try{ b = await vhTeken(); }catch(e){ console.warn('verhaal', e); }
  VH.bezig = false; VH.key = k;
  if(!b){ VH.file = null; VH.url = ''; return; }
  if(VH.url) URL.revokeObjectURL(VH.url);
  VH.file = new File([b], 'slokske-avond.jpg', {type:'image/jpeg'}); VH.url = URL.createObjectURL(b);
  if(vhKey() && vhKey()!==k) return vhMaak();
  const i2 = document.getElementById('vhimg'); if(i2){ i2.src = VH.url; i2.hidden = false; }
}
Object.assign(A, {
  verhaal(){
    if(!VH.file || VH.key!==vhKey()){ toast('Je kaart wordt nog gemaakt. Probeer het zo nog eens'); vhMaak(); return; }
    if(navigator.canShare && navigator.canShare({files:[VH.file]})) navigator.share({files:[VH.file]}).catch(e => { if(e.name!=='AbortError') A.verhaalOp(); });
    else A.verhaalOp();
  },
  verhaalOp(){
    if(!VH.url){ toast('Je kaart wordt nog gemaakt. Probeer het zo nog eens'); vhMaak(); return; }
    const a = document.createElement('a'); a.href = VH.url; a.download = 'slokske-avond.jpg'; document.body.appendChild(a); a.click(); a.remove();
    toast('Opgeslagen. Kies hem in Snapchat bij je foto\'s');
  }
});
