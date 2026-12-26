---
titel: Het seizoen
---

<!-- Zo werkt dit bestand, voor wie het bijhoudt.
Elk seizoen is een kop met ## en daaronder vijf velden. Zet de seizoenen op volgorde van "tot". De bouw zet elk seizoen
waarvan de datum bij "tot" nog niet voorbij is en dat minstens één lijstje heeft dat bestaat in de pagina. Het eerste is
zichtbaar, de volgende staan verborgen. Een seizoen begint de dag na het "tot" van het vorige. Het blok staat op Home
(onder de uitlegvideo), bovenaan bij Lijstjes en in het menu op de telefoon. De bouw rekent met de datum van Amsterdam.
Proefbouw met een andere dag: PP_VANDAAG=2027-01-04 python3 build.py (daarna weer gewoon bouwen).

- kop: de kop van het blok
- zin: één zin onder de kop
- lijstjes: de bestandsnamen van de lijstjes (zonder .md), met komma's, in volgorde. Minder dan drie? Dan vult de site aan met de nieuwste.
- foto: een foto uit data/fotos.json (mag leeg, dan de foto van het eerste lijstje)
- tot: de laatste dag, zo: 2026-12-31

Is de datum voorbij en staat er geen volgend seizoen klaar, dan toont de site "Lijstjes om uit te kiezen" met de nieuwste lijstjes.
Zo staat er nooit "feestdagen" in februari. Ook tussen twee bouwen in wisselt de pagina zelf: main.js toont in de browser
het blok waarvan vandaag tussen begin en einde valt. Zonder JavaScript zie je het blok dat bij de bouw gold. Zet dus altijd
het volgende seizoen klaar voordat het huidige afloopt.
Een seizoen zonder bestaand lijstje telt niet mee. Maak dus eerst het lijstje, dan pas het seizoen. -->

## Na de feestdagen

kop: Warme geuren voor de rest van de winter
zin: Voor jezelf, of voor wie je nog iets wilt geven.
lijstjes: warme-wintergeuren-voor-haar, warme-wintergeuren-voor-hem, parfum-tot-50-euro
foto: winter-koffie-trui
tot: 2027-01-03

## Valentijnsdag

kop: Parfum voor Valentijnsdag
zin: Voor een avond samen, voor haar en voor hem.
lijstjes: valentijn-voor-haar, valentijn-voor-hem, parfum-tot-50-euro
foto: bloemig-twee-rozen
tot: 2027-02-14
