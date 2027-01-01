'use strict';
/* ---------- De hofspellen: Het Hof, De Schatkist en De Veiling ---------- */
const NEWG = {};

/* Het Hof: geschenken voor de koning. Iedereen heeft geheime geschenken (goud, bier, kip, gif).
   Om de beurt geef je de koning een gesloten geschenk en zeg je wat het is. Liegen mag.
   De koning neemt het aan of gooit je in de kerker. Wie 5 gunsten heeft, wordt de nieuwe koning. */
const HOF_G = {goud:{l:'Goud', w:2, art:'hof/g-goud'}, wijn:{l:'Bier', w:1, art:'hof/g-bier'}, kip:{l:'Gebraden kip', w:1, art:'hof/g-kip'}, gif:{l:'Gif', w:0, art:'hof/g-gif'}};
const HOF_KROON = 5, HOF_HAND = 4, HOF_VID = 10300;
const hofCardNew = () => Math.random() < .22 ? 'gif' : pick(['goud','wijn','wijn','kip','kip']);
function hofStart(){
  const ids = shuffle(active().map(p => p.id)), hand = {};
  ids.forEach(id => hand[id] = Array.from({length:HOF_HAND}, hofCardNew));
  S.hof = {king:ids[0], order:ids.slice(1).concat(ids[0]), i:0, g:{}, hand, kroon:{[ids[0]]:1}};
  S.total = Math.min(15, ids.length * 3);
  nextRound();
}
function makeHof(ids, t0){
  const T = S.hof;
  if(!S.players.some(p => p.id===T.king)) T.king = ids[0];  // even offline blijft koning; alleen weg uit het spel geeft een nieuwe koning
  ids.forEach(id => { if(!T.hand[id]) T.hand[id] = Array.from({length:HOF_HAND}, hofCardNew); if(!T.order.includes(id)) T.order.push(id); });
  const givers = T.order.filter(id => ids.includes(id) && id!==T.king);
  const giver = givers[T.i++ % givers.length];
  return {type:'hof', ids, ans:{}, t0, king:T.king, giver, stage:'give', card:null, claim:null, verdict:null, dl:t0 + 60000, log:nm(giver) + ' brengt koning ' + nm(T.king) + ' een geschenk'};
}
function hofTick(r, now){
  if(now >= r.dl){ if(r.stage==='judge') r.verdict = 'in'; endRound(); return 1; }
  return 2;
}
function hofAnswer(id, m, r){
  if(m.v==='give' && r.stage==='give' && (id===r.giver || (id===myId && proxy()))){
    const hand = S.hof.hand[r.giver], i = m.i | 0;
    if(!hand || i < 0 || i >= hand.length || !['goud','wijn','kip'].includes(m.c)) return;
    r.card = hand.splice(i, 1)[0]; hand.push(hofCardNew());
    r.claim = m.c; r.stage = 'judge'; r.dl = Date.now() + 45000; push(); return;
  }
  if(m.v==='judge' && r.stage==='judge' && (id===r.king || (id===myId && proxy()))){ r.verdict = m.ok ? 'in' : 'kerker'; endRound(); }
}
function hofResult(r, res, D, G){
  const T = S.hof, gv = r.giver, k = r.king;
  const eerlijk = !!r.card && r.card===r.claim;
  let note = '', gain = 0;
  if(!r.card){ D(gv, 1, 'Te laat met je geschenk'); note = nm(gv) + ' bracht niets mee en drinkt 1 slok.'; }
  else if(r.verdict==='in'){
    gain = HOF_G[r.claim].w; T.g[gv] = (T.g[gv] || 0) + gain;
    if(r.card==='gif'){ D(k, 3, 'Gif aangenomen'); note = 'Het was gif. ' + nm(k) + ' drinkt 3 slokken en ' + nm(gv) + ' krijgt toch ' + gain + (gain > 1 ? ' gunsten.' : ' gunst.'); }
    else note = nm(gv) + ' krijgt ' + gain + (gain > 1 ? ' gunsten' : ' gunst') + (eerlijk ? '.' : '. En het was niet eens ' + HOF_G[r.claim].l.toLowerCase() + '.');
  } else {
    if(!eerlijk){ const n = r.card==='gif' ? 3 : 2; D(gv, n, 'Betrapt op liegen'); note = 'Betrapt. ' + nm(gv) + ' loog en drinkt ' + n + ' slokken.'; }
    else { D(k, 2, 'Een eerlijke onderdaan in de kerker'); gain = 1; T.g[gv] = (T.g[gv] || 0) + 1; note = nm(gv) + ' was eerlijk. ' + nm(k) + ' drinkt 2 slokken en ' + nm(gv) + ' krijgt 1 gunst.'; }
  }
  if((T.g[gv] || 0) >= HOF_KROON){
    T.king = gv; T.g[gv] = 0; T.kroon[gv] = (T.kroon[gv] || 0) + 1; res.newKing = gv;
    G(gv, 3, 'Nieuwe koning'); D(k, 2, 'Van de troon gestoten');
    note += ' ' + nm(gv) + ' heeft ' + HOF_KROON + ' gunsten en is de nieuwe koning.';
  }
  Object.assign(res, {mini:true, giver:gv, king:k, card:r.card, claim:r.claim, verdict:r.verdict, eerlijk, gain, note,
    board:r.ids.map(id => ({id, g:T.g[id] || 0, k:T.kroon[id] || 0, nu:id===T.king})).sort((a, b) => b.nu - a.nu || b.g - a.g)});
  if(r.card && r.verdict==='in'){ res.vid = r.card==='gif' ? 'hof-gif' : 'hof-goed'; res.vidAt = Date.now(); res.revealAt = res.vidAt + HOF_VID; }
  else res.revealAt = Date.now() + 2200;
}

/* De Schatkist: om de beurt roof je goud. Elke greep is goud of een wachter.
   Na één wachter mag je door, bij de tweede ben je betrapt: buit weg en drinken. Stop op tijd en berg je goud op. */
function kistStart(){
  const ids = shuffle(active().map(p => p.id));
  S.kist = {order:ids, i:0, gold:{}};
  S.total = Math.min(15, ids.length * 3);
  nextRound();
}
function makeKist(ids, t0){
  const T = S.kist; ids.forEach(id => { if(!T.order.includes(id)) T.order.push(id); });
  const ord = T.order.filter(id => ids.includes(id)), who = ord[T.i++ % ord.length];
  return {type:'kist', ids, ans:{}, t0, who, tiles:[], loot:0, guards:0, stage:'raid', dl:t0 + 90000, log:nm(who) + ' sluipt de schatkist in'};
}
function kistDraw(){
  const x = Math.random();
  if(x < .2) return {k:'w'};
  if(x < .62) return {k:'g', n:1};
  if(x < .86) return {k:'g', n:2};
  if(x < .97) return {k:'g', n:3};
  return {k:'j', n:5};
}
function kistTick(r, now){ if(now >= r.dl){ endRound(); return 1; } return 2; }
function kistAnswer(id, m, r){
  if(r.stage!=='raid' || !(id===r.who || (id===myId && proxy()))) return;
  if(m.v==='grab'){
    const t = kistDraw(); r.tiles.push(t); r.dl = Date.now() + 60000;
    if(t.k==='w'){ r.guards++; if(r.guards >= 2){ r.stage = 'caught'; endRound(); return; } }
    else r.loot += t.n;
    push(); return;
  }
  if(m.v==='stop'){ r.stage = 'bank'; endRound(); }
}
function kistResult(r, res, D, G){
  const T = S.kist, caught = r.stage==='caught';
  let note;
  if(caught){ D(r.who, 3, 'Betrapt door de wachter'); note = 'De wachter heeft ' + nm(r.who) + ' te pakken. ' + r.loot + ' goud kwijt en 3 slokken.'; }
  else {
    T.gold[r.who] = (T.gold[r.who] || 0) + r.loot;
    note = r.loot ? nm(r.who) + ' bergt ' + r.loot + ' goud op.' : r.tiles.length ? nm(r.who) + ' stopt met lege handen.' : nm(r.who) + ' durfde niks te pakken.';
    if(r.loot >= 8){ G(r.who, 2, 'Gouden buit'); note += ' Een flinke buit: 2 slokken uitdelen.'; }
    if(!r.tiles.length){ D(r.who, 1, 'Te bang voor de schatkist'); note += ' Lafaard: 1 slok.'; }
  }
  const board = r.ids.map(id => ({id, n:T.gold[id] || 0})).sort((a, b) => b.n - a.n);
  if(S.n >= S.total && board.length > 1){
    const top = board[0].n, bot = board[board.length - 1].n;
    res.rijk = board.filter(x => x.n===top).map(x => x.id); res.arm = top===bot ? [] : board.filter(x => x.n===bot).map(x => x.id);
    res.rijk.forEach(id => G(id, 5, 'Rijkste dief van het rijk'));
    res.arm.forEach(id => D(id, 3, 'Armste dief van het rijk'));
  }
  Object.assign(res, {mini:true, who:r.who, tiles:r.tiles, loot:r.loot, caught, note, board});
}

/* De Veiling: de koning veilt elke ronde een gunst. Iedereen biedt in het geheim 0 tot 5 slokken.
   Het hoogste bod wint en drinkt het bod. Gelijk hoogste bod: allebei drinken, niemand wint.
   Aan het eind wint wie de meeste punten aan gunsten heeft. */
const VEIL_C = [
  {k:'vrij', l:'Vrijbrief', d:'Bewaar hem. Je volgende bod hoef je niet te drinken', p:1, art:'bd-kans'},
  {k:'beker', l:'Gouden beker', d:'Deel meteen 4 slokken uit', p:1, art:'bd-trofee'},
  {k:'wet', l:'Koninklijke wet', d:'Maak meteen een regel. Wie hem breekt, drinkt 1 slok', p:1, art:'bd-duel'},
  {k:'nar', l:'De nar', d:'Kies iemand die meteen een opdracht van jou doet', p:1, art:'bd-chaos'},
  {k:'juweel', l:'Kroonjuweel', d:'Doet niks, maar telt aan het eind voor 2 punten', p:2, art:'crown'},
  {k:'schild', l:'Schildknaap', d:'Iedereen behalve jij drinkt meteen 1 slok', p:1, art:'npc-portier'}
];
const veilCard = k => VEIL_C.find(c => c.k===k) || VEIL_C[0];
function veilStart(){
  S.veil = {hand:{}, vrij:{}};
  S.total = Math.min(10, Math.max(6, active().length * 2));
  nextRound();
}
function makeVeil(ids, t0){
  const c = draw('veil', VEIL_C);
  return {type:'veil', ids, ans:{}, t0, card:c.k, bids:{}, dl:t0 + 25000, log:'De koning veilt: ' + c.l};
}
const veilPts = id => ((S.veil && S.veil.hand[id]) || []).reduce((t, k) => t + veilCard(k).p, 0);
function veilTick(r, now){
  const el = r.ids.filter(id => (P(id) || {}).on);
  if(now >= r.dl || el.every(id => r.bids[id]!=null)){ endRound(); return 1; }
  return 2;
}
function veilAnswer(id, m, r){
  if(m.v!=='bid' || r.bids[id]!=null || !r.ids.includes(id)) return;
  const n = Math.max(0, Math.min(5, m.n | 0)); r.bids[id] = n; r.ans[id] = 1; push();
}
function veilResult(r, res, D, G){
  const T = S.veil, c = veilCard(r.card);
  const bids = r.ids.map(id => ({id, n:r.bids[id]==null ? 0 : r.bids[id], none:r.bids[id]==null})).sort((a, b) => b.n - a.n);
  const max = bids.length ? bids[0].n : 0, top = bids.filter(x => x.n===max).map(x => x.id);
  const pay = (id, n, why) => { if(!n) return; if(T.vrij[id]){ T.vrij[id]--; res.vrij = (res.vrij || []).concat(id); return; } D(id, n, why); };
  let win = null, note;
  if(!max) note = 'Niemand bood iets. De koning houdt ' + c.l.toLowerCase() + ' zelf.';
  else if(top.length > 1){ top.forEach(id => pay(id, max, 'Gelijk hoogste bod')); note = 'Gelijk hoogste bod van ' + max + '. ' + top.map(nm).join(' en ') + ' drinken allebei en niemand krijgt de gunst.'; }
  else {
    win = top[0]; pay(win, max, 'Bod op ' + c.l); (T.hand[win] = T.hand[win] || []).push(c.k);
    note = nm(win) + ' koopt ' + c.l.toLowerCase() + ' voor ' + max + (max > 1 ? ' slokken.' : ' slok.');
    if(c.k==='vrij') T.vrij[win] = (T.vrij[win] || 0) + 1;
    if(c.k==='beker') G(win, 4, 'Gouden beker');
    if(c.k==='schild') r.ids.filter(id => id!==win).forEach(id => D(id, 1, 'Schildknaap van ' + nm(win)));
    if(c.k==='wet') note += ' ' + nm(win) + ' maakt nu een regel. Wie hem breekt, drinkt 1 slok.';
    if(c.k==='nar') note += ' ' + nm(win) + ' kiest nu iemand die een opdracht moet doen.';
  }
  const board = r.ids.map(id => ({id, p:veilPts(id), h:(T.hand[id] || []).slice(), v:T.vrij[id] || 0})).sort((a, b) => b.p - a.p);
  if(S.n >= S.total && board.length && board[0].p){
    res.champ = board.filter(x => x.p===board[0].p).map(x => x.id);
    res.champ.forEach(id => G(id, 5, 'Gunsteling van de koning'));
  }
  Object.assign(res, {mini:true, card:c.k, bids, max, win, note, board});
  res.revealAt = Date.now() + 2200;
}

Object.assign(NEWG, {
  hof:{l:'Het Hof', e:ic('crown'), min:3, start:hofStart, make:makeHof, tick:hofTick, ans:hofAnswer, res:hofResult, view:r => viewHof(r), rv:res => hofResView(res),
    prim:r => r.stage==='give' ? ['stopTime', 'Beurt overslaan'] : null,
    hint:'Eén speler is koning. De rest brengt om de beurt een gesloten geschenk en zegt wat erin zit. Liegen mag. De koning neemt het aan of gooit je in de kerker. Wie 5 gunsten heeft, wordt koning. Minimaal 3 spelers.'},
  kist:{l:'De Schatkist', e:ic('star'), min:2, start:kistStart, make:makeKist, tick:kistTick, ans:kistAnswer, res:kistResult, view:r => viewKist(r), rv:res => kistResView(res),
    prim:() => ['stopTime', 'Beurt stoppen'],
    hint:'Om de beurt sluip je de schatkist in. Elke greep is goud of een wachter. Bij de tweede wachter ben je betrapt. Stop op tijd en berg je goud op. Rijkste dief wint. Minimaal 2 spelers.'},
  veil:{l:'De Veiling', e:ic('trophy'), min:2, start:veilStart, make:makeVeil, tick:veilTick, ans:veilAnswer, res:veilResult, view:r => viewVeil(r), rv:res => veilResView(res),
    prim:() => ['stopTime', 'Veiling sluiten'],
    hint:'De koning veilt elke ronde een gunst met een eigen kracht. Iedereen biedt in het geheim 0 tot 5 slokken. Het hoogste bod wint en drinkt. Meeste gunsten aan het eind wint. Minimaal 2 spelers.'}
});



/* ---------- De hofspellen: schermen ---------- */
const gcardH = (k, cls='', act='') => { const g = HOF_G[k]; return `<button class="hgift ${k} ${cls}" ${act}><img src="img/${g.art}.webp" alt=""><b>${g.l}</b></button>`; };
const hofPips = n => `<i class="hofg">${[...Array(HOF_KROON)].map((_, i) => `<em class="${i < n ? 'on' : ''}"></em>`).join('')}</i>`;
function hofBar(r){
  const me = S.hof.g[myId] || 0;
  return `<div class="hofbar">${av(r.king)}<span><small>Koning</small><b>${esc(nm(r.king))}</b></span>${r.king===myId ? '' : hofPips(me)}</div>`;
}
// de route als acht uithangborden: geweest, nu, nog te gaan
const krRoute = k => `<div class="kr-route" aria-label="Kroeg ${k + 1} van ${KR_N}">${Array.from({length:KR_N}, (_, i) => `<i class="${i < k ? 'w' : i===k ? 'nu' : ''}"></i>`).join('')}</div>`;
const krRegels = (K, open) => `<ol class="kr-regels ${open ? '' : 'dicht'}">${K.r.map(t => `<li>${open ? esc(t) : 'Geheim'}</li>`).join('')}</ol>`;
const krStempels = n => `<span class="kr-st">${Array.from({length:KR_N}, (_, i) => `<i class="${i < n ? 'on' : ''}">${i < n ? ic('beer') : ''}</i>`).join('')}</span>`;
function viewKroeg(r){
  const K = krAt(r);
  let h = head(`${ic('beer')} Kroeg ${r.k + 1} van ${KR_N}`, r) + krRoute(r.k);
  if(r.stage==='in') return h + `<div class="kr-bord"><img class="kr-bg" src="img/${K.bg}.webp" alt=""><img class="kr-baas" src="img/${K.baas}.webp" alt=""><span><small>Welkom in</small><b>${esc(K.n)}</b></span></div>
    <h3 class="kr-h">De huisregels</h3>${krRegels(K, true)}<p class="hint center">Onthoud ze goed. Zo meteen zijn ze geheim en moet je je er gewoon aan houden.</p>`;
  if(r.stage==='blik'){
    const V = KROEGEN[r.vk], mine = r.pick[myId];
    h += `<div class="kr-blik"><small>Terugblik</small><b>Welke regel hoorde bij ${esc(V.n)}?</b></div>`;
    if(!r.ids.includes(myId)) return h + waitBox('Je kijkt mee', 'Volgende kroeg doe je mee.');
    h += `<div class="kr-opts">${r.opts.map((t, i) => `<button class="btn ${mine===i ? 'cream' : 'ghost'}" data-a="kroegBlik" data-v="${i}" ${mine!=null ? 'disabled' : ''}>${esc(t)}</button>`).join('')}</div>`;
    return h + (mine!=null ? `<p class="hint center">Gekozen. Wachten op de rest.</p>` : `<p class="hint center">Fout of geen antwoord: ${r.k >= 5 ? 2 : 1} ${r.k >= 5 ? 'slokken' : 'slok'}</p>`) + countLine(r);
  }
  const spiek = !!r.spiek[myId];
  h += `<div class="kr-op">${r.who ? `<div class="kr-who">${av(r.who, 'lg')}<span><small>${r.who===myId ? 'Jij bent aan de beurt' : 'Aan de beurt'}</small><b>${esc(nm(r.who))}</b></span></div>` : `<small class="kr-tafel">De hele tafel</small>`}<b class="kr-optxt">${esc(r.op)}</b></div>`;
  h += `<div class="kr-geheim"><div class="kr-gh"><span><small>${esc(K.n)}</small><b>${spiek ? 'De huisregels' : 'Weet je de huisregels nog?'}</b></span>${spiek ? '' : `<button class="btn ghost sm" data-a="kroegSpiek">Spiek · ${KR_SPIEK} slokken</button>`}</div>${krRegels(K, spiek)}</div>`;
  if(r.ids.includes(myId)){
    const others = r.ids.filter(id => id!==myId);
    h += `<button class="btn cream kr-betbtn" data-a="kroegBetOpen">${ic('target')} Betrapt!</button>`;
    if(ui.kbet) h += `<div class="kr-betlist"><small>Wie brak een regel?</small>${others.map(id => { const al = r.bet.some(b => b.by===myId && b.who===id); return `<button class="kr-betp" data-a="kroegBet" data-id="${id}" ${al ? 'disabled' : ''}>${av(id)}<span>${esc(nm(id))}</span>${al ? '<i>Al betrapt</i>' : ''}</button>`; }).join('')}</div>`;
  }
  if(r.bet.length) h += `<div class="kr-log">${r.bet.slice(-6).reverse().map(b => `<span>${esc(nm(b.by))} betrapt <b>${esc(nm(b.who))}</b></span>`).join('')}</div>`;
  return h;
}
function kroegResView(res){
  const K = KROEGEN[res.kr] || KROEGEN[0];
  let h = '';
  if(res.stage==='in') h += `<div class="kr-bord sm"><img class="kr-baas" src="img/${K.baas}.webp" alt=""><span><small>De regels zijn weg</small><b>${esc(K.n)}</b></span></div>`;
  if(res.stage==='op'){
    h += `<p class="sub center kr-optxt sm">${res.who ? esc(nm(res.who)) + ': ' : ''}${esc(res.op)}</p>`;
    if(res.bet.length) h += `<h3>Betrapt</h3><div class="dl">${res.bet.map(x => `<div class="row">${av(x.id)}<div class="nm">${esc(nm(x.id))}<small>door ${x.by.map(id => esc(nm(id))).join(', ')}</small></div><div class="n disp" style="color:var(--red)">${x.n}</div></div>`).join('')}</div>`;
    if(res.spiek.length) h += `<h3>Gespiekt</h3><p class="sub">${res.spiek.map(id => esc(nm(id))).join(', ')} ${res.spiek.length > 1 ? 'keken' : 'keek'} stiekem naar de regels: ${KR_SPIEK} slokken.</p>`;

  }
  if(res.stage==='blik'){
    const V = KROEGEN[res.vk];
    h += `<div class="kr-blik"><small>Bij ${esc(V.n)} gold</small><b>${esc(res.goed)}</b></div>`;
    h += res.fout.length ? `<p class="sub center">${res.fout.map(id => esc(nm(id))).join(', ')} ${res.fout.length > 1 ? 'haalden' : 'haalde'} de regels door elkaar: ${res.n} ${res.n > 1 ? 'slokken' : 'slok'}.</p>` : `<p class="sub center">Iedereen wist het nog. Knap.</p>`;
  }
  if(res.stempel) h += `<div class="hofridder">${ic('beer')}<span><b>${res.stempel.length ? res.stempel.map(id => esc(nm(id))).join(', ') + ' ' + (res.stempel.length > 1 ? 'krijgen' : 'krijgt') + ' een stempel' : 'Niemand krijgt een stempel'}</b><small>${res.next ? 'Op naar ' + esc(res.next) + '. Andere kroeg, andere regels.' : 'Dit was de laatste kroeg.'}</small></span></div>`;
  if(res.koning) h += `<div class="hofridder">${ic('crown')}<span><b>${res.koning.map(id => esc(nm(id))).join(' en ')} ${res.koning.length > 1 ? 'zijn' : 'is'} Kroegkoning</b><small>Deel 5 slokken uit.${res.laatst.length ? ' ' + res.laatst.map(id => esc(nm(id))).join(' en ') + ' verdwaalde onderweg en drinkt 3.' : ''}</small></span></div>`;
  h += `<h3>Stempelkaart</h3><div class="dl">${res.board.map(x => `<div class="row">${av(x.id)}<div class="nm">${esc(nm(x.id))}</div>${krStempels(x.s)}</div>`).join('')}</div>`;
  return h;
}
// een dobbelsteen met ogen
const VALS_PIPS = {1:[5], 2:[1,9], 3:[1,5,9], 4:[1,3,7,9], 5:[1,3,5,7,9], 6:[1,3,4,6,7,9]};
const valsDieH = (n, cls='') => `<span class="vdie ${cls}" aria-label="${n}">${[1,2,3,4,5,6,7,8,9].map(i => `<i class="${VALS_PIPS[n].includes(i) ? 'on' : ''}"></i>`).join('')}</span>`;
function viewVals(r){
  let h = head(`${ic('dice')} Vals Gespeeld · ronde ${S.n}/${S.total}`, r);
  if(!r.ids.includes(myId)) return h + waitBox('Je kijkt mee', 'Volgende ronde doe je mee.');
  if(r.stage==='gooi'){
    const k = r.keus[myId], d = r.roll[myId];
    if(k) return h + `<div class="vworp">${valsDieH(valsWorp(r, myId)[0])}${valsDieH(valsWorp(r, myId)[1])}</div>`
      + `<p class="vlabel ${k.v}">${k.v==='vals' ? 'Je speelt vals. Hou je gezicht in de plooi.' : 'Je gooit eerlijk.'}</p>` + waitBox('Wachten op de rest', countLine(r).replace(/<[^>]+>/g, ''));
    if(ui.vals){
      const v = ui.vals;
      return h + `<p class="sub center">Kies wat je zogenaamd gooide</p><div class="vworp kies">${[0,1].map(i => `<div class="vstel"><button class="vpm" data-a="valsZet" data-i="${i}" data-d="1" aria-label="Hoger">+</button>${valsDieH(v[i], 'vals')}<button class="vpm" data-a="valsZet" data-i="${i}" data-d="-1" aria-label="Lager">−</button></div>`).join('')}</div>
        <p class="hint center">Totaal ${v[0] + v[1]}. Te hoog valt op. Te laag win je niet.</p>
        <button class="btn cream" data-a="valsKlaar">Zo heb ik gegooid</button><button class="btn ghost" data-a="valsTerug">Toch eerlijk</button>`;
    }
    return h + `<p class="sub center">Jouw worp, alleen jij ziet hem</p><div class="vworp">${valsDieH(d[0])}${valsDieH(d[1])}</div><p class="vtot">${d[0] + d[1]}</p>
      <div class="vkeus"><button class="btn cream" data-a="valsEerlijk">Eerlijk houden</button><button class="btn vbtn" data-a="valsOpen">${ic('dice')} Vals spelen</button></div>
      <p class="hint center">Hoogste worp wint. Betrapt op vals spelen: 3 slokken of meer en je telt niet mee.</p>`;
  }
  // op tafel: iedereen ziet alle worpen
  const mine = r.acc[myId];
  h += `<p class="sub center">Alle worpen op tafel. Wie speelde er vals?</p><div class="vtafel">${r.ids.map(id => { const w = valsWorp(r, id), me = id===myId, sel = ui.vacc===id;
    return `<button class="vrij ${sel ? 'sel' : ''} ${me ? 'me' : ''}" ${me || mine!==undefined ? 'disabled' : `data-a="valsKies" data-id="${id}"`}>${av(id)}<span class="vnm">${esc(nm(id))}${me ? ' <small>jij</small>' : ''}</span><span class="vds">${valsDieH(w[0], 'sm')}${valsDieH(w[1], 'sm')}</span><b class="disp">${w[0] + w[1]}</b></button>`; }).join('')}</div>`;
  if(mine!==undefined) return h + `<p class="vlabel">${mine ? 'Jij beschuldigt ' + esc(nm(mine)) + '.' : 'Jij gelooft iedereen.'}</p>` + countLine(r);
  return h + `<div class="vkeus">${ui.vacc ? `<button class="btn cream" data-a="valsBeschuldig">${esc(nm(ui.vacc))} speelde vals</button>` : ''}<button class="btn ghost" data-a="valsGeloof">Ik geloof iedereen</button></div>
    <p class="hint center">Terecht: de valsspeler drinkt en jij deelt 2 uit. Onterecht: jij drinkt 3.</p>` + countLine(r);
}
function valsResView(res){
  let h = '';
  if(res.acc.length) h += `<h3>Beschuldigd</h3><div class="dl">${res.acc.map(x => `<div class="row">${av(x.id)}<div class="nm">${esc(nm(x.id))}<small>door ${x.by.map(b => esc(nm(b))).join(', ')}</small></div><span class="vverd ${x.vals ? 'f' : 't'}">${x.vals ? 'Vals' : 'Eerlijk'}</span></div>`).join('')}</div>`;
  else h += `<p class="sub center">Niemand werd beschuldigd.</p>`;
  if(res.ontkomen.length) h += `<div class="hofridder">${ic('dice')}<span><b>${res.ontkomen.map(id => esc(nm(id))).join(' en ')} ${res.ontkomen.length > 1 ? 'speelden' : 'speelde'} vals en ${res.ontkomen.length > 1 ? 'kwamen' : 'kwam'} ermee weg</b><small>Jullie hebben niks gemerkt.</small></span></div>`;
  if(res.zes.length) h += `<div class="hofridder">${ic('star')}<span><b>Eerlijk dubbel zes van ${res.zes.map(id => esc(nm(id))).join(' en ')}</b><small>Iedereen anders drinkt 1.</small></span></div>`;
  if(res.slang.length) h += `<div class="hofridder">${ic('skull')}<span><b>Slangenogen voor ${res.slang.map(id => esc(nm(id))).join(' en ')}</b><small>Eerlijk dubbel één: 3 slokken.</small></span></div>`;
  h += `<h3>De worpen</h3><div class="dl">${res.rows.map(x => `<div class="row ${x.uit ? 'vuit' : ''}">${av(x.id)}<div class="nm">${esc(nm(x.id))}<small>${x.uit ? 'Betrapt, telt niet mee' : res.win.includes(x.id) ? 'Hoogste worp' : res.lo.includes(x.id) ? 'Laagste worp' : ''}${x.vals ? ` · echt gegooid: ${x.echt[0] + x.echt[1]}` : ''}</small></div><span class="vds">${valsDieH(x.d[0], 'sm' + (x.vals ? ' vals' : ''))}${valsDieH(x.d[1], 'sm' + (x.vals ? ' vals' : ''))}</span><b class="n disp">${x.s}</b></div>`).join('')}</div>`;
  if(res.meester) h += `<div class="hofridder">${ic('crown')}<span><b>${res.meester.map(id => esc(nm(id))).join(' en ')} ${res.meester.length > 1 ? 'winnen' : 'wint'} Vals Gespeeld</b><small>Deel 5 slokken uit.${res.sukkel.length ? ' ' + res.sukkel.map(id => esc(nm(id))).join(' en ') + ' werd het vaakst betrapt en drinkt 4.' : ''}</small></span></div>`;
  h += `<h3>Stand</h3><div class="dl">${res.board.map(x => `<div class="row">${av(x.id)}<div class="nm">${esc(nm(x.id))}<small>${x.b ? x.b + ' keer betrapt' : 'Nooit betrapt'}</small></div><b class="n disp" style="color:var(--gold)">${x.p}</b></div>`).join('')}</div>`;
  return h;
}
function viewHof(r){
  const hand = S.hof.hand[myId] || [];
  let h = head(`${ic('crown')} Het Hof · ronde ${S.n}/${S.total}`, r) + hofBar(r);
  const myHand = hand.length ? `<h3>Jouw geschenken</h3><div class="hgifts small">${hand.map(k => gcardH(k, '', 'disabled')).join('')}</div>` : '';
  if(r.stage==='give'){
    if(r.giver===myId){
      const sel = ui.hofCard;
      h += `<p class="sub center">Jij brengt de koning een geschenk. Kies wat je geeft. Niemand ziet het.</p><div class="hgifts">${hand.map((k, i) => gcardH(k, sel===i ? 'sel' : '', `data-a="hofCard" data-i="${i}"`)).join('')}</div>`;
      if(sel!=null && hand[sel]) h += `<p class="sub center">Wat zeg je tegen de koning? Liegen mag.</p><div class="hclaims">${['goud','wijn','kip'].map(c => `<button class="btn ${c===hand[sel] ? 'cream' : 'ghost'}" data-a="hofClaim" data-c="${c}">Ik breng u ${HOF_G[c].l.toLowerCase()}</button>`).join('')}</div><p class="hint center">Goud levert 2 gunsten op, bier en kip 1.${hand[sel]==='gif' ? ' Je hebt gif gekozen: wat je ook zegt, het is gelogen.' : ''}</p>`;
      return h;
    }
    return h + waitBox(esc(nm(r.giver)) + ' kiest een geschenk', r.king===myId ? 'Jij bent de koning. Zo beslis jij of je het aanneemt.' : 'Let goed op hoe ' + esc(nm(r.giver)) + ' kijkt.') + (r.king===myId ? '' : myHand);
  }
  const claim = HOF_G[r.claim];
  h += `<div class="hclaim">${av(r.giver, 'lg')}<span><small>${esc(nm(r.giver))} zegt</small><b>"Majesteit, ik breng u ${claim.l.toLowerCase()}."</b></span></div>`;
  if(r.king===myId) return h + `<div class="hbox"><img src="img/bd-bonus.webp" alt=""><b>Een gesloten geschenk</b></div>
    <div class="hjudge"><button class="btn cream" data-a="hofJudge" data-v="in">Aannemen</button><button class="btn ghost" data-a="hofJudge" data-v="kerker">Naar de kerker</button></div>
    <p class="hint center">Aannemen: ${esc(nm(r.giver))} krijgt ${claim.w} ${claim.w > 1 ? 'gunsten' : 'gunst'}, en is het gif, dan drink jij 3. Kerker: heeft ${esc(nm(r.giver))} gelogen, dan drinkt die. Was het eerlijk, dan drink jij 2.</p>`;
  if(r.giver===myId) return h + waitBox('De koning beslist', 'Jij gaf: ' + HOF_G[r.card].l.toLowerCase() + '. Hou je gezicht in de plooi.') + myHand;
  return h + waitBox('De koning beslist', 'Gelooft ' + esc(nm(r.king)) + ' het? Je mag de koning best wat influisteren.') + myHand;
}
function hofResView(res){
  if(res.vid && hnow() < res.revealAt) return `<div class="bstage hvidstage"><p>${esc(nm(res.king))} proeft het geschenk van ${esc(nm(res.giver))}</p><div class="hvid"><video src="img/hof/${res.vid}.mp4?v=1" poster="img/hof/${res.vid}.jpg?v=1" data-t0="${res.vidAt}" autoplay muted playsinline preload="auto"></video></div><div class="btimer disp" data-dl="${res.revealAt}"></div></div>`;
  if(res.revealAt && hnow() < res.revealAt) return `<div class="bstage"><p>De koning opent het geschenk</p><div class="bbig">${res.verdict==='kerker' ? 'Naar de kerker' : res.card ? 'Aangenomen' : 'Geen geschenk'}</div><div class="btimer disp" data-dl="${res.revealAt}"></div></div>`;
  let h = '';
  if(res.card){
    h += `<div class="hreveal"><div><small>${esc(nm(res.giver))} zei</small>${gcardH(res.claim, '', 'disabled')}</div><i>${res.eerlijk ? '=' : '≠'}</i><div><small>Het was echt</small>${gcardH(res.card, res.eerlijk ? '' : 'lie', 'disabled')}</div></div>`;
    h += `<div class="verdict ${res.eerlijk ? 't' : 'f'}">${res.eerlijk ? 'Eerlijk' : 'Gelogen'}</div>`;
  }

  if(res.newKing) h += `<div class="hofridder">${ic('crown')}<span><b>${esc(nm(res.newKing))} is de nieuwe koning</b><small>Deel 3 slokken uit. ${esc(nm(res.king))} drinkt 2.</small></span></div>`;
  h += `<h3>Gunsten aan het hof</h3><div class="dl">${res.board.map(x => `<div class="row">${av(x.id)}<div class="nm">${esc(nm(x.id))}<small>${x.nu ? 'Koning' : 'Nog ' + (HOF_KROON - x.g) + ' tot de troon'}${x.k ? ' · ' + x.k + ' keer gekroond' : ''}</small></div>${x.nu ? `<span class="hofkr">${ic('crown')}</span>` : hofPips(x.g)}</div>`).join('')}</div>`;
  return h;
}

const kistTile = t => t.k==='w' ? `<span class="ktile w"><img src="img/npc-wout.webp" alt=""><b>Wachter</b></span>` : `<span class="ktile ${t.k}"><img src="img/${t.k==='j' ? 'bd-jackpot' : 'bd-bonus'}.webp" alt=""><b>${t.k==='j' ? 'Juweel ' : ''}+${t.n}</b></span>`;
function viewKist(r){
  const me = r.who===myId, T = S.kist;
  let h = head(`${ic('star')} De Schatkist · ronde ${S.n}/${S.total}`, r);
  h += `<div class="kwho">${av(r.who, 'lg')}<span><small>In de schatkist</small><b>${esc(nm(r.who))}</b></span><span class="kbank"><small>Al opgeborgen</small><b>${T.gold[r.who] || 0}</b></span></div>`;
  h += `<div class="kloot"><small>Buit deze beurt</small><b class="disp">${r.loot}</b><span>goud</span></div>`;
  h += `<div class="kguards">${[0,1].map(i => `<i class="${i < r.guards ? 'on' : ''}">${ic('skull')}</i>`).join('')}<span>${r.guards ? 'Eén wachter gezien. Nog één en je bent erbij' : 'Nog geen wachter gezien'}</span></div>`;
  h += `<div class="ktiles">${r.tiles.length ? r.tiles.map(kistTile).join('') : '<p class="hint center">Nog niks gepakt</p>'}</div>`;
  if(me) return h + `<div class="kbtns"><button class="btn cream" data-a="kistGrab">Pak meer</button><button class="btn ghost" data-a="kistStop">${r.loot ? 'Stoppen en ' + r.loot + ' goud opbergen' : 'Stoppen'}</button></div>`;
  return h + `<p class="hint center">Roep maar wat ${esc(nm(r.who))} moet doen: doorgaan of stoppen</p>`;
}
function kistResView(res){
  let h = `<div class="verdict ${res.caught ? 'f' : 't'}">${res.caught ? 'Betrapt' : 'Ontsnapt'}</div>`;
  if(res.tiles.length) h += `<div class="ktiles">${res.tiles.map(kistTile).join('')}</div>`;
  if(res.rijk) h += `<div class="hofridder">${ic('star')}<span><b>${res.rijk.map(id => esc(nm(id))).join(' en ')} ${res.rijk.length > 1 ? 'zijn' : 'is'} de rijkste dief</b><small>Deel 5 slokken uit.${res.arm.length ? ' ' + res.arm.map(id => esc(nm(id))).join(' en ') + ' drinkt 3.' : ''}</small></span></div>`;
  h += `<h3>Goud in de zak</h3><div class="dl">${res.board.map(x => `<div class="row">${av(x.id)}<div class="nm">${esc(nm(x.id))}</div><div class="n disp" style="color:var(--gold)">${x.n}</div></div>`).join('')}</div>`;
  return h;
}

const veilCardH = (k, cls='') => { const c = veilCard(k); return `<div class="vcard ${cls}"><img src="img/${c.art}.webp" alt=""><span><b>${c.l}</b><small>${c.d}</small></span>${c.p > 1 ? `<i>${c.p} punten</i>` : ''}</div>`; };
function viewVeil(r){
  const T = S.veil, el = r.ids.filter(id => (P(id) || {}).on), n = el.filter(id => r.bids[id]!=null).length;
  let h = head(`${ic('trophy')} De Veiling · ronde ${S.n}/${S.total}`, r);
  h += `<p class="sub center vtop">De koning veilt</p>` + veilCardH(r.card, 'big');
  const mine = T.hand[myId] || [], pts = veilPts(myId);
  const hand = `<h3>Jouw gunsten · ${pts} ${pts===1 ? 'punt' : 'punten'}</h3>${mine.length ? `<div class="vhand">${mine.map(k => `<span>${veilCard(k).l}</span>`).join('')}</div>` : '<p class="hint">Nog geen gunsten</p>'}${T.vrij[myId] ? `<p class="hint">Je hebt een vrijbrief: je volgende bod drink je niet.</p>` : ''}`;
  if(!r.ids.includes(myId)) return h + waitBox('Je kijkt mee', 'Volgende ronde doe je mee.');
  if(r.bids[myId]!=null) return h + waitBox('Bod binnen', `Jij bood ${r.bids[myId] ? r.bids[myId] + (r.bids[myId]===1 ? ' slok' : ' slokken') : 'niks'}. Wachten op de rest (${n}/${el.length})`) + hand;
  return h + `<p class="sub center">Hoeveel slokken bied jij? Het hoogste bod wint en drinkt. Gelijk hoogste bod: allebei drinken, niemand wint.</p>
    <div class="vbids">${[0,1,2,3,4,5].map(x => `<button class="btn ${x ? 'cream' : 'ghost'}" data-a="veilBid" data-v="${x}">${x || 'Pas'}</button>`).join('')}</div><p class="count">${n}/${el.length} geboden</p>` + hand;
}
function veilResView(res){
  if(res.revealAt && hnow() < res.revealAt) return `<div class="bstage">${TNHAMER}<p>Eenmaal, andermaal</p><div class="bbig">Verkocht?</div><div class="btimer disp" data-dl="${res.revealAt}"></div></div>`;
  let h = veilCardH(res.card, 'big');
  h += res.win ? `<div class="hofpick"><small>Verkocht aan</small>${av(res.win, 'lg')}<b>${esc(nm(res.win))}</b></div>` : `<div class="verdict f">Niet verkocht</div>`;

  if(res.vrij) h += `<p class="hint center">${res.vrij.map(id => esc(nm(id))).join(' en ')} ${res.vrij.length > 1 ? 'gebruikten een vrijbrief en drinken' : 'gebruikte een vrijbrief en drinkt'} niet.</p>`;
  if(res.champ) h += `<div class="hofridder">${ic('crown')}<span><b>${res.champ.map(id => esc(nm(id))).join(' en ')}: gunsteling van de koning</b><small>De meeste punten aan gunsten. Deel 5 slokken uit</small></span></div>`;
  h += `<h3>Biedingen</h3><div class="dl">${res.bids.map(x => `<div class="row">${av(x.id)}<div class="nm">${esc(nm(x.id))}</div><div class="n">${x.none ? '-' : x.n || 'Pas'}</div></div>`).join('')}</div>`;
  h += `<h3>Gunsten</h3><div class="dl">${res.board.map(x => `<div class="row">${av(x.id)}<div class="nm">${esc(nm(x.id))}<small>${x.h.length ? x.h.map(k => veilCard(k).l).join(', ') : 'Nog niks'}</small></div><div class="n disp" style="color:var(--gold)">${x.p}</div></div>`).join('')}</div>`;
  return h;
}

