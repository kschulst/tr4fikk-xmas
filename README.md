# Tr4fikk Xmas

Julespill om norske trafikkregler. Spilleren vinner én hemmelig gavedel per del, og gaven vises først når alle delene er ferdige:

1. Skilt og oppmerking (teori + quiz)
2. Vikeplikt og kryss (teori + quiz)
3. Fart, sikkerhet og ansvar (teori + quiz)
4. Prøvekjøring: ovenfra-og-ned kjørespill med spørsmål om trafikkbildet underveis

Statisk side uten byggesteg. Åpne `index.html` eller server mappa med en hvilken som helst webserver.

## Innstillinger

Øverst i `js/app.js` (`CONFIG`): navn, avsender, antall forsøk, krav for å bestå og fristen for å ta ut kjøretimene (`deadline`).

## Nullstille

Fremdriften lagres i nettleserens `localStorage`. Legg til `?nullstill` i adressen for å starte på nytt.

## Filer

- `js/signs.js`: skilt, oppmerking, trafikklys og kryssdiagrammer som SVG
- `js/questions.js`: spørsmålsbanken
- `js/theory.js`: teorikortene
- `js/drive.js`: kjørespillet
- `js/app.js`: flyt, quiz og gavekort
