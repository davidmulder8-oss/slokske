'use strict';
/* ---------- Slokske als app: geanimeerde uitleg voor iPhone en Android ----------
   Elke stap heeft een telefoontje met een vinger die tikt. Op Android kan Chrome de app ook in één tik installeren (beforeinstallprompt). */
const INST = {ev:null};
addEventListener('beforeinstallprompt', e => { e.preventDefault(); INST.ev = e; if(ui.inst) render(); });
addEventListener('appinstalled', () => { INST.ev = null; toast('Slokske staat op je telefoon'); });
if(params.has('app') && !NATIVE) setTimeout(() => { ui.inst = isIOS() ? 'ios' : 'and'; ui.instS = 0; render(); }, 600);
const INST_STAP = {
  ios: [
    ['Open Safari', 'Ga in Safari naar slokske.nl. In WhatsApp, Instagram of een andere app lukt het niet.', 'ios1'],
    ['Tik op Delen', 'Onderaan, het vierkantje met het pijltje omhoog. Zie je drie puntjes, tik daar dan eerst op.', 'ios2'],
    ['Zet op beginscherm', 'Scroll een stukje naar beneden en tik op Zet op beginscherm.', 'ios3'],
    ['Tik op Voeg toe', 'Rechtsboven. Slokske staat nu als app tussen je andere apps.', 'ios4'],
    ['Meldingen aan', 'Open Slokske vanaf je beginscherm. Tik in het spel op Zet meldingen aan en kies Sta toe.', 'ios5']
  ],
  and: [
    ['Open Chrome', 'Ga in Chrome naar slokske.nl. In WhatsApp, Instagram of een andere app lukt het niet.', 'and1'],
    ['Tik op de drie puntjes', 'Rechtsboven in Chrome.', 'and2'],
    ['Installeer de app', 'Tik op App installeren of Toevoegen aan startscherm, en daarna op Installeren.', 'and3'],
    ['Meldingen aan', 'Open Slokske vanaf je startscherm. Tik in het spel op Zet meldingen aan en kies Toestaan.', 'and4']
  ]
};
const IF = (x, y, c) => `<i class="ifin ${c || ''}" style="--x:${x}%;--y:${y}%"></i>`;
const I_SHARE = '<svg viewBox="0 0 24 24"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5v10h14V11h-1"/></svg>';
const I_PLUS = '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
const iPage = () => `<div class="ipage"><img src="logo.webp?v=4" alt=""><i></i><i class="s"></i><b class="k"></b><i></i><i class="s"></i></div>`;
const iSaf = hl => `<div class="isaf"><span>‹</span><span class="url ${hl==='url' ? 'ihl' : ''}">slokske.nl</span><span class="ish">${I_SHARE}${hl==='share' ? IF(50, 50) : ''}</span></div>`;
const iChr = hl => `<div class="ichr"><span class="url ${hl==='url' ? 'ihl' : ''}">slokske.nl</span><span class="dots">⋮${hl==='dots' ? IF(50, 50, 'a') : ''}</span></div>`;
const iHome = (perm, ja, nee) => `<div class="ihome">${'<i></i>'.repeat(7)}<span class="iapp"><img src="apple-touch-icon.png" alt="">${IF(50, 45, 'a')}<small>Slokske</small></span>${'<i></i>'.repeat(4)}</div>
  <div class="idlg later"><b>${perm}</b><div class="ibtn"><span>${nee}</span><span class="ja">${ja}${IF(50, 50, 'b')}</span></div></div>`;
function instScene(id){
  if(id==='ios1') return iPage() + iSaf('url');
  if(id==='ios2') return iPage() + iSaf('share');
  if(id==='ios3') return iPage() + `<div class="isheet"><div class="ihead"><img src="apple-touch-icon.png" alt=""><span><b>Slokske</b><small>slokske.nl</small></span></div>
    <div class="irow">Kopieer<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5H4v12h4"/></svg></div><div class="irow">Voeg bladwijzer toe<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4z"/></svg></div>
    <div class="irow on">Zet op beginscherm${I_PLUS}${IF(40, 50)}</div></div>`;
  if(id==='ios4') return `<div class="iadd"><div class="itop"><span>Annuleer</span><b>Zet op beginscherm</b><span class="ja">Voeg toe${IF(50, 50)}</span></div>
    <div class="ihead"><img src="apple-touch-icon.png" alt=""><span><b>Slokske</b><small>slokske.nl</small></span></div><div class="irow">Open als webapp<i class="itog"></i></div></div>`;
  if(id==='ios5') return iHome('“Slokske” wil je meldingen sturen', 'Sta toe', 'Sta niet toe');
  if(id==='and1') return iChr('url') + iPage();
  if(id==='and2') return iChr('dots') + iPage() + `<div class="imenu later2"><span>Nieuw tabblad</span><span>Geschiedenis</span><span>Downloads</span><span class="on">App installeren</span></div>`;
  if(id==='and3') return iChr() + iPage() + `<div class="imenu"><span>Nieuw tabblad</span><span>Geschiedenis</span><span>Downloads</span><span class="on">App installeren${IF(45, 50, 'a')}</span></div>
    <div class="idlg later"><div class="ihead"><img src="apple-touch-icon.png" alt=""><span><b>App installeren</b><small>Slokske, slokske.nl</small></span></div><div class="ibtn"><span>Annuleren</span><span class="ja">Installeren${IF(50, 50, 'b')}</span></div></div>`;
  if(id==='and4') return iHome('Slokske toestaan je meldingen te sturen?', 'Toestaan', 'Niet toestaan');
  return '';
}
function viewInstall(){
  const os = ui.inst==='ios' ? 'ios' : 'and', L = INST_STAP[os], i = Math.min(ui.instS || 0, L.length - 1), [t, tx, sc] = L[i];
  const x = `<button class="sheetx" data-a="instClose" aria-label="Sluiten"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button>`;
  if(isApp()) return `<div class="sheetbg"><div class="sheet prem inst" role="dialog" aria-label="Slokske als app">${x}
    <small class="premk">Slokske als app</small><h2>Slokske staat al op je telefoon</h2><p class="sub">Zet nu je meldingen aan, dan kan de Koning je bellen.</p>
    ${pushAanStaat() ? `<div class="bvmeld aan">${ic('check')}<span><b>Meldingen staan aan</b><small>Alles klaar</small></span></div>` : `<button class="btn cream" data-a="bevelAan">Meldingen aanzetten</button>`}
    <button class="btn ghost" data-a="instClose">Sluiten</button></div></div>`;
  return `<div class="sheetbg"><div class="sheet prem inst" role="dialog" aria-label="Slokske als app">${x}
    <small class="premk">Slokske als app</small><h2>Zet Slokske op je telefoon</h2>
    <div class="seg isegs"><button class="${os==='ios' ? 'on' : ''}" data-a="instTab" data-v="ios">iPhone</button><button class="${os==='and' ? 'on' : ''}" data-a="instTab" data-v="and">Android</button></div>
    ${os==='and' && INST.ev ? `<button class="btn cream" data-a="instNu">${ic('down')} Installeer Slokske in één tik</button><p class="hint icent">Of doe het zelf, zo gaat het:</p>` : ''}
    <div class="iph"><div class="iscr" data-anim="inst-${sc}">${instScene(sc)}</div></div>
    <div class="istap"><b><i>${i + 1}</i>${t}</b><p>${tx}</p></div>
    <div class="idots">${L.map((_, j) => `<button class="${j===i ? 'on' : ''}" data-a="instGa" data-v="${j}" aria-label="Stap ${j + 1}"></button>`).join('')}</div>
    <div class="inav"><button class="btn ghost" data-a="instStap" data-v="-1" ${i ? '' : 'disabled'}>Vorige</button>${i < L.length - 1 ? `<button class="btn cream" data-a="instStap" data-v="1">Volgende</button>` : `<button class="btn cream" data-a="instClose">Klaar</button>`}</div>
    <button class="link" data-a="instDeel">Stuur deze uitleg naar je vrienden</button>
  </div></div>`;
}

function hostCreate(){
  S = { code:genCode(), mode:'classic', phase:'lobby',
        set:{ rounds:15, intensity:'normal', types:{quiz:1,likely:1,never:1,tot:1,tap:1,wheel:1,bom:1,kent:1,hl:1,duel:1}, rad:{flirt:1,drama:1}, mini:allMini(), dow:'normaal', boer:{n:'auto', inzet:'slokken', tijd:15}, bevel:'soms', kbu:2, kbv:'soms', hs:'raad', hsr:1 },
        players:[], n:0, total:15, r:null, res:null, bus:null, seq:0 };
  H.tokens = {}; H.decks = {}; H.seen = {}; H.fresh = true; AVS = {};
  role = 'host'; offset = 0;
  myId = addPlayer(TOKEN, me.name, me.drive, me.gender, isVip(), isOwn(), isPrem(), mijnRang());
  S.hid = myId; S.hp = isPrem();
  if(me.avatar) AVS[myId] = me.avatar;
  hostNet(); hostRelay(); hostLoopStart(); push();
}
function hostResume(saved){
  S = saved.S; if(S.set && !S.set.kbu){ S.set.kbu = 2; S.set.kbv = 'soms'; } if(S.set && !S.set.hs){ S.set.hs = 'raad'; S.set.hsr = 1; } if(S.set && !S.set.mini) S.set.mini = allMini(); if(S.set && !S.set.dow) S.set.dow = 'normaal'; if(S.set && !S.set.boer) S.set.boer = {n:'auto', inzet:'slokken', tijd:15}; if(S.set && !S.set.bevel) S.set.bevel = 'soms'; H.tokens = saved.tokens || {}; H.decks = saved.decks || {}; H.seen = {}; H.fresh = false;
  AVS = saved.avs || {};
  role = 'host'; offset = 0;
  myId = H.tokens[TOKEN] || addPlayer(TOKEN, me.name, me.drive, me.gender);
  if(me.avatar) AVS[myId] = me.avatar;
  S.players.forEach(p => { if(p.id!==myId) p.on = false; });
  // spelers even de tijd geven om terug te komen
  if(S.phase==='play' && S.r && S.r.dl) S.r.dl = Math.max(S.r.dl, Date.now()+8000);
  const now = Date.now(); S.players.forEach(p => H.seen[p.id] = now);
  hostNet(); hostRelay(); hostLoopStart(); push();
}
function hostTeardown(){
  clearInterval(H.loop); clearTimeout(H.restartT);
  try{ if(H.peer) H.peer.destroy(); }catch(e){}
  try{ if(H.chan) H.chan.close(); }catch(e){}
  hostRelayStop(); H.peer = null; H.chan = null; H.conns.clear(); H.lconns = {};
  store.del('host'); store.del('last');
  role = null; S = null; myId = null; netOk = false; lastDrunk = null; AVS = {};
  render();
}

