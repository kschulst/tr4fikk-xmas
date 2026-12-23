// Teorikort per del. img bruker samme format som spørsmålene (se renderImage i signs.js).
'use strict';

const THEORY = {
  1: [
    {
      title: 'Skiltgruppene',
      img: { signs: ['fareElg', 'vikeplikt', 'fart50', 'rundkjoring', 'gangfelt'] },
      text: [
        '<b>Fareskilt</b>: trekant med rød kant og hvit bunn. De varsler om fare lenger fram.',
        '<b>Vikepliktskilt</b>: egne former, som stopp (åttekant), vikeplikt (trekant med spissen ned) og forkjørsveg (gul rute).',
        '<b>Forbudsskilt</b>: runde med rød kant, f.eks. fartsgrense og innkjøring forbudt.',
        '<b>Påbudsskilt</b>: runde og blå med hvitt symbol. De sier hva du <i>skal</i> gjøre.',
        '<b>Opplysningsskilt</b>: som regel blå rektangler, f.eks. gangfelt og blindveg.',
      ],
    },
    {
      title: 'Vikepliktskiltene',
      img: { signs: ['stopp', 'vikeplikt', 'forkjorsvei', 'sluttForkjorsvei'] },
      text: [
        '<b>Stopp</b>: full stans ved stopplinjen, alltid. Deretter vikeplikt for trafikk fra begge sider.',
        '<b>Vikeplikt</b>: vikeplikt for trafikk fra begge sider. Stans bare hvis du må.',
        '<b>Forkjørsveg</b>: trafikk fra sidevegene skal vike for deg.',
        '<b>Slutt på forkjørsveg</b>: fra nå gjelder vanlige regler. I kryss uten skilt er det høyreregelen.',
      ],
    },
    {
      title: 'Parkering og stans',
      img: { signs: ['parkeringForbudt', 'stansForbudt'] },
      text: [
        '<b>Parkering</b> er å sette fra seg kjøretøyet, med eller uten fører. Unntak: stans for av- og påstigning og for av- og pålessing.',
        '<b>Parkering forbudt</b> (én strek): av- og påstigning og av- og pålessing er lov. Alt annet er parkering.',
        '<b>Stans forbudt</b> (kryss): du skal ikke stanse i det hele tatt, med mindre trafikken tvinger deg (kø).',
        'Stans er alltid forbudt i gangfelt og nærmere enn <b>5 meter</b> før et gangfelt, og i kryss eller nærmere enn 5 meter fra kryssende kjørebane.',
      ],
    },
    {
      title: 'Fartsgrenser',
      img: { signs: ['fart30', 'fart50', 'fart80', 'fart110'] },
      text: [
        'Generell fartsgrense: <b>50 km/t</b> i tettbygd strøk og <b>80 km/t</b> utenfor.',
        'En skiltet fartsgrense gjelder til du passerer et <b>nytt fartsgrenseskilt</b>. Den slutter ikke etter kryss.',
        'Fartsgrensen er en øvre grense. Du skal alltid tilpasse farten til føre, sikt og trafikk.',
        'Høyeste fartsgrense i Norge er 110 km/t, på enkelte motorveger.',
      ],
    },
    {
      title: 'Linjer i vegen',
      img: { html: `<div class="mark-grid"><div>${markingSVG('ledelinje')}<span>Ledelinje: korte streker, lange mellomrom</span></div><div>${markingSVG('varsellinje')}<span>Varsellinje: lange streker, korte mellomrom</span></div><div>${markingSVG('sperrelinje')}<span>Sperrelinje: skal ikke krysses</span></div><div>${markingSVG('vikelinje')}<span>Vikelinje: «haitenner», du har vikeplikt</span></div></div>` },
      text: [
        '<b>Gul</b> farge skiller trafikk i motsatt retning. <b>Hvit</b> skiller felt i samme retning og markerer kanten.',
        '<b>Ledelinje</b>: vanlig midtlinje, kan krysses. <b>Varsellinje</b>: sikten framover er for kort til vanlig forbikjøring.',
        '<b>Sperrelinje</b>: du skal ikke kjøre over eller på den. Står det sperrelinje på din side ved siden av en varsellinje, gjelder sperrelinjen for deg.',
        '<b>Stopplinje</b> (bred hvit tverrlinje) og <b>vikelinje</b> (trekanter) viser hvor du skal stanse. Skraverte felt er <b>sperreområder</b>.',
      ],
    },
  ],
  2: [
    {
      title: 'Høyreregelen',
      img: { crossing: { cars: [{ arm: 'S', color: '#d62828', label: 'Du' }, { arm: 'E', color: '#1d5fb4', label: 'A' }] } },
      text: [
        'I kryss uten skilt, lys eller oppmerking har du <b>vikeplikt for kjørende fra høyre</b>.',
        'Her må du vente på bil A.',
        'Vikeplikt betyr at du skal kjøre slik at den andre ikke må bremse eller svinge brått. Vis det tydelig ved å sette ned farten i god tid.',
      ],
    },
    {
      title: 'Venstresving',
      img: { crossing: { cars: [{ arm: 'S', color: '#d62828', label: 'Du', path: 'left' }, { arm: 'N', color: '#1d5fb4', label: 'A' }] } },
      text: [
        'Skal du svinge til venstre, kommer møtende fra høyre for deg. Høyreregelen gir deg derfor <b>vikeplikt for møtende</b>.',
        'Det gjelder også på grønt lys og på forkjørsveg.',
        'Hold hjulene rett mens du venter. Blir du dyttet bakfra, havner du da ikke ut i møtende trafikk.',
      ],
    },
    {
      title: 'Skilt overstyrer høyreregelen',
      img: { crossing: { cars: [{ arm: 'S', color: '#d62828', label: 'Du' }, { arm: 'W', color: '#1d5fb4', label: 'A' }], signs: { S: 'vikeplikt' }, lines: { S: 'vikelinje' } } },
      text: [
        'Har du <b>vikepliktskilt</b> eller <b>stoppskilt</b>, viker du for trafikk fra begge sider.',
        'På <b>forkjørsveg</b> viker sidevegene for deg.',
        'Rekkefølgen når noe sier ulike ting: <b>politiets tegn → trafikklys → vikepliktskilt → trafikkreglene</b>.',
      ],
    },
    {
      title: 'Når du alltid har vikeplikt',
      img: { html: '<ul class="facts"><li>Parkeringsplass</li><li>Bensinstasjon</li><li>Gårdsplass og avkjørsel</li><li>Fortau og gang- og sykkelveg</li><li>Feltskifte</li></ul>' },
      text: [
        'Kjører du ut fra parkeringsplass, bensinstasjon, gårdsplass, avkjørsel, fortau eller gang- og sykkelveg, har du vikeplikt for <b>alle</b> på vegen.',
        'Skifter du felt, har du vikeplikt for dem som er i feltet.',
        'Når du svinger, har du vikeplikt for gående og syklende som skal rett fram, for eksempel i sykkelfeltet.',
      ],
    },
    {
      title: 'Gående',
      img: { crossing: { cars: [{ arm: 'S', color: '#d62828', label: 'Du', y: 262 }], zebra: ['S'], peds: [{ arm: 'S', x: 196, y: 200 }], arms: ['N', 'S'] } },
      text: [
        'Ved gangfelt har du <b>vikeplikt</b> for gående som er <b>i gangfeltet eller på veg ut i det</b>.',
        'Når du svinger i kryss, skal du slippe over gående som krysser vegen du svinger inn på.',
        'Du skal ikke kjøre forbi en bil som har stanset foran et gangfelt. Den kan skjule en gående.',
      ],
    },
    {
      title: 'Rundkjøring',
      img: { roundabout: true },
      text: [
        'Det står vanligvis vikepliktskilt ved innkjøringen. Da viker du for dem som er i rundkjøringen.',
        'Kjør mot klokka rundt midtøya.',
        '<b>Blink høyre</b> før du kjører ut.',
        'Velg felt etter hvor du skal ut: høyre felt for første avkjøring.',
      ],
    },
    {
      title: 'Trafikklys',
      img: { html: `<div class="sign-row">${lightSVG(['red'])}${lightSVG(['red', 'yellow'])}${lightSVG(['green'])}${lightSVG(['yellow'])}</div>` },
      text: [
        '<b>Rødt</b>: stopp. <b>Rødt + gult</b>: grønt kommer snart, men fortsatt stopp.',
        '<b>Grønt</b>: kjør hvis det er klart. Vikepliktreglene gjelder fortsatt.',
        '<b>Gult</b>: stopp, med mindre du er så nær at du ikke kan stanse trygt.',
        '<b>Blinkende gult</b>: lyset regulerer ikke. Følg skiltene, eller høyreregelen hvis det ikke er skilt.',
      ],
    },
    {
      title: 'Utrykning og buss',
      img: { signs: ['holdeplass'] },
      text: [
        'Gi <b>fri veg</b> for utrykningskjøretøy med blålys. Kjør til siden og senk farten eller stans, uten å skape fare.',
        'På veg med fartsgrense <b>60 km/t eller lavere</b> skal du gi buss i rute mulighet til å kjøre ut fra holdeplass.',
      ],
    },
  ],
  3: [
    {
      title: 'Stopplengde',
      img: { chart: 'stopp' },
      text: [
        '<b>Stopplengde = reaksjonslengde + bremselengde.</b>',
        'Reaksjonslengden øker med farten: i 50 km/t kjører du ca. <b>14 m</b> per sekund.',
        'Bremselengden øker med <b>kvadratet</b> av farten: dobbel fart gir omtrent <b>fire ganger</b> så lang bremselengde.',
        'På våt veg blir bremselengden mye lengre, og på is mange ganger lengre.',
        'Hold minst <b>3 sekunders</b> avstand til bilen foran.',
      ],
    },
    {
      title: 'Rus og trøtthet',
      img: { html: '<div class="big-number">0,2 ‰</div>' },
      text: [
        'Promillegrensen er <b>0,2</b> for alle førere.',
        'Medisiner med <b>rød varseltrekant</b> kan svekke kjøreevnen.',
        'Er du trøtt, er det bare søvn som hjelper. Stopp og ta en pause. Åpent vindu og høy musikk virker ikke.',
      ],
    },
    {
      title: 'Bilbelte og barn',
      img: { html: '<ul class="facts"><li>Føreren har ansvar for passasjerer under 15 år</li><li>Barn under 135 cm: godkjent barnesikring</li><li>Bakovervendt barnesete foran: bare med airbagen koblet ut</li></ul>' },
      text: [
        'Alle skal bruke bilbelte.',
        'Føreren har ansvaret for at passasjerer <b>under 15 år</b> er sikret.',
        'Barn <b>under 135 cm</b> skal bruke godkjent sikringsutstyr tilpasset høyde og vekt.',
      ],
    },
    {
      title: 'Lys',
      img: { html: '<ul class="facts"><li>Lys på hele døgnet</li><li>Blend ned for møtende og forankjørende</li><li>Tåkebaklys bare ved sterkt nedsatt sikt</li></ul>' },
      text: [
        'Det er påbudt med lys <b>hele døgnet</b>, hele året.',
        'Fjernlys skal ikke brukes når det kan blende andre, og heller ikke når du kjører tett bak noen.',
        'Tåkebaklys bare ved sterkt nedsatt sikt, som tåke, snøvær eller kraftig regn.',
      ],
    },
    {
      title: 'Bil og utstyr',
      img: { html: '<ul class="facts"><li>Vinterperioden: minst 3 mm mønster</li><li>Ellers: minst 1,6 mm</li><li>Varseltrekant: påbudt</li><li>Refleksvest: påbudt</li></ul>' },
      text: [
        'Dekkene må ha minst <b>3 mm</b> mønsterdybde i vinterperioden (1. november til etter påske, lenger i Nord-Norge) og <b>1,6 mm</b> ellers.',
        '<b>Varseltrekant</b> og <b>refleksvest</b> er påbudt. Førstehjelpsskrin er lurt, men ikke påbudt.',
        'Bilen med ABS: ved nødbrems trår du pedalen helt inn, holder den der og styrer unna.',
      ],
    },
    {
      title: 'Veien til førerkortet',
      img: { html: '<div class="timeline"><span>15 år<br><small>trafikalt grunnkurs</small></span><span>16 år<br><small>øvelseskjøring</small></span><span>18 år<br><small>førerprøve</small></span><span>+2 år<br><small>prøvetid</small></span></div>' },
      text: [
        '<b>Trafikalt grunnkurs</b> må være fullført før øvelseskjøring.',
        'Øvelseskjøring fra <b>16 år</b>. Ledsageren må være minst <b>25 år</b> og ha hatt førerett for klassen uavbrutt de siste <b>5 årene</b>. Bilen skal ha <b>L-skilt</b> bak.',
        'Førerkort for bil kan tas fra <b>18 år</b>. Den første <b>2 år</b> er prøvetid, og da teller prikker dobbelt.',
      ],
    },
    {
      title: 'Ulykke',
      img: { html: '<ol class="facts"><li>Sikre: nødblink, refleksvest, varseltrekant</li><li>Varsle: 110 brann · 112 politi · 113 ambulanse</li><li>Førstehjelp</li></ol>' },
      text: [
        'Sikre ulykkesstedet først, så ikke flere blir skadet.',
        'Varsle nødetatene og gi livreddende førstehjelp. Alle har plikt til å hjelpe.',
      ],
    },
    {
      title: 'Forbikjøring og motorveg',
      img: { signs: ['forbikjoringForbudt'] },
      text: [
        'Forbikjøring skjer på <b>venstre</b> side. Unntak: forbi en som svinger til venstre, og forbi sporvogn.',
        'Hold minst <b>1,5 meter</b> avstand til syklister når du kjører forbi.',
        'På motorveg er rygging, snuing og stans forbudt. Kjøretøy som ikke kan eller må kjøre fortere enn 40 km/t er ikke tillatt.',
        'Bruk aldri håndholdt mobil under kjøring.',
      ],
    },
  ],
  4: [
    {
      title: 'Slik kjører du',
      img: { html: '<ul class="facts"><li><kbd>↑</kbd> eller <kbd>W</kbd>: gass</li><li><kbd>↓</kbd> eller <kbd>S</kbd>: brems (står du stille, rygger du ikke)</li><li><kbd>←</kbd> <kbd>→</kbd> eller <kbd>A</kbd> <kbd>D</kbd>: styr</li><li>På mobil: knappene under kjørebildet</li></ul>' },
      text: [
        'Du kjører en tur gjennom en snødekt by og ut på landevegen.',
        'Underveis stopper spillet og stiller spørsmål om det du ser. Svar, og kjør så i tråd med svaret ditt.',
      ],
    },
    {
      title: 'Dette ser sensoren etter',
      img: { signs: ['fart50', 'stopp', 'gangfelt', 'forkjorsvei'] },
      text: [
        'Hold deg i <b>høyre felt</b>, utenom når du må passere en hindring.',
        'Hold <b>fartsgrensen</b>. Mer enn 5 km/t over i over ett sekund gir kjørefeil.',
        '<b>Stans helt</b> ved stoppskilt, og vik for gående, biler fra høyre, busser og utrykning.',
        'Kollisjon betyr at kjøringen avbrytes.',
        'For å bestå: høyst <b>2 kjørefeil</b> og minst <b>8 av 11</b> riktige svar.',
      ],
    },
  ],
};
