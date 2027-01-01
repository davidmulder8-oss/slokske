'use strict';
/* ---------- Kroegentocht: acht kroegen, elk met drie eigen huisregels ----------
   Bij binnenkomst zie je de regels even. Daarna zijn ze geheim en doe je opdrachten terwijl je je eraan houdt.
   Iedereen mag een ander betrappen. Spieken mag, maar kost een slok. Vanaf de derde kroeg komt er een terugblik:
   welke regel hoorde waar? Wie een kroeg doorkomt zonder betrapt te worden of te spieken, krijgt een stempel.
   De regels lijken expres op elkaar (linker- of rechterhand, proost of ahoy), zodat je ze door elkaar gaat halen. */
const KROEGEN = [
  {n:'De Gouden Leeuw', baas:'npc-barman', bg:'bd-cafe', r:['Drink alleen met je linkerhand', 'Zeg "proost" voordat je drinkt', 'Niemand mag het woord "ja" zeggen']},
  {n:'Het Zwijntje', baas:'npc-gast', bg:'bd-bruin', r:['Drink alleen met je rechterhand', 'Noem iedereen "heer" of "vrouwe"', 'Niemand mag wijzen']},
  {n:'De Dansende Nar', baas:'npc-dj', bg:'bd-club', r:['Tik op tafel voordat je iets zegt', 'Drink zonder iets te zeggen', 'Eindig elke zin met "hoera"']},
  {n:'De Zuipende Monnik', baas:'npc-bartender', bg:'bd-wijn', r:['Praat alleen fluisterend', 'Zeg "amen" na elke slok', 'Niemand mag het woord "nee" zeggen']},
  {n:'De Wachttoren', baas:'npc-portier', bg:'bd-biergarten', r:['Je glas mag de tafel niet raken', 'Niemand mag vloeken', 'Sta even op na elke slok']},
  {n:'De Blauwe Schuit', baas:'npc-wout', bg:'bd-strand', r:['Drink met je ogen dicht', 'Zeg "ahoy" in plaats van "proost"', 'Niemand mag zijn eigen naam zeggen']},
  {n:'Het Gekke Paard', baas:'ridder', bg:'bd-festival', r:['Noem iedereen "kameraad"', 'Tik twee keer op tafel voordat je drinkt', 'Niemand mag het woord "drinken" zeggen']},
  {n:'Het Hof', baas:'koning', bg:'bd-vip', r:['Buig je hoofd voordat je drinkt', 'Spreek de host aan met "majesteit"', 'Niemand mag het woord "ik" zeggen']}
];
// opdrachten voor één speler en voor de hele tafel. Ze laten je praten, drinken en wijzen, precies wat de regels lastig maken
const KR_WHO = ['Vertel in 30 seconden hoe je hier vandaag bent gekomen', 'Beantwoord 5 vragen van de tafel, zo snel als je kan', 'Kies iemand aan tafel en vertel waarom diegene jouw beste drinkmaat is',
  'Neem een slok en beschrijf wat je proeft, als een echte kenner', 'Breng een toost uit op de persoon tegenover je en neem een slok', 'Noem binnen 15 seconden 5 dingen die je in een kroeg vindt',
  'Vertel een mop. Lacht niemand, dan neem je een slok', 'Bestel bij de persoon naast je een drankje, zo beleefd als je kan', 'Doe na hoe de kroegbaas van deze kroeg praat',
  'Vertel wat je laatste berichtje was, zonder je telefoon te pakken', 'Vertel wie aan tafel het eerst dronken is, en waarom', 'Bedenk een nieuwe naam voor deze kroeg en leg uit waarom'];
const KR_ALL = ['Iedereen neemt tegelijk een slok', 'Om de beurt noemt iedereen een biermerk. Wie herhaalt of niks weet, drinkt', 'Proost met de hele tafel en neem allemaal een slok',
  'Op 3 wijst iedereen de grootste zuiplap aan tafel aan. Wie de meeste vingers krijgt, drinkt', 'Om de beurt antwoordt iedereen met ja of nee: ben jij ooit van een barkruk gevallen?',
  'Iedereen vertelt om de beurt wat hij vandaag gegeten heeft', 'Zing samen het begin van een kroeglied. Wie niet meezingt, drinkt', 'Iedereen stelt de persoon links van zich een vraag. Die moet antwoorden',
  'Om de beurt noemt iedereen zijn favoriete drankje', 'Iedereen neemt een slok en zet zijn glas tegelijk neer', 'Om de beurt zegt iedereen iets aardigs over de persoon rechts van zich',
  'Om de beurt antwoordt iedereen met ja of nee: heb jij vandaag al iets stoms gedaan?'];
const KR_N = KROEGEN.length, KR_STEP = 3, KR_SPIEK = 5;
const krAt = r => KROEGEN[r.kr] || KROEGEN[0];
function kroegStart(){
  // het Hof is altijd de laatste kroeg, de rest in willekeurige volgorde
  S.kroeg = {route:shuffle([...Array(KR_N - 1).keys()]).concat(KR_N - 1), i:0, w:0, stamps:{}, bad:{}};
  S.total = KR_N * KR_STEP;
  nextRound();
}
function makeKroeg(ids, t0){
  const T = S.kroeg, i = T.i++, k = Math.floor(i / KR_STEP), step = i % KR_STEP, kr = T.route[k], K = KROEGEN[kr];
  const base = {type:'kroeg', ids, ans:{}, t0, k, kr, step};
  if(step===0){ T.bad = {}; return Object.assign(base, {stage:'in', dl:t0 + 25000, log:'De tafel loopt ' + K.n + ' binnen'}); }
  if(step===2 && k >= 2){
    // terugblik: een regel van een eerdere kroeg, tussen twee regels die er verdacht veel op lijken
    const vk = pick(T.route.slice(0, k)), V = KROEGEN[vk], ok = pick(V.r);
    const andere = shuffle(KROEGEN.filter((x, j) => j!==vk && (T.route.slice(0, k + 1).includes(j))).flatMap(x => x.r));
    const opts = shuffle([ok].concat(andere.slice(0, 2)));
    return Object.assign(base, {stage:'blik', vk, opts, ok:opts.indexOf(ok), pick:{}, dl:t0 + 25000, log:'Terugblik: welke regel hoorde bij ' + V.n + '?'});
  }
  const solo = Math.random() < .55;
  const ord = ids.slice(), who = solo ? ord[T.w++ % ord.length] : null;
  const op = solo ? draw('kroeg-who', KR_WHO) : draw('kroeg-all', KR_ALL);
  return Object.assign(base, {stage:'op', who, op, bet:[], spiek:{}, dl:t0 + 75000, log:K.n + ': ' + (who ? nm(who) + ': ' : '') + op});
}
function kroegTick(r, now){
  if(now >= r.dl){ endRound(); return 1; }
  if(r.stage==='blik' && r.ids.filter(id => (P(id) || {}).on).every(id => r.pick[id]!=null)){ endRound(); return 1; }
  return 2;
}
function kroegAnswer(id, m, r){
  if(!r.ids.includes(id)) return;
  if(r.stage==='op' && m.v==='spiek' && !r.spiek[id]){ r.spiek[id] = 1; push(); return; }
  if(r.stage==='op' && m.v==='bet' && m.who!==id && r.ids.includes(m.who) && !r.bet.some(b => b.by===id && b.who===m.who)){ r.bet.push({by:id, who:m.who}); push(); return; }
  if(r.stage==='blik' && m.v==='blik' && r.pick[id]==null){ const n = m.i | 0; if(n >= 0 && n < r.opts.length){ r.pick[id] = n; r.ans[id] = 1; push(); } }
}
function kroegResult(r, res, D, G){
  const T = S.kroeg, K = krAt(r);
  Object.assign(res, {mini:true, stage:r.stage, k:r.k, kr:r.kr});
  if(r.stage==='in') res.note = 'De regels van ' + K.n + ' zijn nu geheim. Houd je eraan.';
  if(r.stage==='op'){
    const tel = {};
    r.bet.forEach(b => tel[b.who] = (tel[b.who] || 0) + 1);
    res.bet = Object.entries(tel).map(([id, n]) => ({id, n:Math.min(3, n), by:r.bet.filter(b => b.who===id).map(b => b.by)})).sort((a, b) => b.n - a.n);
    res.bet.forEach(x => { D(x.id, x.n, 'Betrapt in ' + K.n); T.bad[x.id] = 1; });
    res.spiek = Object.keys(r.spiek);
    res.spiek.forEach(id => { D(id, KR_SPIEK, 'Gespiekt bij de regels'); T.bad[id] = 1; });
    res.who = r.who; res.op = r.op;
    res.note = res.bet.length || res.spiek.length ? '' : 'Niemand betrapt. Iedereen hield zich netjes aan de regels. Of jullie letten niet op.';
  }
  if(r.stage==='blik'){
    const n = r.k >= 5 ? 2 : 1;
    res.vk = r.vk; res.goed = r.opts[r.ok];
    res.fout = r.ids.filter(id => r.pick[id]!==r.ok && (r.pick[id]!=null || (P(id) || {}).on));
    res.fout.forEach(id => D(id, n, r.pick[id]==null ? 'Geen antwoord bij de terugblik' : 'Regels door elkaar gehaald'));
    res.n = n;
  }
  // einde van een kroeg: een stempel voor wie niet betrapt werd en niet spiekte
  if(r.step===KR_STEP - 1){
    res.stempel = r.ids.filter(id => !T.bad[id]);
    res.stempel.forEach(id => T.stamps[id] = (T.stamps[id] || 0) + 1);
    if(r.k + 1 < KR_N) res.next = KROEGEN[T.route[r.k + 1]].n;
  }
  res.board = r.ids.map(id => ({id, s:T.stamps[id] || 0})).sort((a, b) => b.s - a.s);
  if(S.n >= S.total && res.board.length > 1){
    const top = res.board[0].s, bot = res.board[res.board.length - 1].s;
    res.koning = res.board.filter(x => x.s===top).map(x => x.id);
    res.laatst = top===bot ? [] : res.board.filter(x => x.s===bot).map(x => x.id);
    res.koning.forEach(id => G(id, 5, 'Kroegkoning'));
    res.laatst.forEach(id => D(id, 3, 'Verdwaald op de kroegentocht'));
  }
}
Object.assign(NEWG, {
  kroeg:{l:'Kroegentocht', e:ic('beer'), min:3, start:kroegStart, make:makeKroeg, tick:kroegTick, ans:kroegAnswer, res:kroegResult, view:r => viewKroeg(r), rv:res => kroegResView(res),
    prim:r => r.stage==='in' ? ['stopTime', 'Iedereen heeft het gelezen'] : r.stage==='op' ? ['stopTime', 'Opdracht klaar'] : ['stopTime', 'Terugblik sluiten'],
    hint:'Je trekt langs 8 kroegen. Elke kroeg heeft 3 eigen huisregels: die zie je even, daarna zijn ze geheim. Doe de opdrachten en houd je aan de regels. Zie je iemand een regel breken, tik dan op Betrapt. Spieken kost 5 slokken. Minimaal 3 spelers.'}
});

