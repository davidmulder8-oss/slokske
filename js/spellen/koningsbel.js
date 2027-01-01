'use strict';
/* ---------- Koningsbel ----------
   De host opent het Hof op de server (/hof-start). Daarna belt de server zelf op willekeurige momenten, ook als alle telefoons op zak zitten.
   Elke telefoon onthoudt het potje (store 'hof') en vraagt de stand op als de app open is. Zo werkt het ook als je via de melding binnenkomt. */
const KB = {d:null, t:null};
const kbInfo = () => { const k = store.get('hof'); return k && k.g && Date.now() < k.tot + 3 * 3600e3 ? k : null; };
const kbTijd = t => new Date(t).toLocaleTimeString('nl-NL', {hour:'2-digit', minute:'2-digit'});
function kbStart(){
  S.phase = 'kb'; S.kb = {wacht:1}; push();
  const leden = S.players.filter(p => p.on).map(p => ({tk:p.id===myId ? TOKEN : Object.keys(H.tokens).find(t => H.tokens[t]===p.id), nm:p.name, rij:p.drive ? 1 : 0})).filter(l => l.tk);
  fetch(ACC_API + '/hof-start', {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({tk:TOKEN, uur:S.set.kbu || 2, vaak:S.set.kbv==='vaak' ? 1 : 0, leden})})
    .then(r => r.json()).then(d => { if(!d.ok) throw 0; S.kb = {g:d.g, tot:d.tot}; push(); kbZet(); render(); })
    .catch(() => { S.phase = 'lobby'; S.kb = null; push(); toast('Het Hof kon niet open. Probeer het zo nog eens'); render(); });
}
function kbZet(){
  if(!(S && S.phase==='kb' && S.kb && S.kb.g)) return;
  const k = kbInfo(); if(!k || k.g!==S.kb.g){ store.set('hof', {g:S.kb.g, tot:S.kb.tot}); KB.d = null; kbPoll(); }
}
async function kbOp(op){
  const k = kbInfo(); if(!k || !TOKEN) return null;
  try{
    const r = await fetch(ACC_API + '/hof', {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({g:k.g, tk:TOKEN, op})});
    const d = await r.json();
    if(d.err==='weg' || d.err==='nee'){ store.del('hof'); KB.d = null; ui.kbOpen = 0; render(); return null; }
    if(d.ok){ KB.d = d; if(d.tot!==k.tot) store.set('hof', {g:k.g, tot:d.tot}); kbCheck(d); render(); }
    return d;
  }catch(e){ return null; }
}
function kbPoll(){
  clearTimeout(KB.t); if(!kbInfo()) return;
  KB.t = setTimeout(kbPoll, 15000);
  if(!document.hidden && TOKEN) kbOp('stand');
}
function kbOk(){ kbOp('ok'); }
// een nieuw bevel: wie geroepen is ziet het nog een kwartier, de rest alleen als het net gebeurt
function kbCheck(d){
  const b = d.bev[d.bev.length - 1]; if(!b || b.at===BV.seen) return;
  const mij = b.i===d.ik, age = Date.now() - b.at;
  BV.seen = b.at;
  if(mij ? (b.ok || age > 900000 || store.get('bvSeen')===b.at) : age > 45000) return;
  bevelShow({at:b.at, k:'atje', x:5, nm:d.leden[b.i].nm, mij, kb:1});
}
document.addEventListener('visibilitychange', () => { if(!document.hidden && kbInfo()) kbPoll(); });
setTimeout(kbPoll, 1200);
function kbBanner(){
  const k = kbInfo(); if(!k || Date.now() > k.tot) return '';
  return `<button class="kbban" data-a="kbOpen">${ic('crown')}<span><b>Het Hof is open</b><small>Koningsbel tot ${kbTijd(k.tot)}. Kijk wie er geroepen is</small></span><i>${ic('right')}</i></button>`;
}
function kbMeldKnop(){
  return pushAanStaat() ? `<div class="bvmeld aan">${ic('check')}<span><b>Jouw meldingen staan aan</b><small>De Koning kan je bellen, ook als je telefoon op zak zit</small></span></div>`
    : `<button class="bvmeld" data-a="bevelMeld">${ic('crown')}<span><b>Zet meldingen aan</b><small>Anders kan de Koning je niet bellen</small></span></button>`;
}
const kbAppKnop = () => isApp() ? '' : `<button class="hlink kbinst" data-a="instOpen">${ic('info')}<span><b>Zet Slokske als app op je telefoon</b><small>Stap voor stap, voor iPhone en Android</small></span><i>${ic('right')}</i></button>`;
function kbMeld(){
  const wie = S.players.filter(p => p.on), aan = p => p.id===myId ? pushAanStaat() : !!p.pu;
  return `<h3>Koningsbel</h3><p class="hint">Iedereen zet meldingen aan. Dan kan de Koning je bellen, ook als je telefoon op zak zit.</p>
    ${kbMeldKnop()}${kbAppKnop()}
    <div class="kbwie">${wie.map(p => `<span class="${aan(p) ? 'aan' : ''}">${ic(aan(p) ? 'check' : 'cross')}${esc(p.name)}</span>`).join('')}</div>`;
}
function kbLobby(){
  const s = S.set, u = s.kbu || 2, v = s.kbv || 'soms';
  return `<h3>Hoe lang is het Hof open</h3><div class="seg">${[1, 2, 4].map(n => `<button class="${u===n ? 'on' : ''}" data-a="set" data-k="kbu" data-v="${n}">${n} uur</button>`).join('')}</div>
    <h3>Hoe vaak belt de Koning</h3><div class="seg">${[['soms', 'Soms'], ['vaak', 'Vaak']].map(([k, l]) => `<button class="${v===k ? 'on' : ''}" data-a="set" data-k="kbv" data-v="${k}">${l}</button>`).join('')}</div>
    <p class="hint">${v==='vaak' ? 'Ongeveer elke 5 tot 12 minuten' : 'Ongeveer elke 12 tot 25 minuten'} belt de Koning iemand voor een atje. Wie nog moet rijden, wordt nooit gebeld.</p>`;
}
function viewKb(){
  if(role && S && S.kb && S.kb.wacht) return `<section class="kb"><div class="kbhero"><img src="img/bevel-atje.jpg?v=1" alt=""><div class="kbtx"><small>Koningsbel</small><h2>Het Hof gaat open</h2><p>Even geduld</p></div></div></section>`;
  const d = KB.d, k = kbInfo() || (S && S.kb) || {};
  const klaar = d ? !!d.klaar : Date.now() > (k.tot || 0), host = d ? !!d.host : role==='host';
  const leden = d ? d.leden.map((l, i) => Object.assign({i}, l)).sort((a, b) => b.n - a.n || a.nm.localeCompare(b.nm)) : [];
  const bev = d ? d.bev.slice().reverse() : [];
  return `<section class="kb">
    <div class="kbhero"><img src="img/bevel-atje.jpg?v=1" alt=""><div class="kbtx"><small>Koningsbel</small><h2>${klaar ? 'Het Hof is gesloten' : 'Het Hof is open'}</h2>
      <p>${klaar ? 'De Koning belt vanavond niemand meer. Proost' : `Tot ${kbTijd(k.tot)}. Stop je telefoon weg. Belt de Koning jou, open dan de melding en doe je atje`}</p></div></div>
    ${klaar ? '' : kbMeldKnop() + kbAppKnop()}
    <h3>Geroepen</h3>
    <div class="kblist">${leden.map(l => `<div class="kbrow ${l.i===d.ik ? 'mij' : ''}"><b>${esc(l.nm)}</b><span>${l.rij ? 'Rijdt, wordt niet gebeld' : l.n===1 ? '1 atje' : l.n + ' atjes'}</span></div>`).join('') || '<p class="hint">Even de stand ophalen</p>'}</div>
    ${bev.length ? `<h3>Bevelen</h3><div class="kblog">${bev.map(b => `<div><time>${kbTijd(b.at)}</time><span>${esc(d.leden[b.i].nm)} doet een atje</span>${b.ok ? `<i class="ok">${ic('check')}Uitgevoerd</i>` : b.i===d.ik ? `<button class="mini" data-a="kbZie" data-v="${b.at}">Bekijk</button>` : '<i>Nog niet gemeld</i>'}</div>`).join('')}</div>`
      : klaar ? '' : '<p class="hint">Nog niemand gebeld. De eerste keer is binnen een paar minuten.</p>'}
    ${host && !klaar ? `<button class="btn cream" data-a="kbNu">${ic('crown')} Laat de Koning nu bellen</button><button class="btn ghost" data-a="kbStop">Hof sluiten</button>` : ''}
    ${role==='host' && klaar ? `<button class="btn" data-a="toLobby">${ic('home')} Terug naar de lobby</button>` : ''}
    ${!role ? `<button class="btn ghost" data-a="kbDicht">Terug</button>` : ''}
  </section>`;
}

