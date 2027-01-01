'use strict';
/* ================= Uitleg met animatie per spel ================= */
// vier vaste voorbeeldspelers voor de animaties
const TPL = [['A','#ff5d73'],['B','#4cc9f0'],['C','#ffd23f'],['D','#7bd389']];
const tA = (i, x='', d) => `<span class="ta ${x}" style="--c:${TPL[i][1]}${d!=null ? ';--d:'+d+'s' : ''}">${TPL[i][0]}</span>`;
const tChip = (t, cls, d) => `<span class="tchip ${cls||''} pi" style="--d:${d}s">${t}</span>`;
const tTap = d => `<i class="ttap" style="--d:${d}s"></i>`;
const tFlip = (c, d, x='') => `<span class="tflp ${x}" style="--d:${d}s">${cardHtml(c,'tc')}<span class="pc back tc cov"></span></span>`;
const tBack = () => cardHtml(null, 'tc');
const tPh = (i, inner, d) => `<div class="tph pi" style="--d:${d}s">${tA(i)}${inner || '<i class="ln"></i><i class="ln s"></i>'}</div>`;
const tWheel = (end, letters) => `<div class="twrap"><i class="tptr"></i><div class="twh" style="--end:${end}deg">${letters.map((l,k) => `<span style="--r:${k*45+22.5}deg"><b style="--c:${TPL['ABCD'.indexOf(l)][1]}">${l}</b></span>`).join('')}</div></div>`;

const TUTS = {
  snap: [
    ['Iedereen krijgt een woord', 'Iedereen ziet hetzelfde woord, behalve de imposter.',
      `<div class="trow">${tPh(0, '<b>pizza</b>', .2)}${tPh(1, '<b>pizza</b>', .4)}${tPh(2, '<b>?</b>', .6)}${tPh(3, '<b>pizza</b>', .8)}</div>`],
    ['Geef een hint', 'Om de beurt zeg je iets over het woord, zonder het te verklappen.',
      `<div class="trow">${tA(0,'pi',.2)}${tChip('Kaas','',.6)}</div><div class="trow">${tA(1,'pi',1)}${tChip('Oven','',1.4)}</div><div class="trow">${tA(2,'pi',1.8)}${tChip('Eh, lekker?','red',2.2)}</div>`],
    ['Wijs de imposter aan', 'Iedereen stemt op wie het woord niet kende.',
      `<div class="trow wide">${tA(0,'pi',.2)}${tA(1,'pi',.3)}${tA(2,'pi tlose',.4)}${tA(3,'pi',.5)}</div>${tChip('C is de imposter','red',1.4)}`]
  ],
  vals: [
    ['Gooi in het geheim', 'Alleen jij ziet je worp.',
      `<div class="trow">${dieHtml(2, 'pi tdie')}${dieHtml(1, 'pi tdie')}</div>${tChip(ic('lock')+' Alleen jij ziet dit','dim',1)}`],
    ['Eerlijk of vals', 'Houd je worp of doe alsof je hoger gooide.',
      `<div class="tbtns"><b class="g pi" style="--d:.2s">Eerlijk: 3</b><b class="r pi" style="--d:.4s">Vals: 11${tTap(1.2)}</b></div>${tChip('Ik gooide 11','',1.8)}`],
    ['Beschuldig de valsspeler', 'Betrapt? Dan drinkt de valsspeler. Zit je ernaast, dan drink jij.',
      `<div class="trow wide">${tA(1,'pi',.2)}${tChip('Vals!','red',.7)}${tA(0,'pi tlose',.4)}</div>${tChip(ic('beer')+' A is betrapt en drinkt','red',1.5)}`]
  ],
  kroeg: [
    ['Lees de huisregels', 'Je hebt 25 seconden om de drie regels te onthouden.',
      `${tChip('Niet wijzen','',.2)}${tChip('Drink met links','',.7)}${tChip('Zeg geen ja','',1.2)}`],
    ['Doe de opdrachten', 'De regels zijn nu geheim. Houd je er toch aan.',
      `<div class="trow">${tA(0,'pi',.2)}${tChip('Vertel een mop','',.6)}</div>${tChip(ic('lock')+' Regels verborgen','dim',1.3)}`],
    ['Betrap elkaar', 'Zie je iemand een regel breken? Tik op Betrapt.',
      `<div class="trow wide">${tA(1,'pi',.2)}${tChip('Betrapt','red',.7)}${tA(0,'pi tlose',.4)}</div>${tChip(ic('beer')+' A drinkt','red',1.4)}`]
  ],
  xq: [
    ['Een vraag over drank of kerst', 'Kies binnen 20 seconden het goede antwoord.',
      `<div class="tq ru" style="--d:.1s">Welke wijn zit er in Glühwein?</div><div class="tg4"><b class="pi tok" style="--d:.4s;--k:2s">Rode wijn${tTap(1.5)}</b><b class="pi" style="--d:.5s">Port</b><b class="pi" style="--d:.6s">Cava</b><b class="pi" style="--d:.7s">Sherry</b></div>`],
    ['Snel en goed: uitdelen', 'De snelste met het goede antwoord deelt 2 slokken uit. Fout is 1 slok.',
      `<div class="trow">${tA(0,'pi',.2)}${tChip(ic('check')+' Deelt 2 uit','',.7)}</div><div class="trow">${tA(1,'pi',1.1)}${tChip(ic('beer')+' Fout: 1 slok','red',1.5)}</div>`],
    ['Kerstquizkampioen', 'Na vier rondes wint wie de meeste punten heeft.',
      `<div class="trow">${tA(0,'pi',.2)}${tChip(ic('trophy')+' 18 punten','',.7)}</div>`]
  ],
  hs: [
    ['Schilder op je telefoon', 'Kies een woord uit drie en schilder het. De rest ziet het live meegroeien.',
      `${tPh(0, '', .2)}${tChip(ic('star')+' A schildert','',1)}`],
    ['Raad het woord', 'Typ wat je ziet. Wie als eerste raadt, deelt 2 slokken uit. Niet geraden: 2 slokken.',
      `<div class="trow wide">${tA(1,'pi',.2)}${tA(2,'pi',.4)}</div>${tChip(ic('check')+' B heeft het','',1)}${tChip(ic('beer')+' C drinkt 2','red',1.6)}`],
    ['De Boodschapper', 'Schrijf een zin, schilder die van een ander, beschrijf een tekening. Aan het eind zie je hoe het misging.',
      `${tChip('De Koning valt van zijn paard','',.3)}${tChip(ic('star')+' tekening','',1)}${tChip('Een kip op een fiets','red',1.7)}`]
  ],
  kb: [
    ['Telefoons op zak', 'De host opent het Hof voor 1, 2 of 4 uur. Daarna gaan alle telefoons gewoon in je zak.',
      `<div class="trow wide">${tA(0,'pi',.2)}${tA(1,'pi',.4)}${tA(2,'pi',.6)}</div>${tChip(ic('crown')+' Het Hof is open','',1)}`],
    ['De Koning belt', 'Op een willekeurig moment gaat de telefoon van één speler.',
      `${tPh(1, '', .2)}${tChip(ic('crown')+' Bij bevel van de Koning','red',1)}`],
    ['Atje', 'Open de melding, kijk naar de Koning en doe je atje. Tik daarna op Bevel uitgevoerd.',
      `${tChip(ic('beer')+' B doet een atje','red',.4)}${tChip(ic('check')+' Bevel uitgevoerd','',1.4)}`]
  ],
  hof: [
    ['Geschenken voor de koning', 'Kies een geheim geschenk en zeg wat het is. Liegen mag.',
      `<div class="tg4"><b class="pi" style="--d:.2s">Goud</b><b class="pi" style="--d:.4s">Bier</b><b class="pi" style="--d:.6s">Kip</b><b class="pi tok" style="--d:.8s;--k:2s">Gif${tTap(1.6)}</b></div>${tChip('Ik breng u goud','',2.2)}`],
    ['Aannemen of kerker', 'De koning gelooft je of gooit je in de kerker. Betrapt op liegen: jij drinkt.',
      `<div class="trow wide">${tA(0,'pi',.2)}${tA(1,'pi tlose',.4)}</div>${tChip(ic('beer')+' Gelogen: 2 slokken','red',1.2)}`],
    ['5 gunsten: koning', 'Verzamel gunsten. Met 5 neem je de troon over.', `<div class="trow wide">${tA(2,'pi',.2)}</div>${tChip(ic('crown')+' Nieuwe koning','',1)}`]
  ],
  kist: [
    ['Roof de schatkist', 'Tik op Pak meer voor goud. Pas op voor de wachter.', `<div class="tg4"><b class="pi" style="--d:.2s">+1</b><b class="pi" style="--d:.5s">+2</b><b class="pi tlose" style="--d:.8s">Wachter</b><b class="pi" style="--d:1.1s">+3</b></div>`],
    ['Twee wachters: betrapt', 'Je buit is weg en je drinkt 3. Stop dus op tijd.', `${tChip(ic('beer')+' Betrapt: 3 slokken','red',.6)}`],
    ['Rijkste dief wint', 'Na drie rondes deelt de rijkste 5 slokken uit.', `${tChip(ic('star')+' Rijkste dief','',.6)}`]
  ],
  veil: [
    ['De koning veilt', 'Elke ronde een gunst met een eigen kracht.', `${tChip('Gouden beker: deel 4 uit','',.4)}`],
    ['Bied met slokken', 'Bied in het geheim 0 tot 5. Hoogste wint en drinkt het bod.', `<div class="tg4"><b class="pi" style="--d:.2s">1</b><b class="pi" style="--d:.4s">2</b><b class="pi tok" style="--d:.6s;--k:2s">4${tTap(1.4)}</b><b class="pi" style="--d:.8s">Pas</b></div>`],
    ['Meeste gunsten wint', 'Het Kroonjuweel telt dubbel.', `${tChip(ic('crown')+' Gunsteling van de koning','',.6)}`]
  ],
  rt: [
    ['Een toernooi met duels', 'De app zet iedereen in een toernooischema. Twee ridders tegelijk, de rest kijkt en raadt mee.',
      `<div class="trow wide">${tA(0,'pi',.2)}<b class="pi" style="--d:.6s">tegen</b>${tA(1,'pi',.4)}</div>${tChip('Halve finale','',1.2)}`],
    ['5 woorden in 40 seconden', 'Omschrijf je woorden zonder ze te zeggen. Geraden? Tik het woord aan.',
      `<div class="tg4"><b class="pi tok" style="--d:.3s">kasteel</b><b class="pi tok" style="--d:.6s">pizza</b><b class="pi" style="--d:.9s">fiets</b><b class="pi tok" style="--d:1.2s;--k:2s">bier${tTap(1.8)}</b></div>${tChip('3 van de 5','',2.4)}`],
    ['Minste woorden ligt eruit', 'De verliezer drinkt 2 tot 5 slokken. Wie als laatste overblijft, wint en deelt 3 slokken uit.',
      `<div class="trow wide">${tA(0,'pi',.2)}${tA(1,'pi tlose',.4)}</div>${tChip(ic('beer')+' B drinkt 3','red',1.2)}${tChip(ic('trophy')+' A is kampioen','',2)}`]
  ],
  classic: [
    ['Iedereen speelt op zijn eigen telefoon', 'Eén iemand maakt het spel. De rest doet mee met de code van 4 letters.',
      `<span class="tcode pi" style="--d:.2s">ABCD</span><div class="trow">${[0,1,2,3].map(i => tPh(i, '', .6+i*.25)).join('')}</div>`],
    ['Quiz', 'Kies het goede antwoord. De snelste goede deelt uit. Fout of geen antwoord: 2 slokken.',
      `<div class="tq ru" style="--d:.1s">Wat is de hoofdstad van Australië?</div><div class="tg4"><b class="pi" style="--d:.5s">Sydney</b><b class="pi tok" style="--d:.6s;--k:2s">Canberra${tTap(1.6)}</b><b class="pi" style="--d:.7s">Melbourne</b><b class="pi" style="--d:.8s">Perth</b></div>${tChip('Goed en snel: deel uit','',2.4)}`],
    ['Wie is het meest waarschijnlijk', 'Iedereen stemt op iemand. Wie de meeste stemmen krijgt, drinkt.',
      `<div class="tq ru" style="--d:.1s">Wie komt het vaakst te laat?</div><div class="trow wide">${tA(0,'pi',.4)}${tA(1,'pi',.5)}<span class="tvote">${tA(2,'pi tlose',.6)}<i class="tdot" style="--fx:-128px;--d:1.3s"></i><i class="tdot" style="--fx:-64px;--d:1.6s"></i><i class="tdot" style="--fx:64px;--d:1.9s"></i></span>${tA(3,'pi',.7)}</div>${tChip(ic('beer')+' C drinkt','red',2.6)}`],
    ['Ik heb nog nooit en Dit of dat', 'Heb je het wel gedaan, dan drink je. Bij Dit of dat drinkt de kleinste groep.',
      `<div class="tsplit"><div class="tgrp ru" style="--d:.3s"><small>Strand</small><div class="trow">${tA(0,'pi',.8)}${tA(1,'pi',1)}${tA(3,'pi',1.2)}</div></div><div class="tgrp ru tlosegrp" style="--d:.4s;--k:2s"><small>Bergen</small><div class="trow">${tA(2,'pi',1.1)}</div></div></div>${tChip('Kleinste groep drinkt','red',2.3)}`],
    ['Tik-race', 'Tik zodra de knop groen wordt. Te vroeg kost 1 slok, de laatste drinkt 2.',
      `<div class="tgo" style="--d:1.6s"><span class="w">Wacht</span><span class="n">Nu</span>${tTap(2.1)}</div>${tChip('Snelste: 0,28 s','',2.6)}`]
  ],
  bus: [
    ['Vier kaarten, één kaartspel', 'Iedereen speelt met zijn eigen kaarten. De app deelt uit één kaartspel van 52, dus elke kaart bestaat maar één keer.',
      `<div class="trow">${['H12','S7','D3','C14'].map((c,i) => `<span class="tfly" style="--fd:${.2+i*.25}s">${tFlip(c, 1.4+i*.35)}</span>`).join('')}</div>`],
    ['Vier vragen over je kaarten', 'Rood of zwart, hoger of lager, binnen of buiten, en heb je de soort al. Goed: deel het rondenummer uit. Fout: drink het zelf.',
      `<div class="tqs">${['1 · Rood of zwart?','2 · Hoger of lager?','3 · Binnen of buiten?','4 · Heb je de soort al?'].map((q,i) => `<span class="ru" style="--d:${.2+i*.45}s">${q}</span>`).join('')}</div><div class="trow">${tChip('Goed: uitdelen','',2.3)}${tChip('Fout: drinken','red',2.6)}</div>`],
    ['De piramide', 'De host draait de kaarten om, van onder naar boven. Heb je dezelfde waarde, dan leg je hem en deel je uit: rij 1 is 1 slok, de top 5.',
      `<div class="tpyr">${[1,2,3,4,5].map(n => `<div class="trow"><small>×${6-n}</small>${Array.from({length:n}, (_, j) => n===5 && j===0 ? tFlip('S7', .8) : tBack()).join('')}</div>`).join('')}</div><div class="thand ru" style="--d:1.6s"><small>Jouw hand</small>${cardHtml('H7','tc tglow')}</div>${tChip('Leg je 7: deel 1 uit','',2.4)}`],
    ['De bus', 'Wie de meeste kaarten overhoudt, moet de bus in: zes kaarten, telkens hoger of lager. Fout is drinken en opnieuw beginnen.',
      `<div class="trow tbus">${cardHtml('D5','tc')}${tFlip('C9', .8)}${tFlip('H11', 1.8)}${tFlip('S11', 2.8, 'tbad')}${tBack()}${tBack()}</div><div class="trow">${tChip(ic('up')+' Hoger','',.6)}${tChip(ic('up')+' Hoger','',1.6)}${tChip(ic('up')+' Hoger, maar gelijk','red',2.6)}</div>${tChip('Fout: drinken en opnieuw','red',3.4)}`]
  ],
  bord: [
    ['Gooien en lopen', 'Om de beurt gooi je twee dobbelstenen. Je pion loopt vanzelf vakje voor vakje over het bord.',
      `<div class="trow">${dieHtml(4, 'pi tdie')}${dieHtml(2, 'pi tdie').replace('class="die', 'style="--d:.15s" class="die')}</div><div class="tbdrow">${['#2f6fca','#9a6a3f','#c27a2c','#b93a45','#3aa35a','#d6407a'].map((c, i) => `<span class="tbc pi" style="--c:${c};--d:${.3 + i*.08}s"></span>`).join('')}<i class="tpawn"></i></div>`],
    ['Gebieden kopen', 'Cafés, clubs en festivals kun je kopen. Wie erop landt, betaalt jou huur. Een complete kleurset geeft dubbele huur en upgrades.',
      `<div class="trow"><span class="tprop pi" style="--c:#d6407a;--d:.2s">${ic('shots')}<b>Cocktailbar</b><small>180</small></span><span class="tprop pi" style="--c:#d6407a;--d:.5s">${ic('wine')}<b>Wijnbar</b><small>200</small></span></div><div class="trow">${tChip(ic('coin')+' Gekocht','',1)}${tChip('Set compleet: dubbele huur','',1.6)}</div>`],
    ['Kaarten trekken', 'Kans, Chaos, Jackpot, Drank en Sabotage: op die vakjes trek je een kaart van de stapels in het midden.',
      `<div class="tdecks">${BD_DECKS.map(([k, l], i) => `<div class="bdk pi ${i===2 ? 'thop' : ''}" style="--c:${BD_T[k].c};--d:${.15 + i*.15}s"><span>${bdPic(k)}</span><small>${l}</small></div>`).join('')}</div>${tChip('Jackpot! 150 munten','',1.6)}`],
    ['Duels en trofeeën', 'Op een duelvakje daag je iemand uit voor een minigame. De winnaar krijgt een trofee. Per rondje kun je er maximaal 2 halen.',
      `<div class="trow">${tA(0,'pi',.1)}${tChip('Duel','red',.5)}${tA(1,'pi',.3)}</div><div class="trow">${tChip('Quiz · dobbelduel · snelste vinger','',1)}</div><div class="trow">${tChip(ic('trophy')+' A wint een trofee','',1.7)}</div>`],
    ['De finish', 'Met 5 trofeeën ga je naar Start. Daar speel je de finale. Win je die, dan ben jij de kampioen.',
      `<div class="trow">${[0,1,2,3,4].map(i => `<span class="ttrof pi" style="--d:${.1 + i*.15}s">${ic('trophy')}</span>`).join('')}</div><div class="trow">${tChip(ic('flag')+' Naar Start','',1)}${tChip('Finale gewonnen!','',1.6)}</div>`]
  ],
  br: [
    ['Zes glazen', 'Zet zes lege glazen op een rij, genummerd 1 tot en met 6. In de app zit de dobbelsteen.',
      `<div class="tbr">${[1,2,3,4,5,6].map(i => glassHtml(i, 0, 'pi').replace('class="bg', `style="--d:${.1 + i*.12}s" class="bg`)).join('')}</div>${dieHtml(6, 'pi tdie').replace('class="die', 'style="--d:1s" class="die')}`],
    ['Leeg glas: vullen', 'Om de beurt gooi je. Is het glas met dat nummer nog leeg? Dan vul je het met bier.',
      `${dieHtml(3, 'pi tdie').replace('class="die', 'style="--d:.2s" class="die')}<div class="tbr">${[1,2,3,4,5,6].map(i => glassHtml(i, i===3, i===3 ? 'tgt tfill' : '')).join('')}</div>${tChip('Glas 3 vullen','',1.8)}`],
    ['Vol glas: leegdrinken', 'Gooi je een nummer waarvan het glas al vol staat? Dan drink jij dat glas leeg.',
      `${dieHtml(4, 'pi tdie').replace('class="die', 'style="--d:.2s" class="die')}<div class="tbr">${[1,2,3,4,5,6].map(i => glassHtml(i, [1,3,6].includes(i), i===4 ? 'tgt tdrain' : '')).join('')}</div>${tChip('Glas 4 leegdrinken','red',1.9)}`],
    ['Steeds spannender', 'Hoe meer glazen vol staan, hoe groter de kans dat jij moet drinken. Na de laatste worp volgt de eindstand.',
      `<div class="tbr">${[1,2,3,4,5,6].map(i => glassHtml(i, i!==2, i!==2 ? 'tfill' : '').replace('class="bg', `style="--d:${i*.15}s" class="bg`)).join('')}</div>${tChip('5 van 6 vol','red',1.3)}`]
  ],
  ub: [
    ['De U-boot', 'Vul een breed glas met bier en laat een shotje Jägermeister erin drijven.',
      ubHtml(0, 'pi', '', .2) + tChip('Halve liter + shotje','',1)],
    ['Om en om bijschenken', 'Iedereen schenkt om en om wat bij in het shotje, gewoon aan tafel. Hoe voller, hoe dieper hij zakt.',
      `<div class="trow">${ubHtml(4, 'tpour')}<div class="tcol">${tA(0,'pi',.2)}${tA(1,'pi',.6)}${tA(2,'pi',1)}${tA(3,'pi',1.4)}</div></div>`],
    ['Gezonken of ernaast', 'Zinkt het shotje bij jou, of schenk je ernaast? Meld het in de app en drink het glas met het gezonken shotje leeg.',
      `<div class="trow">${ubHtml(7, 'tsink')}<div class="tcol">${tA(2,'pi',.2)}${tChip('Ik liet hem zinken','red',1.6)}${tChip('C drinkt de U-boot','red',2.1)}</div></div>`],
    ['Nieuwe U-boot', 'Daarna zet je een nieuwe U-boot klaar en gaat het spel verder. Na de laatste U-boot volgt de eindstand.',
      ubHtml(0, 'pi', '', .2) + tChip('U-boot 2','',.9)]
  ],
  vier: [
    ['Het vierkant', 'De app legt 16 kaarten in een vierkant. Op iedere hoek ligt een open kaart, langs iedere zijde liggen drie dichte kaarten.',
      tVk(['S7','','','','H12','','','','D3','','','','C10','','',''], [0,4,8,12], .3)],
    ['Naast een hoek: hoger of lager', 'Om de beurt draai je een kaart om. Ligt hij naast een hoek, dan raad je hoger of lager dan die hoek. Gelijk is fout.',
      `<div class="trow">${cardHtml('S7','tc tglow')}${tFlip('H10', 1.4)}${tBack()}${tBack()}${cardHtml('H12','tc')}</div><div class="trow">${tChip(ic('up')+' Hoger dan 7','',.7)}${tChip('10: goed','',2)}</div>`],
    ['De middelste als laatste', 'De middelste kaart van een zijde komt altijd als laatste. Raad of hij binnen of buiten de twee kaarten ernaast valt.',
      `<div class="trow">${cardHtml('S7','tc')}${cardHtml('H10','tc tglow')}${tFlip('D6', 1.6)}${cardHtml('C4','tc tglow')}${cardHtml('H12','tc')}</div><div class="trow">${tChip('Binnen 10 en 4?','',.6)}${tChip('6: binnen, goed','',2.2)}</div>`],
    ['Twee goed: pot door', 'Je blijft aan de beurt tot je twee kaarten achter elkaar goed hebt. Dan geef je de pot door aan de volgende speler.',
      `<div class="trow">${tA(0,'pi',.1)}${tChip(ic('check')+' Goed','',.6)}${tChip(ic('check')+' Goed','',1.2)}</div><div class="trow">${tChip('Pot naar B','',2)}${tA(1,'pi tglowb',2.3)}</div>`],
    ['De straf groeit mee', 'Fout geraden? Dan neem je één slok voor iedere kaart die open ligt. Je telling begint opnieuw en je gaat zelf verder.',
      tVk(['S7','H10','D6','C4','H12','S2','','','D3','','','','C10','S9','','H5'], [0,1,2,3,4,5,8,12,13,15], 0, 15, tChip('10 open','red',1.6) + tChip('10 slokken','red',2))]
  ],
  rad: [
    ['Het rad kiest iemand', 'Het rad draait en wijst een speler aan.',
      `${tWheel(1372.5, ['A','B','C','D','A','B','C','D'])}${tChip('B is aan de beurt','',3)}`],
    ['Een opdracht', 'Die speler krijgt een opdracht uit de oude klassieker: flirt, of drama en chaos.',
      `<div class="tdare"><div class="tdc back ru" style="--d:.2s"><span>Drama en chaos</span><i></i><i class="s"></i></div><div class="tdc ru" style="--d:.6s"><span>${ic('heart')} Flirt</span><i></i><i></i><i class="s"></i></div></div>`],
    ['Doen of drinken', 'Doe je hem, tik dan op Gedaan en deel 1 slok uit. Weiger je of is de tijd om, dan drink je 2 slokken.',
      `<div class="tbtns"><b class="g pi" style="--d:.3s">${ic('check')} Gedaan${tTap(1)}</b><b class="r pi" style="--d:.4s">${ic('beer')} Liever drinken${tTap(2.4)}</b></div><div class="trow">${tChip('Gedaan: deel 1 uit','',1.5)}${tChip('Geweigerd: 2 slokken','red',2.9)}</div>`]
  ],
  wof: [
    ['Een stelling', 'Er verschijnt een spannende stelling. Iedereen kiest stiekem JA of NEE.',
      `<div class="tq ru" style="--d:.1s">Heb je ooit iemand jaloers proberen te maken?</div><div class="tbtns"><b class="g pi" style="--d:.8s">JA</b><b class="r pi" style="--d:.9s">NEE</b></div>`],
    ['Niemand ziet je antwoord', 'Je kiest op je eigen telefoon. Pas als iedereen gekozen heeft, komt de onthulling.',
      `<div class="trow">${[0,1,2,3].map(i => tPh(i, `<span class="tlock pi" style="--d:${1+i*.35}s">${ic('lock')}</span>`, .2+i*.15)).join('')}</div>`],
    ['De onthulling', 'Wie bij de kleinste groep hoort, krijgt een strafpunt en een slok. Is het precies gelijk, dan krijgt niemand straf.',
      `<div class="tres"><div class="tbarr"><small>JA</small><span><i class="g" style="--w:75%;--d:.4s"></i></span><b>3</b></div><div class="tbarr"><small>NEE</small><span><i class="r" style="--w:25%;--d:.6s"></i></span><b>1</b></div></div><div class="trow">${tA(3,'pi tlose',1.4)}${tChip('Strafpunt en 1 slok','red',1.8)}</div>`]
  ],
  dow: [
    ['Doen of waarheid', 'Wie aan de beurt is, kiest DOEN of WAARHEID. De host kiest vooraf Normaal of Spicy.',
      `<div class="tseg pi" style="--d:.1s"><span class="on">Normaal</span><span>Spicy</span></div><div class="tbtns big"><b class="g pi" style="--d:.4s">DOEN${tTap(1.6)}</b><b class="b pi" style="--d:.5s">WAARHEID</b></div>`],
    ['Niet te vaak waarheid', 'Twee keer achter elkaar waarheid gekozen? Dan moet je de volgende beurt doen.',
      `<div class="trow">${tChip('Waarheid','dim',.3)}${tChip('Waarheid','dim',.8)}</div><div class="tbtns big"><b class="g pi tglowb" style="--d:1.3s;--k:2s">DOEN</b><b class="b pi tlocked" style="--d:1.4s;--k:1.9s">${ic('lock')} WAARHEID</b></div>`],
    ['Soms kiest het rad', 'Bij sommige opdrachten kiest een rad iemand van het andere geslacht. Bij een paar kies je zelf.',
      `<div class="trow wide thop">${tA(0)}${tA(1)}${tA(2)}${tA(3)}<i class="thl"></i></div>${tChip('Of kies zelf','',3)}`],
    ['Voltooid of overslaan', 'Na de vraag of opdracht tik je op VOLTOOID of OVERSLAAN. Overslaan kost slokken en een strafpunt. Hoe pittiger, hoe meer.',
      `<div class="tdc ru" style="--d:.1s"><span>DOEN</span><i></i><i class="s"></i><em>Overslaan: 3 slokken</em></div><div class="tbtns"><b class="g pi" style="--d:.5s">VOLTOOID</b><b class="r pi" style="--d:.6s">OVERSLAAN${tTap(1.6)}</b></div><div class="trow">${tChip('3 slokken','red',2.2)}${tChip('+1 strafpunt','red',2.5)}</div>`]
  ],
  mini: [
    ['Elke ronde een ander spel', 'Een rekenrace, een vlaggenquiz, verboden woord en nog veel meer. Elk spel legt zichzelf uit op het scherm.',
      `<div class="ttiles">${['stopwatch','flag','dice','question','target','shuffle'].map((n,i) => `<span class="${i===4 ? 'last' : ''}" style="--d:${.2+i*.3}s">${ic(n)}</span>`).join('')}</div>`],
    ['Snel, slim of goed onthouden', 'Bij het ene spel wint de snelste vinger, bij het andere het beste antwoord.',
      `<div class="tgo" style="--d:1.2s"><span class="w">Wacht</span><span class="n">Tik</span>${tTap(1.6)}</div><div class="tlist"><span class="ru" style="--d:2.1s">${tA(3)} 0,28 s</span><span class="ru" style="--d:2.3s">${tA(1)} 0,41 s</span><span class="ru" style="--d:2.5s">${tA(0)} 0,77 s</span></div>`],
    ['Wie verliest, drinkt', 'De verliezer drinkt meestal 2 slokken. Wie wint of het snelst goed is, mag vaak uitdelen.',
      `<div class="tsplit"><div class="tgrp ru" style="--d:.2s">${tA(3)}${tChip('Deelt uit','',1)}</div><div class="tgrp ru tlosegrp" style="--d:.3s;--k:1.4s">${tA(0)}${tChip(ic('beer')+' Drinkt 2','red',1.6)}</div></div>`]
  ],
  boer: [
    ['Iedereen een geheime rol', 'Je krijgt stiekem een rol: Teller, Boer of Boerin, of Burger. Tik op je kaart en laat niemand meekijken.',
      `<div class="trow">${[['Teller','target'],['Boer','beer'],['Burger','cheers'],['Burger','cheers']].map(([r,n],i) => `<span class="trole" style="--d:${.6+i*.45}s"><span class="f ${r==='Boer' ? 'gold' : ''}">${ic(n)}<small>${r}</small></span><span class="pc back tc cov"></span></span>`).join('')}</div>`],
    ['De Teller kijkt weg', 'De Teller draait zich om. De Boer of Boerin heeft nu een paar seconden (standaard 15) om ongemerkt te drinken.',
      `<div class="trow wide">${tA(0,'taway')}<span class="tsecret">${tA(1)}<i class="tsip">${ic('beer')}</i></span>${tA(2)}${tA(3)}</div><div class="trow">${tChip('A kijkt weg','dim',.9)}<div class="ttimer"><i></i><b>15</b></div>${tChip('B drinkt stiekem','',1.4)}</div>`],
    ['Wie was het?', 'De Teller kijkt weer en wijst één speler aan.',
      `<div class="trow wide">${tA(0,'tteller')}<span class="tpick">${tA(1)}${tTap(1.2)}</span>${tA(2)}${tA(3)}</div>${tChip('Teller wijst B aan','',1.8)}`],
    ['De kaarten gaan open', 'Goed geraden: een punt voor de Teller. Fout of te laat: een strafpunt en 2 slokken voor de Teller, en een punt voor de drinker.',
      `<div class="trow">${[['Teller','target'],['Boer','beer'],['Burger','cheers'],['Burger','cheers']].map(([r,n],i) => `<span class="trole" style="--d:${.3+i*.2}s"><span class="f ${r==='Boer' ? 'gold' : ''}">${ic(n)}<small>${r}</small></span><span class="pc back tc cov"></span></span>`).join('')}</div><div class="trow">${tChip('Goed: punt voor de Teller','',1.6)}${tChip('Fout: 2 slokken','red',2.2)}</div>`]
  ]
};
// klein vierkant voor de uitleg: open kaarten ploppen erin, de laatste draait om
function tVk(cards, open, d0, flipAt, mid){
  return `<div class="tvk">${VK_POS.map(([row, col], i) => { const o = open.includes(i);
    const c = o && i===flipAt ? tFlip(cards[i], 1) : o ? cardHtml(cards[i], 'tc pi', '').replace('class="pc', `style="--d:${d0 + open.indexOf(i)*.2}s" class="pc`) : cardHtml(null, 'tc pi').replace('class="pc', `style="--d:${d0 + .1 + i*.05}s" class="pc`);
    return `<span style="grid-area:${row+1}/${col+1}">${c}</span>`; }).join('')}${mid ? `<div class="tvm">${mid}</div>` : ''}</div>`;
}
function tutHtml(k){
  const st = TUTS[k]; if(!st) return '';
  const n = st.length;
  return `<div class="tut" data-k="${k}" data-n="${n}">
    <div class="tprog">${st.map(() => '<i><b></b></i>').join('')}</div>
    <div class="tstage">${st.map((s,i) => `<div class="st" data-i="${i}" aria-hidden="true">${s[2]}</div>`).join('')}
      <button class="tz l" data-tut="-1" aria-label="Vorige stap"></button><button class="tz r" data-tut="1" aria-label="Volgende stap"></button></div>
    <div class="tcap">${st.map((s,i) => `<div class="cp" data-i="${i}"><small>Stap ${i+1} van ${n}</small><h4>${s[0]}</h4><p>${s[1]}</p></div>`).join('')}</div>
    <div class="tnav"><button class="tnb" data-tut="-1"><span class="arw">${ic('up')}</span> Vorige</button><button class="tnb nx" data-tut="1">Volgende <span class="arw">${ic('up')}</span></button></div>
  </div>`;
}
const TUT = {el:null, k:null, i:0, t:null};
const TUT_MS = 7500;
function tutInit(){
  const el = document.querySelector('#menu .tut');
  if(!el){ clearTimeout(TUT.t); TUT.el = null; return; }
  if(TUT.el===el) return;
  if(TUT.k!==el.dataset.k) TUT.i = 0;
  TUT.el = el; TUT.k = el.dataset.k; tutGo(TUT.i);
}
function tutGo(i){
  const el = TUT.el; if(!el || !document.body.contains(el)) return;
  const n = +el.dataset.n; i = (i + n) % n; TUT.i = i;
  el.querySelectorAll('.st, .cp').forEach(x => { x.classList.remove('on'); if(+x.dataset.i===i){ void x.offsetWidth; x.classList.add('on'); } });
  el.querySelectorAll('.st').forEach(x => x.setAttribute('aria-hidden', +x.dataset.i===i ? 'false' : 'true'));
  el.querySelectorAll('.tprog i').forEach((b, j) => { b.className = ''; void b.offsetWidth; b.className = j<i ? 'done' : j===i ? 'on' : ''; });
  const nx = el.querySelector('.tnb.nx'); if(nx) nx.innerHTML = i===n-1 ? `${ic('refresh')} Nog een keer` : `Volgende <span class="arw">${ic('up')}</span>`;
  const pv = el.querySelector('.tnb:not(.nx)'); if(pv) pv.disabled = i===0;
  clearTimeout(TUT.t);
  if(i<n-1 && !matchMedia('(prefers-reduced-motion: reduce)').matches) TUT.t = setTimeout(() => tutGo(TUT.i + 1), TUT_MS);
}
function tutStep(d){ if(!TUT.el) return; const n = +TUT.el.dataset.n; if(d<0 && TUT.i===0) return; tutGo(d>0 && TUT.i===n-1 ? 0 : TUT.i + d); }

function viewRules(k){
  const R = RULES[k], M = MODES[k]; if(!R || !M) return '';
  const list = a => `<ul class="rlist">${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  return `<div class="sheetbg"><div class="sheet rules" role="dialog" aria-label="Speluitleg">
    <div class="rtop">${gArt(k)}<div><small>Speluitleg</small><h2>${M.l}</h2></div></div>
    ${tutHtml(k)}${k==='bord' ? `<figure class="mpic"><img src="img/schaak.webp?v=1" alt="Twee spelers aan het schaakbord, uit een middeleeuws handschrift" loading="lazy"></figure>` : ''}
    <h3 class="rall">Alles op een rij</h3>
    <h3>Wat is het doel?</h3><p>${esc(R.doel)}</p>
    <h3>Wat heb je nodig?</h3>${list(R.nodig)}
    <h3>Hoe werkt het?</h3><ol class="rlist">${R.hoe.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
    <h3>Wanneer verlies je?</h3>${list(R.verlies)}
    <h3>In het kort</h3><div class="rkort">${R.kort.map(x => `<span>${esc(x)}</span>`).join('')}</div>
    <button class="btn cream" data-a="menuClose">Begrepen</button>
  </div></div>`;
}

function boerLobby(){
  const c = boerCfg();
  const seg = (k, opts) => `<div class="seg">${opts.map(([v,l]) => `<button class="${String(c[k])===String(v) ? 'on' : ''}" data-a="set" data-k="boer" data-f="${k}" data-v="${v}">${l}</button>`).join('')}</div>`;
  return `<h3>Geheime drinkers per ronde</h3>` + seg('n', [['auto','Automatisch'],['1','1'],['2','2'],['3','3']]) +
    `<h3>Inzet</h3>` + seg('inzet', [['slokken','Slokken'],['water','Water'],['punten','Punten']]) +
    `<p class="hint">${c.inzet==='punten' ? 'Alleen punten en strafpunten. Niemand hoeft te drinken.' : c.inzet==='water' ? 'De geheime drinker neemt een slok water. Strafslokken mogen ook water zijn.' : 'De geheime drinker drinkt van zijn of haar drankje. Alcoholvrij mag altijd.'}</p>` +
    `<h3>Geheime tijd</h3>` + seg('tijd', [['10','10 sec'],['15','15 sec'],['20','20 sec']]) +
    `<p class="hint">Minimaal 4 spelers. Elke ronde is iemand anders de Teller.</p>`;
}
const AD_SEC = 10;
/* Google-reclame (AdSense voor webgames, de Ad Placement API). Zolang client leeg is, laadt er niks van Google
   en blijven alleen onze eigen advertenties. client = 'ca-pub-...' uit AdSense. test = proefreclame van Google.
   Google bepaalt zelf hoe vaak er echt reclame komt (minimaal 90 seconden ertussen). Komt er geen, dan tonen we onze eigen. */
const GADS = {client:'ca-pub-3265133065246565', test:false};
const GAD = {ok:false, on:false, init:false};
/* In de app: AdMob in plaats van AdSense (AdSense mag niet in apps). ios/and = advertentie-ID's uit AdMob.
   Leeg = proefreclame van Google zelf, zodat de keuring bij Apple met echte werking kan testen */
const AMOB = {ios:'ca-app-pub-3265133065246565/8573882055', and:'', test:{ios:'ca-app-pub-3940256099942544/4411468910', and:'ca-app-pub-3940256099942544/1033173712'}};
async function amobInit(){
  const M = NPLUG('AdMob'); if(!M) return;
  try{
    await M.initialize({initializeForTesting:false});
    try{ const st = await M.trackingAuthorizationStatus(); if(st && st.status==='notDetermined') await M.requestTrackingAuthorization(); }catch(e){}
    GAD.am = M; GAD.ok = true;
    const plat = window.Capacitor.getPlatform && window.Capacitor.getPlatform()==='android' ? 'and' : 'ios';
    GAD.amPlat = plat; GAD.amId = AMOB[plat] || AMOB.test[plat];
    amobLaad();
  }catch(e){}
}
function amobLaad(){ if(!GAD.am || GAD.amKlaar || GAD.amLaadt) return; GAD.amLaadt = 1;
  GAD.am.prepareInterstitial({adId:GAD.amId, isTesting:!AMOB[GAD.amPlat]}).then(() => { GAD.amKlaar = 1; }).catch(() => {}).finally(() => { GAD.amLaadt = 0; }); }
function gadInit(){
  if(NATIVE){ if(!GAD.init && !isPrem()){ GAD.init = true; amobInit(); } return; }
  if(GAD.init || !GADS.client || isPrem()) return; GAD.init = true;
  window.adsbygoogle = window.adsbygoogle || [];
  window.adBreak = window.adConfig = o => window.adsbygoogle.push(o);
  const sc = document.createElement('script'); sc.async = true; sc.crossOrigin = 'anonymous';
  sc.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(GADS.client);
  sc.setAttribute('data-ad-client', GADS.client); sc.setAttribute('data-ad-frequency-hint', '90s');
  if(GADS.test) sc.setAttribute('data-adbreak-test', 'on');
  document.head.appendChild(sc);
  window.adConfig({preloadAdBreaks:'on', sound:'on', onReady:() => { GAD.ok = true; }});
}
// probeer een Google-reclame. klaar(true) als Google er een liet zien, klaar(false) als niet
function gadBreak(name, klaar){
  if(GAD.am){
    if(isPrem() || !GAD.amKlaar || Date.now() - (GAD.amAt || 0) < 90000){ amobLaad(); klaar(false); return; }
    GAD.amKlaar = 0; GAD.on = true; musLast = null; if(MUS.el) try{ MUS.el.pause(); }catch(e){}
    let af = false; const einde = v => { if(af) return; af = true; GAD.on = false; musLast = null; GAD.amAt = Date.now(); [h1, h2].forEach(h => h && h.then && h.then(x => x.remove()).catch(() => {})); amobLaad(); klaar(v); };
    const h1 = GAD.am.addListener('interstitialAdDismissed', () => { if(window.telAdv) telAdv('google'); einde(true); }), h2 = GAD.am.addListener('interstitialAdFailedToShow', () => einde(false));
    GAD.am.showInterstitial().catch(() => einde(false));
    return;
  }
  if(!GAD.ok || !window.adBreak || isPrem()){ klaar(false); return; }
  let gezien = false, af = false; const einde = v => { if(af) return; af = true; GAD.on = false; musLast = null; klaar(v); };
  try{
    window.adBreak({type:'next', name,
      beforeAd:() => { gezien = true; if(window.telAdv) telAdv('google'); GAD.on = true; musLast = null; if(MUS.el) try{ MUS.el.pause(); }catch(e){} },
      afterAd:() => { GAD.on = false; musLast = null; },
      adBreakDone:info => einde(gezien && info && info.breakStatus==='viewed')});
  }catch(e){ einde(false); }
  setTimeout(() => { if(!gezien) einde(false); }, 4000);   // nooit langer dan 4 seconden wachten op Google
}
/* Adverteerders. Een nieuwe erbij? Zet hier een regel neer.
   Met video: vids = namen van filmpjes in img/ads (naam.mp4 en naam.jpg als voorplaatje), elke keer een andere.
   Zonder video: html. w = hoe vaak hij langskomt (1 is normaal) */
const ADS = [
  {id:'maas', w:1, cls:'maas', vids:['maas-1', 'maas-2'], name:'Eetcafé Maas en Vrienden', sub:'Hoge Maasdijk 61, Andel', cta:'Reserveer een tafel', url:'https://maasenvrienden.nl/reserveren.html'},
  {id:'muldex', w:1, cls:'mdx', vids:['muldex-1', 'muldex-2', 'muldex-3'], name:'Muldex', sub:'Websites voor lokale ondernemers', cta:'Gratis preview', url:'https://muldex.nl/gratis-website-preview.html'}
];
// kies een adverteerder op gewicht, en niet twee keer achter elkaar dezelfde
function adPick(){
  const pool = ADS.length > 1 ? ADS.filter(a => a.id!==adPick.last) : ADS, tot = pool.reduce((t, a) => t + a.w, 0);
  let r = Math.random() * tot, k = pool[0].id;
  for(const a of pool){ r -= a.w; if(r < 0){ k = a.id; break; } }
  return adPick.last = k;
}
const adBtn = left => left > 0 ? 'Sluiten over ' + left + ' sec' : ui.ad && ui.ad.na ? 'Sluiten' : 'Sluiten en spelen';
const SND_ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
const SND_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m22 9-6 6M16 9l6 6"/></svg>';
// na: de reclame na een potje (sluiten start dan geen nieuw spel)
function adShow(na, gNaam){
  if(GAD.ok && !adShow.g){ adShow.g = 1; gadBreak(gNaam || (na ? 'na-potje' : 'start'), v => { adShow.g = 0; if(v){ ui.adAt = Date.now(); if(!na){ ui.adSeen = true; A.start(); } } else adShowEigen(na); }); return; }
  if(adShow.g) return;
  adShowEigen(na);
}
function adShowEigen(na){
  const kind = adPick(), ad = ADS.find(a => a.id===kind);
  if(window.telAdv) telAdv(kind);
  ui.ad = {end:Date.now() + AD_SEC * 1000, kind, na:!!na, v:ad && ad.vids ? ad.vids[Math.floor(Math.random() * ad.vids.length)] : ''}; render();
  clearInterval(adShow.t);
  // de html van de advertentie blijft gelijk (anders begint het filmpje opnieuw); aftellen en balk gaan hier
  adShow.t = setInterval(() => {
    if(!ui.ad){ clearInterval(adShow.t); return; }
    const left = Math.max(0, Math.ceil((ui.ad.end - Date.now()) / 1000)), b = $('#adclose'), bar = $('#adbar');
    if(bar) bar.style.width = (100 - left / AD_SEC * 100) + '%';
    if(b){ b.disabled = left > 0; b.textContent = adBtn(left); }
  }, 200);
}
function viewAd(){
  const ad = ADS.find(a => a.id===ui.ad.kind) || ADS[0];
  const body = ad.vids ? `<div class="advwrap"><video id="advideo" src="img/ads/${ui.ad.v}.mp4?v=2" poster="img/ads/${ui.ad.v}.jpg?v=1" autoplay muted loop playsinline preload="auto" aria-label="Video-advertentie van ${esc(ad.name)}"></video></div>
    <div class="adcta ${ad.cls}"><span><b>${esc(ad.name)}</b><small>${esc(ad.sub)}</small></span><a class="btn" href="${esc(ad.url)}" target="_blank" rel="noopener">${esc(ad.cta)}</a></div>` : ad.html();
  return `<div class="sheetbg adbg"><div class="sheet adsheet" role="dialog" aria-label="Advertentie">
    <div class="adtop"><small>Advertentie</small><i class="adtrack"><i id="adbar" style="width:0%"></i></i></div>
    ${body}
    <button class="btn ghost" id="adclose" data-a="adClose" disabled>${adBtn(AD_SEC)}</button>
    ${NATIVE ? '' : '<button class="alink adprem" data-a="adPrem">Geen reclame? Met Premium of VIP speel je zonder</button>'}</div></div>`;
}
function viewBlock(){
  const t = PROF.blk.tier==='vip' ? 'vip' : 'premium', o = PREMIUM[t], L = t==='vip' ? 'Slokske VIP' : 'Slokske Premium';
  return `<div class="blkbg"><div class="blkcard" role="alertdialog" aria-label="Account geblokkeerd">
    <img src="img/npc-portier.webp?v=1" alt="De poortwachter" width="170" height="200">
    <small>Account geblokkeerd</small>
    <b class="blkh">De poortwachter zag het wel</b>
    <p class="blkbig">Gij zult betalen.</p>
    <p>We hebben je betaling voor ${L} (${o ? o.price : ''}) niet gevonden. Betaal alsnog, dan gaat de poort weer open zodra wij het gezien hebben.</p>
    ${o && o.link ? `<a class="btn cream" href="${esc(o.link)}" target="_blank" rel="noopener">Nu betalen · ${o.price}</a>` : ''}
    <a class="btn ghost" href="mailto:${esc(PREMIUM.orderMail)}?subject=${encodeURIComponent('Ik heb betaald: ' + PROF.name)}">Ik heb al betaald, mail ons</a>
    ${bezwaarHtml()}
    <button class="alink" data-a="logout">Uitloggen</button></div></div>`;
}
// bezwaar tegen de blokkade: gaat via de server per mail naar de eigenaar
function bezwaarHtml(){
  const z = ui.bzw || {}, at = PROF.bzw || 0;
  if(at && Date.now() - at < 864e5) return `<div class="bzwbox ok" role="status"><b>Je bezwaar is binnen</b><p>Verstuurd op ${new Date(at).toLocaleString('nl-NL', {day:'numeric', month:'long', hour:'2-digit', minute:'2-digit'})}. We kijken ernaar. Klopt het, dan gaat de poort vanzelf weer open.</p></div>`;
  if(!z.open) return '<button class="btn ghost" data-a="bzwOpen">Bezwaar maken</button>';
  return `<div class="bzwbox"><b>Bezwaar maken</b><label for="bzwt">Waarom klopt de blokkade niet?</label>
    <textarea class="inp" id="bzwt" rows="5" maxlength="1500" placeholder="Bijvoorbeeld: ik heb gisteren betaald, op naam van...">${esc(z.t || '')}</textarea>
    <label for="bzwm">E-mailadres voor ons antwoord</label><input class="inp" id="bzwm" type="email" autocomplete="email" maxlength="120" value="${esc(z.m!=null ? z.m : PROF.email || '')}">
    ${z.err ? `<p class="bzwerr" role="alert">${esc(z.err)}</p>` : ''}
    <button class="btn cream" data-a="bzwSend" ${z.busy ? 'disabled' : ''}>${z.busy ? 'Versturen...' : 'Verstuur bezwaar'}</button></div>`;
}
// bestaande accounts zonder 18+-bevestiging: één keer vragen
function viewAge(){
  const g = ui.ag || {};
  return `<div class="sheetbg"><div class="sheet prem agesheet" role="dialog" aria-label="18+"><img class="wkimg" src="img/koning.webp?v=1" alt="" width="110" height="99"><small class="premk">Even checken</small><h2>Slokske is voor 18+</h2>
    <div class="chks"><button class="chk ${g.adult ? 'on' : ''}" data-a="agAdult" role="checkbox" aria-checked="${!!g.adult}"><i>${ic('check')}</i><span>Ik ben 18 jaar of ouder</span></button><button class="chk ${g.news ? 'on' : ''}" data-a="agNews" role="checkbox" aria-checked="${!!g.news}"><i>${ic('check')}</i><span>Stuur me nieuws en acties per mail<small>Mag, hoeft niet. Uitzetten kan altijd onder Meer</small></span></button></div>
    <button class="btn cream" data-a="agOk" ${g.adult ? '' : 'disabled'}>Doorgaan</button><button class="alink" data-a="agNo">Ik ben nog geen 18</button></div></div>`;
}
function viewMenu(){
  if(PROF && PROF.blk) return viewBlock();
  if(PROF && !PROF.adult && !role) return viewAge();
  if(ui.ad && S && (S.phase==='lobby' || S.phase==='end')) return viewAd();
  if(ui.welkom && welkomOn()) return viewWelkom();
  if(ui.soon!=null) return viewSoon();
  if(ui.vipOnly) return viewVipOnly();
  if(ui.inst) return viewInstall();
  if(ui.bvUitleg) return viewBevelUitleg();
  if(ui.buy) return viewBuy();
  if(ui.prem) return viewPremium();
  if(ui.del && PROF) return viewDel();
  if(ui.join && !role && PROF) return viewJoin();
  if(ui.menu && ui.rules && !(role && S)) return viewRules(ui.rules);
  if(!ui.menu || !role || !S){ ui.rules = null; return ''; }
  if(ui.rules) return viewRules(ui.rules);
  const host = role==='host', inGame = ['play','result','sum'].includes(S.phase);
  let h = `<div class="sheetbg"><div class="sheet" role="dialog" aria-label="Menu"><h3>Menu</h3>`;
  if(RULES[S.mode]) h += `<button class="btn" data-a="rules" data-v="${S.mode}">${ic('info')} Speluitleg: ${MODES[S.mode].l}</button>`;
  h += `<button class="btn" data-a="sound">${ic(SND.on ? 'sound' : 'mute')} Geluid ${SND.on ? 'uit' : 'aan'}zetten</button>`;
  if(host){
    if(['play','result'].includes(S.phase) && S.r && S.mode!=='bus' && !['vier','br','ub','bord'].includes(S.mode)) h += `<button class="btn" data-a="restart">${ic('refresh')} Ronde opnieuw starten</button>`;
    if(inGame) h += `<button class="btn" data-a="stop">${ic('flag')} Naar de eindstand</button>`;
    if(S.phase!=='lobby') h += `<button class="btn" data-a="toLobby">${ic('home')} Terug naar de lobby</button>`;
    h += `<button class="btn" data-a="close">${ic('exit')} Spel afsluiten</button>`;
  } else h += `<button class="btn" data-a="leave">${ic('home')} Naar het hoofdmenu</button>`;
  return h + `<button class="btn ghost" data-a="menuClose">Sluiten</button></div></div>`;
}

