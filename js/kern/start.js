'use strict';
/* ================= Start ================= */
(function kisses(){
  const k = $('#kiss'); if(!k) return; let h = '';
  for(let i=0;i<18;i++) h += `<span style="--l:${(Math.random()*94).toFixed(1)}%;--s:${(22+Math.random()*28).toFixed(0)}px;--t:${(9+Math.random()*9).toFixed(1)}s;--d:-${(Math.random()*18).toFixed(1)}s;--b:${(Math.random()*90).toFixed(0)}%">${i%5===4 ? '😘' : '💋'}</span>`;
  k.innerHTML = h;
})();
(function boot(){
  const sid = store.get('session'); const sp = sid && profiles()[sid];
  if(sp){ setProfile(sp); setTimeout(accPull, 1500); }
  // welkomstkorting loopt nog: bij elke start de pop-up, behalve als je via een spellink binnenkomt
  if(PROF && welkomOn() && !ui.joinCode) ui.welkom = true;
  const lastGame = store.get('last');
  premFromUrl(); vipCredits();
  // halverwege het betalen herladen (bankapp): terug naar 'Ik heb betaald', met de gegevens van daarnet
  if(PROF && PROF.buyWait && !PROF.blk && Date.now() - PROF.buyWait.at < 2*86400000 && (PROF.buyWait.gift || (PROF.buyWait.t==='vip' ? !isVip() : !isPrem()))){
    const w = PROF.buyWait; ui.buy = w.t; ui.buyStep = 2; ui.buyId = w.gift ? '' : w.id; ui.buyGift = !!w.gift; ui.welkom = false;
    ui.val = Object.assign(ui.val || {}, {bbn:w.bn || '', bem:w.em || '', bst:w.st || '', bpc:w.pc || ''});
  }
  if(params.get('shop')){ ui.tab = 'shop'; try{ const u = new URL(location.href); u.searchParams.delete('shop'); history.replaceState(null, '', u.pathname + u.search + u.hash); }catch(e){} }
  const linkCode = ui.joinCode;
  if(PROF && lastGame && lastGame.pid===PROF.id && Date.now() - lastGame.at < 8*3600*1000){
    if(lastGame.role==='host'){
      const saved = store.get('host');
      if(saved && saved.S && saved.S.code===lastGame.code && saved.S.phase!=='closed' && (!linkCode || linkCode===lastGame.code)){ ui.linkCode = ''; hostResume(saved); return; }
    } else if(!linkCode || linkCode===lastGame.code){
      ui.linkCode = ''; C.wasIn = true; clientJoin(lastGame.code); return;
    }
  }
  render();
})();

/* ---------- Privacy en cookies: uitleg onder Meer (geen melding, Slokske gebruikt geen volgcookies) ---------- */
const CK_KEY = 'slokkie-ck';
const CK_PARTS = [
  GADS.client ? ['Reclame van Google', (NATIVE ? 'Slokske is gratis dankzij reclame. Een deel daarvan komt van Google AdMob. Google kan daarvoor een advertentie-ID van je telefoon en je IP-adres gebruiken, en vraagt je eerst zelf of je toestemming geeft voor reclame op maat. Zeg je nee, dan zie je gewone reclame. Met Premium of VIP zie je helemaal geen reclame en laadt Slokske niks van Google AdMob.' : 'Slokske is gratis dankzij reclame. Een deel daarvan komt van Google AdSense. Google kan daarvoor cookies en je IP-adres gebruiken, en vraagt je eerst zelf of je toestemming geeft voor reclame op maat. Zeg je nee, dan zie je gewone reclame. Met Premium of VIP zie je helemaal geen reclame en laadt Slokske niks van Google AdSense. Meer uitleg staat op policies.google.com/technologies/ads. We gebruiken geen Google Analytics of Facebook.')]
    : ['Geen volgcookies', 'Slokske zet geen cookies van Google Analytics, Facebook of andere volgdiensten. We bouwen geen profiel van je op en verkopen niks door. De advertenties in Slokske volgen je niet: het zijn gewone plaatjes met een link.'],
  ['Op je telefoon', 'In de opslag van je browser bewaren we wat nodig is om te spelen: je profiel (naam, foto, jongen of meisje en je statistieken), een versleutelde controle van je wachtwoord, dat je ingelogd blijft, je taal, geluid en muziek, je laatste spel zodat je terug kunt komen, en of je Premium of VIP hebt. Dit blijft op je telefoon. Wissen kan door uit te loggen of je browsergegevens te wissen.'],
  ['Op onze server', 'Op onze server (bij Cloudflare) staan je naam, je e-mailadres, een sleutel van je account (niet je wachtwoord), je vriendencode, munten, aankopen en naamwijzigingen. Per potje bewaren we wanneer het was, welk spel, de namen van de spelers en de taal. Dat gebruiken we voor statistieken, zoals welke spellen populair zijn.'],
  ['Bezoekers tellen', 'We tellen per dag hoeveel mensen Slokske openen en hoeveel er een reclame zien. Daarvoor onthoudt je telefoon alleen de datum van vandaag en dat je al geteld bent, zodat we je niet dubbel tellen. Op onze server staan alleen aantallen: geen naam, geen IP-adres en niks waarmee we je kunnen herkennen.'],
  ['Je e-mailadres', 'We gebruiken je e-mailadres om je wachtwoord terug te zetten als je het vergeet (die mail gaat via Brevo) en om je persoonlijk te mailen als dat nodig is, bijvoorbeeld over je account, een bestelling of een belangrijke wijziging. Geen nieuwsbrief of reclame zonder dat je daar zelf om vraagt.'],
  ['Bestellingen', 'Koop je Premium of VIP, dan bewaren we de naam op je bankrekening, je e-mailadres en je adres, om je betaling te controleren. Betalen gaat via een betaalverzoek van de Rabobank. Wij zien je bankgegevens alleen zoals ze bij de betaling staan.'],
  ['Samen spelen', 'Om telefoons met elkaar te verbinden gebruikt Slokske PeerJS en openbare servers van EMQX en HiveMQ. Die diensten en je medespelers kunnen daarbij je IP-adres zien. Een reservekopie van je account gaat daar versleuteld overheen, zodat je op een andere telefoon kunt inloggen.'],
  ['Andere diensten', 'Lettertypes komen van Google Fonts, een paar scripts van jsDelivr en de website zelf staat bij GitHub Pages. Zoals bij elke website zien die je IP-adres als je de pagina laadt.'],
  ['Iconen', 'De iconen van de titels komen van game-icons.net, gemaakt door Lorc en Delapouite (CC BY 3.0).'],
  ['Account verwijderen', 'Je kunt je account zelf verwijderen via Meer, Account verwijderen. Je naam, e-mailadres, munten, vrienden en statistieken gaan dan voorgoed weg. Wil je weten wat we van je hebben, of lukt het niet? Mail ons, dan regelen we het.']
];
function ckShow(full){
  let el = document.getElementById('ckbar');
  if(!el){ el = document.createElement('div'); el.id = 'ckbar'; document.body.appendChild(el); }
  el.hidden = false; el.className = full ? 'ckfull' : 'ckmini';
  el.innerHTML = full
    ? `<div class="ckcard" role="dialog" aria-label="Privacy en cookies"><small class="premk">Privacy en cookies</small><h2>Wat Slokske bewaart</h2>${CK_PARTS.map(([h, t]) => `<h3>${h}</h3><p>${t}</p>`).join('')}<p><a href="mailto:${esc(PREMIUM.orderMail)}?subject=${encodeURIComponent('Mijn gegevens bij Slokske')}">Mail ons over je gegevens</a></p><button class="btn cream" data-a="ckOk">Oké, begrepen</button></div>`
    : `<div class="ckcard" role="dialog" aria-label="Cookies"><b>Cookies? Alleen wat nodig is</b><p>Slokske gebruikt geen volgcookies. We bewaren alleen wat nodig is om te spelen, zoals je account, taal en instellingen, en je e-mailadres om je te kunnen mailen.</p><div class="ckbtns"><button class="btn ghost" data-a="ckMore">Alles lezen</button><button class="btn cream" data-a="ckOk">Oké</button></div></div>`;
}
function ckHide(){ const el = document.getElementById('ckbar'); if(el) el.hidden = true; }
Object.assign(A, {
  ckOk(){ try{ localStorage.setItem(CK_KEY, '1'); }catch(e){} ckHide(); },
  ckMore(){ ckShow(true); },
  ckOpen(){ ckShow(true); }
});
