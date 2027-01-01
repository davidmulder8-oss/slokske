'use strict';
/* ================= Toneel: elk spel speelt in zijn eigen oude schilderij, op de tafel van Bussen =================
   Alle schilderijen zijn publiek domein. p = plek in beeld, f = filmpje bij de start (van en naar) */
const TONEEL = {
  bord:{t:'De strijd tussen carnaval en vasten', m:'Pieter Bruegel de Oude, 1559'},
  vier:{t:'De valsspeler met ruitenaas', m:'Georges de La Tour, ca. 1635'},
  boer:{t:'De boerendans', m:'Pieter Bruegel de Oude, 1567'},
  br:{t:'De vrolijke drinker', m:'Frans Hals, ca. 1629'},
  ub:{t:'Storm op zee', m:'Rembrandt, 1633'},
  rad:{t:'De zeven hoofdzonden', m:'Jheronimus Bosch, ca. 1500'},
  wof:{t:'Het Sint-Nicolaasfeest', m:'Jan Steen, ca. 1665'},
  dow:{t:'De koppelaarster', m:'Gerard van Honthorst, 1625'},
  mini:{t:'Kinderspelen', m:'Pieter Bruegel de Oude, 1560'},
  vals:{t:'De valsspelers', m:'Caravaggio, ca. 1595'},
  kroeg:{t:'De Nachtwacht', m:'Rembrandt, 1642'},
  hof:{t:'De koning drinkt', m:'Jacob Jordaens, ca. 1640'},
  kist:{t:'De geldwisselaar en zijn vrouw', m:'Quinten Massijs, 1514'},
  veil:{t:'De schilderijenzaal van Leopold Willem', m:'David Teniers, ca. 1650'},
  rt:{t:'Riddertoernooi', m:'Middeleeuwse miniatuur'},
  hs:{t:'De schilderkunst', m:'Johannes Vermeer, ca. 1667'},
  kb:{t:'De boerenbruiloft', m:'Pieter Bruegel de Oude, 1567'},
  snap:{t:'De neushoorn', m:'Pietro Longhi, 1751'},
  xq:{t:'Winterlandschap met schaatsers', m:'Hendrick Avercamp, ca. 1608'},
  classic:{t:'De rokers', m:'Adriaen Brouwer, ca. 1636'}
};
const TN = {k:'', film:'', res:''};
const tnBeeld = k => `img/toneel/${k}.webp?v=1`;
const tnAan = () => !!(role && S && S.mode!=='bus' && TONEEL[S.mode] && ['play','result','sum','kb'].includes(S.phase));
// achtergrond: schilderij boven, houten tafel onder, met hetzelfde kaarslicht en dezelfde vonken als Bussen
function tnMode(){
  const on = tnAan(), k = on ? S.mode : '', b = document.body;
  b.classList.toggle('tn', on);
  if(k!==TN.k){
    if(TN.k) b.classList.remove('tn-' + TN.k); if(k) b.classList.add('tn-' + k); TN.k = k;
    const d = document.getElementById('bzbg'); if(d){ const o = d.querySelector('.tndoek'); if(o) o.remove(); if(k) d.insertAdjacentHTML('afterbegin', `<i class="tndoek" style="background-image:url(/${tnBeeld(k)})"></i>`); }
  }
  if(on && TN.film!==S.gid){ TN.film = S.gid; if(S.n<=1 && S.phase!=='result') tnFilm(k); }
}
// opening: het schilderij gaat open, met de naam van het spel eroverheen
function tnFilm(k){
  const T = TONEEL[k]; TN.tot = Date.now() + 1900;
  const i = new Image(); i.src = tnBeeld(k);
  const e = fxEl('tnfilm', `<i class="tnf-b" style="background-image:url(/${tnBeeld(k)})"></i><i class="tnf-l"></i><i class="tnf-r"></i><div class="tnf-t"><b>${esc(MODES[k].l)}</b><small>${esc(T.t)}<br>${esc(T.m)}</small></div>`, 2100);
  if(e){ sfx('bzveeg'); setTimeout(() => sfx('bzgoed'), 520); }
}
// uitslag van een ronde: vonken als je veilig bent, rode spetters als je drinkt
function tnRes(goed){
  if(!tnAan() || calm()) return;
  const el = document.querySelector('#app .me') , [x, y] = el ? bzMid(el) : [innerWidth / 2, innerHeight * .42];
  sfx(goed ? 'bzgoed' : 'bzfout'); bzKnal(x, Math.min(y, innerHeight * .6), goed ? 'goed' : 'fout', goed ? 54 : 30);
}

// veilinghamer: hout met koperen banden
const TNHAMER = `<svg class="tnham" viewBox="0 0 160 130" aria-hidden="true"><g class="h"><rect x="70" y="56" width="84" height="11" rx="5.5" fill="#8a5a2c"/><rect x="34" y="26" width="44" height="70" rx="7" fill="#6b3f1c"/><rect x="34" y="36" width="44" height="7" fill="#d9a441"/><rect x="34" y="79" width="44" height="7" fill="#d9a441"/><rect x="38" y="28" width="8" height="66" rx="4" fill="#fff" opacity=".16"/></g><rect x="22" y="108" width="70" height="14" rx="5" fill="#4a2a12"/><rect x="22" y="108" width="70" height="4" rx="2" fill="#d9a441"/></svg>`;
/* dobbelstenen die echt over tafel rollen: een 3D-kubus per steen, die landt op de plek van de steen in het scherm */
const TN_KANT = {1:'rotateY(0deg)', 2:'rotateY(-90deg)', 3:'rotateX(-90deg)', 4:'rotateX(90deg)', 5:'rotateY(90deg)', 6:'rotateY(180deg)'};
const TN_VLAK = {1:'rotateY(0deg)', 2:'rotateY(90deg)', 3:'rotateX(90deg)', 4:'rotateX(-90deg)', 5:'rotateY(-90deg)', 6:'rotateY(180deg)'};
function tnGooi(sel, ogen, ms, wacht){
  if(calm() || !document.body.animate) return;
  document.body.classList.add('tnrol');
  const klaar = () => document.body.classList.remove('tnrol');
  setTimeout(() => {
    const els = [...document.querySelectorAll(sel)].slice(0, ogen.length); if(!els.length) return klaar();
    const laag = fxEl('tnworp', '', ms + 60); if(!laag) return klaar();
    sfx('dice');
    els.forEach((el, i) => {
      const r = el.getBoundingClientRect(), z = r.width, n = ogen[i];
      const s = document.createElement('i'); s.className = 'tnsch'; s.style.cssText = `left:${r.left}px;top:${r.top}px;width:${z}px;height:${z}px`; laag.appendChild(s);
      const w = document.createElement('div'); w.className = 'tnkub'; w.style.cssText = `left:${r.left}px;top:${r.top}px;width:${z}px;height:${z}px;--z:${z/2}px`;
      w.innerHTML = [1,2,3,4,5,6].map(k => `<span style="transform:${TN_VLAK[k]} translateZ(${z/2}px)">${pips(k)}</span>`).join(''); laag.appendChild(w);
      const dx = (i ? 1 : -1) * rnd(120, 190), dy = innerHeight - r.top + 40, d = ms - 90 + i*70, T = `${TN_KANT[n]}`;
      const st = (x, y, sc, a, b) => `translate(${x}px,${y}px) scale(${sc}) rotateX(${a}deg) rotateY(${b}deg) rotateZ(${a/3}deg) ${T}`;
      w.animate([{transform:st(dx, dy, 1.7, 900, 720)}, {transform:st(dx*.45, dy*.12, 1.5, 480, 400), offset:.42, easing:'ease-in'}, {transform:st(dx*.24, 26, 1, 270, 250), offset:.6, easing:'ease-out'}, {transform:st(dx*.1, -26, 1.12, 120, 110), offset:.78, easing:'ease-in'}, {transform:st(0, 0, 1, 0, 0)}], {duration:d, fill:'both'});
      s.animate([{transform:`translate(${dx}px,${dy}px) scale(1.5)`, opacity:0}, {transform:`translate(${dx*.45+40}px,${dy*.12+70}px) scale(1.3)`, opacity:.3, offset:.42}, {transform:`translate(${dx*.24+6}px,34px)`, opacity:.8, offset:.6}, {transform:`translate(${dx*.1+20}px,22px) scale(1.1)`, opacity:.4, offset:.78}, {transform:'translate(5px,9px)', opacity:.8}], {duration:d, fill:'both'});
      setTimeout(() => sfx('bzplof'), d*.6); setTimeout(() => sfx('bzplof'), d);
    });
    setTimeout(klaar, ms);
  }, wacht || 0);
}
// tikken van het rad: even vaak als er een vak langs de wijzer gaat, dus steeds langzamer
function tnTik(n, al){
  const f = (a, b, t) => 3*(1-t)*(1-t)*t*a + 3*(1-t)*t*t*b + t*t*t, duur = 3800, vak = 6*n; let vorig = 0, laatst = -99;
  for(let i=1;i<=400;i++){ const t = i/400, x = f(.12, .22, t)*duur, k = Math.floor(f(.8, 1, t)*vak); if(k>vorig){ vorig = k; if(x - laatst > 55 && x > al){ laatst = x; setTimeout(() => { sfx('tick'); const p = document.querySelector('.pointer'); if(p && p.animate) p.animate([{transform:'translateX(-50%) rotate(-16deg)'}, {transform:'translateX(-50%)'}], 110); }, x - al); } } }
  setTimeout(() => { const w = document.querySelector('.wheelwrap'); if(w){ sfx('bzgoed'); const [x, y] = bzMid(w); bzKnal(x, y, 'goed', 40); } }, Math.max(0, duur - al));
}
// na elke tekenbeurt: ruimte voor het schilderij en de momenten van dit spel
function tnFx(a){
  if(!tnAan()) return;
  const r = S.phase==='play' && S.r, res = S.phase==='result' && S.res, open = Math.max(0, (TN.tot || 0) - Date.now());
  tnRuimte(a);
  const v = r && a.querySelectorAll('.vworp:not(.kies) .vdie');
  if(r && r.type==='vals' && r.stage==='gooi' && !r.keus[myId] && r.roll[myId] && v.length===2 && bzOnce('vd'+S.gid+S.n)) tnGooi('#app .vworp .vdie', r.roll[myId], 1250, open);
  const b = r && a.querySelector('.br.pend'); if(b && bzOnce('br'+b.dataset.brk)) tnGooi('#app .br .die', [+b.querySelector('.die').dataset.v], BR_ROLL);
  const w = r && a.querySelector('.wheel'); if(w && bzOnce('wl'+S.gid+r.t0)) tnTik(r.ids.length, Math.max(0, hnow() - r.t0));
  const st = res && res.revealAt && res.revealAt > hnow() && a.querySelector('.bstage');
  if(st && bzOnce('st'+res.revealAt)){
    const rest = res.revealAt - hnow();
    if(st.querySelector('.tnham')) [.2, .5, .8].forEach(k => setTimeout(() => sfx('bzplof'), rest*k)); else sfx('bzspan');
  }
}
// het spel schuift omlaag als er plek over is, zodat je het schilderij echt ziet
function tnRuimte(a){
  const kop = a.querySelector('.rhead'), bar = document.getElementById('bar'); if(!kop || S.mode==='bord' || S.mode==='vier' || document.activeElement && document.activeElement.tagName==='INPUT') return;
  const nu = parseFloat(getComputedStyle(a).getPropertyValue('--tnr')) || 0, e = [...a.children].filter(x => x.offsetHeight).pop(); if(!e) return;
  const eind = e.getBoundingClientRect().bottom + scrollY, vrij = (bar && bar.offsetHeight ? innerHeight - bar.offsetHeight : innerHeight - 20) - eind + nu;
  a.style.setProperty('--tnr', Math.max(0, Math.min(S.phase==='play' ? 190 : 110, innerHeight*.23, vrij - 14)).toFixed(0) + 'px');
}
