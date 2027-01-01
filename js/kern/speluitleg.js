'use strict';
/* ---------- speluitleg per spelvorm: doel, nodig, hoe, verliezen, kort ---------- */
const RULES = {
  xq: {
    doel: 'Een pubquiz over drank, de kroeg en kerst. Wie de meeste punten heeft, is Kerstquizkampioen.',
    nodig: ['2 of meer spelers, ieder met een eigen telefoon', 'Een drankje per speler'],
    hoe: ['Er zijn 4 rondes met elk een eigen thema, zoals Glühwein en kerstdrank of Shotjes en sterk spul.', 'Elke ronde heeft 5 vragen. Je hebt 20 seconden om op je eigen telefoon het goede antwoord te kiezen.', 'Goed is 1 punt. De snelste met het goede antwoord krijgt een punt extra en deelt 2 slokken uit.', 'De laatste vraag van elke ronde telt dubbel: dubbele punten en dubbele slokken.', 'Na elke ronde is er een rondje van de zaak: de koploper deelt 3 slokken uit.', 'Liever niet drinken? Kies in de lobby Zonder slokken, dan speel je alleen om punten.'],
    verlies: ['Fout of geen antwoord: 1 slok, bij de laatste vraag van de ronde 2.', 'Sta je na een ronde onderaan: 2 slokken.', 'Na de laatste vraag deelt de kampioen 5 slokken uit en drinkt wie onderaan staat 3 slokken.'],
    kort: ['4 rondes, elk 5 vragen over drank en kerst', '20 seconden per vraag', 'Fout: 1 slok, snelste goed: 2 uitdelen', 'Onderaan na een ronde: 2 slokken']
  },
  hs: {
    doel: 'Schilder zo goed als je kunt op je telefoon. Twee manieren om te spelen: Schilderen en raden, of De Boodschapper.',
    nodig: ['Minimaal 3 spelers voor Schilderen en raden, minimaal 4 voor De Boodschapper', 'Ieder een eigen telefoon', 'Een drankje per speler'],
    hoe: ['Schilderen en raden: om de beurt kiest iemand uit drie woorden en schildert dat. De rest ziet de tekening live en typt wat het is. Halverwege komen er letters als hint.', 'De Boodschapper: iedereen schrijft een zin. Daarna wisselen de telefoons: je schildert de zin van een ander, de volgende beschrijft jouw tekening, de volgende schildert die weer, en zo verder.', 'Aan het eind van De Boodschapper komen alle verhalen stap voor stap voorbij. Daar zit de lol.'],
    verlies: ['Schilderen en raden: niet geraden is 2 slokken. Wie als eerste raadt, deelt 2 uit. Raadt niemand het, dan drinkt de schilder 3.', 'De Boodschapper: na elk verhaal stemt iedereen wie het verpestte. Die drinkt 3. Aan het eind kies je de mooiste tekenaar, die deelt 2 uit.'],
    kort: ['Schilderen en raden of De Boodschapper', 'Schilder op je telefoon', 'Raad of beschrijf', 'Fout of verpest: drinken']
  },
  kb: {
    doel: 'Een hele avond lang kan de Koning bellen. Wie hij roept, doet een atje tot zijn eer.',
    nodig: ['2 of meer spelers, ieder met een eigen telefoon', 'Slokske als app op je telefoon, met meldingen aan', 'Een drankje per speler'],
    hoe: ['De host kiest hoe lang het Hof open is (1, 2 of 4 uur) en hoe vaak de Koning belt.', 'Iedereen zet in de lobby meldingen aan. Op een iPhone moet Slokske dan eerst als app op je beginscherm staan.', 'Start het spel en stop je telefoon gewoon weg. Je hoeft Slokske niet open te houden.', 'Op een willekeurig moment krijgt één speler een melding: bij bevel van de Koning.'],
    verlies: ['Open de melding, kijk naar de Koning en doe je atje.', 'Tik daarna op Bevel uitgevoerd, dan ziet iedereen dat het gebeurd is.', 'Wie nog moet rijden, wordt nooit gebeld.'],
    kort: ['De host opent het Hof voor een paar uur', 'Meldingen aan, telefoon op zak', 'De Koning belt iemand', 'Melding open: atje']
  },
  vals: {
    doel: 'Gooi de hoogste worp. Eerlijk of vals, zolang je maar niet betrapt wordt.',
    nodig: ['Minimaal 3 spelers, ieder met een eigen telefoon', 'Een drankje per speler, alcoholvrij mag ook', 'Nu alleen voor VIP\'s. Vanaf 28 december ook Premium, vanaf 4 januari iedereen'],
    hoe: ['Iedereen gooit in het geheim twee dobbelstenen. Alleen jij ziet je worp.', 'Kies: eerlijk houden, of vals spelen en zelf kiezen wat je gooide.', 'Daarna komen alle worpen op tafel.', 'Iedereen mag één speler beschuldigen van vals spelen, of iedereen geloven.', 'Hoogste worp die niet betrapt is, wint de ronde. Na 8 rondes wint wie de meeste rondes won.'],
    verlies: ['Betrapt op vals spelen: 3 slokken plus 1 per beschuldiger, hooguit 6. Je telt niet mee.', 'Terecht beschuldigd: jij deelt 2 slokken uit.', 'Onterecht beschuldigd: jij drinkt 3, de eerlijke speler deelt 2 uit.', 'Hoogste worp: deel 3 uit. Laagste worp: drink 2.', 'Eerlijk dubbel zes: iedereen anders drinkt 1. Eerlijk dubbel één: jij drinkt 3.', 'Einde: de winnaar deelt 5 uit, wie het vaakst betrapt werd drinkt 4.'],
    kort: ['Gooi in het geheim', 'Eerlijk of vals', 'Beschuldig de valsspeler', 'Ernaast? Jij drinkt']
  },
  kroeg: {
    doel: 'Trek langs 8 kroegen en houd je aan de huisregels van elke kroeg. Haal ze niet door elkaar.',
    nodig: ['Minimaal 3 spelers, ieder met een eigen telefoon', 'Een drankje per speler, alcoholvrij mag ook', 'Nu alleen voor VIP\'s. Vanaf 27 december ook Premium, vanaf 3 januari iedereen'],
    hoe: ['Je loopt een kroeg binnen en ziet 25 seconden de 3 huisregels. Onthoud ze.', 'Daarna zijn de regels geheim. Je krijgt opdrachten, voor één speler of voor de hele tafel.', 'Houd je tijdens de opdrachten aan de regels van deze kroeg.', 'Zie je iemand een regel breken? Tik op Betrapt en kies wie.', 'Na een paar opdrachten ga je naar de volgende kroeg, met nieuwe regels. Vanaf de derde kroeg komt er een terugblik: welke regel hoorde waar?', 'De laatste kroeg is altijd Het Hof.'],
    verlies: ['Betrapt: 1 slok per speler die jou betrapt, hooguit 3.', 'Spieken bij de regels: 5 slokken.', 'Terugblik fout: 1 slok, in de laatste kroegen 2.', 'Kom je een kroeg door zonder betrapt te worden en zonder spieken, dan krijg je een stempel.', 'Meeste stempels: Kroegkoning en 5 slokken uitdelen. Minste stempels: 3 slokken.'],
    kort: ['Lees de 3 huisregels', 'Doe de opdrachten', 'Betrap wie een regel breekt', 'Spieken kost 5 slokken']
  },
  hof: {
    doel: 'Win de gunst van de koning met geschenken. Je mag liegen over wat je geeft. Wie 5 gunsten heeft, wordt zelf koning.',
    nodig: ['Minimaal 3 spelers, ieder met een eigen telefoon', 'Nu alleen voor VIP\'s. Vanaf 19 december ook Premium, vanaf 22 december iedereen'],
    hoe: ['Eén speler is koning. Iedereen anders heeft 4 geheime geschenken: goud, bier, gebraden kip of gif.', 'Om de beurt kies je een geschenk en zeg je wat het is: goud, bier of kip. Dat mag gelogen zijn.', 'De koning ziet alleen wat je zegt en kiest: aannemen of naar de kerker.', 'Daarna gaat het geschenk open.', 'Wie 5 gunsten heeft, wordt de nieuwe koning.'],
    verlies: ['Aangenomen: je krijgt de gunsten van wat je zei. Goud is 2 gunsten, bier en kip 1, ook als je loog.', 'Aangenomen en het was gif: de koning drinkt 3 slokken.', 'Kerker en je loog: jij drinkt 2 slokken, met gif 3.', 'Kerker terwijl je eerlijk was: de koning drinkt 2 slokken en jij krijgt 1 gunst.', 'Nieuwe koning: deel 3 slokken uit, de oude koning drinkt 2.'],
    kort: ['Geef een geschenk en zeg wat het is', 'Liegen mag', 'Koning: aannemen of kerker', '5 gunsten: jij bent koning']
  },
  kist: {
    doel: 'Roof zoveel mogelijk goud uit de schatkist zonder dat de wachter je pakt. De rijkste dief wint.',
    nodig: ['Minimaal 2 spelers, ieder met een eigen telefoon', 'Nu alleen voor VIP\'s. Vanaf 19 december ook Premium, vanaf 22 december iedereen'],
    hoe: ['Om de beurt sluip je de schatkist in. De rest kijkt mee.', 'Tik op Pak meer. Je vindt goud, soms een kroonjuweel van 5, of een wachter.', 'Na één wachter mag je nog door. Bij de tweede wachter ben je betrapt.', 'Stop op tijd: dan berg je je buit veilig op.', 'Iedereen is drie keer aan de beurt.'],
    verlies: ['Betrapt: je buit van die beurt is weg en je drinkt 3 slokken.', 'Niks durven pakken: 1 slok.', '8 goud of meer in één beurt: deel 2 slokken uit.', 'Aan het eind deelt de rijkste dief 5 slokken uit en drinkt de armste 3.'],
    kort: ['Pak goud of stop op tijd', 'Twee wachters: betrapt', 'Betrapt: buit weg en 3 slokken', 'Rijkste dief wint']
  },
  veil: {
    doel: 'De koning veilt gunsten met een eigen kracht. Je betaalt met slokken. Wie aan het eind de meeste punten aan gunsten heeft, is de gunsteling van de koning.',
    nodig: ['Minimaal 2 spelers, ieder met een eigen telefoon', 'Nu alleen voor VIP\'s. Vanaf 19 december ook Premium, vanaf 22 december iedereen'],
    hoe: ['Elke ronde komt er een gunst op tafel, zoals de Vrijbrief, de Gouden beker of het Kroonjuweel.', 'Iedereen biedt in het geheim 0 tot 5 slokken.', 'Het hoogste bod wint de gunst. Sommige gunsten werken meteen, andere bewaar je.', 'Elke gunst is 1 punt waard, het Kroonjuweel 2.'],
    verlies: ['Het hoogste bod drinkt wat het bood.', 'Gelijk hoogste bod: allebei drinken en niemand krijgt de gunst.', 'Met een Vrijbrief hoef je je volgende bod niet te drinken.', 'Aan het eind deelt de gunsteling van de koning 5 slokken uit.'],
    kort: ['Bied in het geheim 0 tot 5 slokken', 'Hoogste bod wint en drinkt', 'Gelijk: allebei drinken', 'Meeste punten wint']
  },
  rt: {
    doel: 'Een toernooi met duels van 40 seconden. Omschrijf zoveel mogelijk van je 5 woorden terwijl de tafel raadt. Wie de meeste woorden haalt, gaat door. Wie als laatste overblijft, is de kampioen.',
    nodig: ['Minimaal 3 spelers, ieder met een eigen telefoon', 'Nu alleen voor VIP\'s. Officieel uit op 22 december, daarna voor iedereen'],
    hoe: ['De app maakt een toernooischema. Bij een oneven aantal is iemand vrijgeloot voor die ronde.', 'In elk duel is eerst de ene ridder aan de beurt, daarna de andere. Je krijgt 5 woorden op je eigen telefoon.', 'Tik op Start. Je hebt 40 seconden om de woorden te omschrijven zonder het woord zelf te zeggen.', 'De rest van de tafel raadt hardop, je tegenstander niet. Tik een woord aan zodra het geraden is.', 'Na allebei de beurten wint wie de meeste woorden had. Bij gelijkspel wint wie zijn woorden het snelst had.'],
    verlies: ['De verliezer drinkt 1 slok plus het verschil in woorden, minimaal 2 en maximaal 5, en ligt eruit.', 'De kampioen mag aan het eind 3 slokken uitdelen.'],
    kort: ['5 woorden, 40 seconden', 'De tafel raadt, de tegenstander niet', 'Minste woorden ligt eruit en drinkt', 'Laatste ridder is de kampioen']
  },
  snap: {
    doel: 'Iedereen krijgt hetzelfde geheime woord, behalve één of twee spelers. Zeg om de beurt één woord dat erbij past en ontmasker samen wie er geen bal van snapt.',
    nodig: ['Minimaal 3 spelers, ieder met een eigen telefoon', 'Allebei speel je vanaf 4 spelers'],
    hoe: ['Iedereen bekijkt stiekem zijn woord op de eigen telefoon.', 'De imposter krijgt geen woord, alleen de categorie. Mr. Snap er geen bal van krijgt een woord dat erop lijkt en weet zelf niet dat het anders is.', 'Om de beurt zeg je hardop één woord dat bij jouw woord past. De app zegt wie begint.', 'Daarna stemt iedereen op wie er volgens hem geen bal van snapt.', 'Varianten: Imposter, Mr. Snap er geen bal van, Allebei, of Chaos (elke ronde een verrassing).'],
    verlies: ['Krijgt de imposter of Mr. Snap de meeste stemmen, dan is hij ontmaskerd en drinkt 3 slokken.', 'Wordt niemand ontmaskerd, dan drinkt iedereen die verkeerd stemde 2 slokken en mogen de imposter en Mr. Snap elk 2 slokken uitdelen.'],
    kort: ['Bekijk stiekem je woord', 'Zeg om de beurt één woord', 'Stem op wie het niet snapt', 'Ontmaskerd: 3 slokken']
  },
  boer: {
    doel: 'Eén speler is stiekem de Boer of Boerin en drinkt ongemerkt. De Teller moet raden wie dat was. Raadt de Teller goed, dan is de drinker ontmaskerd. Raadt de Teller fout, dan komt de drinker ermee weg.',
    nodig: ['Minimaal 4 spelers, ieder met een eigen telefoon', 'Een drankje per speler, alcoholvrij mag ook'],
    hoe: ['Iedereen krijgt een geheime rol: Teller, Boer of Boerin, of Burger.', 'Tik op je kaart om je rol te zien. Laat niemand meekijken en tik op Ik heb mijn rol gezien.', 'De Teller draait zich om of sluit de ogen.', 'De Boer of Boerin heeft nu een paar seconden (standaard 15) om ongemerkt te drinken. De Burgers doen normaal, of juist een beetje verdacht.', 'De Teller kijkt weer en wijst één speler aan.', 'De kaarten gaan open en je ziet wie wat was.', 'Elke ronde is iemand anders de Teller.'],
    verlies: ['Wijst de Teller de verkeerde aan, of niemand binnen de tijd, dan krijgt de Teller een strafpunt en 2 slokken.', 'Bij de inzet Punten zijn er geen slokken, alleen strafpunten.', 'Een geheime drinker die niet wordt ontmaskerd, krijgt een punt.', 'Raadt de Teller goed, dan krijgt de Teller een punt.'],
    kort: ['Bekijk stiekem je rol', 'Teller kijkt weg, de Boer of Boerin drinkt ongemerkt', 'Teller wijst één speler aan', 'Fout geraden: strafpunt voor de Teller']
  },
  bus: {
    doel: 'Raad je kaarten goed en kom zonder kleerscheuren door de piramide. Wie aan het eind de meeste kaarten overhoudt, moet de bus in.',
    nodig: ['2 tot 20 spelers, ieder met een eigen telefoon', 'Eén kaartspel van 52: de app deelt, elke kaart zit er maar één keer in. Met meer dan 9 spelers komt er een tweede kaartspel bij'],
    hoe: ['Ronde 1: rood of zwart?', 'Ronde 2: hoger of lager dan je eerste kaart? Gelijk is fout.', 'Ronde 3: binnen of buiten je eerste twee kaarten? Gelijk is fout.', 'Ronde 4: heb je de soort al, ja of nee?', 'Goed geraden: deel zoveel slokken uit als het rondenummer. Fout: drink ze zelf.', 'Daarna de piramide: de host draait 15 kaarten om, van onder naar boven. Heb je dezelfde waarde in je hand, dan leg je hem en deel je slokken uit: rij 1 is 1 slok, de top is 5. Met meer dan 9 spelers is de piramide 6 rijen hoog en is de top 6.', 'Undercover: de host kan dit aanzetten. Dan ziet niemand wie wie slokken geeft.', 'Wie daarna de meeste kaarten over heeft, moet de bus in: zes kaarten op een rij, telkens hoger of lager raden.'],
    verlies: ['Fout geraden in ronde 1 tot 4: je drinkt het rondenummer.', 'In de bus: fout bij kaart 1 tot 5 kost zoveel slokken als die kaart, en je begint opnieuw.', 'Uitgedeelde slokken drink je natuurlijk ook.'],
    kort: ['Vier vragen over je eigen kaarten', 'Goed: uitdelen, fout: drinken', 'Piramide: leg je kaarten en deel uit', 'Meeste kaarten over: de bus in']
  },
  bord: {
    doel: 'Verzamel 5 trofeeën en haal daarna de finish op Start. Win de finale en je bent de kampioen.',
    nodig: ['2 tot 6 spelers, ieder met een eigen telefoon', 'Drankjes uit jullie eigen voorraad, die kies je in de lobby. Meedoen zonder alcohol kan altijd.'],
    hoe: ['Om de beurt gooi je twee dobbelstenen. Je pion loopt vanzelf vakje voor vakje over het bord.', 'Gebieden zoals cafés en clubs kun je kopen. Wie erop landt, betaalt jou huur.', 'Heb je een complete kleurset, dan krijg je dubbele huur en kun je upgraden naar Bar, Club en VIP.', 'Kans, Chaos, Jackpot, Drank en Sabotage laten je een kaart trekken van de stapels in het midden.', 'Op Duel daag je iemand uit voor een minigame: quiz, waar of niet waar, dobbelduel, snelste vinger of drankenquiz. De winnaar krijgt een trofee.', 'Op Teleport kies je waar je heen flitst. Bonus geeft een cadeautje. In de Gevangenis zit je vast tot je een vraag goed hebt of een vrijkaart gebruikt.', 'Kom je langs Start, dan krijg je 50 munten. Per rondje over het bord verdien je maximaal 2 trofeeën.', 'Heb je 5 trofeeën en kom je bij Start, dan volgt de finale tegen de speler met de meeste trofeeën na jou.', 'Pas op voor de dronken ossenkar! Minstens twee keer per spel scheurt hij over het bord. Wie hij raakt, moet terug naar Start.', 'Tik op een vakje voor uitleg. Onder het bord vind je alle eigendommen en het verloop.'],
    verlies: ['Huur, sabotage en verloren duels kosten munten. Onder 0 munten kom je niet.', 'Verlies je de finale, dan lever je een trofee in en moet je opnieuw naar de finish.', 'Haalt niemand de finish binnen het maximale aantal rondes, dan wint wie de meeste trofeeën heeft, daarna reputatie en munten.', 'Drinken is nooit verplicht. Bij drankkaarten kun je altijd overslaan of munten betalen.'],
    kort: ['Gooi, loop en koop gebieden', 'Win duels voor trofeeën', '5 trofeeën en dan naar Start', 'Win de finale']
  },
  br: {
    doel: 'Gooi de dobbelsteen en hoop dat het glas met jouw nummer nog leeg is. Staat het al vol, dan drink je het leeg.',
    nodig: ['2 of meer spelers, ieder met een eigen telefoon', '6 glazen, genummerd 1 tot en met 6', 'Bier', 'De dobbelsteen zit in de app'],
    hoe: ['Zet de zes glazen leeg op een rij.', 'Om de beurt gooi je de dobbelsteen in de app.', 'Is het glas met dat nummer leeg? Vul het dan met bier.', 'Staat het glas met dat nummer al vol? Dan drink je dat glas leeg. Daarna is het weer leeg.', 'De host kan namens een speler gooien.'],
    verlies: ['Gooi je een nummer waarvan het glas al vol staat, dan drink je het glas leeg.', 'Hoe meer glazen vol staan, hoe groter de kans dat jij moet drinken.', 'In de stand telt een leeg gedronken glas als 5 slokken.'],
    kort: ['6 glazen en 1 dobbelsteen', 'Leeg glas gegooid: vullen', 'Vol glas gegooid: leegdrinken']
  },
  ub: {
    doel: 'Schenk om en om bij in het drijvende shotje zonder dat het zinkt. Wie het laat zinken of ernaast schenkt, drinkt de U-boot leeg.',
    nodig: ['2 of meer spelers, ieder met een eigen telefoon', '1 breed glas, het liefst een glas van een halve liter', '1 shotglas, het liefst met Jägermeister', 'Bier'],
    hoe: ['Vul het brede glas met bier en laat het shotje Jägermeister erin drijven.', 'Iedereen schenkt om en om wat bij in het shotje, gewoon aan tafel.', 'Zinkt het shotje of schenk je ernaast? Tik dan in de app op Ik liet hem zinken of Ik schonk ernaast.', 'De host kan ook aantikken wie het was.'],
    verlies: ['Schenk je ernaast of zinkt het shotje? Dan drink jij het glas met het gezonken shotje leeg.', 'Daarna zet je een nieuwe U-boot klaar en gaat het spel verder.', 'In de stand telt een U-boot als 10 slokken.'],
    kort: ['Breed glas bier met een drijvend shotje', 'Om en om bijschenken aan tafel', 'Zinkt hij: meld het in de app', 'Ernaast of gezonken: U-boot leegdrinken']
  },
  vier: {
    doel: 'Draai de kaarten van het vierkant goed om en voorkom dat je een fout maakt. Hoe meer kaarten er open liggen, hoe groter de straf.',
    nodig: ['2 of meer spelers, ieder met een eigen telefoon', 'Eén kaartspel: de app legt de kaarten'],
    hoe: ['De app legt 16 kaarten in een vierkant. Op iedere hoek ligt één open kaart, langs iedere zijde liggen drie dichte kaarten.', 'Om de beurt draai je kaarten om, zijde voor zijde met de klok mee.', 'Je blijft aan de beurt tot je twee kaarten achter elkaar goed hebt. Dan geef je de pot door aan de volgende speler.', 'Een kaart naast een hoek: raad hoger of lager dan die hoek. Gelijk is fout.', 'De middelste kaart van een zijde draai je altijd als laatste om. Raad of hij binnen of buiten de twee kaarten ernaast valt. Gelijk aan een van de twee is fout.', 'De host kan namens een speler kiezen.'],
    verlies: ['Fout geraden: je neemt één slok voor iedere kaart die op dat moment open ligt. De kaart die je net omdraaide telt mee.', 'Na een fout komen er nieuwe kaarten uit de pot op alle open kaarten. Je telling begint opnieuw en je gaat zelf verder.', 'Let op: hoe meer kaarten er open liggen, hoe groter de straf bij een fout.'],
    kort: ['Speel met een vierkant van kaarten', 'Twee achter elkaar goed: pot naar de volgende', 'Naast een hoek: hoger of lager. In het midden: binnen of buiten', 'Fout: één slok per open kaart']
  },
  rad: {
    doel: 'Het rad kiest steeds iemand die een opdracht krijgt. Doe de opdracht en deel uit, of weiger en drink.',
    nodig: ['2 of meer spelers, ieder met een eigen telefoon'],
    hoe: ['Het rad draait en wijst een speler aan.', 'Die speler krijgt een opdracht: flirt of drama en chaos.', 'Doe je hem, tik dan op Gedaan. Wil je niet, tik dan op Liever drinken.', 'De host kan namens de speler kiezen.'],
    verlies: ['Opdracht geweigerd of de tijd is om: je drinkt 2 slokken.', 'Opdracht gedaan: je deelt 1 slok uit.'],
    kort: ['Het rad kiest iemand', 'Doe de opdracht of drink 2', 'Gedaan: deel 1 uit']
  },
  wof: {
    doel: 'Iedereen antwoordt eerlijk en stiekem JA of NEE op een spannende stelling. Wie bij de minderheid hoort, krijgt een strafpunt.',
    nodig: ['2 of meer spelers, ieder met een eigen telefoon'],
    hoe: ['Er verschijnt een stelling, zoals: Heb je ooit iemand jaloers proberen te maken?', 'Iedereen kiest JA of NEE. Niemand ziet je antwoord.', 'Als iedereen gekozen heeft, volgt de onthulling met de verdeling.', 'Geen vraag komt twee keer.'],
    verlies: ['Hoor je bij de kleinste groep, dan krijg je een strafpunt en een slok.', 'Geen antwoord gegeven telt ook als strafpunt.', 'Is het precies gelijk, dan krijgt niemand straf.'],
    kort: ['Kies stiekem JA of NEE', 'Minderheid krijgt een strafpunt', 'Gelijk: niemand straf']
  },
  dow: {
    doel: 'Om de beurt kies je doen of waarheid. Durf je de vraag of opdracht niet aan, dan sla je over en drink je.',
    nodig: ['2 of meer spelers, ieder met een eigen telefoon', 'Iedereen kiest of hij jongen of meisje is, voor het rad'],
    hoe: ['De host kiest Normaal of Spicy (18+).', 'Wie aan de beurt is, kiest DOEN of WAARHEID.', 'Twee keer achter elkaar waarheid gekozen? Dan moet je de volgende beurt doen.', 'Bij sommige opdrachten kiest een rad iemand van het andere geslacht, of kies je zelf.', 'Na de vraag of opdracht tik je op VOLTOOID of OVERSLAAN.'],
    verlies: ['Overslaan kost slokken: hoe pittiger de kaart, hoe meer. Het aantal staat op de kaart.', 'Bij overslaan krijg je ook een strafpunt.'],
    kort: ['Kies doen of waarheid', 'Na twee keer waarheid moet je doen', 'Overslaan: drinken en een strafpunt']
  },
  mini: {
    doel: 'Elke ronde een ander partyspel. Bij elk spel verliest iemand, en die drinkt.',
    nodig: ['2 of meer spelers, ieder met een eigen telefoon', 'Voor Verboden woord en Steen-papier-schaar liefst 3 of meer'],
    hoe: ['De host kiest welke minigames meedoen.', 'Elke ronde start een willekeurig spel, met uitleg op het scherm.', 'Snelste vinger, Reactietest: tik zo snel mogelijk als het signaal komt.', 'Raad het getal, Schatten: wie er het verst naast zit, verliest.', 'Categorie-race: om de beurt iets noemen. Wie niets meer weet of te laat is, ligt eruit.', 'Verboden woord: wie het woord zegt, verliest.', 'Wie ben ik, Emoji-raadsel, Waar of niet waar, Vlaggenquiz, Rekenrace, Kleurtest: raad of kies het goede antwoord.', 'Geheugentest: onthoud 10 woorden in 15 seconden.', 'Steen-papier-schaar: tot er één winnaar over is.'],
    verlies: ['Wie verliest, drinkt meestal 2 slokken. Bij een gelijke uitslag drinken alle verliezers.', 'Bij de snelle vragen kost een fout of geen antwoord 1 slok.', 'Wie wint of het snelst goed is, mag vaak uitdelen.'],
    kort: ['Elke ronde een ander spel', 'Verliezer drinkt', 'Snelste of beste deelt uit']
  },
  classic: {
    doel: 'Een quiz zoals Kahoot, met vragen, stemmen en snelheidsrondes. Fout of te traag is drinken, goed en snel is uitdelen.',
    nodig: ['2 of meer spelers, ieder met een eigen telefoon'],
    hoe: ['Quiz: kies het goede antwoord. De snelste goede deelt uit.', 'Wie is het meest waarschijnlijk: stem op iemand. Wie de meeste stemmen krijgt, drinkt.', 'Ik heb nog nooit: heb je het wel gedaan, dan drink je.', 'Dit of dat: de kleinste groep drinkt.', 'Tik-race: tik zodra de knop groen wordt.', 'Slokkenrad: het rad beslist wie wat doet.'],
    verlies: ['Fout of geen antwoord bij de quiz: 2 slokken.', 'Te vroeg tikken bij de tik-race: 1 slok, de laatste drinkt 2.', 'Meeste stemmen of kleinste groep: drinken.'],
    kort: ['Antwoord op je telefoon', 'Fout of traag: drinken', 'Goed en snel: uitdelen']
  }
};
