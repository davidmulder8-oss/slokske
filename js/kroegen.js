'use strict';
/* Slokske Kroegen. Alleen kroegen die betaald hebben. Nooit voorbeelden of verzonnen kroegen.
   Een kroeg erbij? Zet een regel in de juiste stad:
   {stad:'Naam van de stad', kroegen:[
     {naam:'', adres:'Straat 1, Plaats', spel:'Bussen', wat:'Wat de groep hier doet.', x:46, y:44},
   ]},
   adres gaat naar Google Maps, x en y is de plek op de tekening (10 tot 90). Kies een gratis spel.
   Opgezegd? Haal de regel weg. Vanaf 4 kroegen in een stad verschijnt de tocht. */
const STEDEN = [
];
(() => {
  const $ = i => document.getElementById(i), el = (t, c, x) => { const e = document.createElement(t); if(c) e.className = c; if(x) e.textContent = x; return e; };
  const maps = 'https://www.google.com/maps/', q = encodeURIComponent;
  $('leeg').hidden = STEDEN.length > 0; $('tocht').hidden = !STEDEN.length;
  if(!STEDEN.length) return;
  let S = STEDEN[0], st = {}; try{ st = JSON.parse(localStorage.getItem('slokske-tocht') || '{}'); }catch(e){}
  const klaar = n => (st[S.stad] || []).includes(n);
  const bewaar = () => { try{ localStorage.setItem('slokske-tocht', JSON.stringify(st)); }catch(e){} };
  function teken(){
    const K = S.kroegen, tocht = K.length >= 4, n = K.filter(k => klaar(k.naam)).length;
    $('stad').textContent = (tocht ? 'Stadstocht ' : 'Kroegen in ') + S.stad;
    $('stand').textContent = tocht && n === K.length ? 'Tocht gehaald' : n + ' van ' + K.length + ' stempels';
    $('steden').hidden = STEDEN.length < 2;
    $('steden').replaceChildren(...STEDEN.map(s => { const b = el('button', 'knop stil', s.stad); b.setAttribute('aria-pressed', s === S); b.onclick = () => { S = s; teken(); }; return b; }));
    const pad = K.map((k, i) => { if(!i) return `M${k.x} ${k.y}`; const p = K[i-1], s = i % 2 ? 7 : -7; return `Q${(p.x+k.x)/2 + s*.6} ${(p.y+k.y)/2 + s} ${k.x} ${k.y}`; }).join('');
    const huis = [[25,17],[31,31],[44,19],[60,16],[63,46],[89,48],[29,46],[29,89],[53,89],[60,64],[13,83]].map(([x, y], i) => `<g transform="translate(${x} ${y})"><path d="M-3 3v-5l3-3.4 3 3.4v5z" fill="${i%3 ? '#d9c08d' : '#c9a56b'}"/><path d="M-3.8-1.6 0-6l3.8 4.4" fill="none"/><path d="M-1 3V.4h2V3"/></g>`).join('');
    $('plattegrond').innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><path class="water" d="M-4 74C12 70 10 50 4 34S14 8 30-4M58 104C66 92 86 98 104 76"/><g class="huizen">${huis}</g>${tocht ? `<path class="pad" d="${pad}"/>` : ''}</svg>`;
    K.forEach((k, i) => { const a = el('a', 'punt' + (klaar(k.naam) ? ' af' : ''), klaar(k.naam) ? '✓' : String(i + 1)); a.href = '#stop' + i; a.style.left = k.x + '%'; a.style.top = k.y + '%'; a.setAttribute('aria-label', 'Stop ' + (i + 1) + ', ' + k.naam); $('plattegrond').append(a); });
    $('stops').replaceChildren(...K.map((k, i) => {
      const li = el('li', klaar(k.naam) ? 'af' : ''); li.id = 'stop' + i;
      const d = el('div'); d.append(el('h3', '', k.naam), el('b', 'spel', k.spel), el('p', '', k.wat));
      const m = el('a', '', 'Google Maps'); m.href = maps + 'search/?api=1&query=' + q(k.naam + ', ' + k.adres); m.target = '_blank'; m.rel = 'noopener';
      const b = el('button', 'stempel', klaar(k.naam) ? 'Gespeeld' : 'Geef stempel'); b.type = 'button'; b.setAttribute('aria-pressed', klaar(k.naam)); b.setAttribute('aria-label', 'Stempel voor ' + k.naam);
      b.onclick = () => { const L = st[S.stad] || []; st[S.stad] = klaar(k.naam) ? L.filter(x => x !== k.naam) : [...L, k.naam]; bewaar(); teken(); document.querySelectorAll('.stempel')[i].focus(); };
      const r = el('div', 'acties'); r.append(m, b); li.append(d, r); return li;
    }));
    const A = K.map(k => k.naam + ', ' + k.adres);
    $('route').hidden = !tocht;
    $('route').href = maps + 'dir/?api=1&travelmode=walking&origin=' + q(A[0]) + '&destination=' + q(A[A.length-1]) + '&waypoints=' + q(A.slice(1, -1).join('|'));
  }
  $('opnieuw').onclick = () => { delete st[S.stad]; bewaar(); teken(); };
  teken();
})();
// lokaal testen: Hertogen draait dan op poort 8194
if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) document.querySelectorAll('.hertogen').forEach(a => { a.href = a.href.replace('https://speelhertogen.nl', 'http://localhost:8194'); });
