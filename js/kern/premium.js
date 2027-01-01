'use strict';
/* ---------- Premium (eenmalig betalen via Stripe) ----------
   link: de Stripe-betaallink. Na betaling stuurt Stripe de koper terug naar ?premium=CODE.
   In de code staat alleen de hash van CODE; de code zelf staat in Slokske-premium-code.txt (buiten de repo). */
const PREMIUM = {
  modes: ['bord', 'boer', 'ub', 'vals', 'kroeg', 'hof', 'kist', 'veil', 'rt', 'hs', 'kb'],  // spelvormen die alleen met premium te spelen zijn
  dowx: true,                     // Spicy bij Doen of Waarheid alleen met premium
  // link: de Tikkie-link (https://tikkie.me/pay/...). Een Tikkie verloopt: zet hier dan een nieuwe neer.
  // contact: waar de koper na het betalen zijn code haalt, bijvoorbeeld https://wa.me/316xxxxxxxx of een Instagram-link
  contact: '',
  // bestellingen komen per e-mail binnen; daarna controleer je de betaling in je bankapp
  orderMail: 'davidmulder8@gmail.com',
  premium: {link:'https://betaalverzoek.rabobank.nl/betaalverzoek/?id=f3VqvTw1Tgq4vaN4u0QJGw', price:'€3,48', was:'€3,69', hash:'f784a687d078ca73a43d29da34f8c323cea4eeb435e0a8b90923ca22662a52e9'},
  // welkomstkorting voor nieuwe accounts: 10% op Premium (€3,14 in plaats van €3,48), een week lang. link: een eigen betaalverzoek van €3,14. Leeg = we mailen de koper zelf een betaalverzoek
  welkom:  {pct:10, price:'€3,14', dagen:7, link:'https://betaalverzoek.rabobank.nl/betaalverzoek/?id=-C-FXr6xQ5i3Ev67vmSkVw'},
  // kortingsactie voor iedereen: zelfde prijs en betaallink als de welkomstkorting, tot de eindtijd
  actie:   {tot:Date.parse('2026-12-22T23:59:00+01:00'), eind:'dinsdag 22 december, 23:59'},
  vip:     {link:'https://betaalverzoek.rabobank.nl/betaalverzoek/?id=_PBSGUjTRZGh3EZQDJ1swg', price:'€8,99', hash:'9adcdf8988e5cfdd50bac60ea98fea4011574a9dcb191845c56b0c46b59f67e9'}
};
// Premium en VIP horen bij het account op deze telefoon (PROF.tier). Met de code zet je het terug op een andere telefoon
const tierOf = () => PROF ? (PROF.tier || '') : '';
const isVip = () => tierOf()==='vip';
const isOwn = () => !!(PROF && PROF.own);
const isPrem = () => isVip() || tierOf()==='premium';
const ck = k => k + ':' + (PROF ? PROF.id : '-');
/* VIP vroege toegang: geef een spelvorm vip:'2027-01-01'. Tot die datum speelt alleen VIP hem. */
const today = () => new Date().toLocaleDateString('sv-SE', {timeZone:'Europe/Amsterdam'});
const premOpen = k => { const M = MODES[k]; return !!(M && M.prem && today() >= M.prem); };
const vipLocked = k => { const M = MODES[k]; if(!M || !M.vip || today() >= M.vip || isVip()) return false; return !(premOpen(k) && isPrem()); };
// tekst onder de spelkaart en in de lobby: wie mag nu spelen en wanneer de rest
const vipStage = k => { const M = MODES[k], al = M.prem && !premOpen(k);
  const wie = premOpen(k) ? 'Nu voor VIP en Premium' : 'Nu alleen voor VIP\'s';
  return wie + (al ? ' · Premium vanaf ' + vipDate(M.prem) : '') + ' · iedereen vanaf ' + vipDate(M.vip); };
const anyLocked = k => premLocked(k) || vipLocked(k);
// vroege toegang: datum leesbaar, bijvoorbeeld 22 december
const vipDate = d => { const [y, m, dd] = d.split('-').map(Number); return dd + ' ' + MAANDEN[m - 1]; };
const vipEarly = k => { const M = MODES[k]; return !!(M && M.vip && today() < M.vip); };
/* Updatelog: elke 1e van de maand een update. Nieuwste bovenaan. */
const UPDATES = [
  {d:'2027-01-01', t:'Doen of Waarheid opgefrist', items:['Spicy heeft 35 nieuwe vragen en opdrachten: meer flirten en meer lachen']},
  {d:'2026-12-29', t:'Cadeaukaart in de Shop', items:['Onder Meer vind je nu Slokske Kroegen. Straks loop je daarmee een tocht door de stad en speel je in elke kroeg een ander spel','In de Shop zie je welke spullen eraan komen: een kaartspel, onderzetters en een shirt','Geef je Slokske cadeau, dan krijg je nu een echte cadeaukaart met een QR-code','Zet er namen op en print hem, of stuur de code door','Oude cadeaucodes open je in de Shop ook als kaart']},
  {d:'2026-12-29', t:'Elk spel in zijn eigen schilderij', items:['Alle spellen spelen nu aan de donkere tafel van Bussen, met kaarslicht en een eigen oud schilderij erachter','Dobbelstenen rollen echt over tafel, het rad is van hout en tikt mee','Geheime kaarten zijn oude speelkaarten geworden','De Veiling heeft een hamer, de Kroegentocht een zwaaiend uithangbord en in de Kerstquiz sneeuwt het']},
  {d:'2026-12-29', t:'Jullie avond in beeld', items:['Na elk potje zie je jullie avond: welke spellen, hoeveel slokken, hoeveel biertjes dat is en hoe snel het ging','De Slokkoning komt nu extreem ingezoomd in beeld','Deel de avond als kant-en-klare kaart in je verhaal','Tik op een spel voor een korte animatie en uitleg, en speel meteen']},
  {d:'2026-12-28', t:'3000+ gebruikers', items:['Drieduizend keer proost: Slokske heeft nu meer dan 3000 gebruikers. Bekijk het nieuwe filmpje op de startpagina']},
  {d:'2026-12-28', t:'Foutjes opgelost', items:['Meedoen met een code blijft nu even zoeken als de host Slokske kort weg had','Het Koninklijk Bevel komt nu altijd door','Profielfoto\'s komen nu ook aan in grote groepen','Bussen: Disco kan niet meer als je al twee kaarten van dezelfde soort hebt']},
  {d:'2026-12-27', t:'Nieuwjaarskorting op Premium', items:['Nieuwjaarskorting: Slokske Premium kost nu eenmalig €3,48 in plaats van €3,69','Nieuw account? Met je welkomstkorting betaal je een week lang €3,14']},
  {d:'2026-12-27', t:'Bussen helemaal nieuw', items:['Slokske cadeau geven werkt weer: kom je terug uit je bankapp, dan staat Ik heb betaald nog klaar en krijg je je cadeaucode','Je speelt nu op een echte houten tafel, met oude, gesleten kaarten die een echte schaduw werpen','Elke kaart draait spannend om met een lichtflits, en iedereen ziet hem op hetzelfde moment','Bij de piramide komt elke kaart groot naar voren en zie je meteen wie hem heeft','De bus is nu een middeleeuwse koets met paard uit een schilderij van 1455. Hij rijdt langs echte kastelen, en als je fout zit steigert het paard']},
  {d:'2026-12-25', t:'Kerstquiz zonder slokken', items:['Kies in de lobby van de Kerstquiz voor Zonder slokken, dan speel je alleen om punten','Handig met de hele familie, of als je moet rijden','Het Koninklijk Bevel staat dan ook uit']},
  {d:'2026-12-25', t:'Winterspecial', items:['Bovenaan de spellen staat nu de winterspecial met de Kerstquiz, met kerstbomen en zuurstokken, tot en met 6 januari','De Kerstquiz gaat nu vooral over drank: ruim 120 vragen over glühwein, bier, shotjes en cocktails, maar ook oud en nieuw, carnaval en foute feestnummers','Nieuw na elke ronde: rondje van de zaak. Wie onderaan staat drinkt 2, de koploper deelt 3 uit']},
  {d:'2026-12-25', t:'Warmere kleur', items:['Nieuwe, donkerdere perkamenttekening op de achtergrond','Het beige is overal warmer en donkerder, in de app en op de speluitleg','Goud, groen en grijze tekst zijn meegegaan, zodat alles goed leesbaar blijft','De achtergrond is scherper en zoomt niet meer in tijdens het scrollen']},
  {d:'2026-12-24', t:'Inloggen met je e-mail', items:['Log in met je naam of je e-mailadres, handig als je je naam vergeten bent','Wachtwoord vergeten zegt het nu eerlijk als er even geen mail verstuurd kan worden, met wat je dan kunt doen']},
  {d:'2026-12-24', t:'Titels en ranglijst', items:['Met Premium of VIP verdien je een titel met elk potje: van Schildknaap via Ridder tot Hertog','Premium krijgt een zilveren krans om zijn profiel, VIP een gouden. Iedereen in de lobby en bij je vrienden ziet hem','Nieuw onder Vrienden: de Ranglijst. Zie wie van jullie deze week, deze maand of ooit de meeste potjes speelde']},
  {d:'2026-12-24', t:'Premium en VIP: echt van jou', items:['Speel je mee in het potje van iemand met Premium, dan staan alle spellen en vragen nog steeds voor de hele groep open','Zonder reclame spelen geldt voortaan alleen voor wie zelf Premium of VIP heeft']},
  {d:'2026-12-23', t:'Nieuw welkomstscherm', items:['Het eerste scherm is helemaal opnieuw ontworpen, met de taverne van het hof bovenaan','Je ziet meteen hoe de app eruitziet, op drie telefoons','Account maken staat altijd onderin beeld','Het filmpje van de taverne viert nu 2000+ gebruikers']},
  {d:'2026-12-22', t:'Kerstquiz', items:['Nieuw spel: een pubquiz vol kerstvragen, in 4 rondes van 5 vragen','Kerstfilms, kerstmuziek, kerst over de wereld, eten en drinken en meer. Elk potje andere vragen','Fout of te laat is 1 slok, de snelste met het goede antwoord deelt 2 uit. De laatste vraag van elke ronde telt dubbel']},
  {d:'2026-12-22', t:'QR-code scannen in de app', items:['Bij Meedoen kun je nu de QR-code van de host scannen, zonder eerst naar je camera te gaan','Zodra de code in beeld is, doe je meteen mee. Code typen kan nog steeds']},
  {d:'2026-12-22', t:'Slokske in het Vlaams', items:['Nieuwe taal: Vlaams, met de Vlaamse Leeuw erbij. Kies hem onder Meer of op het startscherm','Alles in het spel kan in het Vlaams: van uw gsm tot een pintje en een ad fundum','Moet ge nog rijden? In het Vlaams zijt ge gewoon de BOB']},
  {d:'2026-12-22', t:'De Hofschilder', items:['Nieuw spel aan het hof: schilder op je telefoon terwijl de rest live meekijkt','Schilderen en raden: kies een woord uit drie en schilder het. Wie als eerste raadt deelt uit, wie het mist drinkt','De Boodschapper: een zin gaat via tekeningen en beschrijvingen de kring rond. Aan het eind zie je hoe het misging en stem je wie het verpestte','De Hofschilder en Koningsbel zijn Premium-spellen']},
  {d:'2026-12-22', t:'Koningsbel', items:['Nieuw spel aan het hof: telefoons op zak, en de hele avond kan de Koning bellen. Wie hij roept, doet een atje','Nieuwe uitleg met animatie: zo zet je Slokske als app op je iPhone of Android. Te vinden onder Meer','Het Koninklijk Bevel staat nu bovenin de lobby']},
  {d:'2026-12-22', t:'Koninklijk Bevel', items:['Op een willekeurig moment roept de Koning iemand voor een atje. Het scherm wordt zwart en de heraut blaast op zijn trompet','Zet meldingen aan in de lobby, dan krijg je het bevel ook als Slokske dicht is','De host kiest in de lobby hoe vaak: uit, soms of vaak']},
  {d:'2026-12-21', t:'1000+ gebruikers', items:['Duizend keer proost: Slokske heeft nu meer dan 1000 gebruikers. Bekijk het nieuwe filmpje op de startpagina']},
  {d:'2026-12-22', t:'750+ gebruikers', items:['Proost: Slokske heeft nu meer dan 750 gebruikers. Bekijk het filmpje op de startpagina']},
  {d:'2026-12-22', t:'Disco bij Bussen en Vier Kanten sneller', items:['Bussen vraag 4 heeft nu Disco: zijn al je vier kaarten een andere soort? Goed: iedereen behalve jij drinkt 5. Fout: jij drinkt 5','Vier Kanten gaat na elke kaart vanzelf door, de host hoeft niet meer te klikken']},
  {d:'2026-12-21', t:'Nieuwe spelkaarten en alles vrijgegeven', items:['Elk spel heeft een eigen banner, per soort onder elkaar','Op elk spel zie je meteen het aantal spelers en hoe lang het duurt','Alle nieuwe spellen zijn vrijgegeven: geen wachten meer','Premium-spellen hebben een slotje. Met Premium staat het open']},
  {d:'2026-12-21', t:'Nieuw: Vals Gespeeld', items:['Gooi in het geheim twee dobbelstenen en kies: eerlijk of vals spelen','Beschuldig de valsspelers, maar zit je ernaast, dan drink jij','Te spelen met Premium']},
  {d:'2026-12-20', t:'Nieuw: Kroegentocht', items:['Trek langs 8 kroegen, elk met 3 eigen huisregels','Onthoud de regels en doe de opdrachten zonder ze te breken. Betrap je vrienden als ze het fout doen','Te spelen met Premium']},
  {d:'2026-12-20', t:'Kortingsactie Premium', items:['Tot en met dinsdag 22 december is Premium 15% goedkoper: €3,14 in plaats van €3,69','Je ziet de actieprijs in de Shop en op het homescherm']},
  {d:'2026-12-20', t:'Spelers en speelduur bij elk spel', items:['Op elk spel staat nu met hoeveel spelers je het speelt en hoe lang een potje ongeveer duurt']},
  {d:'2026-12-20', t:'Slokske cadeau geven', items:['Geef Premium of VIP cadeau vanuit de Shop','Je krijgt een code die je kunt delen of kopiëren. Je vriend vult hem in bij Al betaald?','Je cadeaucodes vind je later terug in de Shop']},
  {d:'2026-12-20', t:'Premium-host zichtbaar', items:['Heeft de host Premium, dan ziet iedereen in de lobby dat het potje zonder reclame is, met een ridder bij de naam van de host']},
  {d:'2026-12-20', t:'18+ en nieuws per mail', items:['Bij een nieuw account vink je aan dat je 18 jaar of ouder bent','Wil je nieuws en acties per mail? Vink het aan, of zet het aan en uit onder Meer','Zonder vinkje krijg je geen reclame per mail']},
  {d:'2026-12-20', t:'Premium proberen', items:['Elk Premium-spel speel je 1 keer gratis: Drinkopoly, Boer en Boerinnen en Riddertoernooi','Na een potje zie je hoe je de volgende keer zonder reclame speelt','Premium kost eenmalig minder dan één biertje, en alleen de host heeft het nodig']},
  {d:'2026-12-20', t:'Premium-tip op het homescherm', items:['Met een gratis account zie je onderaan het homescherm een kleine tip over Premium. Met het kruisje wordt hij klein: dan staat alleen de ridder links onder, en die brengt je naar de shop']},
  {d:'2026-12-20', t:'Overzichtelijkere shop', items:['Premium en VIP staan nu naast elkaar uitgelegd in vier punten, met de prijs bovenaan','De volledige vergelijking klap je open als je hem wilt zien']},
  {d:'2026-12-20', t:'Bussen groter en undercover', items:['Bussen met meer dan 9 spelers: er komt een tweede kaartspel bij en de piramide wordt 6 rijen hoog, tot 6 slokken per kaart','Nieuw bij Bussen: Undercover. Zet het aan als host, dan ziet niemand wie wie slokken geeft','De weekendbeloning laat nu zien wat je hebt opgehaald, wat je hebt gemist en hoe lang het nog duurt','Riddertoernooi en Boer en Boerinnen horen nu bij Premium']},
  {d:'2026-12-20', t:'Eigenaar-label verbeterd', items:['Het Eigenaar-label verschijnt nu meteen, ook als je al in een potje zit','Ook in je vriendenlijst en op je accountpagina']},
  {d:'2026-12-20', t:'Eigenaar herkenbaar', items:['De eigenaar van Slokske heeft nu een gouden, dikgedrukte naam met een Eigenaar-label']},
  {d:'2026-12-20', t:'Slokske flink uitgebreid', items:['Vier nieuwe rondes in Slokske: Hete bom, Hoe goed ken je, Hoger of lager en Duel','Hete bom: gooi de bom snel door voor hij bij jou ontploft','Hoe goed ken je: raad wat je vriend kiest','Duel: twee spelers strijden om de snelste goede quizvraag, de rest gokt op de winnaar','Drie quizvragen op rij goed? Dan mag je 2 extra slokken uitdelen']},
  {d:'2026-12-20', t:'Bussen voor altijd bovenaan', items:['Bussen staat nu vast bovenaan als meest gespeelde spel']},
  {d:'2026-12-20', t:'Nieuwe prijzen in de Shop', items:['Premium kost nu eenmalig €3,69 en VIP eenmalig €8,99','Nieuw account? Je 15% welkomstkorting (Premium voor €3,14) zie je nu bij elke start, zolang hij loopt']},
  {d:'2026-12-18', t:'Overzichtelijker spellenmenu', items:['Alle spellen als overzichtelijke tegels, drie naast elkaar','De nieuwe spellen voor VIP\'s staan in een eigen blok bovenaan','Duidelijk te zien wat VIP en wat Premium is','Nieuwe plaatjes voor Het Hof, De Schatkist, De Veiling en Kroegentocht']},
  {d:'2026-12-18', t:'Het Hof krijgt filmpjes en nieuwe plaatjes', items:['Neemt de koning een geschenk aan, dan zie je hem het opdrinken: met gif wordt hij groen','Nieuwe tekeningen voor goud, bier, kip en gif','Wijn is bier geworden','Bij het opstarten drinkt de koning een biertje']},
  {d:'2026-12-17', t:'Nieuw voor VIP\'s: drie spellen aan het hof', items:['Het Hof: breng de koning een geschenk en lieg erover als je durft','De Schatkist: roof goud, maar pas op voor de wachter','De Veiling: koop gunsten van de koning met slokken','Nu alleen voor VIP\'s. Vanaf 19 december ook voor Premium, vanaf 22 december voor iedereen']},
  {d:'2026-12-17', t:'Nieuw voor VIP\'s: Riddertoernooi', items:['Een toernooi met duels van 40 seconden: omschrijf 5 woorden, de tafel raadt','Wie de minste woorden haalt, drinkt en ligt eruit. De laatste ridder is de kampioen','Nu alleen voor VIP\'s. Officieel uit op 22 december, dan kan iedereen het spelen']},
  {d:'2026-12-17', t:'Rustigere reclame', items:['Reclame duurt nu 10 seconden in plaats van 15','Filmpjes in de reclame spelen zonder geluid']},
  {d:'2026-12-17', t:'Privacy en cookies', items:['Onder Meer lees je precies wat Slokske bewaart en waarom. Slokske gebruikt geen volgcookies']},
  {d:'2026-12-17', t:'Shop, reclame en nieuwe spellen', items:['Een duidelijke vergelijking in de Shop: Gratis, Premium en VIP naast elkaar','Nieuw account? Dan krijg je een week lang 15% welkomstkorting op Premium','Doen of Waarheid Spicy zit nu in Premium','Gratis spelen: 15 seconden reclame voor en na een potje','Nieuwe adverteerder: Eetcafé Maas en Vrienden in Andel','Ik snap er geen bal van heet nu Imposteren','Drie nieuwe spellen komen eraan: Kroegentocht, Het Hof en Riddertoernooi. VIP\'s spelen ze eerder']},
  {d:'2026-12-17', t:'Slokske in drie talen', items:['Kies Nederlands, Engels of Brabants onder Meer of op het startscherm','Elke telefoon speelt in zijn eigen taal, ook in dezelfde groep','Alle vragen, opdrachten en uitleg zijn vertaald, Brabants helemaal op zijn Brabants']},
  {d:'2026-12-17', t:'Nieuwe adverteerder', items:['Op het reclamescherm voor een spel zie je nu soms een advertentie van Muldex','De plaatjes op het startscherm lopen nu rustiger en zonder gat door']},
  {d:'2026-12-15', t:'Nieuw spel: Ik snap er geen bal van', items:['Iedereen krijgt hetzelfde woord, op één na. Wie snapt er geen bal van?','Vier varianten: Imposter, Mr. Snap er geen bal van, Allebei en Chaos','441 woorden in 17 categorieën','Grotere letters op de geheime kaarten']},
  {d:'2026-12-15', t:'Slokske wordt een app', items:['Nieuw logo: de Slokske-joker','Openingsscherm met de drinkende koning','Nieuwe stijl: een verlucht handschrift op perkament','Nieuwe lettertypes in middeleeuwse stijl','Nieuwe getekende plaatjes voor elk spel','Nieuw welkomstscherm, inloggen en account maken','Uitleg in het menu: de koning legt elk spel uit','De ridder voor Premium en de koning voor VIP','Het bordspel heet nu Drinkopoly, met een bord in perkamentstijl',
      'Drinkopoly in 3D: gekanteld bord met kastelen, paleizen, ridderpionnen en nieuwe figuren',
      'De dronken Canta is nu een dronken ossenkar',
      'Muziek in het menu: een middeleeuws kroegdeuntje, aan en uit te zetten bovenaan Home',
      'Drinkopoly: scherpere plaatjes, gebouwen staan rechtop op het bord met schaduw',
      'Het midden van het bord is nu een wandtapijt met het Slokske-logo en de kaartstapels op perkament',
      'Nieuwe middeleeuwse speelkaarten met koningen, koninginnen en ridders',
      'Kaarten liggen nu op een houten taverne-tafel in plaats van groen vilt',
      'Slokmoment in Drinkopoly weer leesbaar, op perkament',
      'Midden van het Drinkopoly-bord in hoge kwaliteit',
      'Middeleeuwse miniaturen in de uitleg van Drinkopoly en op het winnaarsscherm',
      'Premium en VIP horen nu bij je account. Op een nieuwe telefoon log je in en vul je je code opnieuw in',
      'VIP: 4 keer per week iemand een slok geven, maximaal 2 per keer',
      'VIP-supporters krijgen een gouden naam met kroontje en komen in de credits',
      'Intensiteit Pittig heet nu Extreem. Rustig en Extreem zitten in Premium',
      'Vrienden: voeg vrienden toe met hun code, zie wie er online is en nodig ze uit zonder QR-code',
      'Statistieken per dag met grafiek: hoeveel potjes en slokken, voor jou en je vrienden',
      'Het Meedoen-venster springt niet meer vanzelf open. Met een QR-code doe je meteen mee',
      'Premium en VIP zijn te koop: vul je gegevens in, betaal via een betaalverzoek en het staat meteen aan',
      'Spellen passen op je telefoonscherm: geen scrollen meer naar de knoppen en geen inzoomen bij snel tikken',
      'Telefoon zoomt niet meer in als je snel twee keer tikt, bijvoorbeeld in het menu',
      'Inloggen werkt op elke telefoon: log in met je naam en wachtwoord en je vrienden, statistieken en Premium gaan mee',
      'Inloggen met Enter op je toetsenbord stuurt je niet meer terug naar het begin',
      'Vriendverzoeken komen ook aan als je vriend offline is. Voeg je iemand toe, dan worden jullie vanzelf elkaars vriend',
      'Online en laatst online bij vrienden klopt nu, ook als je de app hard afsluit',
      'Overzichtelijkere homepage: bovenaan twee grote knoppen (Spel starten of Meedoen), een korte uitleg in 3 stappen en daaronder alle spellen in één lijst',
      'Elke naam is uniek. Is jouw naam al bezet, dan krijg je een paar vrije namen als voorstel',
      'Naam wijzigen onder Meer: de eerste keer gratis, daarna met Premium',
      'Je account onder Meer: je potjes, slokken, uitgedeelde slokken en munten op een rij',
      'Vrienden zoeken op naam, naast toevoegen met een vriendencode',
      'Weekendbeloning: log in op vrijdag voor 20 munten en op zaterdag voor 10 munten',
      'Koop Drinkopoly voor 55 munten in de Shop',
      'Gratis spelen gaat nu met een korte advertentie van 10 seconden voor het spel begint. Met Premium of VIP speel je zonder reclame',
      'Cadeaucodes voor Premium: vul ze in onder Shop bij Al betaald?',
      'Shop staat weer in de balk onderin',
      'Vier Kanten: tik zelf op de kaart die je speelt, naast een open kaart. Fout kost een slok per open kaart die eraan vastzit, en precies die kaarten gaan dicht',
      'Opdrachtkaarten en slokken in de nieuwe perkamentstijl',
      'Zoeken is weg uit het menu onderin. Uitleg staat nu per soort spel',
      'Slokske heeft een eigen adres: slokske.nl',
      'Rustiger menu onderin: Spelen, Vrienden, Uitleg en Meer. Je account, de Shop en Updates staan onder Meer',
      'Vrienden: een nieuwe vriend verschijnt meteen, ook als je net zijn code hebt ingetikt. Het groene bolletje in het menu laat zien hoeveel vrienden er online zijn',
      'Vrienden: eerst je vrienden, daaronder vrienden toevoegen. Een verstuurd verzoek zie je duidelijk staan',
      '18+ · Drink bewust: niemand hoeft te drinken en een slok water mag altijd',
      'Wachtwoord vergeten? Voeg je e-mailadres toe onder Meer. Dan krijg je een mail met een link en kies je een nieuw wachtwoord. Je statistieken, vrienden en aankopen blijven bewaard',
      'Bovenbalk en speluitleg in een spel ook in perkamentstijl','Nieuw menu onderin met Home, Zoeken, Uitleg, Shop en Updates','De Slokske Shop met Premium en VIP']},
  {d:'2026-12-10', t:'Het Slokske Bordspel', items:['Het bordspel Drinkopoly met 3D-pionnen en dobbelstenen','De dronken Canta die je terug naar Start ramt','Kroegen met een barman, portier en DJ','Nieuwe spellen: Bier Roulette en U-Boten','Veel meer slokmomenten, zelf in te stellen']},
  {d:'2026-12-09', t:'Nieuwe look en spellen', items:['Helemaal nieuw ontwerp en een nieuw logo','Nieuwe spellen: Boer en Boerinnen en Vier Kanten','Vier nieuwe minigames en honderden extra vragen','Rijmodus voor wie nog moet rijden']}
];
// via de link in de mail: eerst kijken of de link nog werkt
if(RESET_TOKEN){
  ui.auth = 'reset'; ui.reset = {token:RESET_TOKEN}; ui.form = {pass:'', pass2:''};
  setTimeout(async () => {
    try{ const j = await accApi('/reset-check', {token:RESET_TOKEN}); ui.reset.name = j.name; }catch(e){ ui.reset.err = e.message; }
    render();
  }, 0);
}
/* VIP-supporters in de credits: namen hier toevoegen als iemand VIP koopt */
const VIP_CREDITS = ['David Mulder', 'Muldex Marketing'];
const NEXT_UPDATE = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth() + 1, 1); };
const MAANDEN = ['januari','februari','maart','april','mei','juni','juli','augustus','september','oktober','november','december'];
const datum = d => { const x = typeof d==='string' ? new Date(d+'T12:00:00') : d; return x.getDate()+' '+MAANDEN[x.getMonth()]+(x.getFullYear()!==new Date().getFullYear() ? ' '+x.getFullYear() : ''); };
// zolang er geen betaallink is, is alles gratis te spelen
const shopOpen = () => !!PREMIUM.premium.link;
// welkomstkorting: geldig de eerste dagen na het maken van je account, zolang je nog geen Premium of VIP hebt
const welkomOn = () => !NATIVE && !!(PROF && PROF.wk && !isPrem() && Date.now() - PROF.wk < PREMIUM.welkom.dagen * 864e5);
const welkomDagen = () => PROF && PROF.wk ? Math.max(1, Math.ceil((PROF.wk + PREMIUM.welkom.dagen * 864e5 - Date.now()) / 864e5)) : 0;
const actieOn = () => !!(PREMIUM.actie && Date.now() < PREMIUM.actie.tot && !isPrem());
const actieUur = () => Math.max(1, Math.ceil((PREMIUM.actie.tot - Date.now()) / 36e5));
const kortOn = () => welkomOn() || actieOn();
const offer = t => t==='premium' && kortOn() ? {...PREMIUM.premium, price:PREMIUM.welkom.price, link:PREMIUM.welkom.link, wk:1} : PREMIUM[t];
const PREM_ITEMS = ['Geen reclame, niet voor en niet na een potje', 'Alle vragen: zonder Premium speel je met 70%', '9 Premium-spellen: Drinkopoly, Vals Gespeeld, Kroegentocht, Het Hof en meer', 'Imposteren met alle varianten: Mr. Snap er geen bal van, Allebei en Chaos', 'Slokken op Rustig of Extreem zetten', 'Je naam zo vaak wijzigen als je wilt', 'Nieuwe gamemodes zoals Spicy bij Doen of Waarheid', 'Titels van Schildknaap tot Hertog, en een zilveren krans om je profiel'];
function cmpTable(){
  const Y = `<span class="cy">${ic('check')}</span>`, N = '<span class="cn">–</span>';
  const rows = [['Alle gewone spellen', Y, Y, Y], ['Vragen', '70%', 'Alle', 'Alle'], ['Reclame', '10 sec', 'Geen', 'Geen'], ['9 Premium-spellen', '1x proberen', Y, Y], ['Imposteren', 'Imposter', 'Alle 4', 'Alle 4'], ['Slokken Rustig of Extreem', N, Y, Y], ['Naam wijzigen', '1 keer', 'Altijd', 'Altijd'], ['Nieuwe gamemodes zoals Spicy', N, Y, Y], ['Titels van Schildknaap tot Hertog', N, Y, Y], ['Krans om je profiel', N, 'Zilver', 'Goud'], ['Nieuwe spellen eerder spelen', N, N, Y], ['Gouden naam en VIP-badge', N, N, Y], ['100 credits per maand en de weigerkaart', N, N, Y], ['4 keer per week slokken uitdelen', N, N, Y], ['Je naam in de credits', N, N, Y]];
  const pp = kortOn() ? `<s>${esc(PREMIUM.premium.price)}</s> ${esc(PREMIUM.welkom.price)}` : PREMIUM.premium.was ? `<s>${esc(PREMIUM.premium.was)}</s> ${esc(PREMIUM.premium.price)}` : esc(PREMIUM.premium.price);
  return `<table class="cmp"><thead><tr><th></th><th>Gratis</th><th class="cP">Premium</th><th class="cV">VIP</th></tr></thead><tbody>${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td class="cP">${r[2]}</td><td class="cV">${r[3]}</td></tr>`).join('')}<tr class="cprice"><td>Eenmalig</td><td>€0</td><td class="cP">${pp}</td><td class="cV">${esc(PREMIUM.vip.price)}</td></tr></tbody></table>`;
}
function welkomBanner(){
  if(actieOn() && !welkomOn()) return `<div class="wkban"><b>Kortingsactie: ${PREMIUM.welkom.pct}% korting</b><small>Premium voor ${esc(PREMIUM.welkom.price)} in plaats van ${esc(PREMIUM.premium.price)}. Nog ${actieUur()} uur, tot ${esc(PREMIUM.actie.eind)}.</small></div>`;
  return welkomOn() ? `<div class="wkban"><b>Welkomstbonus: ${PREMIUM.welkom.pct}% korting</b><small>Premium voor ${esc(PREMIUM.welkom.price)} in plaats van ${esc(PREMIUM.premium.price)}. Nog ${welkomDagen()} ${welkomDagen()===1 ? 'dag' : 'dagen'} geldig.</small></div>` : '';
}
function viewWelkom(){
  return `<div class="sheetbg"><div class="sheet prem wksheet" role="dialog" aria-label="Welkomstbonus"><button class="sheetx" data-a="welkomClose" aria-label="Sluiten"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    <img class="wkimg" src="img/ridder.webp?v=1" alt="De Premium-ridder" width="120" height="120">
    <small class="premk">Welkomstbonus</small><h2>${PREMIUM.welkom.pct}% korting op Premium</h2>
    <p class="sub">Koop nu Premium en krijg alle toffe dingen erbij. Alleen voor nieuwe accounts, deze week.</p>
    <ul class="premul">${PREM_ITEMS.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    <p class="wkprice"><s>${esc(PREMIUM.premium.price)}</s> <b>${esc(PREMIUM.welkom.price)}</b> <small>eenmalig, voor altijd</small></p>
    <button class="btn cream" data-a="buyOpen" data-v="premium">Koop Premium · ${esc(PREMIUM.welkom.price)}</button>
    <button class="btn ghost" data-a="welkomClose">Misschien later</button>
    <p class="hint">De korting blijft ${PREMIUM.welkom.dagen} dagen staan in de Shop.</p></div></div>`;
}
// spellen die eraan komen. VIP's spelen ze eerder
const SOON = [
];
const soonCards = () => SOON.map((g, i) => `<button class="gcard soon" data-a="soon" data-v="${i}" style="--tone:#2a1f14"><span class="gbadge vip"><img src="img/vipkoning.webp?v=1" alt="">VIP eerst</span><span class="gart pic"><img src="img/${g.art}.webp" alt="" loading="lazy"></span><span class="gtag soontag">Coming soon</span><span class="gtxt"><b>${g.l}</b><small>${g.d}</small></span></button>`).join('');
const soonLine = () => `<button class="soonlink" data-a="soonShop"><b>Eerdere toegang voor onze VIP's</b><span>Koop jouw VIP nu in de shop</span></button>`;
function viewVipOnly(){
  const k = ui.vipOnly, M = MODES[k] || {};
  return `<div class="sheetbg"><div class="sheet prem soonsheet" role="dialog" aria-label="Alleen voor VIP"><button class="sheetx" data-a="vipOnlyClose" aria-label="Sluiten"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    <img class="vipimg" src="img/${k==='rt' ? 'rt-arena' : 'g-' + k}.webp?v=2" alt="" width="440" height="443">
    <small class="premk">${premOpen(k) ? 'Nu voor VIP en Premium' : 'Nu alleen voor VIP\'s'}</small><h2>${esc(M.l || '')}</h2><p class="sub">${esc(M.d || '')}.</p>
    <p class="vipdate"><b>Voor iedereen vanaf ${M.vip ? vipDate(M.vip) : ''}</b>${M.prem && !premOpen(k) ? `Nu spelen alleen VIP's dit spel. Vanaf ${vipDate(M.prem)} ook Premium, en vanaf ${vipDate(M.vip)} iedereen.` : M.prem ? `VIP en Premium spelen dit spel nu al. Vanaf ${vipDate(M.vip)} kan iedereen het spelen.` : 'Tot die tijd spelen alleen VIP\'s dit spel.'} Met VIP speel je elk nieuw spel als eerste.</p>
    <button class="btn cream" data-a="soonShop">${premOpen(k) ? 'Premium of VIP kopen' : 'VIP kopen in de shop'}</button><button class="btn ghost" data-a="vipOnlyClose">Sluiten</button></div></div>`;
}
function viewSoon(){
  const g = SOON[ui.soon] || SOON[0], vip = isVip();
  return `<div class="sheetbg"><div class="sheet prem soonsheet" role="dialog" aria-label="Coming soon"><button class="sheetx" data-a="soonClose" aria-label="Sluiten"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    <img class="wkimg" src="img/${g.art}.webp" alt="" width="120" height="120">
    <small class="premk">Coming soon</small><h2>${g.l}</h2><p class="sub">${g.d}.</p>
    ${vip ? `<p class="soonvip">Jij bent VIP: jij speelt ${g.l} als eerste, nog voordat hij voor iedereen uitkomt.</p><button class="btn ghost" data-a="soonClose">Top</button>`
      : `<p class="soonvip"><b>Eerdere toegang voor onze VIP's.</b> Koop jouw VIP nu in de shop en speel nieuwe spellen voordat ze uitkomen.</p><button class="btn cream" data-a="soonShop">Naar de shop</button><button class="btn ghost" data-a="soonClose">Sluiten</button>`}</div></div>`;
}
const owns = k => !!(PROF && (PROF.owned || []).includes(k));
// elk Premium-spel mag een gratis account 1 keer helemaal spelen. Het proefpotje hoort bij het account
const trialOk = k => shopOpen() && !isPrem() && PREMIUM.modes.includes(k) && !owns(k) && !(PROF && (PROF.trial || []).includes(k));
const premLocked = k => shopOpen() && !isPrem() && PREMIUM.modes.includes(k) && !owns(k) && !trialOk(k);
const dowxLocked = () => shopOpen() && PREMIUM.dowx && !isPrem();
// zonder Premium: 70% van de vragen en alleen de Imposter-variant
const freeLim = () => shopOpen() && !isPrem();
const FREE_PCT = 70;
const freeIdx = i => (i * 37 + 11) % 100 < FREE_PCT;
const snapLocked = k => freeLim() && k!=='imp';
// geeft 'vip', 'premium' of '' terug
async function premCheck(code){
  code = String(code || '').trim().toUpperCase(); if(!code) return '';
  try{ const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code)); const h = Array.from(new Uint8Array(b), x => x.toString(16).padStart(2,'0')).join(''); return h===PREMIUM.vip.hash ? 'vip' : h===PREMIUM.premium.hash ? 'premium' : ''; }catch(e){ return ''; }
}
function premSet(tier){
  if(!tier) return;
  if(!PROF){ store.set('pendingTier', tier==='vip' || store.get('pendingTier', '')==='vip' ? 'vip' : tier); return; }
  updateProfile(p => { if(p.tier!=='vip') p.tier = tier; });
  vipCredits();
}
// oude aankoop op de telefoon (van voor accounts) gaat naar het eerste account dat inlogt
/* Niet betaald? Zet de vriendencode van die koper hier neer. Bij de volgende keer openen gaat Premium of VIP van dat account af */
const REVOKED = [];
function premRevoke(){
  if(!PROF || !PROF.tier || !PROF.fc || !REVOKED.includes(PROF.fc)) return;
  updateProfile(p => { delete p.tier; p.revoked = Date.now(); });
  setTimeout(() => toast('Je Premium of VIP is stopgezet: we hebben je betaling niet gevonden'), 600);
}
function premMigrate(p){
  const dev = store.get('vip', false)===true ? 'vip' : store.get('premium', false)===true ? 'premium' : store.get('pendingTier', '');
  if(!dev || !p) return;
  const ps = profiles(); if(!ps[p.id]) return;
  store.del('vip'); store.del('premium'); store.del('pendingTier');
  if(ps[p.id].tier!=='vip') ps[p.id].tier = dev;
  saveProfiles(ps); PROF = ps[p.id];
}

/* VIP-credits: elke maand 100 erbij. Een weigerkaart kost 10. Alleen op deze telefoon. */
const WEIGER_COST = 10, CREDITS_MONTH = 100;
const credits = () => store.get(ck('credits'), 0);
function vipCredits(){
  if(!isVip()) return;
  const m = new Date().toISOString().slice(0,7);
  if(store.get(ck('creditMonth'), '')!==m){ store.set(ck('credits'), credits() + CREDITS_MONTH); store.set(ck('creditMonth'), m); }
}
const weigerOn = () => store.get('weigerOn', true) !== false;
const wkey = () => S ? S.mode+':'+(S.mode==='bord' && S.bd ? S.bd.round : S.n) : '';
// mag ik nu weigeren? laatste slokken zijn van deze ronde en ik heb deze ronde nog niet geweigerd
function canWeiger(){
  if(!S || !isVip() || !weigerOn() || credits() < WEIGER_COST) return 0;
  if(!['play','result'].includes(S.phase)) return 0;
  const p = P(myId), L = (S.lastS||{})[myId];
  if(!p || !p.vip || !L || L.k!==wkey() || L.done) return 0;
  if((S.refused||{})[myId]===wkey()) return 0;
  return L.n;
}
/* VIP: 4 keer per week iemand een slok geven, maximaal 2 per keer. Telt per account op deze telefoon */
const GIFT_WEEK = 4, GIFT_MAX = 2;
const weekKey = () => { const d = new Date(), t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return t.getUTCFullYear() + '-' + Math.ceil(((t - y) / 864e5 + 1) / 7); };
const giftsLeft = () => { const g = store.get(ck('gifts'), {}); return Math.max(0, GIFT_WEEK - (g.w===weekKey() ? g.n : 0)); };
function giftHtml(){
  if(!S || !isVip() || xqGeen() || !['play', 'result'].includes(S.phase)) return '';
  const others = S.players.filter(p => p.id!==myId); if(!others.length) return '';
  const left = giftsLeft();
  if(!ui.gift) return `<button class="giftbtn" data-a="giftOpen" ${left ? '' : 'disabled'}>${ic('crown')}<b>Geef een slok</b><small>${left ? `nog ${left}` : 'op'}</small></button>`;
  const n = ui.giftN || 1;
  return `<div class="giftbox"><b>Wie krijgt er een slok?</b><small>Nog ${left} keer deze week, maximaal ${GIFT_MAX} slokken per keer</small>
    <div class="giftn">${[1, 2].map(k => `<button class="${n===k ? 'on' : ''}" data-a="giftN" data-v="${k}">${k} ${sl(k)}</button>`).join('')}</div>
    <div class="ubwho">${others.map(p => `<button class="chip" data-a="giftTo" data-id="${p.id}" ${capLeft(p.id)<=0 ? 'disabled' : ''}>${av(p.id)}${vn(p.id)}</button>`).join('')}</div>
    <button class="link" data-a="giftOpen">Annuleren</button></div>`;
}
function weigerHtml(){
  const n = canWeiger(); if(!n) return '';
  return `<button class="weiger" data-a="weiger">${ic('crown')}<b>Weiger ${n} ${sl(n)}</b><small>${WEIGER_COST} credits</small></button>`;
}
async function premFromUrl(){
  const c = params.get('premium'); if(!c) return;
  const ok = await premCheck(c);
  try{ const u = new URL(location.href); u.searchParams.delete('premium'); history.replaceState(null, '', u.pathname + u.search + u.hash); }catch(e){}
  if(ok){ premSet(ok); ui.prem = 'ok'; render(); }
  else toast('Deze premium-link klopt niet');
}
// spullen die eraan komen. Te koop? Vervang de maillink door een bestelknop met prijs
const spulMail = x => 'mailto:info.muldex@gmail.com?subject=' + encodeURIComponent('Slokske ' + x) + '&body=' + encodeURIComponent('Laat het me weten als dit te koop is.');
const spulHtml = () => NATIVE ? '' : `<div class="prod spul" id="spullen"><b>Spullen voor op tafel</b><small>Deze spullen komen er binnenkort aan. Tik op wat je wilt hebben, dan mailen we je zodra het te koop is.</small>
    <a class="spi groot" href="${spulMail('kaartspel')}"><span class="spb waaier">${[['back', -68, 6, -20], ['C11', -23, -3, -7], ['S12', 22, -3, 6], ['H13', 68, 6, 19]].map(([k, x, y, r]) => `<img src="img/kaart/${k}.webp" alt="" loading="lazy" style="transform:translate(-50%,-50%) translate(${x}%,${y}%) rotate(${r}deg)">`).join('')}</span><b>Kaartspel</b><small>De kaarten uit Bussen, met de nar op de achterkant</small></a>
    <div class="two"><a class="spi" href="${spulMail('onderzetters')}"><span class="spb"><i class="vilt"><img src="logo.webp?v=4" alt="" loading="lazy"></i><i class="vilt b"><img src="img/koning.webp" alt="" loading="lazy"></i></span><b>Onderzetters</b><small>Met de nar en de koning</small></a>
    <a class="spi" href="${spulMail('shirt')}"><span class="spb shirt"><svg viewBox="0 0 300 280" aria-hidden="true"><path d="M104 14 48 36 8 104l44 28 22-28v170h152V104l22 28 44-28-40-68-56-22c-8 20-26 30-46 30s-38-10-46-30z" fill="#7d231e"/><path d="M104 14c8 20 26 30 46 30s38-10 46-30l-9-4c-6 15-20 23-37 23s-31-8-37-23z" fill="#641a16"/></svg><img src="logo.webp?v=4" alt="" loading="lazy"></span><b>Shirt</b><small>Wijnrood, met de nar op de borst</small></a></div></div>`;
function shopHtml(){
  const vip = isVip(), prem = isPrem();
  const pItems = PREM_ITEMS, po = offer('premium');
  const tk = o => /tikkie/i.test(o.link || '');
  const buy = (o, own, nm2) => own ? `<div class="owned">${ic('check')} In je bezit</div>` : o.link ? `<button class="btn green" data-a="buyOpen" data-v="${nm2==='VIP' ? 'vip' : 'premium'}">Kopen · ${esc(o.price)}</button>${false ? `<ol class="tksteps"><li>Betaal ${esc(o.price)} via Tikkie</li><li>${PREMIUM.contact ? `<a href="${esc(PREMIUM.contact)}" target="_blank" rel="noopener">Stuur ons een berichtje</a>` : 'Stuur ons een berichtje'} met je naam en ${nm2}, dan krijg je je code</li><li>Vul de code hieronder in bij Al betaald?</li></ol>` : ''}` : `<div class="owned soon">Binnenkort te koop</div>`;
  const cn = (PROF && PROF.coins) || 0, has = owns('bord') || prem;
  const coinProd = PROF && !has ? `<div class="prod coins"><div class="prod-h"><img class="prod-p" src="img/g-bord.webp?v=1" alt=""><div><b>Drinkopoly met munten</b><small>55 munten, voor altijd</small></div></div>
      <p class="coinline">Je hebt <b><i class="coin"></i>${cn}</b> munten. Elk weekend krijg je er gratis bij: vrijdag 20, zaterdag 10.</p>
      ${has ? `<div class="owned">${ic('check')} ${prem && !owns('bord') ? 'Zit al in je ' + (vip ? 'VIP' : 'Premium') : 'In je bezit'}</div>` : `<button class="btn green" data-a="coinBuy" ${cn < 55 || ui.busy ? 'disabled' : ''}>${cn >= 55 ? 'Kopen voor 55 munten' : 'Nog ' + (55 - cn) + ' munten nodig'}</button>`}</div>` : '';
  const pt = (items) => `<ul class="spt">${items.map(x => `<li>${ic('check')}<span>${x}</span></li>`).join('')}</ul>`;
  const price = (o, base) => `<div class="sprice">${o.wk ? `<s>${esc(base)}</s>` : o.was ? `<s>${esc(o.was)}</s>` : ''}<b>${esc(o.price)}</b><small>eenmalig</small></div>`;
  return welkomBanner() + `<div class="sgrid">
    <div class="prod sp ${po.wk ? 'wk' : ''}">
      <div class="prod-h"><img class="prod-p" src="img/ridder.webp?v=1" alt=""><div><b>Premium</b><small>${po.wk ? (welkomOn() ? 'Met je welkomstkorting' : 'Kortingsactie, nog ' + actieUur() + ' uur') : (po.was ? 'Nieuwjaarskorting' : 'Minder dan één biertje')}</small></div>${price(po, PREMIUM.premium.price)}</div>
      ${pt(['Geen reclame', 'Alle vragen, in plaats van 70%', '9 Premium-spellen, zoals Vals Gespeeld en Kroegentocht', 'Alle varianten: Imposteren, Spicy, Rustig en Extreem'])}
      ${buy(po, prem, 'Premium')}</div>
    <div class="prod sp vip">
      <div class="prod-h"><img class="prod-p" src="img/vipkoning.webp?v=1" alt=""><div><b>VIP</b><small>Alles van Premium, plus</small></div>${price(PREMIUM.vip, PREMIUM.vip.price)}</div>
      ${pt(['Nieuwe spellen eerder spelen', 'Gouden naam en VIP-badge', '100 credits per maand en de weigerkaart', '4 keer per week slokken uitdelen'])}
      ${buy(PREMIUM.vip, vip, 'VIP')}
      ${vip ? `<div class="credrow"><span><b>${credits()}</b> credits</span><small>Volgende 100 op 1 ${MAANDEN[NEXT_UPDATE().getMonth()]}</small></div>
      <button class="togrow" data-a="weigerToggle"><span>Weigerkaart in spellen</span><i class="tg ${weigerOn() ? 'on' : ''}"></i></button>` : ''}</div></div>
    <button class="scmp ${ui.cmpOpen ? 'on' : ''}" data-a="cmpToggle" aria-expanded="${!!ui.cmpOpen}"><span>Vergelijk Gratis, Premium en VIP</span>${ic(ui.cmpOpen ? 'up' : 'down')}</button>
    ${ui.cmpOpen ? cmpTable() : ''}
    <p class="sbeer">${ic('beer')}<span><b>Eén keer betalen, minder dan één biertje.</b> Alleen de host heeft Premium nodig, de rest van de groep speelt gratis mee. Geen abonnement.</span></p>
    <div class="prod cad"><div class="prod-h"><span class="cadic">${ic('party')}</span><div><b>Geef Slokske cadeau</b><small>Voor een verjaardag of gewoon omdat het kan. Je krijgt een kaart met een code om te printen of door te sturen</small></div></div>
      <div class="cadvb">${cadKaart('premium', 'CADEAU-XXXX-XXXX')}</div>
      <div class="two"><button class="btn cream" data-a="cadOpen" data-v="premium">Premium ${esc(PREMIUM.premium.price)}</button><button class="btn ghost" data-a="cadOpen" data-v="vip">VIP ${esc(PREMIUM.vip.price)}</button></div>
      ${(PROF && PROF.cads || []).length ? `<div class="cadlist"><small>Jouw cadeaucodes</small>${PROF.cads.slice().reverse().map(c => `<button class="cadrow notr" data-a="cadToon" data-v="${esc(c.code)}"><b>${esc(c.code)}</b><span>${c.tier==='vip' ? 'VIP' : 'Premium'} · open kaart</span></button>`).join('')}</div>` : ''}</div>
    ${coinProd}
    <div class="prod plain"><b>Al betaald of een cadeaucode?</b><small>Vul je code in. Nieuwe telefoon? Log in en vul dezelfde code opnieuw in.</small>
      <div class="premrow"><input id="premcode" placeholder="Je code" autocomplete="off" autocapitalize="characters"><button class="btn" data-a="premCode">Ontgrendel</button></div></div>` + spulHtml();
}
// bestellen: eerst gegevens, dan betalen bij de bank, dan 'Ik heb betaald' (mailt de bestelling en zet het aan)
const BUYF = [['bn', 'Naam op je bankrekening', 'Zoals die bij je betaling staat', 'name'], ['em', 'E-mailadres', 'naam@voorbeeld.nl', 'email'], ['st', 'Straat en huisnummer', 'Kerkstraat 12', 'street-address'], ['pc', 'Postcode en plaats', '1234 AB Utrecht', 'address-level2']];
function viewBuy(){
  if(NATIVE) return '';
  const t = ui.buy, cad = !!ui.buyGift, o = cad ? PREMIUM[t] : offer(t), L = (t==='vip' ? 'Slokske VIP' : 'Slokske Premium') + (cad ? ' als cadeau' : ''), v = ui.val || {};
  if(!o) return '';
  if(ui.cadOk) return viewCadOk();
  if(ui.buyStep===2 && o.wk && !o.link) return '<div class="sheetbg"><div class="sheet prem buy" role="dialog" aria-label="Betalen"><small class="premk">Stap 2 van 2</small><h2>Welkomstkorting</h2>'
    + '<p class="sub">Je betaalt ' + esc(o.price) + ' in plaats van ' + esc(PREMIUM.premium.price) + '. Je krijgt van ons binnen 24 uur een betaalverzoek van ' + esc(o.price) + ' op je e-mailadres.</p>'
    + '<p class="sub">Tik hieronder. ' + L + ' staat dan meteen aan op je account.</p>'
    + '<button class="btn cream" data-a="buyDone" ' + (ui.busy ? 'disabled' : '') + '>' + (ui.busy || 'Bestelling versturen') + '</button>' + (ui.buyErr ? '<p class="err">' + esc(ui.buyErr) + '</p>' : '')
    + '<p class="hint">We controleren elke betaling. Wordt het betaalverzoek niet betaald, dan zetten we ' + L + ' weer stop.</p><button class="btn ghost" data-a="buyClose">Annuleren</button></div></div>';
  if(ui.buyStep===2) return '<div class="sheetbg"><div class="sheet prem buy" role="dialog" aria-label="Betalen"><small class="premk">Stap 2 van 2</small><h2>Betalen</h2>'
    + '<p class="sub">De betaalpagina van de bank is geopend. Betaal daar ' + esc(o.price) + ' voor ' + L + '.</p>'
    + '<button class="btn ghost" data-a="buyPay">Betaalpagina opnieuw openen</button>'
    + (cad ? '<p class="sub">Klaar met betalen? Tik dan hieronder. Je krijgt meteen een cadeaucode die je kunt doorsturen.</p>' : '<p class="sub">Klaar met betalen? Tik dan hieronder. ' + L + ' staat dan meteen aan op je account.</p>')
    + '<button class="btn cream" data-a="buyDone" ' + (ui.busy ? 'disabled' : '') + '>' + (ui.busy || 'Ik heb betaald') + '</button>' + (ui.buyErr ? '<p class="err">' + esc(ui.buyErr) + '</p>' : '')
    + '<p class="hint">We controleren elke betaling. Is er niet betaald, dan zetten we ' + L + ' weer stop.</p><button class="btn ghost" data-a="buyClose">Annuleren</button></div></div>';
  return '<div class="sheetbg"><div class="sheet prem buy" role="dialog" aria-label="Bestellen"><small class="premk">Stap 1 van 2</small><h2>' + L + ' · ' + esc(o.price) + '</h2>'
    + '<p class="sub">Vul je gegevens in. Daarmee koppelen we je betaling aan je account.</p>'
    + BUYF.map(([k, l, ph, ac]) => '<label class="bfl"><span>' + l + '</span><input class="inp" data-keep="b' + k + '" value="' + esc(v['b' + k] || '') + '" placeholder="' + esc(ph) + '" autocomplete="' + ac + '"' + (k==='em' ? ' type="email" inputmode="email"' : '') + ' maxlength="80"></label>').join('')
    + (ui.buyErr ? '<p class="err">' + esc(ui.buyErr) + '</p>' : '')
    + '<button class="btn cream" data-a="buyNext">Verder naar betalen</button><button class="btn ghost" data-a="buyClose">Annuleren</button>'
    + '<p class="hint">Je gegevens gaan alleen naar Slokske, om je betaling te controleren.</p></div></div>';
}
// de cadeaukaart: in de Shop als voorbeeld, na het kopen met je eigen code en namen
const cadKaart = (tier, code, voor, van, id) => `<div class="cadkaart" ${id ? `id="${id}"` : 'aria-hidden="true"'}><div class="ckl"><b class="ckt notr">Slokske ${tier==='vip' ? 'VIP' : 'Premium'}</b><div class="ckn"><span data-ck="ckvoor">${cadNaam('ckvoor', voor)}</span><span data-ck="ckvan">${cadNaam('ckvan', van)}</span></div><b class="ckc notr">${esc(code)}</b><small>Scan, log in en vul de code in bij Al betaald?</small></div><div class="ckr"><img src="img/${tier==='vip' ? 'vipkoning' : 'ridder'}.webp?v=1" alt=""><img class="ckq" src="img/cadeau/qr.svg" alt=""></div></div>`;
const cadNaam = (k, v) => (v = String(v || '').trim()) ? `<em>${k==='ckvoor' ? 'Voor' : 'Van'}</em> <span class="notr">${esc(v)}</span>` : '';
// cadeau gekocht (of een oude code geopend): de kaart, met namen, printen, kopiëren en delen
function viewCadOk(){
  const c = ui.cadOk, L = c.tier==='vip' ? 'VIP' : 'Premium', v = ui.val || (ui.val = {});
  return `<div class="sheetbg"><div class="sheet prem cadok" role="dialog" aria-label="Cadeaukaart"><small class="premk">Jouw cadeau</small><h2>Slokske ${L} cadeau</h2>
    ${cadKaart(c.tier, c.code, v.ckvoor, v.ckvan, 'cadkaart')}
    <div class="two"><label class="bfl"><span>Voor</span><input class="inp" id="ckvoor" data-keep="ckvoor" value="${esc(v.ckvoor || '')}" maxlength="24" autocomplete="off"></label><label class="bfl"><span>Van</span><input class="inp" id="ckvan" data-keep="ckvan" value="${esc(v.ckvan || '')}" maxlength="24" autocomplete="off"></label></div>
    ${NATIVE ? '' : '<button class="btn cream" data-a="cadPrint">Print de kaart</button>'}
    <div class="two">${navigator.share ? `<button class="btn ghost" data-a="cadShare">Delen</button>` : ''}<button class="btn ghost" data-a="cadCopy">Kopiëren</button></div>
    <p class="hint">Je vriend vult de code in de Shop in bij Al betaald? en heeft dan meteen ${L}. De code werkt één keer. Je vindt hem later terug in de Shop.</p><button class="btn ghost" data-a="cadDicht">Klaar</button></div></div>`;
}
const cadText = c => `Ik geef je Slokske ${c.tier==='vip' ? 'VIP' : 'Premium'} cadeau! Ga naar slokske.nl, open de Shop en vul bij Al betaald? deze code in: ${c.code}`;
function viewPremium(){
  if(NATIVE && ui.prem!=='ok') return `<div class="sheetbg"><div class="sheet prem" role="dialog" aria-label="Premium"><small class="premk">Premium</small><h2>Dit hoort bij Premium</h2><p class="sub">Heb je Premium of VIP op je Slokske-account? Log dan in met dat account, dan staat alles meteen aan.</p><button class="btn cream" data-a="premClose">Oké</button></div></div>`;
  const what = PREMIUM.modes.map(k => MODES[k] ? MODES[k].l : k).concat(isVip() ? ['Vroege toegang tot nieuwe updates'] : []);
  if(ui.prem==='ok' && isPrem()) return `<div class="sheetbg"><div class="sheet prem" role="dialog" aria-label="Premium"><div class="premok">${ic('check')}</div><h2>${isVip() ? 'VIP' : 'Premium'} staat aan</h2><p class="sub">Bedankt voor je steun. Alles is ontgrendeld op deze telefoon:</p><ul class="premul">${what.map(x => `<li>${esc(x)}</li>`).join('')}</ul><button class="btn green" data-a="premClose">Proost</button></div></div>`;
  return `<div class="sheetbg"><div class="sheet prem" role="dialog" aria-label="Shop"><button class="sheetx" data-a="premClose" aria-label="Sluiten"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button><small class="premk">Slokske Shop</small><h2>Ontgrendel meer</h2>${shopHtml()}<button class="btn ghost" data-a="premClose">Sluiten</button></div></div>`;
}
const MODES = {
  bord:   {l:'Drinkopoly', d:'Gooi de dobbelstenen, koop kroegen en clubs, win duels en verzamel 5 trofeeën', e:ic('dice'), cat:'origineel', art:'trophy', tone:'#1f2a1a'},
  vier:   {l:'Vier Kanten', d:'Een vierkant van kaarten. Fout is één slok per open kaart', e:ic('cards'), cat:'origineel', art:'cards', tone:'#16263a'},
  boer:   {l:'Boer en Boerinnen', d:'Psychologisch drankspel: wie dronk er stiekem? Ontmasker de geheime drinker', e:ic('ace'), cat:'origineel', art:'ace', tone:'#1d1913'},
  bus:    {l:'Bussen', d:'Het kaartspel: 4 vragen, de piramide en de bus', e:ic('cards'), cat:'klassiek', art:'cards', tone:'#173326', cover:1},
  br:     {l:'Bier Roulette', d:'Zes glazen en een dobbelsteen. Gooi je een vol glas, dan drink je het leeg', e:ic('dice'), cat:'origineel', art:'dice', tone:'#2e2410'},
  ub:     {l:'U-Boten', d:'Schenk om en om bij in het drijvende shotje. Zinkt hij bij jou, dan drink jij de U-boot leeg', e:ic('beer'), cat:'origineel', art:'shot', tone:'#2a1a12'},
  rad:    {l:'Het Rad', d:'De oude klassieker. Het rad draait, wijst iemand aan en die doet de opdracht of drinkt', e:ic('target'), cat:'klassiek', art:'shots', tone:'#33181d', cover:1},
  wof:    {l:'Wel of Niet', d:'Durf jij eerlijk antwoord te geven?', e:ic('fire'), cat:'eerlijk', art:'fire', tone:'#36190f', cover:1},
  dow:    {l:'Doen of Waarheid', d:'Hoe goed durf jij je vrienden écht te leren kennen?', e:ic('question'), cat:'eerlijk', art:'target', tone:'#2a1a30', tag:'Ook spicy', cover:1},
  mini:   {l:'Minigames', d:'14 partyspellen: reactie, raden, rekenen, vlaggen en meer', e:ic('dice'), cat:'party', art:'dice', tone:'#132a2c', cover:1},
  vals:   {l:'Vals Gespeeld', d:'Gooi eerlijk of speel vals. Beschuldig de valsspelers, maar zit je ernaast, dan drink jij', e:ic('dice'), cat:'origineel', art:'dice', tone:'#241c2a'},
  kroeg:  {l:'Kroegentocht', d:'Acht kroegen, elk met eigen huisregels. Onthoud ze, doe de opdrachten en haal ze niet door elkaar', e:ic('beer'), cat:'origineel', art:'beer', tone:'#2a1f14'},
  hof:    {l:'Het Hof', d:'Breng de koning een geschenk en lieg erover als je durft. Gelooft hij je, dan win je zijn gunst', e:ic('crown'), cat:'hof', art:'crown', tone:'#3a2414'},
  kist:   {l:'De Schatkist', d:'Roof goud uit de schatkist. Pak je te veel, dan pakt de wachter jou', e:ic('star'), cat:'hof', art:'star', tone:'#2e2410'},
  veil:   {l:'De Veiling', d:'De koning veilt gunsten. Je betaalt met slokken, en wie de meeste gunsten heeft, wint', e:ic('trophy'), cat:'hof', art:'bell', tone:'#2a1a22'},
  rt:     {l:'Riddertoernooi', d:'Duels van 40 seconden: omschrijf 5 woorden, de tafel raadt. Wie verliest, drinkt en ligt eruit', e:ic('trophy'), cat:'hof', art:'cheers', tone:'#3a2a18', tag:'Toernooi'},
  hs:     {l:'De Hofschilder', d:'Schilder op je telefoon. Raad wat de rest tekent, of kijk hoe een zin via tekeningen helemaal misgaat', e:ic('star'), cat:'hof', art:'star', tone:'#2a2214', tag:'Nieuw'},
  kb:     {l:'Koningsbel', d:'Telefoons op zak. De hele avond kan de Koning bellen, en wie hij roept, doet een atje', e:ic('crown'), cat:'hof', art:'bell', tone:'#2e1c10', tag:'Nieuw'},
  snap:   {l:'Imposteren', d:'Iedereen krijgt hetzelfde woord, op één na. Wie snapt er geen bal van?', e:ic('question'), cat:'party', art:'cheers', tone:'#5f8f1f'},
  xq:     {l:'Kerstquiz', d:'Pubquiz over drank, de kroeg en kerst. Met of zonder slokken', e:ic('star'), cat:'party', art:'star', tone:'#2a1414', tag:'Kerst'},
  classic:{l:'Slokske', d:'Kahoot-rondes: quiz, stemmen, tik-race en meer', e:ic('cheers'), cat:'party', art:'cheers', tone:'#33250f', cover:1}
};
// spelers (van, tot) en ongeveer hoe lang een potje duurt, in minuten
const GMETA = {xq:[2,20,25], hs:[3,12,25], kb:[2,20,120], vals:[3,10,20], kroeg:[3,12,30], bord:[2,6,60], vier:[2,10,15], boer:[4,12,20], bus:[2,20,20], br:[2,10,10], ub:[2,10,10], rad:[2,20,15], wof:[2,20,15], dow:[2,15,20], mini:[2,20,20], hof:[3,10,20], kist:[2,10,15], veil:[2,10,20], rt:[3,16,25], snap:[3,15,15], classic:[2,30,20]};
// eigen middeleeuwse tekentjes: een schild voor de spelers, een zandloper voor de tijd
const SHIELD = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.3 13.6 3.2v4.1c0 3.4-2.3 6.1-5.6 7.4C4.7 13.4 2.4 10.7 2.4 7.3V3.2Z" fill="currentColor" opacity=".22"/><path d="M8 1.3 13.6 3.2v4.1c0 3.4-2.3 6.1-5.6 7.4C4.7 13.4 2.4 10.7 2.4 7.3V3.2Z M8 1.6v12.8 M2.6 6.6h10.8" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>';
const GLASS = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 1.8h9 M3.5 14.2h9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M4.6 2v2.2c0 1.7 3.4 2.7 3.4 3.8S4.6 10.1 4.6 11.8V14 M11.4 2v2.2c0 1.7-3.4 2.7-3.4 3.8s3.4 2.1 3.4 3.8V14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M6 13.6c.4-1.3 1.2-1.9 2-1.9s1.6.6 2 1.9Z M6.3 4.6h3.4L8 6.2Z" fill="currentColor"/></svg>';
const gMeta = (k, big) => { const m = GMETA[k]; if(!m) return ''; const [a, b, t] = m;
  return `<span class="gmeta ${big ? 'big' : ''}" aria-label="${a} tot ${b} spelers, ongeveer ${t} minuten"><span class="gm">${SHIELD}<b>${a}-${b}</b>${big ? '<small>spelers</small>' : ''}</span><i class="gm-d"></i><span class="gm">${GLASS}<b>${t}</b><small>min</small></span></span>`; };
// nieuwe spelvormen: voeg ze toe aan MODES met een cat uit CATS, een art-plaatje en een tint
const CATS = [['origineel','Slokske Originals'], ['klassiek','Klassiekers'], ['hof','Aan het hof'], ['eerlijk','Eerlijk en spannend'], ['party','Party']];
const CAT_SUB = {origineel:'Alleen in Slokske', klassiek:'De bekende kroegspellen', hof:'Bluffen, roven en bieden bij de koning', eerlijk:'Vragen en opdrachten', party:'Snel, gek en goed voor grote groepen'};
// alle spellen op volgorde, zonder kopjes per soort
const ALLG = () => CATS.flatMap(([c]) => Object.keys(MODES).filter(k => MODES[k].cat===c));
const MINI = {
  snel:  {l:'Snelste vinger', e:ic('stopwatch'), d:'Wie het langzaamst tikt, verliest'},
  getal: {l:'Raad het getal', e:ic('dice'), d:'Wie er het verst naast zit, verliest'},
  cat:   {l:'Categorie-race', e:ic('flag'), d:'Om de beurt iets noemen binnen een categorie'},
  verb:  {l:'Verboden woord', e:ic('mute'), d:'Wie het woord zegt, verliest'},
  wbi:   {l:'Wie ben ik?', e:ic('question'), d:'Raad de bekende persoon met zo min mogelijk hints'},
  mem:   {l:'Geheugentest', e:ic('info'), d:'Onthoud 10 woorden in 15 seconden'},
  emo:   {l:'Emoji-raadsel', e:ic('party'), d:'Films, series, personen, plaatsen en liedjes'},
  rps:   {l:'Steen-papier-schaar', e:ic('shuffle'), d:'Tot er één winnaar overblijft'},
  wnw:   {l:'Waar of niet waar', e:ic('check'), d:'Feitjes raden, met scorebord'},
  react: {l:'Reactietest', e:ic('gauge'), d:'Tik zodra het scherm van kleur verandert'},
  reken: {l:'Rekenrace', e:ic('stopwatch'), d:'Los de som op, de snelste goede wint'},
  stroop:{l:'Kleurtest', e:ic('target'), d:'Tik op de kleur van de letters, niet op het woord'},
  vlag:  {l:'Vlaggenquiz', e:ic('flag'), d:'Van welk land is deze vlag?'},
  schat: {l:'Schatten', e:ic('question'), d:'Wie er het verst naast zit, drinkt'}
};
const WOF = {l:'Wel of Niet', e:ic('fire')};
const allMini = () => Object.fromEntries(Object.keys(MINI).map(k => [k,1]));
const BUSQ = [
  {t:'Rood of zwart?', o:['Rood','Zwart'], c:['o-red','o-black'], h:'Gok de kleur van je eerste kaart.'},
  {t:'Hoger of lager?', o:['Hoger','Lager'], c:['o-org','o-blue'], h:'Dan je eerste kaart. Gelijk is fout.'},
  {t:'Binnen of buiten?', o:['Binnen','Buiten'], c:['o-org','o-blue'], h:'Ten opzichte van je eerste twee kaarten. Gelijk is fout.'},
  {t:'Heb je de soort al?', o:['Heb ik al','Heb ik nog niet','Disco'], c:['o-green','o-red','o-disco'], h:'Harten, ruiten, schoppen of klaveren. Disco: al je vier kaarten zijn een andere soort.'}
];
const SHAPES = [
  '<svg viewBox="0 0 24 24"><path d="M12 3 22.5 20.5H1.5z"/></svg>',
  '<svg viewBox="0 0 24 24"><path d="M12 1.5 22.5 12 12 22.5 1.5 12z"/></svg>',
  '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>',
  '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>'
];

/* kaarten: 'H10' = harten 10, waarde 2..14 (14 = aas) */
const SYM = {H:'♥',D:'♦',S:'♠',C:'♣'};
const cv = c => +c.slice(1), cs = c => c[0];
// Disco kan alleen als je eerste drie kaarten allemaal een andere soort zijn
const discoKan = hand => { const h = (hand || []).slice(0, 3); return new Set(h.map(x => cs(x.c))).size===h.length; };
const isRed = c => cs(c)==='H' || cs(c)==='D';
const VAL = v => ({11:'J',12:'Q',13:'K',14:'A'})[v] || String(v);
const newDeck = (n=1) => { const d=[]; for(let k=0;k<n;k++) for(const s of 'HDSC') for(let v=2;v<=14;v++) d.push(s+v); return shuffle(d); };
const cardHtml = (c, cls='', ak='', dl='') => { const A = (ak ? ` data-anim="${ak}"` : '') + (dl ? ` data-from="${dl.split(':')[0]}" data-deal="${dl.slice(dl.indexOf(':')+1)}"` : '');
  if(!c) return `<div class="pc back ${cls}"${A}></div>`;
  const v = VAL(cv(c)), y = SYM[cs(c)], ci = `<i class="ci">${v}<small>${y}</small></i>`;
  return `<div class="pc img ${isRed(c)?'r':''} ${cv(c)>10 && cv(c)<14 ? 'face' : ''} ${cls}"${A} style="--ci:url(/img/kaart/${c}.webp?v=1)" aria-label="${v}${y}">${ci}<b>${v}</b><span>${y}</span>${ci.replace('ci','ci br')}</div>`; };
const potHtml = (n, lbl='Pot') => `<div class="pot ${n ? '' : 'empty'}"><div class="stack">${n>2 ? '<i class="pc back"></i>' : ''}${n>1 ? '<i class="pc back"></i>' : ''}<div class="pc back top"></div></div><small>${lbl}<b>${n}</b></small></div>`;
const cardName = c => `${VAL(cv(c))}${SYM[cs(c)]}`;

const intLocked = k => freeLim() && k!=='normal';
const sip = n => { const i = S && S.set && !intLocked(S.set.intensity) ? S.set.intensity : 'normal'; return i==='rustig' ? Math.max(1, Math.round(n/2)) : i==='pittig' ? n+1 : n; };

/* geluidjes (WebAudio, geen bestanden) */
const SND = { on: store.get('sound', true), ctx: null };
/* menumuziek: speelt buiten een spel (menu en lobby), zacht in- en uitfaden */
const MUS = { on: store.get('music', true), el: null, vol: 0, t: null };
function musWant(){ return MUS.on && !document.hidden && !(typeof GAD!=='undefined' && GAD.on) && !(S && S.phase && S.phase!=='lobby' && S.phase!=='closed'); }
function musSync(){
  const want = musWant();
  if(want && !MUS.el){ MUS.el = new Audio('snd/taverne.mp3?v=1'); MUS.el.loop = true; MUS.el.volume = 0; MUS.el.preload = 'auto'; }
  if(!MUS.el) return;
  if(want && MUS.el.paused){ const p = MUS.el.play(); if(p && p.catch) p.catch(() => {}); }
  clearInterval(MUS.t);
  MUS.t = setInterval(() => { const goal = want ? .32 : 0; MUS.vol += Math.sign(goal - MUS.vol) * .02; if(Math.abs(goal - MUS.vol) < .021) MUS.vol = goal;
    try{ MUS.el.volume = Math.max(0, Math.min(1, MUS.vol)); }catch(e){}
    if(MUS.vol===goal){ clearInterval(MUS.t); if(!want) MUS.el.pause(); } }, 60);
}
let musLast = null;
setInterval(() => { const w = musWant(); if(w!==musLast){ musLast = w; musSync(); } else if(w && MUS.el && MUS.el.paused) musSync(); }, 800);
document.addEventListener('pointerdown', () => { if(musWant() && (!MUS.el || MUS.el.paused)) musSync(); }, {passive:true});
document.addEventListener('visibilitychange', () => { musLast = null; });
function ac(){
  if(!SND.ctx){ try{ SND.ctx = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){ return null; } }
  if(SND.ctx.state==='suspended') SND.ctx.resume().catch(() => {});
  return SND.ctx;
}
document.addEventListener('pointerdown', () => { if(SND.on) ac(); }, {passive:true});
function tone(f, at, d, type, v, f2){
  const c = SND.ctx, t = c.currentTime + at;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
  if(f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v || .15, t + .015); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + .05);
}
// ruis met een schuivend filter: het vegen van een kaart
function ruis(at, d, v, f, f2){
  const c = SND.ctx, t = c.currentTime + at, b = c.createBuffer(1, Math.ceil(c.sampleRate*d), c.sampleRate), q = b.getChannelData(0);
  for(let i=0;i<q.length;i++) q[i] = (Math.random()*2 - 1) * Math.sin(Math.PI * i / q.length);
  const n = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); n.buffer = b; l.type = 'bandpass'; l.Q.value = .9;
  l.frequency.setValueAtTime(f, t); l.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.value = v; n.connect(l); l.connect(g); g.connect(c.destination); n.start(t);
}
const SFX = {
  fanfare(){ [[523,0,.16],[523,.17,.16],[523,.34,.16],[659,.52,.5],[523,1.06,.2],[784,1.3,.9]].forEach(([f,a,d]) => { tone(f, a, d, 'sawtooth', .06); tone(f*2, a, d, 'square', .015); }); },
  whistle(){ for(let i=0;i<3;i++){ tone(2900, i*.22, .16, 'sine', .08, 3100); tone(3300, i*.22+.02, .12, 'square', .015); } tone(2900, .7, .55, 'sine', .09, 3200); },
  reveal(){ [392,494,587,784].forEach((f,i) => tone(f, i*.06, .5, 'sawtooth', .07)); tone(1568, .2, .5, 'sine', .1); },
  tap(){ tone(1700, 0, .035, 'sine', .03, 1100); },
  toggle(){ tone(950, 0, .05, 'triangle', .045); tone(1400, .03, .04, 'sine', .025); },
  open(){ tone(520, 0, .14, 'sine', .05, 760); },
  round(){ [523,659,784].forEach((f,i) => tone(f, i*.07, .2, 'triangle', .13)); },
  drink(){ tone(240, 0, .38, 'sawtooth', .1, 110); tone(180, .1, .42, 'square', .05, 80); },
  dice(){ for(let i=0;i<8;i++) tone(700 + Math.random()*900, i*.12, .035, 'square', .035, 400); },
  safe(){ tone(784, 0, .14, 'sine', .14); tone(1175, .1, .3, 'sine', .14); },
  give(){ tone(988, 0, .08, 'triangle', .11); tone(1319, .06, .16, 'triangle', .1); },
  go(){ tone(880, 0, .25, 'square', .1); tone(1320, 0, .25, 'sine', .08); },
  tick(){ tone(1400, 0, .05, 'square', .04); },
  join(){ tone(660, 0, .1, 'sine', .12); tone(990, .08, .16, 'sine', .12); },
  bzveeg(){ ruis(0, .2, .16, 900, 3800); },
  bzplof(){ tone(150, 0, .16, 'sine', .22, 60); ruis(0, .07, .12, 500, 300); },
  bzspan(){ for(let i=0;i<9;i++) tone(98 + i*7, i*.2, .16, 'triangle', .05 + i*.008); ruis(0, 1.9, .03, 300, 2600); },
  bzgoed(){ [659,831,988,1319].forEach((f,i) => { tone(f, i*.055, .42, 'triangle', .11); tone(f*2, i*.055, .3, 'sine', .035); }); [2637,3136,3951].forEach((f,i) => tone(f, .24 + i*.07, .22, 'sine', .03)); },
  bzfout(){ tone(233, 0, .3, 'sawtooth', .08, 165); tone(175, .16, .5, 'sawtooth', .08, 98); tone(80, 0, .35, 'sine', .2, 45); },
  bzrij(){ tone(62, 0, 1.15, 'sawtooth', .07, 112); tone(93, 0, 1.15, 'square', .025, 168); for(let i=0;i<7;i++) tone(120, i*.15, .05, 'square', .03, 70); },
  flip(){ tone(1600, 0, .05, 'triangle', .06, 700); },
  canta(){
    // toeter, dan een snel en rommelig hoempadeuntje met een brommende bas
    tone(415, 0, .16, 'square', .1); tone(523, 0, .16, 'square', .07); tone(415, .22, .3, 'square', .1); tone(523, .22, .3, 'square', .07);
    const mel = [784,880,988,784, 659,784,880,659, 587,659,740,587, 523,587,659,1047, 988,880,784,880, 988,1175,1319,1568];
    mel.forEach((f, i) => tone(f * (1 + (Math.random() - .5) * .03), .6 + i*.1, .09, 'square', .055));
    [131,196,147,220,131,196,175,262,196,247,131,196].forEach((f, i) => tone(f, .6 + i*.2, .16, 'sawtooth', .09));
    for(let i=0;i<6;i++) tone(90 + i*15, .6 + i*.4, .12, 'square', .04, 60);
  },
  screech(){ tone(1500, 0, .7, 'sawtooth', .05, 700); tone(1720, .05, .6, 'square', .03, 900); tone(1300, .1, .55, 'sawtooth', .035, 650); },
  siren(){ [0, .32, .64].forEach(t => { tone(740, t, .16, 'square', .06); tone(990, t + .16, .16, 'square', .06); }); },
  honk(){ tone(392, 0, .18, 'square', .1); tone(494, 0, .18, 'square', .07); tone(392, .26, .34, 'square', .1); tone(494, .26, .34, 'square', .07); },
  police(){ for(let i=0;i<4;i++){ tone(620, i*.5, .25, 'sawtooth', .05, 1150); tone(1150, i*.5 + .25, .25, 'sawtooth', .05, 620); } },
  uhoh(){ tone(523, 0, .22, 'triangle', .12); tone(392, .25, .45, 'triangle', .12, 330); },
  blegh(){ tone(300, 0, .6, 'sawtooth', .1, 60); tone(180, .05, .7, 'square', .06, 50); tone(520, .15, .3, 'triangle', .05, 200); },
  coins(){ for(let i=0;i<10;i++) tone(1800 + Math.random()*900, i*.05, .08, 'triangle', .04, 2400); },
  disco(){ [0,.25,.5,.75,1,1.25].forEach(t => { tone(110, t, .14, 'sine', .2, 50); tone(3000, t + .125, .04, 'square', .02); }); [523,659,784,988,784,659].forEach((f, i) => tone(f, .1 + i*.2, .15, 'square', .04)); },
  event(){ tone(660, 0, .12, 'triangle', .1); tone(880, .1, .12, 'triangle', .1); tone(1320, .2, .3, 'triangle', .1); },
  bad(){ tone(330, 0, .25, 'sawtooth', .08, 220); tone(247, .2, .4, 'sawtooth', .08, 160); },
  crash(){ tone(900, 0, .5, 'sawtooth', .12, 70); tone(300, .02, .35, 'square', .1, 40); tone(1800, .05, .6, 'sine', .06, 200); },
  win(){ [523,659,784,1047,880,1047,1319].forEach((f,i) => tone(f, i*.1, .24, 'triangle', .13)); }
};
// voorleesstem: elk personage klinkt anders (toonhoogte, tempo en waar mogelijk een andere Nederlandse stem)
const VOICE = {bar:{p:.7, r:.92, v:0}, dj:{p:1.25, r:1.15, v:2}, club:{p:.55, r:.85, v:1}, bier:{p:1.15, r:1.08, v:0}, cocktail:{p:1.45, r:1.02, v:1}, omroep:{p:1, r:1.12, v:2}, politie:{p:.8, r:1.05, v:1}, portier:{p:.5, r:.88, v:1}};
let VOICES = [];
function loadVoices(){ try{ const all = speechSynthesis.getVoices(); VOICES = all.filter(v => /^nl/i.test(v.lang)); if(!VOICES.length) VOICES = all.filter(v => /^(en|de)/i.test(v.lang)).slice(0, 1); }catch(e){} }
try{ loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }catch(e){}
function say(text, who){
  if(!SND.on || !('speechSynthesis' in window) || calm()) return;
  try{
    const c = VOICE[who] || VOICE.omroep, u = new SpeechSynthesisUtterance(String(text).replace(/["]/g, ''));
    if(!VOICES.length) loadVoices();
    if(VOICES.length) u.voice = VOICES[c.v % VOICES.length];
    u.lang = 'nl-NL'; u.pitch = c.p; u.rate = c.r; u.volume = 1;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  }catch(e){}
}
function sfx(k){ if(!SND.on) return; const c = ac(); if(!c || c.state!=='running') return; try{ SFX[k](); }catch(e){} }

const CFC = ['#f2a541','#efe9de','#d4a24c','#f6d28b','#b8833a','#fff8ea'];
function confetti(n){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for(let i=0;i<n;i++){
    const e = document.createElement('i');
    e.style.background = pick(CFC);
    e.className = 'cf' + (i % 4 === 0 ? ' dot' : i % 3 === 0 ? ' long' : '');
    e.style.setProperty('--fl', (0.5 + Math.random()*0.7)+'s');
    e.style.left = (Math.random()*100)+'vw';
    e.style.setProperty('--x', (Math.random()*180-90)+'px');
    e.style.setProperty('--r', (Math.random()*900-450)+'deg');
    e.style.setProperty('--t', (1.8+Math.random()*1.6)+'s');
    e.style.animationDelay = (Math.random()*.5)+'s';
    document.body.appendChild(e); setTimeout(() => e.remove(), 4200);
  }
}
function hit(n){
  const a = $('#app'); a.classList.remove('hit'); void a.offsetWidth; a.classList.add('hit'); setTimeout(() => a.classList.remove('hit'), 550);
  fxDrink(n);
}

