'use strict';
/* ================= Slokske Bordspel ================= */
/* Spelregels en data staan bovenaan, de weergave en animaties onderaan.
   Nieuwe kaarten: voeg een regel toe aan BD_CARDS met een fx uit bdCardFx.
   Nieuwe drank: voeg een product toe aan BD_DR, nieuwe vragen aan BD_DQ. */

// ---------- het bord ----------
const BD_N = 40, BD_START = 300, BD_PASS = 50, BD_TR_WIN = 5, BD_TR_LAP = 2;
const BD_LVL = ['Basis', 'Bar', 'Club', 'VIP'], BD_MUL = [1, 2, 4, 7];
const BD_BOARD = 'start prop kans prop drank bonus duel prop chaos prop jail drank sabo kans prop duel prop drank bonus tele jackpot kans prop chaos prop duel drank kans bonus sabo tele prop drank kans prop duel chaos drank jackpot kans'.split(' ');
const BD_SETS = {
  bruin:{l:'Gezellig', c:'#9a6a3f'}, bier:{l:'Bierwereld', c:'#e0892c'}, zon:{l:'Zomer', c:'#d9ad1f'},
  avond:{l:'Avond', c:'#d6407a'}, nacht:{l:'Nacht', c:'#6c4bd8'}
};
const BD_PROPS = {
  1:{l:'Bruin café', g:'bruin', set:'bruin', p:60, h:6, i:'beer'},
  3:{l:'Café', g:'cafe', set:'bruin', p:60, h:6, i:'cheers'},
  7:{l:'Biergarten', g:'biergarten', set:'bier', p:100, h:10, i:'sun'},
  9:{l:'Speciaalbiercafé', g:'speciaal', set:'bier', p:120, h:12, i:'goblet'},
  14:{l:'Strandtent', g:'strand', set:'zon', p:140, h:14, i:'sun'},
  16:{l:'Festivalterrein', g:'festival', set:'zon', p:160, h:16, i:'music'},
  22:{l:'Cocktailbar', g:'cocktail', set:'avond', p:180, h:18, i:'shots'},
  24:{l:'Wijnbar', g:'wijn', set:'avond', p:200, h:20, i:'wine'},
  31:{l:'Nachtclub', g:'club', set:'nacht', p:240, h:24, i:'music'},
  34:{l:'VIP-club', g:'vip', set:'nacht', p:280, h:28, i:'crown'}
};
const BD_T = {
  start:  {l:'Start', g:'start', c:'#2c8550', i:'flag', d:'Kom je langs, dan krijg je 50 munten startgeld. Met 5 trofeeën is Start de finish.'},
  prop:   {l:'Gebied', c:'#777', i:'home', d:'Koop het gebied, of betaal huur aan de eigenaar.'},
  kans:   {l:'Kans', g:'kans', c:'#2f6fca', i:'question', d:'Trek een kanskaart. Meestal iets goeds.'},
  drank:  {l:'Drank', g:'drank', c:'#c27a2c', i:'drink', d:'Trek een drankkaart met een vraag of uitdaging over jullie drankvoorraad.'},
  duel:   {l:'Duel', g:'duel', c:'#b93a45', i:'target', d:'Daag iemand uit. De winnaar krijgt een trofee.'},
  jackpot:{l:'Jackpot', g:'jackpot', c:'#d4a017', i:'star', d:'Trek een jackpotkaart met een grote beloning.'},
  chaos:  {l:'Chaos', g:'chaos', c:'#7a3fb0', i:'shuffle', d:'Trek een chaoskaart. Die raakt vaak iedereen.'},
  jail:   {l:'Gevangenis', g:'jail', c:'#55504a', i:'lock', d:'Je zit vast. Ontsnap met een vrijkaart of een goed antwoord.'},
  tele:   {l:'Teleport', g:'tele', c:'#1a9aa0', i:'bolt', d:'Kies een bestemming en flits erheen.'},
  bonus:  {l:'Bonus', g:'bonus', c:'#3aa35a', i:'gift', d:'Je krijgt een willekeurige bonus.'},
  sabo:   {l:'Sabotage', g:'sabo', c:'#8b2a2a', i:'skull', d:'Kies een sabotagekaart en zit een tegenstander dwars.'}
};
const BD_DECKS = [['kans','Kans'], ['chaos','Chaos'], ['jackpot','Jackpot'], ['drank','Drank'], ['sabo','Sabotage']];
// [rij, kolom] op een raster van 11 bij 11, Start rechtsonder, met de klok mee
const bdXY = i => i<=10 ? [10, 10-i] : i<=20 ? [10-(i-10), 0] : i<=30 ? [0, i-20] : [i-30, 10];

// ---------- drankvoorraad ----------
// [naam, alcoholpercentage, omschrijving]
const BD_DR = {
  sterk:   {l:'Sterke drank', s:'21 tot 45%', i:'shots', c:'#b93a45', items:[
    ['Wodka', 40, 'Kleurloze, neutrale sterke drank, vaak gestookt uit graan of aardappel'],
    ['Rum', 40, 'Sterke drank van suikerriet of melasse, populair in het Caribisch gebied'],
    ['Whisky', 40, 'Sterke drank die jaren rijpt op houten vaten, bekend uit Schotland en Ierland'],
    ['Gin', 40, 'Sterke drank met de typische smaak van jeneverbessen'],
    ['Jenever', 35, 'Oud-Hollandse graandrank, jong of oud'],
    ['Tequila', 38, 'Sterke drank uit Mexico, gemaakt van agave'],
    ['Jägermeister', 35, 'Duitse kruidendrank met een hert op het etiket']]},
  likeur:  {l:'Likeurtjes', s:'onder 21%', i:'bottle', c:'#c2569a', items:[
    ['Baileys', 17, 'Ierse roomlikeur met whiskey'],
    ['Passoa', 17, 'Likeur met de smaak van passievrucht'],
    ['Safari', 20, 'Fruitige likeur met onder andere mango en papaja'],
    ['Pisang Ambon', 17, 'Groene likeur met de smaak van banaan'],
    ['Advocaat', 17, 'Dikke gele likeur van eieren, suiker en brandewijn']]},
  bier:    {l:'Bier', s:'pils en meer', i:'beer', c:'#e0892c', items:[
    ['Pils', 5, 'Helder, goudgeel en fris bier'],
    ['Witbier', 5, 'Troebel bier met tarwe, vaak met sinaasappelschil en koriander'],
    ['Radler', 2, 'Bier gemengd met citroenlimonade'],
    ['Bokbier', 6.5, 'Donker, moutig bier dat vooral in de herfst wordt gedronken']]},
  wijn:    {l:'Wijn', s:'rood, wit en bubbels', i:'wine', c:'#8e2a4a', items:[
    ['Rode wijn', 13, 'Wijn die zijn kleur krijgt van de schillen van blauwe druiven'],
    ['Witte wijn', 12, 'Frisse wijn, meestal van witte druiven'],
    ['Rosé', 12, 'Roze wijn die maar kort met de schillen in contact komt'],
    ['Prosecco', 11, 'Italiaanse mousserende wijn']]},
  speciaal:{l:'Speciaalbier', s:'tripel, IPA en meer', i:'goblet', c:'#a0662a', items:[
    ['Tripel', 8.5, 'Sterk, goudblond bier, vaak uit België'],
    ['IPA', 6.5, 'Hoppig, bitter bier: India Pale Ale'],
    ['Dubbel', 7, 'Donker, moutig abdijbier'],
    ['Quadrupel', 10, 'Zwaar, donker en zoetig bier']]},
  nul:     {l:'Alcoholvrij', s:'0%', i:'glass', c:'#2c8550', items:[
    ['0.0 bier', 0, 'Bier zonder alcohol'],
    ['Frisdrank', 0, 'Prik met smaak, zoals cola of sinas'],
    ['Water', 0, 'De beste drank tussendoor'],
    ['Mocktail', 0, 'Cocktail zonder alcohol']]}
};
// drankvragen: [vraag, goed antwoord, fout, fout, fout]
const BD_DQ = {
  bier:[['Wat zijn de vier basisingrediënten van bier?','Water, mout, hop en gist','Water, suiker, gist en citroen','Mout, rijst, honing en hop','Water, druiven, hop en gist'],
    ['Wat is een radler?','Bier met citroenlimonade','Bier met cola','Bier met wodka','Bier met appelsap'],
    ['Welke plant geeft bier zijn bittere smaak?','Hop','Gerst','Tarwe','Maïs'],
    ['Waar wordt witbier vaak mee op smaak gebracht?','Sinaasappelschil en koriander','Kaneel en vanille','Munt en citroengras','Peper en zout'],
    ['Hoe heet het schuim op een glas bier ook wel?','De kraag','De hoed','De muts','De wolk']],
  speciaal:[['Waar staat IPA voor?','India Pale Ale','Irish Pale Ale','International Premium Ale','Imperial Pils Ale'],
    ['Wat is een tripel meestal?','Een sterk, goudblond bier','Een licht, alcoholarm bier','Een donker fruitbier','Een bier met koffie'],
    ['Wanneer mag een bier trappist heten?','Als het in of onder toezicht van een trappistenabdij is gebrouwen','Als het drie keer gegist is','Als het uit België komt','Als het meer dan 8% alcohol heeft'],
    ['In welk seizoen wordt bokbier traditioneel vooral gedronken?','In de herfst','In de zomer','In de lente','Alleen met kerst'],
    ['Welk land staat bekend om abdijbieren zoals dubbel en tripel?','België','Spanje','Griekenland','Zweden']],
  wijn:[['Van welke vrucht wordt wijn gemaakt?','Druiven','Appels','Kersen','Pruimen'],
    ['Uit welk land komt prosecco?','Italië','Frankrijk','Spanje','Portugal'],
    ['Mousserende wijn mag alleen champagne heten als hij komt uit...','De Champagnestreek in Frankrijk','Heel Frankrijk','Italië','Elk land in Europa'],
    ['Hoe krijgt rode wijn zijn kleur?','Van de schillen van blauwe druiven','Door er bessensap aan toe te voegen','Door lang te rijpen in de zon','Door kleurstof'],
    ['Wat is cava?','Spaanse mousserende wijn','Italiaanse rode wijn','Franse zoete wijn','Portugese likeur']],
  sterk:[['Van welke plant wordt tequila gemaakt?','Agave','Cactusvijg','Suikerriet','Maïs'],
    ['Waarvan wordt rum gemaakt?','Suikerriet of melasse','Aardappelen','Druiven','Rijst'],
    ['Wat geeft gin zijn typische smaak?','Jeneverbessen','Anijs','Kaneel','Munt'],
    ['Wat is het verschil tussen jonge en oude jenever?','De manier van stoken, niet de leeftijd','Oude jenever is minstens tien jaar oud','Jonge jenever bevat geen alcohol','Oude jenever is van druiven gemaakt'],
    ['Welk dier staat op het etiket van Jägermeister?','Een hert','Een beer','Een adelaar','Een paard']],
  likeur:[['Wat is de basis van Baileys?','Room en Ierse whiskey','Melk en rum','Koffie en wodka','Room en gin'],
    ['Wat zit er in advocaat?','Eieren, suiker en brandewijn','Avocado en room','Banaan en melk','Vanille en rum'],
    ['Welke kleur heeft Pisang Ambon?','Groen','Blauw','Rood','Geel'],
    ['Naar welke vrucht smaakt Passoa?','Passievrucht','Ananas','Kokos','Aardbei'],
    ['Wat is een likeur?','Een zoete alcoholische drank met smaakmakers','Een bier met fruit','Een wijn die extra lang rijpt','Een alcoholvrije siroop']],
  nul:[['Wat is een mocktail?','Een cocktail zonder alcohol','Een cocktail met extra alcohol','Een warme cocktail','Een cocktail met melk'],
    ['Wat is een virgin mojito?','Een mojito zonder rum','Een mojito met extra munt','Een mojito met wodka','Een mojito met cola'],
    ['Hoeveel alcohol zit er in 0.0 bier?','Vrijwel niets','Ongeveer 2 procent','Ongeveer 5 procent','Net zo veel als pils'],
    ['Wat drink je het beste tussen alcoholische drankjes door?','Water','Koffie','Energiedrank','Nog een biertje']]
};
const bdAllStock = () => Object.fromEntries(Object.keys(BD_DR).map(k => [k, BD_DR[k].items.map(it => it[0])]));
const bdCfg = () => { const c = (S.set && S.set.bd) || {}; return {rounds:[15,25,40].includes(c.rounds) ? c.rounds : 25, stock:c.stock || bdAllStock(), slok:BD_SLOKSET[c.slok] ? c.slok : 'normaal', freq:c.freq==='soms' ? 'soms' : 'vaak'}; };
// beschikbare categorieën met hun gekozen producten
const bdStock = () => { const st = bdCfg().stock; return Object.keys(BD_DR).map(k => ({k, items:BD_DR[k].items.filter(it => (st[k]||[]).includes(it[0]))})).filter(x => x.items.length); };
const bdItems = () => bdStock().flatMap(x => x.items.map(it => ({cat:x.k, n:it[0], abv:it[1], d:it[2]})));

// ---------- kaartstapels ----------
const BD_CARDS = {
  kans:[
    {t:'Je wint een pubquiz. Ontvang 100 munten.', fx:'coins', n:100},
    {t:'Fooi van de barman. Ontvang 50 munten.', fx:'coins', n:50},
    {t:'Ga drie vakjes vooruit.', fx:'move', n:3},
    {t:'Taxi naar Start: ga naar Start en pak je startgeld.', fx:'goto'},
    {t:'Je mag nog een keer: extra beurt.', fx:'extra'},
    {t:'Uitsmijter aan jouw kant: je krijgt een schildkaart tegen sabotage.', fx:'card', c:'schild'},
    {t:'Vrijkaart: hiermee kom je gratis uit de gevangenis.', fx:'card', c:'vrij'},
    {t:'Bonusvraag: beantwoord hem goed en win een trofee.', fx:'trophyq'},
    {t:'Rondje van de zaak: je krijgt 10 munten van iedere speler.', fx:'collect', n:10}],
  chaos:[
    {t:'Stoelendans: iedereen schuift door naar de plek van de volgende speler.', fx:'rotate'},
    {t:'Rondje andersom: de speelvolgorde draait om.', fx:'reverse'},
    {t:'Kroegquiz voor iedereen. De snelste met het goede antwoord wint 60 munten.', fx:'allquiz'},
    {t:'Overname: twee gebieden van verschillende eigenaars wisselen van eigenaar.', fx:'swap'},
    {t:'Happy hour: één ronde lang betaalt iedereen dubbele huur.', fx:'happy'},
    {t:'Drooglegging: één ronde lang betaalt niemand huur.', fx:'dry'},
    {t:'Robin Hood: de rijkste speler geeft 50 munten aan de armste.', fx:'robin'}],
  jackpot:[
    {t:'Jackpot! Ontvang 150 munten.', fx:'coins', n:150},
    {t:'Ontvang 100 munten.', fx:'coins', n:100},
    {t:'Trofeevraag: een goed antwoord is een trofee.', fx:'trophyq'},
    {t:'Gratis verbouwing: een van jouw gebieden gaat een niveau omhoog.', fx:'upgrade'},
    {t:'Cadeau van de gemeente: je krijgt een vrij gebied.', fx:'freeprop'},
    {t:'VIP-pakket: een schildkaart en een vrijkaart.', fx:'cards'}],
  sabo:[
    {t:'Blokkade: het duurste gebied van je tegenstander levert één ronde geen huur op.', fx:'blok'},
    {t:'Huurverhoging: je tegenstander betaalt de volgende keer dubbele huur.', fx:'dbl'},
    {t:'Zakkenroller: steel een kaart van je tegenstander, of 30 munten als die geen kaarten heeft.', fx:'steel'},
    {t:'Uitdaging: dwing je tegenstander tot een duel.', fx:'duel'},
    {t:'Barrekening: je tegenstander betaalt jou 40 munten.', fx:'tax'},
    {t:'Uitsmijter: je krijgt een schild tegen de volgende sabotage.', fx:'shield'}],
  bonus:[
    {t:'Ontvang 40 munten.', fx:'coins', n:40},
    {t:'Ontvang 60 munten.', fx:'coins', n:60},
    {t:'Je krijgt een schildkaart.', fx:'card', c:'schild'},
    {t:'Je krijgt een vrijkaart.', fx:'card', c:'vrij'},
    {t:'Je reputatie stijgt met 2.', fx:'rep', n:2}]
};
const BD_HAND = {schild:{l:'Schild', i:'shield'}, vrij:{l:'Vrijkaart', i:'unlock'}, vip:{l:'VIP-pas: volgende huur gratis', i:'crown'}, barman:{l:'Barmankaart: volgende huur half', i:'beer'}};

// ---------- kroegen: elke horecaplek heeft een eigen gastheer met opdrachten ----------
const BD_LOC = {bruin:'bar', cafe:'bar', biergarten:'bier', speciaal:'bier', cocktail:'cocktail', club:'club', vip:'club'};
// wie je tegenkomt per soort kroeg: de portier en de DJ duiken ook buiten de club op
const BD_LOCN = {bar:['bar', 'bar', 'bar', 'dj', 'portier'], bier:['bier', 'bier', 'bier', 'dj'], club:['portier', 'portier', 'dj', 'club', 'club'], cocktail:['cocktail', 'cocktail', 'cocktail', 'dj']};
// moods: t is de tekst ({d} wordt een drank uit de voorraad), n munten, rep reputatie, card een handkaart,
// slok slokken voor jou, all slokken voor iedereen, djx een speciale ronde, vipduo een VIP-pas voor jou en een maatje
const BD_NPC = {
  bar:{n:'De barman', i:'beer', c:'#9a6a3f', fig:'barman',
    hi:['Nou, laat maar eens zien wat je kunt!', 'Wat mag het zijn? En kom niet aan met kraanwater.', 'Jij weer? Goed, ik heb een uitdaging voor je.', 'Hier weet de barman alles. Bewijs jij het tegendeel?',
      'Ik tap al dertig jaar. Mij maak je niks wijs.', 'Rustig aan aan mijn bar. Eerst iets laten zien.', 'Er staat nog een rekening open, maar daar hebben we het straks over.', 'De vaste klanten kijken mee. Stel ze niet teleur.'],
    opts:[['quiz', 'Win een drankquiz', 'Goed: 40 munten. Fout: 2 slokken'], ['raad', 'Raad mijn bestelling', 'Goed: 40 munten. Fout: 2 slokken'], ['indruk', 'Maak indruk op de barman', 'Barmankaart'],
      ['proost', 'Proost met de barman', '2 slokken en 30 munten'], ['uitdaag', 'Daag iemand uit', 'Quizduel: verliezer 3 slokken'], ['grap', 'Grappige kroegvraag', 'Goed: 30 munten. Fout: 2 slokken'], ['betaal', 'Betaal en loop door', '25 munten, verder niets']],
    moods:[{t:'Jij hebt vorige keer je rekening niet betaald. Dat wordt een boete van 20 munten.', n:-20},
      {t:'Jij bent mijn favoriete klant. Hier, een barmankaart: je volgende huur is half.', card:'barman'},
      {t:'Je hebt een uitdaging van mij gewonnen, weet je nog? Hier zijn 30 munten bonus.', n:30},
      {t:'Eerst afrekenen, vriend. Dat is 3 slokken van het huis, of je koopt ze af.', slok:3},
      {t:'Ik zet de muziek harder: speciale ronde! Een ronde lang komt er op elke slokopdracht 1 slok bij.', djx:1},
      {t:'Rondje van de barman: iedereen 1 slok {d}.', all:1},
      {t:'Jij kijkt alsof je dorst hebt. 2 slokken {d}, en hier 20 munten fooi terug.', slok:2, n:20}],
    win:['Kijk, dat noem ik nou een vakman.', 'Niet slecht. Die zag ik niet aankomen.', 'Respect. Jij mag hier vaker komen.'],
    lose:['Dat dacht ik al. Drink er maar eentje op.', 'Haha, nee. Maar je glas is nog niet leeg.', 'Volgende keer beter. Proost op de poging.']},
  club:{n:'De bartender', i:'crown', c:'#6c4bd8', fig:'bartender',
    hi:['Welkom in de club! Wat drink je, en wat kun je?', 'Rustig aan. Eerst laten zien dat je hier thuishoort.', 'De DJ is los vanavond. Jij ook?', 'Achter mij zit de VIP-area. Verdien je plekje maar.', 'Hier aan de bar gelden mijn regels. Klaar?'],
    opts:[['dans', 'Win een dansbattle', '60 munten, verliezer 2 slokken'], ['nummer', 'Raad de artiest', 'Goed: 40 munten. Fout: 2 slokken'], ['cocktail', 'Cocktailquiz', 'Goed: 40 munten. Fout: 2 slokken'], ['vip', 'Verdien VIP-status', 'VIP-pas'], ['drankje', 'Drankje van de bar', '3 slokken en 40 munten']],
    moods:[{t:'Vandaag niet. Ik schenk jou niks, er gebeurt verder niets.'},
      {t:'Jij staat op de lijst! Je krijgt een VIP-pas: je volgende huur is gratis.', card:'vip'},
      {t:'Clubbonus: de DJ roept je naam om. Je krijgt 30 munten.', n:30},
      {t:'Laatste ronde aan de bar: iedereen 2 slokken {d}.', all:2}],
    win:['Jij hoort hier thuis.', 'Zo, dat had ik niet verwacht.', 'Goed bezig. De DJ zag het ook.'],
    lose:['Dat was niks. Drink maar.', 'Niet jouw avond. Proost.', 'Oei. Volgende keer beter.']},
  bier:{n:'De biertapper', i:'beer', c:'#e0892c', fig:'barman',
    hi:['Prost! Wat weet jij eigenlijk van bier?', 'Een grote pul of eerst een vraag? Allebei goed.', 'Proef de sfeer maar. Ik heb een uitdaging.', 'Hier drinken we bier zoals het hoort. Kun jij dat ook?', 'De bierkenner aan de bar wil je testen.'],
    opts:[['bquiz', 'Bierquiz', 'Goed: 40 munten. Fout: 2 slokken'], ['bherk', 'Bierherkenning', 'Goed: 40 munten. Fout: 2 slokken'], ['bestel', 'Besteluitdaging', 'Bierkaart'],
      ['proef', 'Bierproeverij', 'Goed: 50 munten en 2 uitdelen. Fout: 3 slokken'], ['kenner', 'De bierkenner', 'Strikvraag: 60 munten of 4 slokken'], ['aanbod', 'Speciale aanbieding', 'Jij en een maatje 2 slokken, 40 munten']],
    moods:[{t:'Speciale bierkaart van het huis: 40 munten en 1 reputatie.', n:40, rep:1},
      {t:'Je stoot een volle pul om. 15 munten voor de schade.', n:-15},
      {t:'Onverwachte rekening! 4 slokken, of je koopt ze af.', slok:4},
      {t:'Happy hour aan de tap: iedereen 1 slok {d}.', all:1},
      {t:'Twee halen, één betalen: 2 slokken {d} en 30 munten.', slok:2, n:30}],
    win:['Prost! Jij weet waar je het over hebt.', 'Een echte kenner. Dat zie je niet vaak.', 'Goed geproefd.'],
    lose:['Nee nee, dat is iets heel anders.', 'Daar zou een echte kenner om lachen.', 'Proef nog maar eens.']},
  cocktail:{n:'De mixoloog', i:'shots', c:'#d6407a', fig:'bartender',
    hi:['Shaken of stirred? Eerst een vraag.', 'Mijn cocktails zijn kunst. Herken jij ze?', 'Achter deze bar gebeurt magie. Doe je mee?'],
    opts:[['cherk', 'Cocktailherkenning', 'Goed: 40 munten. Fout: 2 slokken'], ['ingr', 'Ingrediëntenquiz', 'Goed: 40 munten. Fout: 2 slokken'], ['mix', 'Mix-uitdaging', 'Cocktailkaart'], ['proefglas', 'Proefglaasje', '2 slokken en 30 munten']],
    moods:[{t:'Speciale cocktailkaart: 40 munten en 1 reputatie.', n:40, rep:1},
      {t:'Je gooit een glas om bij het proosten. 15 munten voor de schade.', n:-15},
      {t:'Nieuwe cocktail van het huis, iedereen proeft mee: 1 slok voor de hele tafel.', all:1}],
    win:['Prachtig. Jij hebt smaak.', 'Bravo, dat was een lastige.', 'Dat is kunst.'],
    lose:['Nee, schat. Proef nog eens.', 'Dat zit er niet in. Drink maar.', 'Bijna. Maar bijna is niet goed.']},
  portier:{n:'De portier', i:'shield', c:'#3b3f58', fig:'portier',
    hi:['Jou ken ik niet. Eerst laten zien wat je kunt.', 'Ho ho, niet zo snel. Wat kom je doen?', 'Vol is vol. Tenzij je me overtuigt.', 'Je schoenen zijn niet goed. Maar misschien kun je iets anders.', 'Naam? Die staat hier niet. Nog niet.'],
    opts:[['deur', 'Overtuig de portier', 'Lukt het: 40 munten. Anders 2 slokken en 20 munten'], ['lijst', 'Naam op de lijst', 'Vraag goed: 30 munten. Fout: 2 slokken'], ['vipdeur', 'Via de VIP-ingang', '40 munten voor een VIP-pas']],
    moods:[{t:'Jij komt er vanavond niet in. 2 slokken op de stoep, en dan door.', slok:2},
      {t:'Jij mag door naar de VIP, en je mag iemand meenemen.', vipduo:1},
      {t:'Ik herken je! Gratis binnen, en hier 30 munten voor de bar.', n:30}],
    win:['Oké. Kom maar binnen.', 'Netjes. Jij mag door.', 'Goed dan. Maar ik hou je in de gaten.'],
    lose:['Volgende.', 'Niet vanavond, vriend.', 'Dat overtuigt me niet.']},
  dj:{n:'De DJ', i:'music', c:'#d6407a', fig:'dj',
    hi:['Is dit een feestje of een begrafenis? Ik heb een opdracht.', 'Volgende plaat is voor jou. Ben je er klaar voor?', 'Handen in de lucht! En jij, kom eens hier.', 'Ik zag je dansen. Dat kan beter.'],
    opts:[['stil', 'De muziek valt stil', 'Wie het laatst bevriest, drinkt 3'], ['zing', 'Zing het refrein', 'Goed: 3 slokken uitdelen. Fout: 3 slokken'], ['special', 'Speciale ronde', 'Een ronde lang +1 slok op elke opdracht'], ['dans', 'Win een dansbattle', '60 munten, verliezer 2 slokken']],
    moods:[{t:'Feestnummer! Iedereen 2 slokken en handen in de lucht.', all:2},
      {t:'Ik roep je naam om in de microfoon. Hier, 30 munten.', n:30},
      {t:'Spontane proefronde van de DJ: iedereen 1 slok {d}, en jij krijgt 30 munten.', all:1, n:30}],
    win:['Dat is de vibe!', 'Jij snapt het feest.', 'Yes! Dit is waarom ik draai.'],
    lose:['Ik zet hem maar even zachter.', 'Oei, dat ging mis.', 'Niet in de maat, maat.']}
};
const BD_ORDER = [
  ['Iets donkers uit de tap, zoet en moutig, vooral in de herfst.', 'Bokbier'],
  ['Iets fris en troebels van tarwe, met een schijfje citroen of sinaasappel.', 'Witbier'],
  ['Gewoon een goudgeel biertje met een mooie schuimkraag.', 'Pils'],
  ['Bier gemengd met citroenlimonade, lekker licht.', 'Radler'],
  ['Koffie met whiskey en een laagje room erop.', 'Irish coffee'],
  ['Aperol met prosecco en een scheut bruiswater.', 'Aperol spritz'],
  ['Iets zonder alcohol met tonic, ijs en een schijfje komkommer.', 'Alcoholvrije gin-tonic'],
  ['Een borrelglaasje Hollands graandistillaat, tot de rand vol.', 'Jenever'],
  ['Witte wijn, maar dan met bruiswater aangelengd.', 'Witte wijn spritzer'],
  ['Cola met een schijfje citroen en veel ijs, zonder alcohol.', 'Cola']];
const BD_SONGS = [['Bohemian Rhapsody','Queen'], ['Dancing Queen','ABBA'], ['Rolling in the Deep','Adele'], ['Blinding Lights','The Weeknd'], ['Hotel California','Eagles'],
  ['Shape of You','Ed Sheeran'], ['Smells Like Teen Spirit','Nirvana'], ['Zoutelande','BLØF'], ['Het is een nacht','Guus Meeuwis'], ['Levels','Avicii'],
  ['Animals','Martin Garrix'], ['Toxic','Britney Spears'], ['Billie Jean','Michael Jackson'], ['Bad Guy','Billie Eilish'], ['Wonderwall','Oasis']];
const BD_CK = [['Mojito', ['witte rum', 'limoen', 'munt', 'suiker', 'bruiswater']], ['Piña colada', ['rum', 'kokosroom', 'ananassap']],
  ['Margarita', ['tequila', 'triple sec', 'limoensap']], ['Cosmopolitan', ['wodka', 'triple sec', 'cranberrysap', 'limoen']],
  ['Moscow mule', ['wodka', 'gemberbier', 'limoen']], ['Aperol spritz', ['Aperol', 'prosecco', 'bruiswater']],
  ['Espresso martini', ['wodka', 'koffielikeur', 'espresso']], ['Negroni', ['gin', 'Campari', 'rode vermout']],
  ['Cuba libre', ['rum', 'cola', 'limoen']], ['Tequila sunrise', ['tequila', 'sinaasappelsap', 'grenadine']], ['Caipirinha', ['cachaça', 'limoen', 'suiker']]];
const BD_BEER = [['Pils', 'Goudgeel, helder en licht bitter. De meest getapte bierstijl van Nederland.'],
  ['Witbier', 'Troebel en fris, gebrouwen met tarwe en vaak gekruid met koriander en sinaasappelschil.'],
  ['Weizen', 'Duits tarwebier met tonen van banaan en kruidnagel.'],
  ['Tripel', 'Goudblond, sterk (rond 8 tot 9 procent) en kruidig.'],
  ['Stout', 'Bijna zwart, met tonen van koffie en chocolade door geroosterde mout.'],
  ['IPA', 'Extra gehopt, met een bittere en fruitige smaak.'],
  ['Bokbier', 'Donker, zoetig en moutig, vooral te drinken in de herfst.'],
  ['Dubbel', 'Donkerbruin abdijbier met tonen van karamel en rozijnen.']];
const BD_BLAAS = ['Sta 15 seconden op één been met je ogen dicht.', 'Loop 8 stappen hak-aan-teen in een rechte lijn.',
  'Zeg drie keer snel achter elkaar: de koetsier poetst de postkoets.', 'Raak met je ogen dicht met je wijsvinger je neus aan, eerst links en dan rechts.',
  'Tel hardop terug van 30 naar 0 in stappen van 3.', 'Zeg het alfabet achterstevoren op, van Z tot en met P.',
  'Sta 20 tellen op je tenen zonder te wiebelen.', 'Leg een munt op je hoofd en loop een rondje om de tafel zonder dat hij valt.'];
const BD_DEUR = ['Doe je beste catwalk naar de deur en terug.', 'Zeg in één adem je naam, je lievelingsdrankje en waarom je hier hoort.', 'Laat 10 seconden je beste danspas zien.',
  'Overtuig de portier in drie zinnen dat je de DJ kent.', 'Praat 15 seconden met een zelfverzonnen accent.', 'Doe een bekende artiest na, de rest moet raden wie.', 'Maak een buiging en zeg een gedicht van vier regels over bier.'];
const BD_STEM = ['Wie wordt vanavond als eerste aangeschoten?', 'Wie heeft de slechtste danspasjes?', 'Wie stuurt vanavond nog een bericht waar diegene morgen spijt van heeft?',
  'Wie bestelt altijd als laatste een rondje?', 'Wie kletst de barman het makkelijkst om?', 'Wie valt als eerste in slaap op de bank?', 'Wie zingt het hardst mee met foute muziek?',
  'Wie is de grootste stamgast van de groep?', 'Wie verliest vanavond iets: jas, telefoon of sleutels?', 'Wie is vanavond het luidst?'];
const BD_CATS = ['biermerken', 'cocktails', 'liedjes van André Hazes', 'dranken die met een B beginnen', 'landen die bekend zijn om hun bier', 'drankspellen', 'foute feestnummers', 'kroegen die jullie kennen', 'soorten borrelhapjes', 'woorden die rijmen op bier'];
// slokmomenten: c = waar (soort kroeg, soort vakje, rent of any), w = wie drinkt, t = tekst. {me} jij, {t} de ander, {ns} het aantal slokken, {d} een drank uit de voorraad
const BD_SL = [
  {c:['any'], w:'me', t:'Proost op de avond. {me} neemt {ns}.'},
  {c:['any'], w:'me', t:'Iemand zegt dat je veter los zit. Je keek. {ns} voor {me}.'},
  {c:['any'], w:'me', t:'{me} lacht het hardst om de eigen grap: {ns}.'},
  {c:['any'], w:'pick', t:'{me} wijst iemand aan die {ns} neemt.'},
  {c:['any'], w:'pick', t:'Wie keek als laatste op de telefoon? {me} beslist en wijst aan: {ns}.'},
  {c:['any'], w:'all', t:'Iedereen heft het glas: {ns} voor de hele tafel.'},
  {c:['any'], w:'all', t:'Proosten met z\'n allen: glazen omhoog, {ns}.'},
  {c:['any'], w:'others', t:'{me} mag even rusten. De rest neemt {ns}.'},
  {c:['any'], w:'left', t:'Je buur aan de ene kant heeft dorst: {t} neemt {ns}.'},
  {c:['any'], w:'right', t:'De volgende speler, {t}, drinkt alvast {ns} op de goede afloop.'},
  {c:['any'], w:'duo', t:'{me} kiest een drinkmaatje. Samen nemen jullie {ns}, armen in elkaar.'},
  {c:['any'], w:'lead', t:'Wie bovenaan staat, moet bijtanken: {t} neemt {ns}.'},
  {c:['any'], w:'last', t:'Troostslok voor wie de minste munten heeft: {t} neemt {ns}.'},
  {c:['any'], w:'tafel', t:'Tafelronde: {ns} samen weg, eerlijk verdeeld over iedereen.'},
  {c:['any'], w:'vote'}, {c:['any'], w:'vote'},
  {c:['any'], w:'cat'}, {c:['any'], w:'cat'},
  {c:['any'], w:'face', t:'Staarwedstrijd: {me} tegen {t}. Wie het eerst lacht of wegkijkt, drinkt {ns}.'},
  {c:['any'], w:'face', t:'Duimworstelen: {me} tegen {t}. De verliezer drinkt {ns}.'},
  {c:['any'], w:'face', t:'Steen, papier, schaar: {me} tegen {t}, best of three. De verliezer drinkt {ns}.'},
  {c:['bar'], w:'me', t:'De barman schuift een {d} naar {me}: {ns}, van het huis.'},
  {c:['bar'], w:'pick', t:'Stamgastentraditie: {me} wijst iemand aan die {ns} neemt, voor het geluk van het café.'},
  {c:['bar'], w:'all', t:'In het café wordt meegezongen. Iedereen {ns} tussen de coupletten door.'},
  {c:['bar'], w:'face', t:'Bierviltje flippen: {me} tegen {t}. Wie het eerst mist, drinkt {ns}.'},
  {c:['bar'], w:'tafel', t:'De barman zet een volle kan op tafel: {ns} samen, eerlijk verdeeld.'},
  {c:['bier'], w:'me', t:'Grote pul {d} voor {me}: {ns}, met beide handen vast.'},
  {c:['bier'], w:'duo', t:'Proost in de biergarten: {me} en een maatje nemen samen {ns} {d}.'},
  {c:['bier'], w:'all', t:'Prost! De hele tafel drinkt {ns} {d}.'},
  {c:['bier'], w:'tafel', t:'Literpul voor de tafel: {ns} samen, eerlijk verdeeld.'},
  {c:['club'], w:'me', t:'De bas dreunt en {me} staat op de dansvloer: {ns} tussen het dansen door.'},
  {c:['club'], w:'pick', t:'Op de volle dansvloer wijst {me} iemand aan: {ns} en een dansje.'},
  {c:['club'], w:'all', t:'Drop! Iedereen springt en neemt {ns}.'},
  {c:['club'], w:'face', t:'Dance-off: {me} tegen {t}, 10 seconden. Wie het slechtst danst, drinkt {ns}.'},
  {c:['cocktail'], w:'me', t:'Shaken, niet geroerd: {me} neemt {ns} {d}.'},
  {c:['cocktail'], w:'duo', t:'Cocktail voor twee: {me} en een maatje, {ns} met een rietje.'},
  {c:['drank'], w:'me', t:'Drankvakje: {me} proeft {ns} {d}.'},
  {c:['drank'], w:'pick', t:'Drankvakje: {me} schenkt in en wijst iemand aan voor {ns} {d}.'},
  {c:['kans', 'jackpot', 'bonus'], w:'pick', t:'Geluk gehad. {me} deelt {ns} uit aan iemand naar keuze.'},
  {c:['kans', 'jackpot', 'bonus'], w:'others', t:'Op het geluk van {me}: de rest drinkt {ns}.'},
  {c:['sabo', 'chaos'], w:'me', t:'Dat valt verkeerd: {me} neemt {ns}.'},
  {c:['sabo', 'chaos'], w:'all', t:'Chaos aan tafel: iedereen {ns}.'},
  {c:['jail'], w:'me', t:'In de cel krijg je alleen {d}: {ns} voor {me}.'},
  {c:['start'], w:'all', t:'Weer een rondje om het bord: iedereen {ns} op de start.'},
  {c:['tele'], w:'me', t:'Teleporteren maakt dorstig: {ns} voor {me}.'},
  {c:['rent'], w:'me', t:'Huur betaald? Spoel het weg met {ns}.'},
  {c:['rent'], w:'owner', t:'De huisbaas proost op jouw huur: {t} neemt {ns}.'}];
const BD_SLT = {bar:'Aan de bar', bier:'Aan de tap', club:'Op de dansvloer', cocktail:'Aan de cocktailbar', drank:'Drankvakje', rent:'Huur', jail:'In de cel', start:'Start'};
// slokken als spelwaarde: t is het doel per speler per ronde
const BD_SLOKSET = {punten:{l:'Punten', t:5}, rustig:{l:'Rustig', t:3}, normaal:{l:'Normaal', t:5}};
const BD_AF = 5; // afkopen of puntenvariant: 5 munten per slok, die gaan naar de kotspot
// meerkeuzevraag met drie foute antwoorden uit een lijst
function bdMc(label, q, ok, pool){ const opts = shuffle([ok, ...shuffle(pool.filter(x => x!==ok)).slice(0, 3)]); return {label, q, opts, ok:opts.indexOf(ok)}; }
// stemopdracht: de anderen beoordelen
function bdVote(r, label, q, subj, opts, then, extra){
  const others = S.bd.order.filter(x => bdOn(x) && !subj.includes(x));
  bdChallenge(r, Object.assign({label, q, opts, subj, dl:Date.now() + 50000}, extra || {}), others.length ? others : subj.slice(), then, 'vote');
}

// ---------- willekeurige gebeurtenissen ----------
// w is het gewicht (de kans), canta wordt apart ingepland (minstens 2 keer per spel)
const BD_EV = {
  canta:  {l:'De dronken ossenkar', i:'car', w:0, fig:'gast', c:'#d9442b', d:'Een dronken ossenkar rijdt iemand van de baan, terug naar Start.'},
  uber:   {l:'De Uber is er!', i:'car', w:4, fig:'gast', c:'#f2c230', d:'Een gele Uber haalt iedereen op en zet iedereen af bij Start.'},
  kots:   {l:'Kots-explosie', i:'skull', w:2, fig:'gast', c:'#5fbf3a', d:'Iemand trekt het niet meer: 40 munten vliegen in de kotspot. Wie op Jackpot landt, wint de pot.'},
  politie:{l:'Politiecontrole', i:'stopwatch', w:5, fig:'wout', c:'#2f6fca', d:'Blaastest! Haal de opdracht, anders 2 rondes de cel in.'},
  tocht:  {l:'Kroegentocht', i:'beer', w:5, c:'#9a6a3f', d:'Iedereen wordt naar een ander café gebracht.'},
  boos:   {l:'Barman boos', i:'thumbdown', w:6, c:'#b93a45', d:'De barman is boos: 30 munten boete.'},
  vipinv: {l:'VIP-uitnodiging', i:'crown', w:5, c:'#6c4bd8', d:'Onverwachte VIP-uitnodiging: een VIP-pas, en je mag iemand meenemen.'},
  bestel: {l:'Verkeerde bestelling', i:'cross', w:6, c:'#c27a2c', d:'Verkeerd besteld en toch betaald: 25 munten kwijt.'},
  rekening:{l:'De rekening', i:'coin', w:5, c:'#55504a', d:'De rekening komt: iedereen betaalt hetzelfde bedrag.'},
  dj:     {l:'DJ draait door', i:'music', w:4, c:'#d6407a', d:'Dansbattle! De rest stemt op de winnaar, die wint 60 munten.'},
  kater:  {l:'Katermodus', i:'gauge', w:4, c:'#7a7a7a', d:'Kater: 2 beurten gooi je met maar één dobbelsteen.'},
  stam:   {l:'De stamgast', i:'cheers', w:6, c:'#3aa35a', d:'De stamgast trakteert: 50 munten.'},
  rondje: {l:'Gratis rondje', i:'party', w:5, c:'#2c8550', d:'Gratis rondje voor de hele tafel: iedereen krijgt 25 munten.'},
  spontaan:{l:'Spontane ronde', i:'cheers', w:6, fig:'barman', c:'#c27a2c', d:'Iedereen krijgt tegelijk een slokopdracht.'},
  djkies: {l:'De DJ kiest jou', i:'music', w:4, c:'#d6407a', d:'Zing het refrein. Gehaald: uitdelen. Vals: zelf drinken.'},
  barrek: {l:'De rekening van de barman', i:'coin', w:4, fig:'barman', c:'#7a5230', d:'Drink 4 slokken of koop ze af.'},
  gratis: {l:'Gratis drankje', i:'gift', w:4, fig:'bartender', c:'#2c8550', d:'Een gratis drankje, 30 munten en 2 slokken voor een ander.'},
  deur:   {l:'Opdracht bij de deur', i:'shield', w:3, c:'#3b3f58', d:'Doe de opdracht om binnen te komen. Mislukt: 2 slokken en een beurt overslaan.'},
  proef:  {l:'Proeverij', i:'goblet', w:3, fig:'barman', c:'#a0662a', d:'Iedereen speelt mee. De snelste goede wint 60 munten, de rest neemt 1 slok.'},
  verdwaald:{l:'Verdwaald', i:'flag', w:3, fig:'gast', c:'#55504a', d:'Iemand raakt de groep kwijt en slaat de volgende beurt over.'},
  bonusb: {l:'Bonusbeurt', i:'star', w:3, c:'#c9a227', d:'Na deze beurt mag je nog een keer.'},
  toost:  {l:'Toost op de leider', i:'trophy', w:4, fig:'gast', c:'#c9a227', d:'De leider drinkt 3 slokken, de rest 1.'},
  stem:   {l:'Stemronde', i:'thumbup', w:4, c:'#6c4bd8', d:'Iedereen stemt. Wie de meeste stemmen krijgt, drinkt 3 slokken.'}
};
const bdRare = w => w<=2 ? 'Zeldzaam' : w<=4 ? 'Bijzonder' : 'Gewoon';
const BD_CAFES = [1, 3, 7, 9, 22, 24, 31, 34];

// ---------- spelstatus ----------
const bdP = id => S.bd && S.bd.p[id];
const bdOn = id => { const p = P(id); return p && p.on; };
const bdOwned = id => Object.keys(S.bd.props).filter(i => S.bd.props[i].o===id).map(Number);
const bdHasSet = (id, set) => Object.keys(BD_PROPS).filter(i => BD_PROPS[i].set===set).every(i => S.bd.props[i] && S.bd.props[i].o===id);
const bdUpCost = i => Math.round(BD_PROPS[i].p / 2);
function bdRent(i){
  const pr = S.bd.props[i], d = BD_PROPS[i];
  let h = d.h * BD_MUL[pr.l];
  if(pr.l===0 && bdHasSet(pr.o, d.set)) h *= 2;
  if(S.bd.happy) h *= 2;
  return h;
}
function bdLog(t){ S.bd.log.unshift(t); S.bd.log.length = Math.min(S.bd.log.length, 6); }
function bdNote(r, title, text, tone){ r.ev = {title, text, tone:tone||''}; (r.notes = r.notes || []).push({title, text, tone:tone||''}); }
function bdGive(id, n){ const p = bdP(id); if(p) p.coins = Math.max(0, p.coins + n); }
function bdPay(from, to, n){ const a = bdP(from); const k = Math.min(n, a.coins); a.coins -= k; if(to) bdP(to).coins += k; return k; }
function bdTrophy(id){
  const p = bdP(id);
  if(p.lapTr >= BD_TR_LAP){ p.coins += 50; return false; }
  p.tr++; p.lapTr++; p.rep++; return true;
}

// de dronken Canta: minstens twee keer per spel, op een willekeurig moment
function bdCantaPlan(max, n){
  const r1 = 2 + Math.floor(Math.random()*3), r2 = Math.min(Math.max(r1 + 1, max - 1), r1 + 3 + Math.floor(Math.random()*4));
  return [{round:Math.min(r1, max), ti:Math.floor(Math.random()*n)}, {round:Math.max(r2, Math.min(r1, max)), ti:Math.floor(Math.random()*n)}];
}
function bdCanta(r){
  const B = S.bd, C = B.canta; if(!C) return;
  B.skids = (B.skids || []).filter(k => Date.now() - k.at < 30000);
  const due = C.plan.findIndex(x => !x.done && (B.round > x.round || (B.round===x.round && B.ti >= x.ti)));
  if(due<0 && !(C.plan.every(x => x.done) && Math.random() < .03)) return;
  const vics = B.order.filter(id => bdOn(id) && bdP(id).pos!==0);
  if(!vics.length) return; // iedereen staat op Start: volgende beurt opnieuw proberen
  if(due>=0) C.plan[due].done = 1;
  const who = pick(vics), p = bdP(who), from = p.pos;
  const path = []; for(let k=-7; k<=6; k++) path.push((from + k + BD_N) % BD_N);
  p.pos = 0; p.jail = 0;
  if(who===r.who && r.st==='jail') r.st = 'roll';
  const now = Date.now();
  path.forEach((i, k) => { if(k>4) B.skids.push({i, at:now + 1900 + k*140, d:path[Math.min(k+1, path.length-1)]}); });
  r.mvs.push({k:++B.seq, canta:{who, from, path}, at:now});
  bdNote(r, 'De dronken ossenkar!', `Pas op! Een dronken ossenkar dendert over het bord en rijdt ${nm(who)} van de baan. ${nm(who)} moet terug naar Start.`, 'bad');
  Object.assign(r.ev, {ic:'car', evc:'#d9442b', rare:'Gegarandeerd', fig:'gast'});
  bdLog(`De dronken ossenkar ramde ${nm(who)} terug naar Start`);
  if(S.cm) S.cm.note = `De dronken ossenkar ramt ${nm(who)} terug naar Start`;
}
function bdEvent(r){
  const B = S.bd;
  if(B.evGap > 0){ B.evGap--; return; }
  if(Math.random() > .2) return;
  const list = Object.keys(BD_EV).filter(k => BD_EV[k].w && k!==B.evLast && bdEvOk(k));
  if(!list.length) return;
  let x = Math.random() * list.reduce((t, k) => t + BD_EV[k].w, 0), id = list[0];
  for(const k of list){ x -= BD_EV[k].w; if(x < 0){ id = k; break; } }
  bdEvRun(r, id);
}
const bdFree = () => S.bd.order.filter(id => bdOn(id) && !bdP(id).jail);
function bdEvOk(id){
  const on = S.bd.order.filter(bdOn), free = bdFree();
  if(id==='uber') return free.some(x => bdP(x).pos!==0);
  if(id==='kots') return on.some(x => bdP(x).coins > 0);
  if(id==='politie' || id==='tocht') return free.length > 0;
  if(id==='dj') return on.length >= 2;
  if(id==='djkies' || id==='deur') return free.length > 0;
  if(id==='stem' || id==='toost' || id==='verdwaald') return on.length >= 2;
  if(id==='proef') return on.length >= 2 && bdStock().some(x => BD_DQ[x.k]);
  return on.length > 0;
}
function bdEvRun(r, id){
  const B = S.bd, D = BD_EV[id], on = B.order.filter(bdOn), free = bdFree(), me = bdP(r.who);
  B.evLast = id; B.evGap = 2;
  const back = me.jail ? 'jail' : 'roll';
  const ev = {id, who:[], d:{}}, mv = () => r.mvs.push({k:++B.seq, ev, at:Date.now()});
  const note = (text, tone) => { bdNote(r, D.l, text, tone); r.ev.ic = D.i; r.ev.evc = D.c; r.ev.rare = bdRare(D.w); r.ev.fig = D.fig; bdLog(D.l + ': ' + text); };
  const money = (who, n) => { const k = n < 0 ? -bdPay(who, null, -n) : n; if(n > 0) bdGive(who, n); ev.who.push(who); ev.d[who] = k; return k; };
  if(id==='uber'){
    const riders = free.filter(x => bdP(x).pos!==0);
    ev.from = {}; riders.forEach(x => { ev.from[x] = bdP(x).pos; bdP(x).pos = 0; }); ev.who = riders;
    mv(); note('Iedereen instappen! De gele Uber rijdt langs de rand van het bord en zet ' + riders.map(nm).join(', ') + ' af bij Start. Munten, gebieden en trofeeën blijven gewoon van jullie.');
  } else if(id==='kots'){
    const w = pick(on.filter(x => bdP(x).coins > 0)), k = bdPay(w, null, 40);
    B.pot = (B.pot || 0) + k; ev.who = [w]; ev.n = k; mv();
    note(`O nee... ${nm(w)} trekt het niet meer! ${k} munten vliegen in de kotspot (nu ${B.pot}). Wie op Jackpot landt, wint de pot.`, 'bad');
  } else if(id==='politie'){
    const w = pick(free), task = pick(BD_BLAAS); ev.who = [w]; mv();
    note(`Politiecontrole! ${nm(w)} moet blazen: ${task} Wiebel je, val je of doe je dronken? Dan zit je 2 rondes in de cel.`, 'bad');
    r.back = back; r.focus = w;
    bdVote(r, 'Blaastest', `${nm(w)}: ${task}`, [w], ['Gehaald', 'Gezakt'], 'blaas', {dl:Date.now() + 60000});
  } else if(id==='tocht'){
    const spots = shuffle(BD_CAFES.slice()); ev.who = free.slice(); mv();
    const moves = free.map((x, j) => { let to = spots[j % spots.length]; if(to===bdP(x).pos) to = spots[(j + free.length) % spots.length]; return {who:x, to}; });
    bdJump(r, moves);
    note('Kroegentocht! ' + moves.map(m => nm(m.who) + ' gaat naar ' + BD_PROPS[m.to].l).join(', ') + '. Gewoon even rondkijken: hier betaal je deze keer niets.', 'good');
  } else if(id==='boos'){ const w = pick(on), k = money(w, -30); mv(); note(`De barman is boos op ${nm(w)}. Boete: ${-k} munten.`, 'bad'); }
  else if(id==='vipinv'){ const w = pick(on), b = pick(on.filter(x => x!==w)); bdP(w).cards.push('vip'); if(b) bdP(b).cards.push('vip'); ev.who = b ? [w, b] : [w]; ev.txt = 'VIP-pas'; mv(); note(`${nm(w)} krijgt een onverwachte VIP-uitnodiging${b ? ' en neemt ' + nm(b) + ' mee. Allebei een VIP-pas' : '. Een VIP-pas'}: de volgende huur is gratis.`, 'good'); }
  else if(id==='bestel'){ const w = pick(on), k = money(w, -25); mv(); note(`${nm(w)} bestelde het verkeerde en betaalt toch: ${-k} munten kwijt.`, 'bad'); }
  else if(id==='rekening'){ const n = pick([10, 20, 30, 40]); on.forEach(x => money(x, -n)); mv(); note(`De rekening komt: iedereen betaalt ${n} munten.`, 'bad'); }
  else if(id==='dj'){
    const a = pick(on), b = pick(on.filter(x => x!==a)); ev.who = [a, b]; mv();
    note(`De DJ draait door! Dansbattle: ${nm(a)} tegen ${nm(b)}. Dans 20 seconden, de rest stemt. De winnaar krijgt 60 munten.`);
    r.back = back; r.focus = a;
    bdVote(r, 'Dansbattle', `Dans 20 seconden: ${nm(a)} tegen ${nm(b)}. Wie danste het best?`, [a, b], [nm(a), nm(b)], 'dans', {who2:[a, b]});
  } else if(id==='kater'){ const w = pick(on); bdP(w).kater = 2; ev.who = [w]; ev.txt = 'Kater'; mv(); note(`${nm(w)} heeft een kater en gooit 2 beurten met maar één dobbelsteen.`, 'bad'); }
  else if(id==='stam'){ const w = pick(on); money(w, 50); mv(); note(`De stamgast trakteert ${nm(w)} op 50 munten.`, 'good'); }
  else if(id==='rondje'){ on.forEach(x => money(x, 25)); mv(); note('Gratis rondje! Iedereen krijgt 25 munten.', 'good'); }
  else if(id==='spontaan'){ const n = pick([1, 2, 2, 3]); ev.who = on.slice(); ev.txt = '+' + n; mv(); note(`Spontane ronde! Iedereen neemt ${n} ${sl(n)} ${bdDr('bar', n)}.`); bdSlok(r, on.map(x => ({id:x, n})), D.l, ''); }
  else if(id==='djkies'){
    const w = pick(free), sg = pick(BD_SONGS); ev.who = [w]; ev.txt = 'Zingen'; mv();
    note(`De DJ kiest ${nm(w)}! Zing 15 seconden het refrein van "${sg[0]}" van ${sg[1]}. Gehaald: 3 slokken uitdelen. Vals: zelf 3 slokken.`);
    r.back = back; r.focus = w;
    bdVote(r, 'De DJ kiest jou', `${nm(w)}: zing het refrein van "${sg[0]}" van ${sg[1]}.`, [w], ['Gehaald', 'Vals'], 'djkies');
  }
  else if(id==='barrek'){ const w = pick(on); ev.who = [w]; ev.txt = '4 slokken'; mv(); note(`De barman legt de rekening voor ${nm(w)} neer: 4 slokken, of afkopen voor ${4 * BD_AF} munten.`, 'bad'); bdSlok(r, [{id:w, n:4}], D.l, ''); }
  else if(id==='gratis'){
    const w = pick(on), b = pick(on.filter(x => x!==w)); money(w, 30); mv();
    note(`${nm(w)} wint een gratis drankje: 1 slok ${bdDr('club', 1)} en 30 munten.${b ? ' ' + nm(w) + ' trakteert ' + nm(b) + ' op 2 slokken.' : ''}`, 'good');
    bdSlok(r, [{id:w, n:1}].concat(b ? [{id:b, n:2}] : []), D.l, '');
  }
  else if(id==='deur'){
    const w = pick(free), t = pick(BD_DEUR); ev.who = [w]; ev.txt = 'Opdracht'; mv();
    note(`${nm(w)} moet een opdracht doen om binnen te komen: ${t} Mislukt: 2 slokken en de volgende beurt overslaan.`);
    r.back = back; r.focus = w;
    bdVote(r, 'Opdracht bij de deur', `${nm(w)}: ${t}`, [w], ['Mag naar binnen', 'Geweigerd'], 'deur');
  }
  else if(id==='proef'){
    const st = bdStock().filter(x => BD_DQ[x.k]), k = (st.find(x => x.k==='bier' || x.k==='speciaal') || pick(st)).k; ev.who = on.slice(); mv();
    note(`Proeverij van ${BD_DR[k].l.toLowerCase()}! Iedereen beantwoordt de vraag. De snelste goede wint 60 munten, de rest neemt 1 slok.`);
    r.back = back; bdChallenge(r, bdQuiz('drank', k), on, 'proef');
  }
  else if(id==='verdwaald'){ const w = pick(on.filter(x => x!==r.who)); bdP(w).skip = 1; ev.who = [w]; ev.txt = 'Beurt over'; mv(); note(`${nm(w)} raakt de groep kwijt op weg naar de volgende kroeg en slaat de volgende beurt over.`, 'bad'); }
  else if(id==='bonusb'){ r.extraNext = true; ev.who = [r.who]; ev.txt = 'Extra beurt'; mv(); note(`${nm(r.who)} krijgt een bonus: na deze beurt nog een keer.`, 'good'); }
  else if(id==='toost'){ const l = on.slice().sort((a, b) => bdP(b).tr - bdP(a).tr || bdP(b).coins - bdP(a).coins)[0]; ev.who = on.slice(); mv(); note(`Toost op de leider! ${nm(l)} drinkt 3 slokken, de rest 1.`); bdSlok(r, on.map(x => ({id:x, n:x===l ? 3 : 1})), D.l, ''); }
  else if(id==='stem'){ const q = draw('bd-stem', BD_STEM); ev.who = on.slice(); mv(); note(`Stemronde: ${q} Wie de meeste stemmen krijgt, drinkt 3 slokken.`); r.back = back; bdVote(r, 'Stemronde', q, [], on.map(nm), 'slokvote', {whoN:on.slice(), sn:3}); }
  if(S.cm) S.cm.note = D.l;
}
// ---------- slokmomenten: drinken als spelwaarde, met afkopen en een puntenvariant ----------
// een drank uit de voorraad die bij de plek past; bij veel slokken nooit sterke drank of likeur
function bdDr(ctx, n){
  const pref = {bar:['bier', 'sterk', 'wijn'], bier:['bier', 'speciaal'], club:['sterk', 'likeur', 'wijn', 'bier'], cocktail:['likeur', 'sterk', 'nul']}[ctx];
  let all = bdItems(); if(n >= 4) all = all.filter(x => x.abv <= 15);
  const its = pref ? all.filter(x => pref.includes(x.cat)) : all;
  const it = pick(its.length ? its : all); return it ? it.n : 'van je drankje';
}
function bdSlokAdd(m, id, n){
  const B = S.bd; if(!id || !bdOn(id) || n <= 0) return;
  B.sips += n;
  if(bdCfg().slok==='punten'){ const k = bdPay(id, null, n * BD_AF); B.pot = (B.pot || 0) + k; m.list.push({id, n, k:0, paid:k}); }
  else m.list.push({id, n, k:addSips(id, n)});
}
function bdSlok(r, list, title, text){
  const boost = S.bd.djx > 0 ? 1 : 0, m = {title, text:text || '', list:[], boost};
  list.forEach(e => bdSlokAdd(m, e.id, e.n + boost));
  if(!m.list.length) return null;
  (r.sl = r.sl || []).push(m); return m;
}
// wijs iemand aan (duo: jij drinkt mee); zonder keuze kiest het spel bij einde beurt
function bdSlokPick(r, n, title, text, duo){
  if(!bdOthers(r.who).length) return null;
  const boost = S.bd.djx > 0 ? 1 : 0, m = {title, text:text || '', list:[], boost, pick:{n:n + boost, duo:!!duo}};
  (r.sl = r.sl || []).push(m); return m;
}
function bdSlokFill(r, m, t){ (m.pick.duo ? [r.who, t] : [t]).forEach(id => bdSlokAdd(m, id, m.pick.n)); }
function bdAmt(kind, owed){
  const vaak = bdCfg().freq==='vaak';
  if(kind==='x') return pick([10, 12]);
  if(kind==='g') return pick(owed > 6 ? [2, 3, 3] : vaak ? [1, 2, 2, 3] : [2, 3, 3]);
  const a = vaak ? [2, 2, 3, 3, 5, 5] : [3, 3, 5, 5, 8]; if(owed > 6) a.push(5, 5, 8); if(owed > 14) a.push(8, 8);
  return pick(a);
}
// na elke worp: misschien een slokmoment. Het spel houdt bij hoeveel er al gedronken is en stuurt bij naar het gekozen gemiddelde
function bdSlokMoment(r){
  const B = S.bd; if(r.st==='npc' || r.st==='ch' || r.finale) return;
  const T = BD_SLOKSET[bdCfg().slok].t, owed = T * B.turns - B.sips;
  let p = (bdCfg().freq==='soms' ? .45 : .7) + owed * .08; p = owed < -6 ? .1 : Math.max(.12, Math.min(.97, p));
  if(Math.random() > p) return;
  const t = r.sq || BD_BOARD[r.at], ctx = t==='prop' ? (BD_LOC[BD_PROPS[r.at].g] || 'prop') : t;
  const cx = [ctx, 'any']; if(r.rentTo) cx.push('rent');
  const two = bdOthers(r.who).length > 0;
  const ok = BD_SL.map((x, i) => i).filter(i => { const x = BD_SL[i];
    if(!x.c.some(k => cx.includes(k)) || (B.slLast || []).includes(i)) return false;
    if(['vote', 'cat', 'face'].includes(x.w) && (r.st!=='done' || !two)) return false;
    if(['pick', 'duo', 'others', 'left', 'right', 'face', 'lead', 'last'].includes(x.w) && !two) return false;
    if(x.w==='owner' && !r.rentTo) return false;
    if(x.w==='tafel' && owed < 6 && Math.random() > .15) return false;
    return true; });
  if(!ok.length) return;
  const wts = ok.map(i => BD_SL[i].c.includes('any') ? 1 : 3);
  let x = Math.random() * wts.reduce((a, b) => a + b, 0), i = ok[0];
  for(let j = 0; j < ok.length; j++){ x -= wts[j]; if(x < 0){ i = ok[j]; break; } }
  B.slLast = [i].concat(B.slLast || []).slice(0, 14);
  bdSlokRun(r, BD_SL[i], ctx, owed);
}
function bdSlokRun(r, x, ctx, owed){
  const me = r.who, on = S.bd.order.filter(bdOn), ix = on.indexOf(me);
  const n = bdAmt(x.w==='all' || x.w==='others' ? 'g' : x.w==='tafel' ? 'x' : 'p', owed);
  let tgt = null;
  if(x.w==='left') tgt = on[(ix - 1 + on.length) % on.length];
  if(x.w==='right') tgt = on[(ix + 1) % on.length];
  if(x.w==='lead') tgt = on.slice().sort((a, b) => bdP(b).tr - bdP(a).tr || bdP(b).coins - bdP(a).coins)[0];
  if(x.w==='last') tgt = on.slice().sort((a, b) => bdP(a).coins - bdP(b).coins)[0];
  if(x.w==='owner') tgt = r.rentTo;
  if(x.w==='face') tgt = pick(bdOthers(me));
  const fill = t => t.replace(/\{me\}/g, nm(me)).replace(/\{t\}/g, tgt ? nm(tgt) : '').replace(/\{ns\}/g, n + ' ' + sl(n)).replace(/\{d\}/g, bdDr(ctx, n));
  const title = BD_SLT[r.rentTo && x.c.includes('rent') ? 'rent' : ctx] || 'Slokmoment';
  if(x.w==='vote'){ const q = draw('bd-stem', BD_STEM); r.back = 'done'; bdVote(r, 'Stemronde', `${q} Wie de meeste stemmen krijgt, drinkt ${n} ${sl(n)}.`, [], on.map(nm), 'slokvote', {whoN:on.slice(), sn:n, dl:Date.now() + 40000}); return; }
  if(x.w==='cat'){ const c = draw('bd-cat', BD_CATS); r.back = 'done'; bdVote(r, 'Categorieën', `Noem om de beurt ${c}. Wie hapert of iets herhaalt, drinkt ${n} ${sl(n)}. Wie haperde?`, [], on.map(nm).concat('Niemand'), 'slokvote', {whoN:on.concat(null), sn:n, dl:Date.now() + 60000}); return; }
  if(x.w==='face'){ r.back = 'done'; bdVote(r, 'Uitdaging', fill(x.t) + ' Wie verloor?', [me, tgt], [nm(me), nm(tgt)], 'slokvote', {whoN:[me, tgt], sn:n, dl:Date.now() + 45000}); return; }
  if(x.w==='pick' || x.w==='duo'){ bdSlokPick(r, n, title, fill(x.t), x.w==='duo'); return; }
  let list = [];
  if(x.w==='me') list = [{id:me, n}];
  else if(x.w==='all') list = on.map(id => ({id, n}));
  else if(x.w==='others') list = bdOthers(me).map(id => ({id, n}));
  else if(x.w==='tafel'){ const per = Math.floor(n / on.length), extra = shuffle(on.slice()).slice(0, n % on.length); list = on.map(id => ({id, n:per + (extra.includes(id) ? 1 : 0)})); }
  else if(tgt) list = [{id:tgt, n}];
  bdSlok(r, list, title, fill(x.t));
}
// gastheer van een kroeg
function bdNpc(r, pos, passed){
  const loc = BD_LOC[BD_PROPS[pos].g], k = pick(BD_LOCN[loc] || [loc]), N = BD_NPC[k];
  const fill = t => t.replace(/\{d\}/g, bdDr(loc, 2));
  r.npc = {pos, passed, k, loc, line:fill(pick(N.hi))};
  if(Math.random() < .3){ const m = pick(N.moods); r.npc.mood = m; r.npc.line = fill(m.t); }
  else {
    const two = bdOthers(r.who).length;
    let o = N.opts.filter(x => !['dans', 'uitdaag', 'aanbod', 'stil'].includes(x[0]) || two);
    if(o.length > 3) o = shuffle(o).slice(0, 3);
    r.npc.opts = o.map(x => x[0]);
  }
  r.st = 'npc';
}
function bdNpcGo(r){ const n = r.npc; r.npcAt = n.pos; r.npc = null; bdLand(r, n.pos, n.passed); }
function bdNpcPick(r, o){
  const n = r.npc, me = r.who, N = BD_NPC[n.k];
  n.opt = o;
  // directe keuzes zonder opdracht
  const direct = (text, tone, sips) => { bdNote(r, N.n, text, tone); if(sips) bdSlok(r, sips, N.n, ''); bdLog(`${nm(me)} bij ${N.n.toLowerCase()}: ${(N.opts.find(x => x[0]===o) || [0, ''])[1].toLowerCase()}`); r.npcSay = {k:n.k, t:text, n:(r.notes || []).length}; bdNpcGo(r); };
  if(o==='proost'){ bdGive(me, 30); direct(`Proost! 2 slokken ${bdDr(n.loc, 2)} en 30 munten voor jou.`, 'good', [{id:me, n:2}]); return; }
  if(o==='betaal'){ const k = bdPay(me, null, 25); direct(`Je betaalt ${k} munten en loopt door. Geen gedoe.`, ''); return; }
  if(o==='aanbod'){ const b = pick(bdOthers(me)); bdGive(me, 40); direct(`Speciale aanbieding! Jij${b ? ' en ' + nm(b) : ''} nemen 2 slokken ${bdDr('bier', 2)}, en jij krijgt 40 munten.`, 'good', [{id:me, n:2}].concat(b ? [{id:b, n:2}] : [])); return; }
  if(o==='drankje'){ bdGive(me, 40); direct(`Van de bar: 3 slokken ${bdDr('club', 3)} en 40 munten.`, 'good', [{id:me, n:3}]); return; }
  if(o==='proefglas'){ bdGive(me, 30); direct('Proefglaasje van het huis: 2 slokken en 30 munten.', 'good', [{id:me, n:2}]); return; }
  if(o==='special'){ S.bd.djx = S.bd.order.filter(bdOn).length; direct('Speciale ronde! Een ronde lang komt er op elke slokopdracht 1 slok bij.', 'good'); return; }
  if(o==='vipdeur'){ if(bdP(me).coins >= 40){ bdP(me).coins -= 40; bdP(me).cards.push('vip'); direct('40 munten en je loopt via de VIP-ingang naar binnen. Je krijgt een VIP-pas: je volgende huur is gratis.', 'good'); } else direct('Daar heb je niet genoeg munten voor. Achteraan aansluiten.', 'bad'); return; }
  if(o==='quiz'){ const st = bdStock().filter(x => BD_DQ[x.k]); bdChallenge(r, st.length ? bdQuiz('drank', pick(st).k) : bdQuiz('drank', 'bier'), [me], 'npc'); }
  else if(o==='raad'){ const it = pick(BD_ORDER); bdChallenge(r, bdMc('Raad de bestelling', '"' + it[0] + '"', it[1], BD_ORDER.map(x => x[1])), [me], 'npc'); }
  else if(o==='nummer'){ const it = pick(BD_SONGS); bdChallenge(r, bdMc('Raad de artiest', `Van wie is "${it[0]}"?`, it[1], BD_SONGS.map(x => x[1])), [me], 'npc'); }
  else if(o==='cocktail' || o==='cherk'){ const it = pick(BD_CK); bdChallenge(r, bdMc('Cocktailherkenning', 'Welke cocktail maak je met ' + it[1].join(', ') + '?', it[0], BD_CK.map(x => x[0])), [me], 'npc'); }
  else if(o==='ingr'){
    const it = pick(BD_CK), wrong = pick(BD_CK.flatMap(x => x[1]).filter(g => !it[1].includes(g))), ins = shuffle(it[1].slice()).slice(0, 3), opts = shuffle([wrong, ...ins]);
    bdChallenge(r, {label:'Ingrediëntenquiz', q:`Wat zit er NIET in een ${it[0]}?`, opts, ok:opts.indexOf(wrong)}, [me], 'npc');
  }
  else if(o==='bquiz') bdChallenge(r, bdQuiz('drank', 'bier'), [me], 'npc');
  else if(o==='bherk'){ const it = pick(BD_BEER); bdChallenge(r, bdMc('Bierherkenning', it[1], it[0], BD_BEER.map(x => x[0])), [me], 'npc'); }
  else if(o==='indruk') bdVote(r, 'Maak indruk op de barman', `${nm(me)}: vertel in 30 seconden je beste kroegverhaal of laat een bartruc zien.`, [me], ['Indruk gemaakt', 'Niet onder de indruk'], 'npc');
  else if(o==='vip') bdVote(r, 'VIP-status', `${nm(me)}: overtuig de bartender. Loop als een ster naar binnen en poseer 10 seconden voor de fotografen.`, [me], ['Welkom in de VIP', 'Niet op de lijst'], 'npc');
  else if(o==='bestel') bdVote(r, 'Besteluitdaging', `${nm(me)}: bestel hardop in het Duits twee grote bier, een brezel en de rekening, zonder te haperen.`, [me], ['Gelukt', 'Mislukt'], 'npc');
  else if(o==='mix') bdVote(r, 'Mix-uitdaging', `${nm(me)}: bedenk in 30 seconden een eigen cocktail (alcoholvrij mag), geef hem een naam en verkoop hem aan de groep.`, [me], ['Lekker!', 'Niet bestellen'], 'npc');
  else if(o==='dans'){ const b = pick(bdOthers(me)); bdVote(r, 'Dansbattle', `Dans 20 seconden: ${nm(me)} tegen ${nm(b)}. Wie danste het best?`, [me, b], [nm(me), nm(b)], 'npc', {who2:[me, b]}); }
  else if(o==='grap') bdChallenge(r, bdQuiz('wnw'), [me], 'npc');
  else if(o==='uitdaag'){ const b = pick(bdOthers(me)), st = bdStock().filter(x => BD_DQ[x.k]); bdChallenge(r, st.length ? bdQuiz('drank', pick(st).k) : bdQuiz('algemeen'), [me, b], 'npc'); }
  else if(o==='proef'){
    const its = bdItems().filter(x => x.cat==='bier' || x.cat==='speciaal');
    if(its.length >= 3){ const it = pick(its); bdChallenge(r, bdMc('Bierproeverij', 'Je proeft: ' + it.d.charAt(0).toLowerCase() + it.d.slice(1) + '. Welk bier is dit?', it.n, its.map(x => x.n)), [me], 'npc'); }
    else { const it = pick(BD_BEER); bdChallenge(r, bdMc('Bierproeverij', it[1], it[0], BD_BEER.map(x => x[0])), [me], 'npc'); }
  }
  else if(o==='kenner') bdChallenge(r, bdQuiz('drank', Math.random() < .6 ? 'speciaal' : 'bier'), [me], 'npc');
  else if(o==='lijst') bdChallenge(r, bdQuiz('algemeen'), [me], 'npc');
  else if(o==='deur') bdVote(r, 'De portier', `${nm(me)}: ${pick(BD_DEUR)}`, [me], ['Mag naar binnen', 'Geweigerd'], 'npc');
  else if(o==='zing'){ const sg = pick(BD_SONGS); bdVote(r, 'Zing het refrein', `${nm(me)}: zing 15 seconden het refrein van "${sg[0]}" van ${sg[1]}.`, [me], ['Gehaald', 'Vals'], 'npc'); }
  else if(o==='stil'){ const on = S.bd.order.filter(bdOn); bdVote(r, 'De muziek valt stil', 'De DJ zet de muziek stil en iedereen bevriest. Wie bewoog als laatste? Die drinkt 3 slokken.', [], on.map(nm), 'npc', {whoN:on, sn:3}); }
  bdNote(r, N.n, (N.opts.find(x => x[0]===o) || [0, ''])[1] + '.');
}
function bdStart(){
  const ids = S.players.filter(p => p.on).map(p => p.id), c = bdCfg();
  S.bd = {p:{}, props:{}, order:shuffle(ids.slice()), ti:-1, round:0, max:c.rounds, happy:0, dry:0, log:[], seq:0, winner:null, why:'', skids:[], canta:{plan:bdCantaPlan(c.rounds, ids.length)}};
  ids.forEach(id => S.bd.p[id] = {pos:0, coins:BD_START, tr:0, rep:0, cards:[], jail:0, lapTr:0, dbl:0, kater:0, sit:0});
  S.bd.sips = 0; S.bd.turns = 0; S.bd.djx = 0; S.bd.slLast = [];
  S.bd.pot = 0; S.bd.evGap = 1; S.bd.evLast = ''; S.bd.gid = Date.now();
  S.total = c.rounds;
  bdNext(false);
}
function bdNext(extra){
  const B = S.bd;
  if(!extra){
    for(let k=0;k<B.order.length;k++){
      B.ti = (B.ti + 1) % B.order.length;
      if(B.ti===0){ B.round++; S.n = B.round; if(B.round > B.max){ bdFinish(null, 'rondes'); return; } bucket('Ronde '+B.round, ''); }
      if(bdOn(B.order[B.ti])){ const q = bdP(B.order[B.ti]); if(q.skip > 0){ q.skip--; bdLog(`${nm(B.order[B.ti])} slaat een beurt over`); continue; } break; }
    }
    B.turns = (B.turns || 0) + 1;
  }
  const who = B.order[B.ti], me = bdP(who);
  S.r = {type:'bd', t0:Date.now(), who, st:me.jail ? 'jail' : 'roll', extra:!!extra, mvs:[], notes:[]};
  if(!extra){ bdCanta(S.r); if(!S.r.mvs.length) bdEvent(S.r); }
  S.res = null; S.phase = 'play'; push();
}
function bdEndTurn(){
  const B = S.bd, r = S.r;
  if(B.happy) B.happy--;
  if(B.dry) B.dry--;
  if(B.djx) B.djx--;
  Object.values(B.props).forEach(pr => { if(pr.blk) pr.blk--; });
  bdNext(!!r.extraNext);
}
function bdFinish(id, why){
  const B = S.bd;
  if(!id){ const rk = B.order.slice().sort((a,b) => bdP(b).tr-bdP(a).tr || bdP(b).rep-bdP(a).rep || bdP(b).coins-bdP(a).coins); id = rk[0]; }
  B.winner = id; B.why = why;
  if(S.cm) S.cm.note = nm(id)+' wint het bordspel';
  goEnd();
}

// ---------- bewegen ----------
function bdMove(r, who, steps){
  const p = bdP(who), path = [p.pos]; let pos = p.pos, fin = false;
  for(let s=0; s<Math.abs(steps); s++){
    pos = (pos + (steps>0 ? 1 : -1) + BD_N) % BD_N; path.push(pos);
    if(steps>0 && pos===0){
      p.coins += BD_PASS; p.lapTr = 0;
      if(p.tr >= BD_TR_WIN){ fin = true; break; }
    }
  }
  p.pos = pos;
  r.mvs.push({k:++S.bd.seq, who, path, at:Date.now()});
  return {pos, fin, passed:path.slice(1).includes(0)};
}
function bdJump(r, moves){ // moves: [{who, to}]
  const list = moves.map(m => { const p = bdP(m.who), from = p.pos; p.pos = m.to; return {who:m.who, from, to:m.to}; });
  r.mvs.push({k:++S.bd.seq, jumps:list, at:Date.now()});
}
function bdRoll(r){
  r.focus = null;
  const me = bdP(r.who), one = me.kater > 0;
  r.dice = one ? [1 + Math.floor(Math.random()*6)] : [1 + Math.floor(Math.random()*6), 1 + Math.floor(Math.random()*6)]; r.dk = S.bd.seq + 1;
  if(one) me.kater--;
  const m = bdMove(r, r.who, r.dice.reduce((x, y) => x + y, 0));
  bdLog(`${nm(r.who)} gooit ${r.dice.join(' en ')}${one ? ' (kater: één steen)' : ''}`);
  if(m.fin){ bdFinale(r); return; }
  bdLand(r, m.pos, m.passed);
  bdSlokMoment(r);
}

// ---------- landen ----------
function bdLand(r, pos, passed){
  const t = BD_BOARD[pos], me = bdP(r.who), T = BD_T[t];
  r.at = pos; r.ch = null; r.card = null; r.sq = t; r.rentTo = null;
  const pass = passed ? ` Je kwam langs Start: +${BD_PASS} munten.` : ''; let pass2 = '';
  if(t==='start'){ bdNote(r, 'Start', `Je staat op Start en krijgt ${BD_PASS} munten startgeld.`, 'good'); r.st = 'done'; return; }
  if(t==='prop'){
    if(r.npcAt!==pos && BD_LOC[BD_PROPS[pos].g] && Math.random() < .55){ bdNpc(r, pos, passed); return; }
    const d = BD_PROPS[pos], pr = S.bd.props[pos];
    if(!pr){
      if(me.coins >= d.p){ r.st = 'buy'; bdNote(r, d.l, `Dit gebied is nog vrij. Kopen voor ${d.p} munten? Huur: ${d.h} munten.${pass}`); }
      else { r.st = 'done'; bdNote(r, d.l, `Dit gebied kost ${d.p} munten. Je hebt er ${me.coins}, dus kopen lukt nu niet.${pass}`); }
    } else if(pr.o===r.who){
      if(bdCanUp(r.who, pos)){ r.st = 'up'; bdNote(r, d.l, `Jouw eigen gebied. Upgraden naar ${BD_LVL[pr.l+1]} voor ${bdUpCost(pos)} munten?${pass}`); }
      else { r.st = 'done'; bdNote(r, d.l, `Jouw eigen gebied (${BD_LVL[pr.l]}).${pr.l<3 ? ' Upgraden kan als je de hele set '+BD_SETS[d.set].l+' hebt.' : ''}${pass}`, 'good'); }
    } else {
      r.st = 'done';
      const vi = me.cards.indexOf('vip');
      if(vi>=0 && !pr.blk && !S.bd.dry){ me.cards.splice(vi, 1); bdNote(r, d.l, `Je laat je VIP-pas zien en betaalt geen huur aan ${nm(pr.o)}.${pass}`, 'good'); }
      else if(pr.blk) bdNote(r, d.l, `Dit gebied van ${nm(pr.o)} is geblokkeerd. Je betaalt geen huur.${pass}`, 'good');
      else if(S.bd.dry) bdNote(r, d.l, `Drooglegging: je betaalt geen huur aan ${nm(pr.o)}.${pass}`, 'good');
      else {
        let h = bdRent(pos); const dbl = me.dbl; if(dbl){ h *= 2; me.dbl = 0; }
        const bi = me.cards.indexOf('barman'); if(bi>=0){ me.cards.splice(bi, 1); h = Math.ceil(h / 2); pass2 = ' Je barmankaart halveert de huur.'; }
        const k = bdPay(r.who, pr.o, h); r.rentTo = pr.o;
        bdNote(r, d.l, `Gebied van ${nm(pr.o)}. Je betaalt ${k} munten huur${dbl ? ' (dubbel door sabotage)' : ''}${S.bd.happy ? ' (happy hour)' : ''}${k<h ? ', meer heb je niet' : ''}.${pass2}${pass}`, 'bad');
        bdLog(`${nm(r.who)} betaalt ${k} huur aan ${nm(pr.o)}`);
      }
    }
    return;
  }
  if(t==='kans' || t==='chaos' || t==='jackpot' || t==='bonus'){
    bdCard(r, t, draw('bd-'+t, BD_CARDS[t]));
    if(t==='jackpot' && S.bd.pot > 0){ const k = S.bd.pot; S.bd.pot = 0; bdGive(r.who, k); bdNote(r, 'Kotspot!', `Je wint ook de kotspot: ${k} munten.`, 'good'); bdLog(`${nm(r.who)} wint de kotspot (${k})`); }
    return;
  }
  if(t==='drank'){ bdDrank(r); return; }
  if(t==='duel'){
    if(bdOthers(r.who).length){ r.st = 'pickDuel'; bdNote(r, 'Duel', 'Kies wie je uitdaagt. De winnaar krijgt een trofee, de verliezer betaalt 30 munten.'); }
    else { r.st = 'done'; bdNote(r, 'Duel', 'Er is niemand om uit te dagen.'); }
    return;
  }
  if(t==='sabo'){
    const d = shuffle([...BD_CARDS.sabo.keys()]); r.sopts = d.slice(0, 2);
    r.st = 'pickSabo'; bdNote(r, 'Sabotage', 'Kies een van deze twee sabotagekaarten.'); return;
  }
  if(t==='tele'){
    if(r.viaTele){ r.st = 'done'; bdNote(r, 'Teleport', 'Je bent net al geteleporteerd. Even op adem komen.'); return; }
    const opts = shuffle([...Array(BD_N).keys()].filter(i => i!==pos && BD_BOARD[i]!=='tele' && BD_BOARD[i]!=='jail' && i!==0)).slice(0, 3);
    r.topts = opts; r.st = 'pickTele'; bdNote(r, 'Teleport', 'Kies een bestemming, of laat het toeval beslissen.'); return;
  }
  if(t==='jail'){ me.jail = 1; r.st = 'done'; bdNote(r, 'Gevangenis', 'Je zit vast. Volgende beurt kun je ontsnappen met een vrijkaart of een goed antwoord.', 'bad'); bdLog(`${nm(r.who)} zit in de gevangenis`); return; }
}
const bdOthers = id => S.bd.order.filter(x => x!==id && bdOn(x));
const bdCanUp = (id, i) => { const pr = S.bd.props[i]; return pr && pr.o===id && pr.l<3 && bdHasSet(id, BD_PROPS[i].set) && bdP(id).coins >= bdUpCost(i); };

// ---------- kaarten ----------
function bdCard(r, deck, c){
  r.card = {deck, t:c.t};
  const title = deck==='bonus' ? 'Bonus' : BD_T[deck].l+'kaart';
  bdNote(r, title, c.t, deck==='sabo' ? 'bad' : 'good');
  r.st = 'done';
  (bdCardFx[c.fx] || (() => {}))(r, c);
  bdLog(`${nm(r.who)} trekt ${title.toLowerCase()}`);
}
const bdCardFx = {
  coins:(r, c) => bdGive(r.who, c.n),
  rep:(r, c) => { bdP(r.who).rep += c.n; },
  card:(r, c) => bdP(r.who).cards.push(c.c),
  cards:r => bdP(r.who).cards.push('schild', 'vrij'),
  extra:r => { r.extraNext = true; },
  move:(r, c) => { const m = bdMove(r, r.who, c.n); if(m.fin) bdFinale(r); else bdLand(r, m.pos, m.passed); },
  goto:r => { const p = bdP(r.who); const m = bdMove(r, r.who, (BD_N - p.pos) % BD_N || BD_N); if(m.fin) bdFinale(r); else bdLand(r, m.pos, false); },
  collect:(r, c) => { let t = 0; bdOthers(r.who).forEach(id => { t += bdPay(id, r.who, c.n); }); bdNote(r, 'Rondje van de zaak', `Je krijgt in totaal ${t} munten.`, 'good'); },
  trophyq:r => bdChallenge(r, bdQuiz('algemeen'), [r.who], 'trophy'),
  allquiz:r => bdChallenge(r, bdQuiz('algemeen'), S.bd.order.filter(bdOn), 'allquiz'),
  rotate:r => {
    const ids = S.bd.order.filter(bdOn); if(ids.length<2) return;
    const pos = ids.map(id => bdP(id).pos);
    bdJump(r, ids.map((id, i) => ({who:id, to:pos[(i+1) % ids.length]})));
    bdNote(r, 'Stoelendans', 'Iedereen staat nu op de plek van de volgende speler.');
  },
  reverse:r => { S.bd.order.reverse(); S.bd.ti = S.bd.order.indexOf(r.who); },
  swap:r => {
    const own = Object.keys(S.bd.props).map(Number);
    const a = shuffle(own.slice()).find(i => own.some(j => S.bd.props[j].o!==S.bd.props[i].o));
    if(a==null){ bdNote(r, 'Overname', 'Er zijn nog niet genoeg gebieden verkocht. Er gebeurt niets.'); return; }
    const b = pick(own.filter(j => S.bd.props[j].o!==S.bd.props[a].o));
    const oa = S.bd.props[a].o; S.bd.props[a].o = S.bd.props[b].o; S.bd.props[b].o = oa;
    bdNote(r, 'Overname', `${BD_PROPS[a].l} is nu van ${nm(S.bd.props[a].o)}, ${BD_PROPS[b].l} van ${nm(S.bd.props[b].o)}.`);
  },
  happy:() => { S.bd.happy = S.bd.order.length; S.bd.dry = 0; },
  dry:() => { S.bd.dry = S.bd.order.length; S.bd.happy = 0; },
  robin:r => {
    const ids = S.bd.order.filter(bdOn).sort((a,b) => bdP(b).coins - bdP(a).coins);
    if(ids.length<2) return;
    const k = bdPay(ids[0], ids[ids.length-1], 50);
    bdNote(r, 'Robin Hood', `${nm(ids[0])} geeft ${k} munten aan ${nm(ids[ids.length-1])}.`);
  },
  upgrade:r => {
    const own = bdOwned(r.who).filter(i => S.bd.props[i].l<3);
    if(!own.length){ bdGive(r.who, 50); bdNote(r, 'Gratis verbouwing', 'Je hebt nog niets om te verbouwen. Je krijgt 50 munten.', 'good'); return; }
    const i = pick(own); S.bd.props[i].l++; bdP(r.who).rep++;
    bdNote(r, 'Gratis verbouwing', `${BD_PROPS[i].l} is nu ${BD_LVL[S.bd.props[i].l]}.`, 'good');
  },
  freeprop:r => {
    const free = Object.keys(BD_PROPS).map(Number).filter(i => !S.bd.props[i]);
    if(!free.length){ bdGive(r.who, 100); bdNote(r, 'Cadeau', 'Alle gebieden zijn al verkocht. Je krijgt 100 munten.', 'good'); return; }
    const i = pick(free); bdBuy(r.who, i, true);
    bdNote(r, 'Cadeau', `${BD_PROPS[i].l} is nu van jou.`, 'good');
  }
};
function bdBuy(id, i, free){
  const d = BD_PROPS[i], p = bdP(id);
  if(!free) p.coins -= d.p;
  S.bd.props[i] = {o:id, l:0, blk:0}; p.rep++;
  if(bdHasSet(id, d.set)){ p.rep += 3; bdLog(`${nm(id)} heeft de set ${BD_SETS[d.set].l} compleet`); }
  else bdLog(`${nm(id)} koopt ${d.l}`);
}

// ---------- sabotage ----------
function bdSabo(r, ci, tgt){
  const c = BD_CARDS.sabo[ci], t = bdP(tgt);
  r.card = {deck:'sabo', t:c.t}; r.st = 'done';
  const si = t.cards.indexOf('schild');
  if(si>=0){ t.cards.splice(si, 1); bdNote(r, 'Afgeweerd', `${nm(tgt)} had een schild. De sabotage mislukt en het schild is op.`, 'bad'); return; }
  if(c.fx==='blok'){
    const own = bdOwned(tgt).sort((a,b) => BD_PROPS[b].p - BD_PROPS[a].p);
    if(!own.length){ bdNote(r, 'Blokkade', `${nm(tgt)} heeft nog geen gebieden. De sabotage mislukt.`); return; }
    S.bd.props[own[0]].blk = S.bd.order.length;
    bdNote(r, 'Blokkade', `${BD_PROPS[own[0]].l} van ${nm(tgt)} levert één ronde geen huur op.`, 'good');
  } else if(c.fx==='dbl'){ t.dbl = 1; bdNote(r, 'Huurverhoging', `${nm(tgt)} betaalt de volgende keer dubbele huur.`, 'good'); }
  else if(c.fx==='steel'){
    if(t.cards.length){ const k = t.cards.splice(Math.floor(Math.random()*t.cards.length), 1)[0]; bdP(r.who).cards.push(k); bdNote(r, 'Zakkenroller', `Je steelt een ${BD_HAND[k].l.toLowerCase()} van ${nm(tgt)}.`, 'good'); }
    else { const k = bdPay(tgt, r.who, 30); bdNote(r, 'Zakkenroller', `${nm(tgt)} had geen kaarten. Je pakt ${k} munten.`, 'good'); }
  } else if(c.fx==='tax'){ const k = bdPay(tgt, r.who, 40); bdNote(r, 'Barrekening', `${nm(tgt)} betaalt jou ${k} munten.`, 'good'); }
  else if(c.fx==='duel'){ bdDuel(r, tgt); return; }
  bdLog(`${nm(r.who)} saboteert ${nm(tgt)}`);
}

// ---------- drank ----------
function bdDrank(r){
  const st = bdStock(), items = bdItems();
  if(!items.length){ r.st = 'done'; bdNote(r, 'Drank', 'Er is geen drank geselecteerd.'); return; }
  const kinds = ['quiz', 'proost'];
  if(items.length>=3) kinds.push('raad');
  if(items.some(x => x.abv>0)) kinds.push('abv');
  if(bdOthers(r.who).length) kinds.push('deel');
  const k = pick(kinds);
  r.card = {deck:'drank'};
  if(k==='quiz'){
    const cat = pick(st.filter(x => BD_DQ[x.k])).k;
    bdNote(r, 'Drankenquiz', `Een vraag over ${BD_DR[cat].l.toLowerCase()}. Goed is 40 munten.`);
    bdChallenge(r, bdQuiz('drank', cat), [r.who], 'drank');
  } else if(k==='raad'){
    const it = pick(items), others = shuffle(items.filter(x => x.n!==it.n)).slice(0, 3);
    const opts = shuffle([it, ...others]);
    bdNote(r, 'Raad de drank', 'Welke drank uit jullie voorraad wordt hier beschreven? Goed is 40 munten.');
    bdChallenge(r, {label:'Raad de drank', q:it.d, opts:opts.map(x => x.n), ok:opts.indexOf(it)}, [r.who], 'drank');
  } else if(k==='abv'){
    const it = pick(items.filter(x => x.abv>0));
    const set = new Set([it.abv]); const steps = it.abv>=20 ? [5,10,-5,15,-10] : [2,4,-2,6,-3];
    for(const s of shuffle(steps)){ if(set.size>=4) break; const v = Math.round((it.abv + s)*10)/10; if(v>0) set.add(v); }
    const opts = shuffle([...set]);
    bdNote(r, 'Raad het percentage', `Hoeveel procent alcohol heeft ${it.n} meestal? Goed is 40 munten.`);
    bdChallenge(r, {label:'Raad het percentage', q:`Hoeveel procent alcohol heeft ${it.n} meestal?`, opts:opts.map(v => String(v).replace('.', ',')+'%'), ok:opts.indexOf(it.abv)}, [r.who], 'drank');
  } else if(k==='proost'){
    const it = pick(items); r.item = it.n; r.st = 'proost';
    bdNote(r, 'Proost', `Proost op ${it.n}! Neem een slokje en ontvang 30 munten. Liever niet? Sla gerust over, dat mag altijd.`);
  } else {
    const it = pick(items); r.item = it.n; r.st = 'pickDeel';
    bdNote(r, 'Trakteren', `Kies iemand die op jouw kosten een slokje ${it.n} neemt. Die mag ook 20 munten aan jou betalen in plaats daarvan.`);
  }
}

// ---------- uitdagingen: quiz, duel, finale ----------
function bdQuiz(src, cat){
  if(src==='wnw' && (MV.waarNiet||[]).length){ const q = draw('wnw', MV.waarNiet); return {label:'Waar of niet waar', q:q.f, opts:['Waar', 'Niet waar'], ok:q.w ? 0 : 1}; }
  if(src==='drank' && BD_DQ[cat]){ const q = draw('bdq-'+cat, BD_DQ[cat]); const o = shuffle([0,1,2,3]); return {label:'Drankenquiz: '+BD_DR[cat].l, q:q[0], opts:o.map(i => q[i+1]), ok:o.indexOf(0)}; }
  const q = draw('quiz', V.quiz); const o = shuffle([0,1,2,3]);
  return {label:'Quizvraag', q:q[0], opts:o.map(i => q[i+1]), ok:o.indexOf(0)};
}
function bdChallenge(r, q, ids, then, kind){
  const now = Date.now();
  r.ch = Object.assign({kind:kind || 'mc', ids, then, ans:{}, t0:now, dl:now + (kind==='snel' ? 14000 : 25000)}, q || {});
  if(kind==='snel') r.ch.goAt = now + 2500 + Math.random()*3500;
  r.st = 'ch';
}
function bdDuel(r, tgt){
  const kinds = ['quiz', 'wnw', 'dobbel', 'snel'];
  const st = bdStock().filter(x => BD_DQ[x.k]);
  if(st.length) kinds.push('drank');
  const k = pick(kinds);
  const ids = [r.who, tgt];
  r.duel = tgt;
  if(k==='dobbel') bdChallenge(r, {label:'Dobbelduel', q:'Gooi allebei. De hoogste worp wint.'}, ids, 'duel', 'dobbel');
  else if(k==='snel') bdChallenge(r, {label:'Snelste vinger', q:'Tik zodra het scherm groen wordt. Te vroeg is verloren.'}, ids, 'duel', 'snel');
  else bdChallenge(r, k==='drank' ? bdQuiz('drank', pick(st).k) : bdQuiz(k==='wnw' ? 'wnw' : 'algemeen'), ids, 'duel');
  bdNote(r, 'Duel', `${nm(r.who)} tegen ${nm(tgt)}: ${r.ch.label.toLowerCase()}.`);
}
function bdFinale(r){
  const others = bdOthers(r.who).sort((a,b) => bdP(b).tr - bdP(a).tr);
  r.at = 0; r.sq = 'start';
  if(!others.length){ bdFinish(r.who, 'finale'); return; }
  const top = others.filter(id => bdP(id).tr===bdP(others[0]).tr);
  r.duel = pick(top); r.finale = true;
  bdNote(r, 'Finale', `${nm(r.who)} heeft ${BD_TR_WIN} trofeeën en bereikt de finish! Wint ${nm(r.who)} de finale tegen ${nm(r.duel)}, dan is het spel gewonnen.`, 'good');
  bdChallenge(r, bdQuiz('algemeen'), [r.who, r.duel], 'finale');
}
function bdAnswer(id, v){
  const r = S.r, ch = r.ch; if(!ch || ch.res) return;
  if(!ch.ids.includes(id) || ch.ans[id]) return;
  const now = Date.now();
  if(ch.kind==='dobbel'){ if(v!=='roll') return; ch.ans[id] = {v:1 + Math.floor(Math.random()*6), at:now}; }
  else if(ch.kind==='snel'){ if(v!=='tap') return; ch.ans[id] = {v:now < ch.goAt ? -1 : now - ch.goAt, at:now}; }
  else { if(typeof v!=='number' || v<0 || v>=ch.opts.length) return; ch.ans[id] = {v, at:now}; }
  if(ch.ids.every(x => ch.ans[x] || !bdOn(x))) bdResolve(r);
  push();
}
function bdResolve(r){
  const ch = r.ch; if(!ch || ch.res) return;
  let win = [];
  if(ch.kind==='dobbel'){
    const rolls = ch.ids.filter(x => ch.ans[x]); const best = Math.max(0, ...rolls.map(x => ch.ans[x].v));
    win = rolls.filter(x => ch.ans[x].v===best); if(win.length>1 && ch.ids.length>1) win = [];
  } else if(ch.kind==='snel'){
    const ok = ch.ids.filter(x => ch.ans[x] && ch.ans[x].v>=0).sort((a,b) => ch.ans[a].v - ch.ans[b].v);
    win = ok.slice(0, 1);
  } else {
    win = ch.ids.filter(x => ch.ans[x] && ch.ans[x].v===ch.ok).sort((a,b) => ch.ans[a].at - ch.ans[b].at);
    if(ch.ids.length>1) win = win.slice(0, 1);
  }
  if(ch.kind==='vote'){
    const tally = ch.opts.map((_, i) => ch.ids.filter(x => ch.ans[x] && ch.ans[x].v===i).length);
    if(ch.whoN){ const mx = Math.max(0, ...tally); win = mx > 0 ? ch.whoN.filter((x, i) => x && tally[i]===mx) : []; }
    else if(ch.who2){ win = tally[0]===tally[1] ? [] : [ch.who2[tally[0] > tally[1] ? 0 : 1]]; }
    else { ch.pass = tally[0] >= tally[1]; win = ch.pass ? ch.subj.slice() : []; }
    ch.tally = tally;
  }
  ch.res = {win}; r.st = 'done';
  const w = win[0], me = bdP(r.who);
  if(ch.then==='trophy'){
    if(w){ const got = bdTrophy(r.who); bdNote(r, 'Goed!', got ? 'Je verdient een trofee.' : `Je hebt deze ronde al ${BD_TR_LAP} trofeeën gehaald. Je krijgt 50 munten.`, 'good'); }
    else bdNote(r, 'Helaas', 'Dat was niet goed. Geen trofee.', 'bad');
  } else if(ch.then==='drank'){
    if(w){ bdGive(r.who, 40); me.rep++; bdNote(r, 'Goed!', 'Je verdient 40 munten en 1 reputatie.', 'good'); }
    else { bdNote(r, 'Helaas', 'Dat was niet goed. 2 slokken.', 'bad'); bdSlok(r, [{id:r.who, n:2}], 'Fout bij de drankvraag', ''); }
  } else if(ch.then==='allquiz'){
    if(w){ bdGive(w, 60); bdNote(r, 'Kroegquiz', `${nm(w)} was het snelst met het goede antwoord en wint 60 munten. Wie het fout had, neemt 1 slok.`, 'good'); }
    else bdNote(r, 'Kroegquiz', 'Niemand had het goed. Iedereen 1 slok.');
    bdSlok(r, ch.ids.filter(x => !(ch.ans[x] && ch.ans[x].v===ch.ok)).map(x => ({id:x, n:1})), 'Kroegquiz', '');
  } else if(ch.then==='duel'){
    const l = ch.ids.find(x => x!==w);
    if(w){ const got = bdTrophy(w); const k = bdPay(l, w, 30); bdNote(r, 'Duel gewonnen', `${nm(w)} wint het duel${got ? ' en krijgt een trofee' : ' (trofeelimiet bereikt: 50 munten)'}. ${nm(l)} betaalt ${k} munten en drinkt 3 slokken.`, w===r.who ? 'good' : 'bad'); bdLog(`${nm(w)} wint een duel van ${nm(l)}`); bdSlok(r, [{id:l, n:3}], 'Duel verloren', ''); }
    else bdNote(r, 'Gelijkspel', 'Niemand wint dit duel.');
  } else if(ch.then==='finale'){
    if(w===r.who){ bdNote(r, 'Kampioen!', `${nm(w)} wint de finale en het spel!`, 'good'); bdFinish(w, 'finale'); return; }
    if(w){ me.tr = Math.max(0, me.tr - 1); bdTrophy(w); bdNote(r, 'Finale verloren', `${nm(w)} wint de finale. ${nm(r.who)} verliest een trofee en moet opnieuw naar de finish.`, 'bad'); }
    else bdNote(r, 'Finale', 'Niemand had het goed. Volgende keer dat je langs Start komt, krijg je een nieuwe kans.');
  } else if(ch.then==='blaas'){
    const w0 = ch.subj[0], p = bdP(w0);
    if(ch.pass) bdNote(r, 'Blaastest gehaald', `${nm(w0)} mag doorrijden. Netjes!`, 'good');
    else {
      p.jail = 1; p.sit = 2; bdJump(r, [{who:w0, to:10}]);
      bdNote(r, 'Blaastest gezakt', `Steve-actie! ${nm(w0)} gaat 2 rondes de cel in. Een vrijkaart helpt wel.`, 'bad'); bdLog(`${nm(w0)} zakt voor de blaastest: Steve-actie`);
      Object.assign(r.ev, {ic:'lock', evc:'#2f6fca', rare:'Steve-actie', fig:'gast'});
    }
    r.st = (!ch.pass && w0===r.who) ? 'done' : r.back || 'roll'; if(r.st==='jail' && !me.jail) r.st = 'roll';
  } else if(ch.then==='dans'){
    if(w){ bdGive(w, 60); bdNote(r, 'Dansbattle', `${nm(w)} wint de dansbattle en krijgt 60 munten.`, 'good'); bdLog(`${nm(w)} wint een dansbattle`); }
    else bdNote(r, 'Dansbattle', 'Gelijkspel op de dansvloer. Niemand wint.');
    r.focus = null; r.st = r.back || 'roll'; if(r.st==='jail' && !me.jail) r.st = 'roll';
  } else if(ch.then==='npc'){
    const n = r.npc, N = BD_NPC[n.k], o = n.opt, W = pick(N.win || ['Goed gedaan.']), L = pick(N.lose || ['Helaas.']);
    const give = (k, t) => { bdGive(r.who, k); me.rep++; bdNote(r, N.n, `${W} ${t}`, 'good'); };
    const fail = (k, t) => { bdNote(r, N.n, `${L} ${t}`, 'bad'); if(k) bdSlok(r, [{id:r.who, n:k}], N.n, ''); };
    if(ch.whoN){
      if(win.length){ bdNote(r, N.n, `${win.map(nm).join(' en ')} ${win.length > 1 ? 'bewogen' : 'bewoog'} als laatste: 3 slokken.`, win.includes(r.who) ? 'bad' : 'good'); bdSlok(r, win.map(x => ({id:x, n:ch.sn})), N.n, ''); }
      else bdNote(r, N.n, 'Niemand betrapt. Iedereen blijft droog.');
    }
    else if(ch.who2){
      if(w){ const l = ch.who2.find(x => x!==w); bdGive(w, 60); bdNote(r, N.n, `${nm(w)} wint de dansbattle: 60 munten. ${nm(l)} drinkt 2 slokken.`, w===r.who ? 'good' : 'bad'); bdSlok(r, [{id:l, n:2}], 'Dansbattle verloren', ''); }
      else bdNote(r, N.n, 'Gelijkspel op de dansvloer.');
    }
    else if(o==='uitdaag'){
      const b = ch.ids.find(x => x!==r.who);
      if(w){ const l = w===r.who ? b : r.who; bdGive(w, 30); bdNote(r, N.n, `${nm(w)} wint het quizduel en 30 munten. ${nm(l)} drinkt 3 slokken.`, w===r.who ? 'good' : 'bad'); bdSlok(r, [{id:l, n:3}], 'Quizduel verloren', ''); }
      else { bdNote(r, N.n, 'Niemand had het goed. Allebei 2 slokken.', 'bad'); bdSlok(r, [{id:r.who, n:2}, {id:b, n:2}], 'Quizduel', ''); }
    }
    else if(w){
      if(o==='indruk'){ me.cards.push('barman'); bdNote(r, N.n, `${W} Hier is je barmankaart: je volgende huur is half.`, 'good'); }
      else if(o==='vip'){ me.cards.push('vip'); bdNote(r, N.n, 'Welkom in de VIP-area. Je krijgt een VIP-pas: je volgende huur is gratis.', 'good'); }
      else if(o==='bestel' || o==='mix') give(40, `Je verdient de speciale ${o==='mix' ? 'cocktailkaart' : 'bierkaart'}: 40 munten en 1 reputatie.`);
      else if(o==='proef'){ give(50, 'Goed geproefd: 50 munten, en je mag 2 slokken uitdelen.'); bdSlokPick(r, 2, 'Uitdelen', `${nm(r.who)} deelt 2 slokken uit.`); }
      else if(o==='kenner') give(60, 'Strikvraag doorstaan: 60 munten en 1 reputatie.');
      else if(o==='deur') give(40, 'Kom maar binnen. Hier, 40 munten voor de bar.');
      else if(o==='lijst' || o==='grap') give(30, 'Je krijgt 30 munten en 1 reputatie.');
      else if(o==='zing'){ bdNote(r, N.n, `${W} Je mag 3 slokken uitdelen.`, 'good'); bdSlokPick(r, 3, 'Uitdelen', `${nm(r.who)} deelt 3 slokken uit.`); }
      else give(40, 'Je krijgt 40 munten en 1 reputatie.');
    } else {
      if(o==='deur'){ bdPay(r.who, null, 20); fail(2, 'Jij komt er niet in: 20 munten entree voor niks en 2 slokken op de stoep.'); }
      else if(o==='kenner') fail(4, '4 slokken.');
      else if(o==='proef' || o==='zing') fail(3, '3 slokken.');
      else fail(2, '2 slokken.');
    }
    bdLog(`${nm(r.who)} doet een uitdaging bij ${N.n.toLowerCase()}`);
    r.npcSay = {k:n.k, t:r.ev.text, n:(r.notes || []).length};
    bdNpcGo(r);
  } else if(ch.then==='djkies' || ch.then==='deur'){
    const w0 = ch.subj[0];
    if(ch.then==='djkies'){
      if(ch.pass){ const b = pick(bdOthers(w0)); bdNote(r, 'De DJ kiest jou', `${nm(w0)} zingt het goed.${b ? ' ' + nm(b) + ' krijgt 3 slokken.' : ''}`, 'good'); if(b) bdSlok(r, [{id:b, n:3}], 'Uitgedeeld door ' + nm(w0), ''); }
      else { bdNote(r, 'De DJ kiest jou', `Vals! ${nm(w0)} drinkt 3 slokken.`, 'bad'); bdSlok(r, [{id:w0, n:3}], 'Vals gezongen', ''); }
    } else {
      if(ch.pass){ bdGive(w0, 30); bdNote(r, 'Opdracht bij de deur', `${nm(w0)} mag naar binnen en krijgt 30 munten.`, 'good'); }
      else { bdP(w0).skip = 1; bdNote(r, 'Opdracht bij de deur', `Geweigerd. ${nm(w0)} drinkt 2 slokken en slaat de volgende beurt over.`, 'bad'); bdSlok(r, [{id:w0, n:2}], 'Geweigerd bij de deur', ''); }
    }
    r.focus = null; r.st = r.back || 'roll'; if(r.st==='jail' && !me.jail) r.st = 'roll';
  } else if(ch.then==='proef'){
    if(w){ bdGive(w, 60); bdNote(r, 'Proeverij', `${nm(w)} wint de proeverij en 60 munten. De rest neemt 1 slok.`, 'good'); }
    else bdNote(r, 'Proeverij', 'Niemand had het goed. Iedereen 1 slok.');
    bdSlok(r, ch.ids.filter(x => x!==w).map(x => ({id:x, n:1})), 'Proeverij', '');
    r.st = r.back || 'roll'; if(r.st==='jail' && !me.jail) r.st = 'roll';
  } else if(ch.then==='slokvote'){
    if(win.length){ bdNote(r, ch.label, `De groep kiest ${win.map(nm).join(' en ')}: ${ch.sn} ${sl(ch.sn)}${win.length > 1 ? ' per persoon' : ''}.`, win.includes(r.who) ? 'bad' : ''); bdSlok(r, win.map(x => ({id:x, n:ch.sn})), ch.label, ''); }
    else bdNote(r, ch.label, 'Niemand aangewezen. Iedereen blijft droog.');
    r.focus = null; r.st = r.back || 'done'; if(r.st==='jail' && !me.jail) r.st = 'roll';
  } else if(ch.then==='jail'){
    if(w){ me.jail = 0; r.st = 'roll'; bdNote(r, 'Ontsnapt!', 'Goed antwoord. Je bent vrij en mag gooien.', 'good'); }
    else { me.jail++; if(me.jail>3){ me.jail = 0; bdNote(r, 'Vrijgelaten', 'Fout, maar je hebt je straf uitgezeten. Volgende beurt ben je vrij.'); } else bdNote(r, 'Nog vast', 'Dat was niet goed. Je blijft nog een beurt zitten.', 'bad'); }
  }
}
function bdTick(r, now){
  if(r.st==='ch' && r.ch && !r.ch.res && now >= r.ch.dl){ bdResolve(r); push(); return true; }
  return false;
}

// ---------- acties van spelers ----------
function bdAct(id, v){
  const r = S.r; if(!r || r.type!=='bd' || !S.bd) return;
  // afkopen: iedereen voor de eigen slokken, 5 munten per slok naar de kotspot
  if(String(v).startsWith('af:')){
    const [, mi, ei] = String(v).split(':').map(Number), m = (r.sl || [])[mi], e = m && m.list[ei];
    if(!e || e.id!==id || e.af || !(e.k > 0) || bdCfg().slok==='punten') return;
    const cost = e.k * BD_AF, p = bdP(id); if(p.coins < cost) return;
    p.coins -= cost; S.bd.pot = (S.bd.pot || 0) + cost;
    const q = P(id); if(q){ q.drunk = Math.max(0, q.drunk - e.k); if(S.cur && S.cur[id]) S.cur[id] = Math.max(0, S.cur[id] - e.k); }
    e.af = cost; bdLog(`${nm(id)} koopt ${e.k} ${sl(e.k)} af`); push(); return;
  }
  if(r.st==='ch'){ if(v==='stop' && id===myId){ bdResolve(r); push(); } else bdAnswer(id, v); return; }
  if(r.st==='deelWait'){
    if(id!==r.tgt) return;
    if(v==='slok'){ if(bdCfg().slok!=='punten') addSips(r.tgt, 1); S.bd.sips++; bdNote(r, 'Proost', `${nm(r.tgt)} neemt een slokje ${r.item}.`); }
    else if(v==='pay'){ const k = bdPay(r.tgt, r.who, 20); bdNote(r, 'Afgekocht', `${nm(r.tgt)} betaalt ${k} munten aan ${nm(r.who)}.`); }
    else return;
    r.st = 'done'; push(); return;
  }
  if(id!==r.who) return;
  const me = bdP(r.who), s = String(v);
  if(s.startsWith('sp:')){ const [, mi, t] = s.split(':'), m = (r.sl || [])[+mi]; if(!m || !m.pick || m.list.length || !bdOthers(r.who).includes(t)) return; bdSlokFill(r, m, t); push(); return; }
  if(r.st==='roll' && v==='roll'){ bdRoll(r); push(); return; }
  if(r.st==='jail' && me.sit > 0 && v==='sit'){
    me.sit--; if(!me.sit) me.jail = 0;
    bdNote(r, 'Cel', me.sit ? `Je zit je beurt uit. Nog ${me.sit} ronde in de cel.` : 'Je zit je beurt uit. Volgende beurt ben je vrij.', me.sit ? 'bad' : '');
    r.st = 'done'; push(); return;
  }
  if(r.st==='jail'){
    if(v==='vrij' && me.sit) me.sit = 0;
    if(v==='esc' && me.sit) return;
    if(v==='vrij' && me.cards.includes('vrij')){ me.cards.splice(me.cards.indexOf('vrij'), 1); me.jail = 0; r.st = 'roll'; bdNote(r, 'Vrij!', 'Je gebruikt je vrijkaart en mag gooien.', 'good'); push(); }
    else if(v==='esc'){ bdNote(r, 'Ontsnappingsvraag', 'Goed antwoord is vrij.'); bdChallenge(r, bdQuiz('algemeen'), [r.who], 'jail'); push(); }
    return;
  }
  if(r.st==='buy'){
    if(v==='buy' && me.coins >= BD_PROPS[r.at].p && !S.bd.props[r.at]){ bdBuy(r.who, r.at); bdNote(r, BD_PROPS[r.at].l, `Gekocht! Andere spelers betalen hier nu huur aan jou.${bdHasSet(r.who, BD_PROPS[r.at].set) ? ' De set is compleet: dubbele huur en upgrades zijn open.' : ''}`, 'good'); }
    else if(v==='skip') bdNote(r, BD_PROPS[r.at].l, 'Je laat het gebied liggen.');
    else return;
    r.st = 'done'; push(); return;
  }
  if(r.st==='up'){
    if(v==='up' && bdCanUp(r.who, r.at)){ me.coins -= bdUpCost(r.at); S.bd.props[r.at].l++; me.rep++; bdNote(r, BD_PROPS[r.at].l, `Geüpgraded naar ${BD_LVL[S.bd.props[r.at].l]}. De huur is nu ${bdRent(r.at)} munten.`, 'good'); bdLog(`${nm(r.who)} upgradet ${BD_PROPS[r.at].l}`); }
    else if(v!=='skip') return;
    r.st = 'done'; push(); return;
  }
  if(r.st==='proost'){
    if(v==='slok'){ if(bdCfg().slok!=='punten') addSips(r.who, 1); S.bd.sips++; bdGive(r.who, 30); bdNote(r, 'Proost', `Proost op ${r.item}! Je krijgt 30 munten.`, 'good'); }
    else if(v==='pas') bdNote(r, 'Proost', 'Je slaat over. Helemaal prima.');
    else return;
    r.st = 'done'; push(); return;
  }
  if(r.st==='pickDuel' && s.startsWith('d:')){ const t = s.slice(2); if(!bdOthers(r.who).includes(t)) return; bdDuel(r, t); push(); return; }
  if(r.st==='pickDeel' && s.startsWith('d:')){ const t = s.slice(2); if(!bdOthers(r.who).includes(t)) return; r.tgt = t; r.st = 'deelWait'; push(); return; }
  if(r.st==='pickSabo' && s.startsWith('s:')){
    const ci = +s.slice(2); if(!r.sopts.includes(ci)) return;
    if(BD_CARDS.sabo[ci].fx==='shield'){ me.cards.push('schild'); r.card = {deck:'sabo', t:BD_CARDS.sabo[ci].t}; bdNote(r, 'Uitsmijter', 'Je krijgt een schild tegen de volgende sabotage.', 'good'); r.st = 'done'; }
    else if(!bdOthers(r.who).length){ r.st = 'done'; bdNote(r, 'Sabotage', 'Er is niemand om te saboteren.'); }
    else { r.sc = ci; r.st = 'pickTarget'; }
    push(); return;
  }
  if(r.st==='pickTarget' && s.startsWith('d:')){ const t = s.slice(2); if(!bdOthers(r.who).includes(t)) return; bdSabo(r, r.sc, t); push(); return; }
  if(r.st==='pickTele' && s.startsWith('g:')){
    const g = s.slice(2), to = g==='r' ? pick([...Array(BD_N).keys()].filter(i => i!==r.at && BD_BOARD[i]!=='tele')) : +g;
    if(g!=='r' && !r.topts.includes(to)) return;
    bdJump(r, [{who:r.who, to}]); r.viaTele = true;
    bdLog(`${nm(r.who)} teleporteert naar ${bdName(to)}`);
    if(to===0 && me.tr>=BD_TR_WIN) bdFinale(r); else bdLand(r, to, false);
    push(); return;
  }
  if(r.st==='npc' && r.npc){
    if(s==='n:skip' || s==='n:ok'){
      const m = r.npc.mood, N = BD_NPC[r.npc.k];
      if(m && s==='n:ok'){
        const on = S.bd.order.filter(bdOn); let t = r.npc.line;
        if(m.n > 0) bdGive(r.who, m.n); if(m.n < 0) bdPay(r.who, null, -m.n); if(m.rep) me.rep += m.rep; if(m.card) me.cards.push(m.card);
        if(m.djx) S.bd.djx = on.length;
        if(m.vipduo){ me.cards.push('vip'); const b = pick(bdOthers(r.who)); if(b){ bdP(b).cards.push('vip'); t += ` ${nm(b)} gaat mee: allebei een VIP-pas.`; } else t += ' Je krijgt een VIP-pas.'; }
        bdNote(r, N.n, t, m.n < 0 || m.slok ? 'bad' : m.n || m.card || m.vipduo ? 'good' : ''); bdLog(`${N.n} bij ${nm(r.who)}`);
        if(m.slok) bdSlok(r, [{id:r.who, n:m.slok}], N.n, '');
        if(m.all) bdSlok(r, on.map(x => ({id:x, n:m.all})), N.n, '');
      }
      else if(!m) bdNote(r, N.n, 'Je bedankt vriendelijk en loopt door.');
      bdNpcGo(r); push(); return;
    }
    if(s.startsWith('n:') && (r.npc.opts || []).includes(s.slice(2))){ bdNpcPick(r, s.slice(2)); push(); }
    return;
  }
  if(r.st==='done' && v==='end'){
    (r.sl || []).forEach(m => { if(m.pick && !m.list.length){ const t = pick(bdOthers(r.who)); if(t){ bdSlokFill(r, m, t); bdLog(`Het spel wijst ${nm(t)} aan voor ${m.pick.n} ${sl(m.pick.n)}`); } } });
    bdEndTurn(); return;
  }
}
const bdName = i => BD_BOARD[i]==='prop' ? BD_PROPS[i].l : BD_T[BD_BOARD[i]].l;

/* ---------- weergave ---------- */
// animatie-status, alleen op dit toestel
const BDA = {done:new Set(), run:null, pos:{}, cam:null, css:'', dice:false, seen:0};
const bdColor = id => (P(id) || {}).color || '#888';
const bdSqColor = i => BD_BOARD[i]==='prop' ? BD_SETS[BD_PROPS[i].set].c : BD_T[BD_BOARD[i]].c;
// 3D-plaatje van een vakje (index) of een soort vakje / kaartstapel (naam)
function bdPic(x, cls=''){ const g = typeof x==='number' ? (BD_BOARD[x]==='prop' ? BD_PROPS[x].g : BD_T[BD_BOARD[x]].g) : BD_T[x].g; return `<img class="bimg ${cls}" src="img/bd-${g}.webp?v=4" alt="" draggable="false">`; }
// gebouwen en voorwerpen staan rechtop op het bord, met een schaduw die plat achter ze op het bord valt
function bdSprites(){
  return BD_BOARD.map((t, i) => { const [row, col] = bdXY(i), g = t==='prop' ? BD_PROPS[i].g : BD_T[t].g, x = (col + .5) / 11 * 100, y = (row + .8) / 11 * 100, src = 'img/bd-' + g + '.webp?v=4';
    return `<span class="bspr ${t}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%;z-index:${5 + Math.round(y)}"><i class="bsh" style="--im:url(/${src})"></i><img src="${src}" alt="" draggable="false"></span>`; }).join('');
}
function bdSqIcon(i){
  const t = BD_BOARD[i];
  if(t==='prop') return BD_PROPS[i].i;
  if(t==='drank'){ const st = bdStock(); if(st.length){ const k = BD_BOARD.slice(0, i).filter(x => x==='drank').length; return BD_DR[st[k % st.length].k].i; } }
  return BD_T[t].i;
}
function bdDispPos(id){ return BDA.pos[id]!=null ? BDA.pos[id] : bdP(id).pos; }
function bdPawnXY(id){
  const pos = bdDispPos(id), [row, col] = bdXY(pos);
  const same = S.bd.order.filter(x => bdDispPos(x)===pos), k = same.indexOf(id), n = same.length;
  const off = n>1 ? [[-.22,-.2],[.22,-.2],[-.22,.2],[.22,.2],[0,-.3],[0,.3]][k % 6] : [0, 0];
  return [(col + .5 + off[0]) / 11 * 100, (row + .5 + off[1]) / 11 * 100];
}
const BD_ZOOM = 2.5; // zo ver zoomt de camera standaard in
function bdCamCss(cam){
  if(cam && cam.s && cam.s < .99){
    let px = 0, py = 0; if(cam.at!=null){ const [row, col] = bdXY(cam.at); px = (50 - (col + .5) / 11 * 100) * .1; py = (50 - (row + .5) / 11 * 100) * .1; }
    return `rotateX(${cam.t || 0}deg) scale(${cam.s}) translate(${px.toFixed(2)}%,${py.toFixed(2)}%)`;
  }
  if(!cam || !cam.s || cam.s<=1.01) return `rotateX(${(cam && cam.t) || 0}deg) scale(1) translate(0%,0%)`;
  let cx = 50, cy = 50; if(cam.at!=null){ const [row, col] = bdXY(cam.at); cx = (col + .5) / 11 * 100; cy = (row + .5) / 11 * 100; }
  // het bord vult bijna het hele beeld, de pion blijft dicht bij het midden
  const lim = Math.min(50, 50 - 50 / cam.s + 4), cl = v => Math.max(-lim, Math.min(lim, v));
  return `${cam.t ? `rotateX(${cam.t}deg) ` : 'rotateX(0deg) '}scale(${cam.s}) translate(${cl(50 - cx).toFixed(2)}%,${cl(50 - cy).toFixed(2)}%)`;
}
function bdCamFor(r){
  if(ui.bdAll) return {s:.93, at:null, t:24};
  if(BDA.cam) return BDA.cam;
  if(!r) return {s:.93, at:null, t:24};
  // een kaart getrokken: even naar de stapels in het midden kijken
  if(r.focus!=null && r.st!=='npc') return {s:BD_ZOOM + .3, at:bdP(r.focus).pos, t:24};
  if(r.card && r.card.deck && r.st!=='roll') return {s:1.6, at:null, t:28};
  if(r.at!=null && r.st!=='roll' && r.st!=='jail') return {s:BD_ZOOM + .3, at:r.at, t:24};
  return {s:BD_ZOOM, at:bdP(r.who).pos, t:24};
}
// 3D-dobbelsteen: welke draaiing laat welk getal naar voren zien
const DROT = {1:[0,0], 2:[0,-90], 3:[-90,0], 4:[90,0], 5:[0,90], 6:[0,180]};
const cubeHtml = (n, rot) => { const [x, y] = rot || DROT[n] || DROT[1]; return `<div class="dw"><div class="dtilt"><div class="cube" style="transform:rotateX(${x}deg) rotateY(${y}deg)">${[1,6,2,5,3,4].map(f => `<div class="fc f${f}">${pips(f)}</div>`).join('')}</div></div></div>`; };
// pion: een echt speelstuk
const PAWN_SVG = `<span class="pb p3" aria-hidden="true"><i class="p3c"></i><i class="p3s"></i></span>`;
const PAWN_DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="pgl" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient><radialGradient id="pgh" cx=".36" cy=".32" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".8"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></radialGradient></defs></svg>';
// remspoor van vakje i richting vakje d
function bdSkid(i, d, at){
  const [r1, c1] = bdXY(i), [r2, c2] = bdXY(d), ang = Math.round(Math.atan2(r2 - r1, c2 - c1) * 180 / Math.PI);
  return `<i class="skid" data-at="${at}" style="left:${(c1 + .5) / 11 * 100}%;top:${(r1 + .5) / 11 * 100}%;--a:${ang}deg"></i>`;
}
const CANTA_SVG = `<svg viewBox="0 0 64 44" aria-hidden="true"><ellipse cx="32" cy="40" rx="27" ry="3.5" fill="rgba(0,0,0,.35)"/><path d="M5 33V20c0-7 4-11 11-11.5L38 7.5c7-.3 11 3 14 9l6 3.5c2 1.2 3 3 3 5.5V33z" fill="#d9442b"/><path d="M5 33V20c0-7 4-11 11-11.5L38 7.5c7-.3 11 3 14 9l6 3.5c2 1.2 3 3 3 5.5V33z" fill="url(#cgl)"/><path d="M15 11.5l21-1c4.5-.2 7.5 1.8 9.5 6L15 17.5z" fill="#bfe3f2"/><path d="M15 11.5l8-.4-5 6.3H15z" fill="#fff" opacity=".6"/><path d="M30 11v6.3M30 19v13" stroke="#8a2a1a" stroke-width="1.2"/><rect x="33" y="21" width="5" height="1.6" rx=".8" fill="#8a2a1a"/><circle cx="58.5" cy="24" r="2.2" fill="#ffe27a"/><rect x="3" y="30" width="58" height="4" rx="2" fill="#3a3a3a"/><circle cx="16" cy="34" r="6" fill="#1d1d1d"/><circle cx="16" cy="34" r="2.6" fill="#aaa"/><circle cx="48" cy="34" r="6" fill="#1d1d1d"/><circle cx="48" cy="34" r="2.6" fill="#aaa"/><rect x="40" y="3" width="11" height="7" rx="1.5" fill="#fff" stroke="#c22" stroke-width="1.2"/><text x="45.5" y="8.6" font-size="5.6" font-weight="800" text-anchor="middle" fill="#c22" font-family="sans-serif">45</text><defs><linearGradient id="cgl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient></defs></svg>`;
function c3box(x, y, z, l, w, h, c){
  const f = (st, bg) => `<i class="c3f" style="${st};background:${bg}"></i>`;
  return `<div class="c3b" style="transform:translate3d(${x}em,${y}em,${z}em)">`
    + f(`width:${l}em;height:${w}em;transform:translateZ(${h}em)`, c.top)
    + f(`width:${l}em;height:${h}em;transform:rotateX(90deg)`, c.side)
    + f(`width:${l}em;height:${h}em;transform:translate3d(0,${w}em,0) rotateX(90deg)`, c.side)
    + f(`width:${h}em;height:${w}em;transform:rotateY(-90deg)`, c.back)
    + f(`width:${h}em;height:${w}em;transform:translate3d(${l}em,0,0) rotateY(-90deg)`, c.front) + `</div>`;
}
// de Canta: rood microautootje, lengte 36, breedte 20 (in em, 1em is een vierhonderdste van het bord)
const CAR_PAL = {
  red:{hi:'#f25a4c', mid:'#d93a2f', lo:'#a81e18', bc:['#ffb21a', '#ff8a00']},
  yellow:{hi:'#ffe36b', mid:'#f2c230', lo:'#c79410', bc:['#222', '#111'], sign:1},
  police:{hi:'#ffffff', mid:'#eef2f8', lo:'#b9c3d2', band:'#1f4fb8', bc:['#3a7bff', '#1f4fb8'], bc2:['#ff3b3b', '#c41f1f']}
};
function cantaModel(kind){
  const P = CAR_PAL[kind] || CAR_PAL.red;
  const lights = 'radial-gradient(circle at 96% 18%,#fff7c2 0 5%,transparent 6%),radial-gradient(circle at 96% 82%,#fff7c2 0 5%,transparent 6%),radial-gradient(circle at 3% 18%,#ff6a5a 0 4%,transparent 5%),radial-gradient(circle at 3% 82%,#ff6a5a 0 4%,transparent 5%),';
  const body = {top:lights + `linear-gradient(${P.lo} 0 6%,${P.mid} 30%,${P.hi} 50%,${P.mid} 70%,${P.lo} 94%)`,
    side:P.band ? `linear-gradient(${P.mid} 0 35%,${P.band} 35% 65%,${P.lo} 65%)` : `linear-gradient(${P.mid},${P.lo})`, back:P.lo,
    front:`radial-gradient(circle at 78% 24%,#fff7c2 0 13%,transparent 15%),radial-gradient(circle at 78% 76%,#fff7c2 0 13%,transparent 15%),linear-gradient(90deg,${P.lo},${P.mid})`};
  const cab = {top:`linear-gradient(90deg,#24363f 0 16%,${P.mid} 16% 84%,#6c97ad 84%)`, side:`linear-gradient(90deg,${P.lo} 0 8%,#2e4552 8% 46%,${P.lo} 46% 52%,#2e4552 52% 94%,${P.lo} 94%)`,
    back:`linear-gradient(${P.lo} 0 15%,#2e4552 15% 85%,${P.lo} 85%)`, front:`linear-gradient(90deg,${P.lo} 0 10%,#6c97ad 10% 90%,${P.lo} 90%)`};
  const tyre = {top:'#2a2a2a', side:'radial-gradient(circle,#9a9a9a 0 22%,#1c1c1c 26%)', back:'#151515', front:'#151515'};
  const bc = c => ({top:c[0], side:c[1], back:c[1], front:c[1]});
  const roof = P.sign ? c3box(-9, -4.5, 21.5, 8, 9, 3.4, {top:'linear-gradient(90deg,#111 0 50%,#fff 50%)', side:'#111', back:'#111', front:'#fff'})
    : P.bc2 ? `<div class="c3beacon">${c3box(-7.5, -6, 21.5, 4, 4, 2.6, bc(P.bc))}</div><div class="c3beacon b2">${c3box(-7.5, 2, 21.5, 4, 4, 2.6, bc(P.bc2))}</div>`
    : `<div class="c3beacon">${c3box(-7.5, -2, 21.5, 4, 4, 2.6, bc(P.bc))}</div>`;
  return `<div class="c3w"><i class="c3s"></i>`
    + [[5,-1.5],[24,-1.5],[5,18.5],[24,18.5]].map(([x, y]) => c3box(x - 18, y - 10, 0, 8, 3, 7.5, tyre)).join('')
    + c3box(-18, -10, 3, 36, 20, 9, body) + c3box(-15, -9, 12, 21, 18, 9.5, cab) + roof + `</div>`;
}
// een auto op het bord: positie in procenten van het bord, kijkt in de rijrichting
function bdCar(layer, kind){
  const el = document.createElement('span'); el.className = 'canta canta3 evtmp'; el.innerHTML = cantaModel(kind); layer.appendChild(el);
  el.style.fontSize = ((layer.clientWidth || 360) / 340).toFixed(3) + 'px';
  let head = null, at = null;
  const go = (p, fast) => {
    if(at){ let ang = Math.atan2(p[1] - at[1], p[0] - at[0]) * 180 / Math.PI;
      if(Math.hypot(p[0] - at[0], p[1] - at[1]) > .01){ if(head!=null){ while(ang - head > 180) ang -= 360; while(ang - head < -180) ang += 360; } head = ang; el.style.setProperty('--h', ang + 'deg'); } }
    at = p; el.style.left = p[0] + '%'; el.style.top = p[1] + '%';
  };
  return {el, go, face:deg => { head = deg; el.style.setProperty('--h', deg + 'deg'); }};
}
// midden van een vakje, of een punt net buiten de rand van het bord
function bdXYp(i, out){
  const [row, col] = bdXY(((i % BD_N) + BD_N) % BD_N); let x = col + .5, y = row + .5;
  if(out){ const o = .95; if(row===10) y += o; if(row===0) y -= o; if(col===0) x -= o; if(col===10) x += o; }
  return [x / 11 * 100, y / 11 * 100];
}
// spraakwolk boven een pion: ligt plat over het beeld (niet in het schuine bord) en volgt de pion
function bdBubble(id, text, ms, tone){
  const view = document.querySelector('#app .bview'); if(!view) return;
  view.querySelectorAll('.bspk[data-id="' + id + '"]').forEach(e => { e.dataset.dead = 1; e.remove(); });
  const e = document.createElement('div'); e.className = 'bspk ' + (tone || ''); e.dataset.id = id; e.textContent = text; view.appendChild(e);
  const t0 = performance.now(), life = ms || 2600;
  const step = now => {
    if(e.dataset.dead) return;
    // het scherm kan opnieuw opgebouwd zijn: dan hangt de wolk weer in het nieuwe beeld
    const v = document.querySelector('#app .bview'), p = document.querySelector('#app .pawn[data-pw="' + id + '"] .pb');
    if(v && v!==e.parentNode){ v.querySelectorAll('.bspk[data-id="' + id + '"]').forEach(x => { if(x!==e) x.remove(); }); v.appendChild(e); }
    if(p && v){ const a = v.getBoundingClientRect(), b = p.getBoundingClientRect();
      const x = Math.max(70, Math.min(a.width - 70, b.left + b.width / 2 - a.left)), y = b.top - a.top - 4;
      e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.visibility = (y > 40 && b.bottom < a.bottom && b.right > a.left && b.left < a.right) ? 'visible' : 'hidden'; }
    if(now - t0 > life){ e.classList.add('out'); e.dataset.dead = 1; setTimeout(() => e.remove(), 300); return; }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
// poppetje dat in beeld springt met een tekstballon (plat over het bord)
function bdFig(fx, fig, text, ms){
  if(!fx) return; const e = document.createElement('div'); e.className = 'figpop';
  e.innerHTML = `<img src="img/npc-${fig}.webp?v=4" alt=""><p>${esc(text)}</p>`; fx.appendChild(e);
  setTimeout(() => e.classList.add('out'), ms || 2400); setTimeout(() => e.remove(), (ms || 2400) + 400);
}
function bdPending(r){ return (r.mvs||[]).some(m => !BDA.done.has(m.k)); }
function viewBd(r){
  const B = S.bd; if(!B) return '';
  const anim = bdPending(r);
  let h = `<div class="bdpls">${B.order.map(id => { const p = bdP(id), pl = P(id); if(!pl) return '';
    return `<div class="bdpl ${id===r.who ? 'on' : ''} ${pl.on ? '' : 'off'}" style="--c:${pl.color}">${av(id)}<div><b>${id===myId ? 'Jij' : esc(pl.name)}</b>
      <span class="bdst"><i>${ic('coin')}${p.coins}</i><i>${ic('trophy')}${p.tr}/${BD_TR_WIN}</i><i>${ic('star')}${p.rep}</i>${p.jail ? `<i>${ic('lock')}${p.sit ? p.sit : ''}</i>` : ''}${p.kater ? `<i title="Katermodus">${ic('gauge')}${p.kater}</i>` : ''}${p.cards.map(k => `<i title="${BD_HAND[k].l}">${ic(BD_HAND[k].i)}</i>`).join('')}</span>
      <span class="bdtr">${[...Array(BD_TR_WIN)].map((_, k) => `<u class="${k < p.tr ? 'on' : ''}"></u>`).join('')}</span></div></div>`; }).join('')}</div>`;
  // het bord
  const cells = BD_BOARD.map((t, i) => {
    const [row, col] = bdXY(i), pr = B.props[i], corner = i % 10===0;
    let inner;
    if(t==='prop'){ const p0 = BD_PROPS[i];
      inner = `<b class="bband">${esc(p0.l)}</b><span class="bpic">${bdPic(i)}</span>` + (pr ? `<em class="bown2" style="--o:${bdColor(pr.o)}">${pr.l ? '★'.repeat(pr.l) : ini(nm(pr.o))}</em>` : `<em>${p0.p}</em>`) + (pr && pr.blk ? `<b class="bblk">${ic('lock')}</b>` : '');
    } else inner = `<b class="bband">${esc(BD_T[t].l)}</b><span class="bpic">${bdPic(i)}</span>`;
    return `<button class="bc ${t} ${corner ? 'corner' : ''} ${!anim && r.at===i && r.st!=='roll' ? 'land' : ''}" style="grid-area:${row+1}/${col+1};--c:${bdSqColor(i)}" data-a="bdcell" data-v="${i}" aria-label="${esc(bdName(i))}">${inner}</button>`;
  }).join('');
  const rolling = BDA.dice && r.dice;
  const dice = rolling ? `<div class="bd3 roll">${r.dice.map((_, j) => cubeHtml(0, BDA.drot[j])).join('')}</div>` : r.dice ? `<div class="bd3">${r.dice.map(n => cubeHtml(n)).join('')}</div>` : `<div class="bd3 idle">${cubeHtml(5)}${cubeHtml(2)}</div>`;
  const hp = bdDispPos(r.who);
  const hud = `<button class="bdzm" data-a="bdzoom" aria-label="${ui.bdAll ? 'Inzoomen' : 'Heel bord bekijken'}">${ic(ui.bdAll ? 'target' : 'scan')}</button><div class="bdhere" style="--c:${bdSqColor(hp)}">${bdPic(hp, 'bsm')}<b>${esc(bdName(hp))}</b></div>`;
  const decks = BD_DECKS.map(([k, l]) => `<div class="bdk ${r.card && r.card.deck===k && !anim ? 'hot' : ''}" style="--c:${k==='drank' ? BD_T.drank.c : BD_T[k].c}"><span>${bdPic(k)}</span><small>${l}</small></div>`).join('');
  const mods = [B.happy ? 'Happy hour: dubbele huur' : '', B.dry ? 'Drooglegging: geen huur' : ''].filter(Boolean).join(' · ');
  const pawns = B.order.map(id => { const [x, y] = bdPawnXY(id), pl = P(id); return pl ? `<span class="pawn ${id===r.who ? 'act' : ''}" data-pw="${id}" style="left:${x}%;top:${y}%;z-index:${10 + Math.round(y)};--c:${pl.color}"><i class="psh"></i>${PAWN_SVG}${id===r.who ? '<b class="pmark"></b>' : ''}</span>` : ''; }).join('');
  h += `<div class="bview">${PAWN_DEFS}<div class="bboard" style="transform:${BDA.css || 'none'};--tilt:${BDA.tilt || 0}deg">${cells}<div class="bmid"><div class="bmhead"><img class="bmlogo" src="logo.webp?v=4" alt="" draggable="false"><b class="blogo">Slokske</b></div><div class="bdks">${decks}</div>${B.pot ? `<p class="bdpot">${ic('coin')} Kotspot <b>${B.pot}</b></p>` : ''}<p class="bdround">Ronde ${B.round}/${B.max}${mods ? `<br><b>${mods}</b>` : ''}</p></div><div class="skids">${(B.skids||[]).filter(k => hnow() - k.at < 30000).map(k => bdSkid(k.i, k.d, k.at)).join('')}</div><div class="pawns">${bdSprites()}${pawns}</div></div>${dice}${hud}</div>`;
  h += `<div class="bdtabs"><button class="chip ${ui.bdTab==='props' ? 'on' : ''}" data-a="bdtab" data-v="props">${ic('home')} Eigendommen</button><button class="chip ${ui.bdTab==='log' ? 'on' : ''}" data-a="bdtab" data-v="log">${ic('info')} Verloop</button></div>`;
  if(ui.bdSel!=null) h += bdCellInfo(ui.bdSel);
  if(ui.bdTab==='props') h += bdPropsList();
  if(ui.bdTab==='log') h += `<div class="bdlog">${B.log.map(t => `<p>${esc(t)}</p>`).join('') || '<p>Nog niets gebeurd.</p>'}</div>`;
  h += anim ? `<div class="bdev wait"><p>${(r.mvs||[]).some(m => m.canta && !BDA.done.has(m.k)) ? 'Pas op! De dronken ossenkar dendert over het bord...' : (r.mvs||[]).some(m => m.ev && !BDA.done.has(m.k)) ? esc(BD_EV[(r.mvs.find(m => m.ev && !BDA.done.has(m.k))).ev.id].l) + '...' : r.dice ? `${esc(nm(r.who))} gooit ${r.dice.join(' en ')}` : 'Even kijken...'}</p></div>` : bdPanel(r);
  return h;
}
function bdCellInfo(i){
  const t = BD_BOARD[i], pr = S.bd.props[i];
  let txt = t==='prop' ? `${BD_SETS[BD_PROPS[i].set].l} · prijs ${BD_PROPS[i].p} · huur ${BD_PROPS[i].h}` : BD_T[t].d;
  if(pr) txt += ` · van ${esc(nm(pr.o))} (${BD_LVL[pr.l]}), huur nu ${bdRent(i)}${pr.blk ? ' · geblokkeerd' : ''}`;
  return `<div class="bdinfo" style="--c:${bdSqColor(i)}">${bdPic(i)}<div><b>${esc(bdName(i))}</b><small>${txt}</small></div><button class="link" data-a="bdcell" data-v="x">Sluiten</button></div>`;
}
function bdPropsList(){
  return `<div class="bdprops">${Object.keys(BD_SETS).map(s => `<div class="bdset"><p style="--c:${BD_SETS[s].c}"><i></i>${BD_SETS[s].l}</p>${Object.keys(BD_PROPS).filter(i => BD_PROPS[i].set===s).map(i => { const pr = S.bd.props[i];
    return `<div class="bdprow"><span>${ic(BD_PROPS[i].i)} ${BD_PROPS[i].l}</span><span>${pr ? `<i class="bown" style="background:${bdColor(pr.o)}"></i>${esc(nm(pr.o))} · ${BD_LVL[pr.l]} · huur ${bdRent(+i)}` : `vrij · ${BD_PROPS[i].p}`}</span></div>`; }).join('')}</div>`).join('')}</div>`;
}
function bdChoice(list){ return `<div class="bdch">${list.map(([v, l, cls]) => `<button class="btn ${cls||''}" data-a="ans" data-v="${v}">${l}</button>`).join('')}</div>`; }
function bdTargets(r){ return `<div class="ubwho">${bdOthers(r.who).map(id => `<button class="chip" data-a="ans" data-v="d:${id}">${av(id)}${vn(id)}</button>`).join('')}</div>`; }
function bdPanel(r){
  const me = bdP(r.who), mine = r.who===myId, boss = mine, who = esc(nm(r.who));
  const sq = r.at!=null ? r.at : me.pos, t = r.sq || BD_BOARD[sq];
  const col = r.ev ? bdSqColor(sq) : bdColor(r.who);
  let h = `<div class="bdev ${r.ev ? 'pop' : ''}" style="--c:${col}">`;
  const notes = (r.notes || []).slice(0, -1).slice(-2);
  if(notes.length) h += `<div class="bdnotes">${notes.map(n => `<p><b>${esc(n.title)}</b> ${esc(n.text)}</p>`).join('')}</div>`;
  if(r.ev && r.st!=='npc') h += r.ev.fig ? `<div class="npc big ev" style="--c:${r.ev.evc}"><div class="npcp fig"><img src="img/npc-${r.ev.fig}.webp?v=4" alt=""></div><div class="npcb"><small>Gebeurtenis · ${esc(r.ev.rare)}</small><b>${esc(r.ev.title)}</b><p class="${r.ev.tone}">${esc(r.ev.text)}</p></div></div>`
    : r.ev.ic ? `<div class="bdh pic evh" style="--e:${r.ev.evc}"><span>${r.ev.fig ? `<b class="bdevi fig"><img src="img/npc-${r.ev.fig}.webp?v=4" alt=""></b>` : `<b class="bdevi">${ic(r.ev.ic)}</b>`}</span><div><small>Gebeurtenis · ${esc(r.ev.rare)}</small><b>${esc(r.ev.title)}</b></div></div><p class="bdt ${r.ev.tone}">${esc(r.ev.text)}</p>`
    : `<div class="bdh pic"><span>${bdPic(r.card && r.card.deck ? r.card.deck : sq)}</span><div><small>${esc(bdName(sq))}</small><b>${esc(r.ev.title)}</b></div></div><p class="bdt ${r.ev.tone}">${esc(r.ev.text)}</p>`;
  h += bdSlokView(r);
  const wait = t => `<p class="sub center">${t}</p>`;
  if(r.st==='roll'){
    h += `<div class="bdh"><span>${av(r.who)}</span><div><small>${r.extra ? 'Extra beurt' : 'Aan de beurt'}</small><b>${mine ? 'Jij bent aan de beurt' : who}</b></div></div>`;
    h += boss ? `<button class="bigopt o-org wide" data-a="ans" data-v="roll">${ic('dice')} Gooi de dobbelstenen</button>${mine ? '' : wait('Als host kun je gooien namens '+who+'.')}` : wait(who+' gooit zo.');
  } else if(r.st==='npc' && r.npc){
    const n = r.npc, N = BD_NPC[n.k];
    h += N.fig ? `<div class="npc big" style="--c:${N.c}"><div class="npcp fig"><img src="img/npc-${N.fig}.webp?v=4" alt=""><b>${ic(N.i)}</b></div><div class="npcb"><small>${esc(N.n)} · ${esc(BD_PROPS[n.pos].l)}</small><p>${esc(n.line)}</p></div></div>`
      : `<div class="npc" style="--c:${N.c}"><div class="npcp">${bdPic(n.pos)}<b>${ic(N.i)}</b></div><div class="npcb"><small>${esc(N.n)} · ${esc(BD_PROPS[n.pos].l)}</small><p>${esc(n.line)}</p></div></div>`;
    if(!boss) h += wait(who + ' praat met ' + N.n.toLowerCase() + '.');
    else if(n.mood) h += bdChoice([['n:ok', 'Verder', 'pri']]);
    else h += `<div class="bdch">${n.opts.map(o => { const x = N.opts.find(y => y[0]===o); return `<button class="btn npco" data-a="ans" data-v="n:${o}"><span>${esc(x[1])}</span><small>${esc(x[2])}</small></button>`; }).join('')}<button class="btn" data-a="ans" data-v="n:skip">Laat maar</button></div>`;
  } else if(r.st==='jail' && me.sit > 0){
    h += `<div class="bdh"><span>${ic('lock')}</span><div><small>Cel na de blaastest</small><b>${mine ? 'Jij zit vast' : who+' zit vast'}: nog ${me.sit} ${me.sit===1 ? 'ronde' : 'rondes'}</b></div></div>`;
    h += boss ? bdChoice([...(me.cards.includes('vrij') ? [['vrij', ic('unlock')+' Gebruik vrijkaart', 'pri']] : []), ['sit', ic('lock')+' Beurt uitzitten']]) : wait(who+' zit in de cel.');
  } else if(r.st==='jail'){
    h += `<div class="bdh"><span>${ic('lock')}</span><div><small>Gevangenis</small><b>${mine ? 'Jij zit vast' : who+' zit vast'}</b></div></div>`;
    h += boss ? bdChoice([...(me.cards.includes('vrij') ? [['vrij', ic('unlock')+' Gebruik vrijkaart', 'pri']] : []), ['esc', ic('question')+' Ontsnappingsvraag']]) : wait(who+' probeert te ontsnappen.');
  } else if(r.st==='buy'){
    h += boss ? bdChoice([['buy', `${ic('coin')} Kopen voor ${BD_PROPS[r.at].p}`, 'pri'], ['skip', 'Niet kopen']]) : wait(who+' beslist.');
  } else if(r.st==='up'){
    h += boss ? bdChoice([['up', `Upgraden voor ${bdUpCost(r.at)}`, 'pri'], ['skip', 'Niet nu']]) : wait(who+' beslist.');
  } else if(r.st==='proost'){
    h += boss ? bdChoice([['slok', ic('beer')+' Ik neem een slokje (+30)', 'pri'], ['pas', 'Overslaan']]) : wait(who+' beslist.');
  } else if(r.st==='pickDuel' || r.st==='pickDeel' || r.st==='pickTarget'){
    if(r.st==='pickTarget') h += `<p class="bdt">${esc(BD_CARDS.sabo[r.sc].t)}</p>`;
    h += boss ? `<p class="sub">Kies een speler</p>${bdTargets(r)}` : wait(who+' kiest iemand.');
  } else if(r.st==='deelWait'){
    const tg = r.tgt===myId, hb = false;
    h += `<p class="bdt">${tg ? 'Jij' : esc(nm(r.tgt))} mag kiezen: een slokje ${esc(r.item)}, of 20 munten aan ${who} betalen.</p>`;
    h += (tg || hb) ? bdChoice([['slok', ic('beer')+' Slokje', 'pri'], ['pay', `${ic('coin')} 20 munten betalen`]]) : wait(esc(nm(r.tgt))+' kiest.');
  } else if(r.st==='pickSabo'){
    h += boss ? `<div class="bdcards">${r.sopts.map(ci => `<button class="bdcard sabo" data-a="ans" data-v="s:${ci}">${ic('skull')}<span>${esc(BD_CARDS.sabo[ci].t)}</span></button>`).join('')}</div>` : wait(who+' kiest een sabotagekaart.');
  } else if(r.st==='pickTele'){
    h += boss ? bdChoice([...r.topts.map(i => [`g:${i}`, `${bdPic(i, 'bsm')} ${esc(bdName(i))}`]), ['g:r', ic('shuffle')+' Verrassing']]) : wait(who+' kiest een bestemming.');
  } else if(r.st==='ch'){
    h += bdChallengeView(r);
  } else if(r.st==='done'){
    if(r.ch && r.ch.res) h += bdChallengeResult(r);
    h += boss ? `<button class="bigopt o-org wide" data-a="ans" data-v="end">${r.extraNext ? 'Extra beurt' : 'Einde beurt'}</button>` : wait(who+' sluit de beurt af.');
  }
  return h + `</div>`;
}
// slokmomenten van deze beurt: wie drinkt hoeveel, afkopen en aanwijzen
function bdSlokView(r){
  if(!r.sl || !r.sl.length) return '';
  const pts = bdCfg().slok==='punten', boss = r.who===myId;
  return r.sl.map((m, mi) => {
    let h = `<div class="slk"><div class="slkh"><i>${ic('cheers')}</i><div><small>${pts ? 'Puntenvariant' : 'Slokmoment'}${m.boost ? ' · speciale ronde +1' : ''}</small><b>${esc(m.title)}</b></div></div>`;
    if(m.text) h += `<p>${esc(m.text)}</p>`;
    if(m.pick && !m.list.length) h += boss ? `<p class="sub">${m.pick.duo ? 'Kies je drinkmaatje' : 'Wijs iemand aan'} (${m.pick.n} ${sl(m.pick.n)})</p><div class="ubwho">${bdOthers(r.who).map(id => `<button class="chip" data-a="ans" data-v="sp:${mi}:${id}">${av(id)}${vn(id)}</button>`).join('')}</div>` : `<p class="sub">${esc(nm(r.who))} wijst zo iemand aan.</p>`;
    if(m.list.length) h += `<div class="slkl">${m.list.map((e, ei) => {
      const lab = pts ? `${e.paid} munten naar de kotspot` : e.af ? `afgekocht voor ${e.af} munten` : e.k < e.n ? (e.k ? `${e.k} ${sl(e.k)}, rijdt: max bereikt` : 'rijdt: max bereikt') : `${e.n} ${sl(e.n)}`;
      const can = e.id===myId && !pts && !e.af && e.k > 0, cost = e.k * BD_AF;
      return `<div class="slke ${e.af ? 'af' : ''}">${av(e.id)}<span><b>${esc(nm(e.id))}</b><small>${lab}</small></span>${can ? `<button class="slkb" data-a="ans" data-v="af:${mi}:${ei}" ${bdP(e.id).coins < cost ? 'disabled' : ''}>Afkopen ${cost}</button>` : ''}</div>`; }).join('')}</div>`;
    return h + `<small class="slkf">${pts ? 'Puntenvariant: niemand drinkt, elke slok kost 5 munten voor de kotspot.' : 'Alcoholvrij mag altijd. Afkopen kost 5 munten per slok, die gaan naar de kotspot.'}</small></div>`;
  }).join('');
}
function bdChallengeView(r){
  const ch = r.ch, mine = ch.ids.includes(myId), done = ch.ans[myId];
  const left = Math.max(0, Math.ceil((ch.dl - hnow()) / 1000));
  let h = `<div class="bdq"><small>${esc(ch.label || '')} · ${ch.kind==='vote' ? 'stemmen: ' + ch.ids.map(id => esc(nm(id))).join(', ') : ch.ids.map(id => esc(nm(id))).join(' tegen ')}</small>`;
  if(ch.q) h += `<b>${esc(ch.q)}</b>`;
  if(mine && !done){
    if(ch.kind==='dobbel') h += `<button class="bigopt o-org wide" data-a="ans" data-v="roll">${ic('dice')} Gooi</button>`;
    else if(ch.kind==='snel'){ const go = hnow() >= ch.goAt; h += `<button class="bigopt wide snel ${go ? 'go o-green' : 'o-red'}" data-a="ans" data-v="tap">${go ? 'TIK!' : 'Wacht op groen...'}</button>`; }
    else h += `<div class="bdopts">${ch.opts.map((o, i) => `<button class="btn" data-a="ans" data-v="${i}">${esc(o)}</button>`).join('')}</div>`;
  } else h += `<p class="sub center">${mine ? 'Je antwoord is binnen. Wachten op de rest...' : ch.kind==='vote' ? 'Doe de opdracht. De anderen stemmen.' : 'De anderen spelen deze uitdaging.'}</p>`;
  h += `<p class="sub center bdtime">Nog <b data-dl="${ch.dl}">${left}</b> s · ${ch.ids.filter(x => ch.ans[x]).length}/${ch.ids.length} klaar</p>`;
  if(role==='host') h += `<button class="link" data-a="ans" data-v="stop">Nu afronden</button>`;
  return h + `</div>`;
}
function bdChallengeResult(r){
  const ch = r.ch;
  const row = id => { const a = ch.ans[id]; let v = 'geen antwoord';
    if(a){ v = ch.kind==='dobbel' ? 'gooide '+a.v : ch.kind==='snel' ? (a.v<0 ? 'te vroeg' : a.v+' ms') : ch.kind==='vote' ? 'stemde ' + ch.opts[a.v] : (a.v===ch.ok ? 'goed' : 'fout'); }
    return `<p class="${ch.res.win.includes(id) && ch.kind!=='vote' ? 'win' : ''}">${av(id)} ${esc(nm(id))}: ${v}</p>`; };
  return `<div class="bdres">${ch.opts && ch.ok!=null ? `<small>Goed antwoord: ${esc(ch.opts[ch.ok])}</small>` : ''}${ch.tally ? `<small>Uitslag: ${ch.opts.map((o, i) => esc(o) + ' ' + ch.tally[i]).join(' · ')}</small>` : ''}${ch.ids.map(row).join('')}</div>`;
}
function viewBdEnd(){
  const B = S.bd, w = B.winner;
  const rk = B.order.slice().sort((a,b) => (b===w) - (a===w) || bdP(b).tr-bdP(a).tr || bdP(b).rep-bdP(a).rep || bdP(b).coins-bdP(a).coins);
  let h = `<div class="king">${av(w,'xl')}<div class="kcrown">${art('trophy')}</div><div class="klbl">Winnaar van het bordspel</div><div class="kname">${esc(nm(w))}</div>
    <div class="ksub">${B.why==='finale' ? 'Won de finale met '+BD_TR_WIN+' trofeeën' : 'Na '+B.max+' rondes de meeste trofeeën'}</div></div>`;
  h += `<figure class="mpic tall"><img src="img/backgammon.webp?v=1" alt="Twee spelers aan het bordspel, uit een middeleeuws handschrift" loading="lazy"></figure>`;
  h += `<h3>Eindstand</h3><div class="bdendt">${rk.map((id, i) => { const p = bdP(id); return `<div class="bdprow"><span>${i+1}. ${av(id)} ${esc(nm(id))}</span><span>${ic('trophy')}${p.tr} ${ic('coin')}${p.coins} ${ic('star')}${p.rep} ${ic('home')}${bdOwned(id).length} ${ic('beer')}${(P(id) || {}).drunk || 0}</span></div>`; }).join('')}</div>`;
  return h;
}
// het gebeurtenisvenster in beeld halen als jij iets moet kiezen
function bdScroll(){ const ev = document.querySelector('#app .bdev'); if(ev && ev.querySelector('[data-a="ans"]')) ev.scrollIntoView({block:'nearest', behavior:calm() ? 'auto' : 'smooth'}); }
// animaties: dobbelstenen, pion stap voor stap, camera
function bdFx(a){
  if(!S || S.mode!=='bord' || !S.bd || S.phase!=='play') return;
  const r = S.r; if(!r || r.type!=='bd') return;
  const board = a.querySelector('.bboard'); if(!board) return;
  // nieuw potje: de nummering van de zetten begint opnieuw
  if(BDA.gid!==S.bd.gid){ BDA.gid = S.bd.gid; BDA.done.clear(); }
  // oude zetten (na herladen of later binnenkomen) niet opnieuw afspelen
  if(BDA.seen!==r.t0){ BDA.seen = r.t0; (r.mvs||[]).forEach(m => { if(hnow() - m.at > 6000) BDA.done.add(m.k); }); }
  if(BDA.run && BDA.keep) BDA.keep();
  if(!BDA.run){
    const m = (r.mvs||[]).find(x => !BDA.done.has(x.k));
    if(m){ bdAnimate(r, m); return; }
  }
  a.querySelectorAll('.skid[data-at]').forEach(e => { e.style.animationDelay = Math.min(0, -(hnow() - +e.dataset.at)) + 'ms'; });
  if(!BDA.run) bdSetCam(board, bdCamFor(r));
  if(!BDA.run && (r.st==='proost' || r.st==='deelWait')){ const key = r.t0 + ':' + r.st; if(BDA.said!==key){ BDA.said = key;
    say(r.st==='proost' ? `Proost op ${r.item}! Neem een slokje, of sla gerust over.` : `${nm(r.tgt)}, een slokje ${r.item} op kosten van ${nm(r.who)}. Of je betaalt 20 munten.`, 'bar');
    setTimeout(() => bdBubble(r.st==='proost' ? r.who : r.tgt, 'Proost!', 2600), 300); } }
  if(!BDA.run && r.notes && r.notes.length){ const n = r.notes[r.notes.length - 1], key = r.t0 + ':p' + r.notes.length;
    if(/^Blaastest (gehaald|gezakt)$/.test(n.title) && BDA.saidP!==key){ BDA.saidP = key; say(n.title.endsWith('gehaald') ? 'Netjes. U mag doorrijden.' : 'Helaas. U gaat mee naar het bureau. Twee rondes de cel in.', 'politie');
      const sb = r.ch && r.ch.subj && r.ch.subj[0]; if(sb) setTimeout(() => bdBubble(sb, n.title.endsWith('gehaald') ? 'U mag doorrijden' : 'Mee naar het bureau!', 3000, 'blu'), 700);
      const vw = document.querySelector('#app .bview');
      if(vw){ const fx = document.createElement('div'); fx.className = 'ctfx'; vw.appendChild(fx);
        if(n.title.endsWith('gezakt')){ fx.innerHTML = '<div class="ctban blu"><b>STEVE-ACTIE!</b><small>' + esc(nm(sb)) + ' zakt voor de blaastest</small></div>'; bdFig(fx, 'gast', 'Ik had maar twee biertjes...', 2600); sfx('bad'); }
        else bdFig(fx, 'wout', 'Netjes. U mag doorrijden.', 2200);
        setTimeout(() => fx.remove(), 3200); } } }
  if(!BDA.run && r.st==='npc' && r.npc){ const key = r.t0 + ':' + r.npc.pos + ':' + r.npc.line; if(BDA.said!==key){ BDA.said = key; say(r.npc.line, r.npc.k); } }
  if(!BDA.run && r.sl){ const pts = bdCfg().slok==='punten'; r.sl.forEach((m, mi) => m.list.forEach((e, ei) => { const key = r.t0 + ':sl' + mi + ':' + ei; BDA.slk = BDA.slk || new Set(); if(!BDA.slk.has(key)){ BDA.slk.add(key); setTimeout(() => bdBubble(e.id, pts ? '-' + e.paid + ' munten' : '+' + e.n + ' ' + sl(e.n), 2200), 250 + ei * 200); } })); }
  if(!BDA.run && r.npcSay){ const key = r.t0 + ':s' + r.npcSay.n; if(BDA.saidS!==key){ BDA.saidS = key; say(r.npcSay.t, r.npcSay.k); } }
  // snelste vinger: precies op tijd groen worden
  if(r.st==='ch' && r.ch && r.ch.kind==='snel' && hnow() < r.ch.goAt){ clearTimeout(BDA.go); BDA.go = setTimeout(render, r.ch.goAt - hnow() + 30); }
}
function bdSetCam(board, cam){
  const css = bdCamCss(cam), tilt = (cam && cam.t) || 0;
  if(css===BDA.css && board.style.transform===css) return;
  board.style.transform = BDA.css || 'none'; board.style.setProperty('--tilt', (BDA.tilt || 0) + 'deg');
  void board.offsetWidth;
  board.style.transform = css; board.style.setProperty('--tilt', tilt + 'deg'); BDA.css = css; BDA.tilt = tilt;
}
function bdAnimate(r, m){
  BDA.run = m.k;
  const q = sel => document.querySelector('#app '+sel);
  const pawn = id => q(`.pawn[data-pw="${id}"]`);
  const put = (e, o) => { const [x, y] = bdPawnXY(o); e.style.left = x+'%'; e.style.top = y+'%'; e.style.zIndex = 10 + Math.round(y); };
  const puff = i => { const L = q('.pawns'); if(!L) return; const [row, col] = bdXY(i); const e = document.createElement('i'); e.className = 'puff'; e.style.left = (col + .5) / 11 * 100 + '%'; e.style.top = (row + .62) / 11 * 100 + '%'; L.appendChild(e); setTimeout(() => e.remove(), 700); };
  const lean = (el, a, b) => { if(a==null || b==null) return; const [r1, c1] = bdXY(a), [r2, c2] = bdXY(b); el.style.setProperty('--lean', (c2 > c1 ? 1 : c2 < c1 ? -1 : r2 > r1 ? .5 : -.5) * 10 + 'deg'); };
  const landFx = (id, i) => { const el = pawn(id); if(el){ el.classList.remove('hop', 'landed'); void el.offsetWidth; el.classList.add('landed'); } const L = q('.pawns'); if(L){ const [row, col] = bdXY(i); const e = document.createElement('i'); e.className = 'lring'; e.style.left = (col + .5) / 11 * 100 + '%'; e.style.top = (row + .55) / 11 * 100 + '%'; e.style.setProperty('--c', bdColor(id)); L.appendChild(e); setTimeout(() => e.remove(), 1100); } };
  const place = (id, from) => { const el = pawn(id); if(el){ if(from!=null){ lean(el, from, BDA.pos[id]); puff(from); } put(el, id); el.classList.remove('hop', 'landed'); void el.offsetWidth; el.classList.add('hop'); }
    S.bd.order.forEach(o => { if(o!==id){ const e = pawn(o); if(e) put(e, o); } });
    if(id===r.who){ const hb = q('.bdhere'), p = BDA.pos[id]; if(hb && p!=null){ hb.style.setProperty('--c', bdSqColor(p)); hb.querySelector('b').textContent = bdName(p); const im = hb.querySelector('img'); if(im) im.outerHTML = bdPic(p, 'bsm'); } } };
  const cam = c => { if(ui.bdAll) c = null; BDA.cam = c; const b = q('.bboard'); if(b) bdSetCam(b, c); };
  const walk = on => { const b = q('.bboard'); if(b) b.classList.toggle('walk', on); };
  const finish = () => { BDA.done.add(m.k); BDA.run = null; BDA.keep = null; BDA.cam = null; BDA.dice = false; BDA.pos = {}; render(); const app = document.querySelector('#app'); if(app) bdFx(app); if(!BDA.run) bdScroll(); };
  if(calm()){ finish(); return; }
  let t = 0; const at = (ms, f) => setTimeout(f, ms);
  if(m.canta){
    const C = m.canta, vic = C.who, path = C.path, hitK = Math.max(1, path.indexOf(C.from));
    BDA.pos[vic] = C.from; render();
    walk(false);
    let view = q('.bview'), layer = q('.pawns'), skl = q('.skids'); if(!layer || !view){ finish(); return; }
    // 1. alarm: knipperende rand, waarschuwingsbalk, uitzoomen
    const fx = document.createElement('div'); fx.className = 'ctfx'; view.appendChild(fx);
    const banner = (t1, t2, cls) => { const e = document.createElement('div'); e.className = 'ctban ' + (cls || ''); e.innerHTML = `<b>${t1}</b>${t2 ? `<small>${t2}</small>` : ''}`; fx.appendChild(e); return e; };
    fx.classList.add('alarm');
    const b1 = banner('PAS OP!', 'De dronken ossenkar komt eraan'); bdFig(fx, 'gast', 'Ik rij nog prima hoor!', 1500);
    cam({s:1.15, at:null, t:36}); sfx('siren'); sfx('canta');
    view.classList.remove('shake'); void view.offsetWidth; view.classList.add('shake');
    // 2. de auto
    const car = document.createElement('span'); car.className = 'canta kar'; car.innerHTML = '<img src="img/kar.webp?v=2" alt="" draggable="false">'; layer.appendChild(car);
    // als het scherm tussendoor ververst: kar en waarschuwing terugzetten in het nieuwe bord
    const keep = () => { const L = q('.pawns'), V = q('.bview'), K = q('.skids'); if(L && L!==layer){ layer = L; L.appendChild(car); } if(V && V!==view){ view = V; V.appendChild(fx); } if(K) skl = K; const b = q('.bboard'); if(b && BDA.cam) bdSetCam(b, BDA.cam); };
    const atK = (ms, f) => at(ms, () => { keep(); f(); }); BDA.keep = keep;
    let head = null;
    const xy = i => { const [row, col] = bdXY(i); return [(col + .5) / 11 * 100, (row + .5) / 11 * 100]; };
    const aim = (a, b) => { const [r1, c1] = bdXY(a), [r2, c2] = bdXY(b); if(r1===r2 && c1===c2) return;
      if(c2!==c1) car.style.setProperty('--f', c2 > c1 ? 1 : -1); };
    const goTo = i => { const [x, y] = xy(i); car.style.left = x + '%'; car.style.top = y + '%'; };
    const smoke = i => { const [x, y] = xy(i); const e = document.createElement('i'); e.className = 'cpuff'; e.style.left = x + '%'; e.style.top = y + '%'; layer.appendChild(e); setTimeout(() => e.remove(), 900); };
    goTo(path[0]); aim(path[0], path[1]);
    t = 1500;
    atK(t, () => { b1.classList.add('out'); car.classList.add('on'); sfx('screech'); cam({s:BD_ZOOM - .5, at:path[2], t:30}); });
    const STEP = 135, SLOW = 520;
    for(let k=1; k<path.length; k++){
      t += STEP + (k===hitK + 1 ? SLOW : 0);
      atK(t, () => {
        aim(path[k-1], path[k]); goTo(path[k]); smoke(path[k-1]);
        cam({s:BD_ZOOM - (k===hitK ? .1 : .5), at:path[Math.min(k + 1, path.length - 1)], t:k===hitK ? 18 : 30});
        if(k>4 && skl) skl.insertAdjacentHTML('beforeend', bdSkid(path[k], path[Math.min(k+1, path.length-1)], hnow()));
        if(k===hitK){
          // 3. de klap: flits, BAM, schok, slow motion
          sfx('crash'); fx.classList.add('flash');
          const [x, y] = xy(C.from); const bam = document.createElement('b'); bam.className = 'cbam'; bam.textContent = 'BAM!'; bam.style.left = x + '%'; bam.style.top = y + '%'; layer.appendChild(bam); setTimeout(() => bam.remove(), 1400);
          view.classList.remove('shake'); void view.offsetWidth; view.classList.add('shake', 'slowmo');
          const pw = pawn(vic); if(pw) pw.classList.add('fly');
          BDA.pos[vic] = 0; place(vic);
          setTimeout(() => view.classList.remove('slowmo'), SLOW);
        }
        if(k===hitK + 2) sfx('screech');
      });
    }
    t += 220; atK(t, () => { car.classList.add('gone'); fx.classList.remove('alarm'); });
    // 4. terug naar Start
    t += 200; atK(t, () => { cam({s:BD_ZOOM + .4, at:0, t:12}); banner('TERUG NAAR START!', esc(nm(vic)) + ' is van de baan gereden', 'red'); });
    t += 700; atK(t, () => landFx(vic, 0));
    t += 1300; atK(t, () => { car.remove(); fx.remove(); finish(); });
    return;
  }
  if(m.ev){
    const E = m.ev, D = BD_EV[E.id], view = q('.bview'), layer = q('.pawns');
    if(!view || !layer || !D){ finish(); return; }
    walk(false);
    const fx = document.createElement('div'); fx.className = 'ctfx ev-' + E.id; view.appendChild(fx);
    const banner = (t1, t2, cls) => { const e = document.createElement('div'); e.className = 'ctban ' + (cls || ''); e.innerHTML = `<b>${t1}</b>${t2 ? `<small>${t2}</small>` : ''}`; fx.appendChild(e); return e; };
    const shake = () => { view.classList.remove('shake'); void view.offsetWidth; view.classList.add('shake'); };
    const tmp = (cls, p, html) => { const e = document.createElement('i'); e.className = cls + ' evtmp'; e.style.left = p[0] + '%'; e.style.top = p[1] + '%'; if(html) e.innerHTML = html; layer.appendChild(e); return e; };
    const pxy = id => bdPawnXY(id);
    const end = ms => at(ms, () => { fx.remove(); layer.querySelectorAll('.evtmp').forEach(e => e.remove()); S.bd.order.forEach(id => { const e = pawn(id); if(e) e.classList.remove('ride', 'sick'); }); finish(); });
    if(E.id==='uber'){
      const from = E.from || {}, riders = Object.keys(from); riders.forEach(id => { BDA.pos[id] = from[id]; }); render();
      const L = q('.pawns'), fx2 = q('.bview'); if(!L || !fx2){ finish(); return; } fx2.appendChild(fx);
      fx.classList.add('alarm');
      const b1 = banner('DE UBER IS ER!', 'Iedereen instappen!', 'yel'); bdFig(fx, 'gast', 'Instappen allemaal, ik rij!', 1500);
      cam({s:.82, at:null, t:30}); sfx('honk');
      const car = bdCar(L, 'yellow'); car.el.classList.add('uber');
      const pts = [[118, bdXYp(0, 1)[1]]]; for(let i=0; i<=BD_N; i++) pts.push(bdXYp(i, 1)); pts.push([bdXYp(0, 1)[0] + 30, bdXYp(0, 1)[1]]);
      car.go(pts[0]); car.go([pts[0][0] - .1, pts[0][1]]);
      t = 1500; at(t, () => { b1.classList.add('out'); fx.classList.remove('alarm'); car.el.classList.add('on'); sfx('honk'); });
      const left = new Set(riders);
      for(let k=1; k<pts.length; k++){
        const i = k - 1; t += i % 10===0 ? 190 : 105;
        at(t, () => { car.go(pts[k]); if(i % 4===0 && i<=BD_N) cam({s:.9, at:i % BD_N, t:30}); });
        const here = i < BD_N ? riders.filter(id => from[id]===i) : [];
        if(here.length){
          t += 260; at(t, () => { sfx('tap'); car.el.classList.remove('bump'); void car.el.offsetWidth; car.el.classList.add('bump');
            here.forEach(id => { const e = pawn(id); if(e){ e.style.left = pts[k][0] + '%'; e.style.top = pts[k][1] + '%'; e.classList.add('ride'); } left.delete(id); }); });
          t += 420;
        }
        if(i===BD_N){
          t += 250; at(t, () => { cam({s:BD_ZOOM - .3, at:0, t:16}); sfx('honk'); });
          riders.forEach((id, j) => at(t + 300 + j * 170, () => { const e = pawn(id); if(e) e.classList.remove('ride'); BDA.pos[id] = 0; place(id, null); }));
          t += 300 + riders.length * 170 + 350;
          at(t, () => banner('IEDEREEN OP START', 'Munten, gebieden en trofeeën blijven van jullie', 'yel'));
          t += 500;
        }
      }
      at(t, () => car.el.classList.add('gone'));
      end(t + 1300); return;
    }
    if(E.id==='kots'){
      const w = E.who[0], pos = bdP(w).pos;
      fx.classList.add('alarm'); const b1 = banner('O NEE...', 'Iemand trekt het niet meer!', 'grn'); bdFig(fx, 'gast', 'Ik voel me niet zo lekker...', 1500);
      cam({s:1.1, at:null, t:30}); sfx('uhoh');
      at(1600, () => { b1.classList.add('out'); fx.classList.remove('alarm'); cam({s:BD_ZOOM + .9, at:pos, t:12}); const e = pawn(w); if(e) e.classList.add('sick'); });
      at(2900, () => {
        sfx('blegh'); shake(); const p = pxy(w);
        tmp('kcloud', p, '<b></b><b></b><b></b><b></b><b></b><b></b>');
        const coins = [...Array(40)].map(() => tmp('kcoin', [p[0], p[1] - 3]));
        requestAnimationFrame(() => requestAnimationFrame(() => { coins.forEach(c => { const a = Math.random() * Math.PI * 2, d = 6 + Math.random() * 20;
          c.style.left = (p[0] + Math.cos(a) * d) + '%'; c.style.top = (p[1] + Math.sin(a) * d * .8) + '%'; c.style.setProperty('--sp', (Math.random() * 1080 - 540) + 'deg'); c.classList.add('fly'); }); }));
        sfx('coins'); cam({s:1.6, at:pos, t:22});
        at(1700, () => { coins.forEach((c, j) => setTimeout(() => { c.classList.add('pot'); c.style.left = '50%'; c.style.top = '64%'; }, j * 18)); cam({s:1.3, at:null, t:18}); });
        at(2600, () => { sfx('coins'); const pt = q('.bdpot'); if(pt){ pt.classList.remove('pop'); void pt.offsetWidth; pt.classList.add('pop'); } });
      });
      end(6400); return;
    }
    if(E.id==='politie'){
      const w = E.who[0], pos = bdP(w).pos;
      fx.classList.add('alarm'); const b1 = banner('POLITIECONTROLE!', 'Tijd voor een blaastest', 'blu'); bdFig(fx, 'wout', 'Goedenavond. Even blazen!', 1500); say('Politie! Goedenavond. Tijd voor een blaastest, ' + nm(w) + '.', 'politie');
      cam({s:.85, at:null, t:30}); sfx('police');
      const car = bdCar(layer, 'police'); const route = [...Array(8).keys()].map(k => bdXYp(pos - 7 + k, 1));
      car.go(route[0]); car.go(route[1]); car.go(route[0]);
      at(1500, () => { b1.classList.add('out'); car.el.classList.add('on'); cam({s:1.7, at:pos, t:24}); });
      route.forEach((p, k) => at(1500 + k * 170, () => car.go(p)));
      at(1500 + 8 * 170 + 80, () => { sfx('screech'); car.el.classList.add('bump'); cam({s:BD_ZOOM + .5, at:pos, t:12}); landFx(w, pos); bdBubble(w, 'Even blazen!', 2600, 'blu'); });
      end(1500 + 8 * 170 + 2200); return;
    }
    // overige gebeurtenissen: kaart in beeld, dan de camera naar wie het raakt
    fx.classList.add('evg'); fx.style.setProperty('--e', D.c);
    const cardEl = document.createElement('div'); cardEl.className = 'evcard'; cardEl.innerHTML = `<i>${ic(D.i)}</i><small>${bdRare(D.w)}</small><b>${esc(D.l)}</b><p>${esc(D.d)}</p>`; fx.appendChild(cardEl);
    if(E.id==='dj') fx.classList.add('disco');
    if(E.id==='dj') say(`Dansbattle! ${nm(E.who[0])} tegen ${nm(E.who[1])}. Laat maar zien wat je kunt!`, 'dj');
    cam({s:1.15, at:null, t:28}); sfx(E.id==='dj' ? 'disco' : (E.d && Object.values(E.d).some(n => n < 0)) || E.id==='kater' ? 'bad' : 'event');
    at(2300, () => { cardEl.classList.add('out');
      const ws = E.who || [];
      if(ws.length===1){ const p = bdP(ws[0]).pos; cam({s:BD_ZOOM + .5, at:p, t:12}); landFx(ws[0], p); }
      ws.forEach((id, j) => at(j * 140, () => { const n = E.d && E.d[id]; const txt = n ? (n > 0 ? '+' : '') + n : E.txt || ''; if(txt) tmp('cfl ' + (n < 0 ? 'neg' : ''), pxy(id), `${ic(n ? 'coin' : D.i)}${esc(txt)}`); if(n) sfx('coins'); }));
    });
    end(E.id==='dj' || E.id==='tocht' ? 3200 : 4300); return;
  }
  if(m.jumps){
    m.jumps.forEach(j => { BDA.pos[j.who] = j.from; });
    render();
    cam({s:1.15, at:null, t:30});
    m.jumps.forEach(j => { const e = pawn(j.who); if(e) e.classList.add('warp'); });
    at(500, () => { m.jumps.forEach(j => { BDA.pos[j.who] = j.to; }); m.jumps.forEach(j => place(j.who)); sfx('flip'); });
    if(m.jumps.length===1) at(1050, () => { cam({s:BD_ZOOM + .5, at:m.jumps[0].to, t:10}); landFx(m.jumps[0].who, m.jumps[0].to); });
    at(1900, finish);
    return;
  }
  const path = m.path, who = m.who;
  BDA.pos[who] = path[0];
  if(r.dk===m.k){
    // twee 3D-dobbelstenen worden over het bord gegooid en tollen uit op de echte worp
    BDA.drot = [0, 1].map(() => [45 + 90*Math.floor(Math.random()*4), 30 + 90*Math.floor(Math.random()*4)]);
    BDA.dice = true; render();
    const view = q('.bview'); if(view) view.classList.add('rolling');
    cam({s:BD_ZOOM - .8, at:path[0], t:34}); sfx('dice');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      document.querySelectorAll('#app .bd3 .cube').forEach((c, j) => { const [x, y] = DROT[r.dice[j]] || DROT[1]; c.classList.add('spin'); c.style.transform = `rotateX(${x + 720 + 360*j}deg) rotateY(${y + 1080 - 360*j}deg)`; });
    }));
    t = 1300; at(t, () => {
      const b = q('.bd3'), v = q('.bview'), [d1, d2] = r.dice;
      if(b){ b.classList.add('land'); b.insertAdjacentHTML('beforeend', `<div class="bdsum"><b>${d1 + (d2 || 0)}</b>${d2==null ? '<small>Kater: één steen</small>' : d1===d2 ? '<small>Dubbel!</small>' : ''}</div>`); }
      if(v){ v.classList.remove('shake'); void v.offsetWidth; v.classList.add('shake'); }
      sfx('crash'); cam({s:BD_ZOOM - .5, at:path[0], t:22});
    });
    t = 2350; at(t, () => { BDA.dice = false; const b = q('.bd3'), v = q('.bview'); if(b) b.classList.remove('roll', 'land'); if(v) v.classList.remove('rolling', 'shake'); cam({s:BD_ZOOM, at:path[0], t:14}); sfx('flip'); });
    t += 450;
  } else { render(); cam({s:BD_ZOOM, at:path[0]}); t = 300; }
  // volgcamera: kijkt een vakje vooruit, zoomt iets uit bij een lange tocht, landt recht van boven
  const n = path.length - 1, zs = BD_ZOOM - Math.min(.55, n * .05);
  at(t, () => { walk(true); cam({s:zs, at:path[Math.min(1, n)], t:26}); });
  for(let i=1;i<=n;i++){
    t += 300;
    at(t, () => { BDA.pos[who] = path[i]; place(who, path[i-1]); cam({s:zs, at:path[Math.min(i + 1, n)], t:26}); sfx('tap'); });
  }
  t += 340; at(t, () => { walk(false); landFx(who, path[n]); cam({s:BD_ZOOM + .7, at:path[n], t:8}); sfx('flip'); });
  t += 950; at(t, finish);
}

