'use strict';
/* ---------- U-Boten ---------- */
const UB_GLAS = 10; // een leeg gedronken U-boot telt in de stand als 10 slokken
const ubSet = () => [3,5,8].includes(+(S.set && S.set.ub)) ? +S.set.ub : 5;
const ubHtml = (k, cls='', extra='', d) => `<div class="ub ${cls}" ${extra} style="--k:${Math.min(k, 8)}${d!=null ? ';--d:'+d+'s' : ''}"><div class="ubg"><i class="ubbeer"></i><span class="ubshot"><i></i></span><b class="bub"></b><b class="bub"></b><b class="bub"></b></div></div>`;
function ubStart(){ S.ub = {}; S.total = ubSet(); ubBoot(); }
function ubBoot(){
  if(S.n >= S.total){ goEnd(); return; }
  S.n++;
  bucket('U-boot '+S.n, '');
  S.r = {type:'ub', t0:Date.now(), st:'pour', fresh:true, ids:active().map(p => p.id)};
  S.res = null; S.phase = 'play'; push();
}
// iedereen schenkt aan tafel; in de app meld je alleen wie hem liet zinken of ernaast schonk
function ubAct(id, v){
  const r = S.r; if(!r || r.type!=='ub' || r.st!=='pour') return;
  const [how, pid] = String(v).split(':');
  if(!['sink','mis'].includes(how)) return;
  const who = pid && id===myId && proxy() ? pid : id;
  if(!P(who)) return;
  r.st = 'sunk'; r.how = how; r.who = who; r.revealAt = Date.now() + (how==='sink' ? 1000 : 400);
  const n = addSips(who, UB_GLAS); r.n = n; r.capped = n < UB_GLAS;
  if(S.cm) S.cm.note = `${nm(who)} ${how==='sink' ? 'liet het shotje zinken' : 'schonk ernaast'}`;
  push();
}
function viewUb(r){
  const sunk = r.st==='sunk', isMe = sunk && r.who===myId, host = proxy();
  let h = `<div class="rhead"><span class="pill">${ic('beer')} U-Boten</span><span class="pill">U-boot ${S.n}/${S.total}</span></div>`;
  h += ubHtml(3, sunk ? 'sunk '+r.how : '', sunk ? `data-anim="ub${S.gid}-${S.n}"` : '');
  if(!sunk){
    h += `<p class="sub center">Vul het brede glas met bier en laat het shotje Jägermeister erin drijven. Iedereen schenkt om en om bij in het shotje, gewoon aan tafel.</p>`;
    h += `<button class="bigopt o-red wide" data-a="ans" data-v="sink">Ik liet hem zinken</button>`;
    h += `<button class="bigopt o-blue wide" style="margin-top:10px" data-a="ans" data-v="mis">Ik schonk ernaast</button>`;
    if(host){
      const others = S.players.filter(p => p.on && p.id!==myId);
      if(others.length) h += `<h3>Iemand anders?</h3><p class="sub">Tik op wie hem liet zinken.</p><div class="ubwho">${others.map(p => `<button class="chip" data-a="ans" data-v="sink:${p.id}">${av(p.id)}${vn(p.id)}</button>`).join('')}</div>`;
    }
  } else {
    h += `<div class="me red"><div class="row"><div class="big">${ic('beer')}</div><div><b>${isMe ? 'Drink de U-boot leeg' : esc(nm(r.who))+' drinkt de U-boot leeg'}</b><small>${r.capped ? DRV+' Rustig aan: maximum bereikt. ' : ''}${r.how==='sink' ? 'Het shotje is gezonken.' : 'Ernaast geschonken.'} Drink het glas met het shotje leeg. In de stand telt dit als ${UB_GLAS} slokken.</small></div></div></div>`;
  }
  return h;
}
