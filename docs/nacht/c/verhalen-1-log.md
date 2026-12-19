# Taalslag geurverhalen, portie 1 (regels 1 tot en met 29)

**Veranderd: 25 verhalen. Ongewijzigd: 4** (guerlain-vetiver, dior-jadore-edp, jpg-classique, narciso-rodriguez-for-her-eau-de-toilette).

Controle: `python scripts/check_verhalen.py docs/nacht/c/verhalen-1.jsonl` geeft 0 fouten. Grep op onderin, bovenin, eronder, daaronder, houtachtig, musk, sillage, projectie, " - ", em-dash, en-dash, "net gewassen" en uitroeptekens: 0 treffers.

## Wat er veranderde

- **Hoogte eruit.** Onderin (7 keer), bovenin, daaronder (2 keer), "zit honing onder" en "zakt naar" (4 keer) zijn vervangen door tijd: later, na een uurtje, na een uur of twee, uiteindelijk, wat later, of het hout gewoon noemen. Bij Black Opium stonden peer en roze peper na de koffie; die volgorde klopt nu in de tijd.
- **Formules gebroken.** "Voorop" van 6 naar 2, "Aan het eind blijft ... over" van 5 naar 1, "Het begint met/licht" naar 3, "Eerst X, en dat is meteen Y" naar 1. Ook "tot laat op de avond" (3 keer) en "sappig" (8 keer) teruggebracht. Elk verhaal eindigt nu anders: tot ze naar bed gaat, als ze 's nachts thuiskomt, houdt de hele avond stand, tot diep in de nacht.
- **goed_om_te_weten.** "Eén keer spuiten is genoeg" stond bij 7 parfums. Nu staat het nog bij Fahrenheit (het voorbeeld uit de brief) en in een andere vorm bij Angel ("vult al een lift"). De rest zegt per parfum wat er speelt: de auto bij 1 Million, de trui bij Alien, collega's bij Nomade, een zomerdag bij Sì Passione. Ook vier keer "te veel" als slotwoord teruggebracht.
- **past_bij.** Loze typeringen eruit ("een man die graag iets eigens draagt", "als hij best mag opvallen", "die van zoet houdt en graag opvalt", "als ze best mag opvallen"). Ervoor in de plaats: waar en wanneer (concert, kroeg, verjaardag, kerstfeest, terras, na het sporten). "Past bij" aan het begin van een past_bij geschrapt. Minder vaak "Voor ..." en "als het buiten koud is" aan het begin of eind.
- **Taal.** "ruikt als net gewassen" werd "alsof je net gedoucht hebt". "Vers geperst" werd "versgeperst", "tubereuze" werd "tuberoos" (Groene Boekje), "open is gemaakt" werd "hebt opengemaakt". Bij Black Opium en Sì Passione "je" vervangen door "ze" waar de drager bedoeld is.
- Feiten niet aangeraakt: alle noten staan bij dat parfum in `data/parfums.jsonl`, sterkte en seizoen kloppen met de data.

Twijfel voor de dirigent: CK One staat in `parfums.jsonl` als `dames`, daarom blijft "ze" staan. In werkelijkheid is het een unisexgeur; als dat in de data verandert, moet het verhaal mee.

## Drie voorbeelden, voor en na

**ysl-black-opium, zo_ruikt_het**
- Voor: Koffie met vanille, een beetje als een zoete latte. Bovenin zitten peer en roze peper, die het luchtiger maken. Daarna wordt het donkerder en zachter, en je ruikt het tot laat op de avond.
- Na: Eerst peer en roze peper, maar al snel ruik je vooral koffie met vanille, een beetje als een zoete latte. Later wordt het donkerder en zachter, en dat ruik je nog als ze 's nachts thuiskomt.

**armani-acqua-di-gio, zo_ruikt_het**
- Voor: Eerst bergamot en citroen, en daarna iets zilts, zoals je ruikt aan het strand, met wat rozemarijn. Aan het eind houd je een beetje ceder en muskus over, en dat ruikt als net gewassen.
- Na: Eerst bergamot en citroen, daarna iets zilts zoals aan het strand, met wat rozemarijn. Na een uurtje blijven ceder en muskus over, en dan ruikt het alsof je net gedoucht hebt.

**paco-1million, past_bij en goed_om_te_weten**
- Voor: Voor feestjes en koude avonden, als hij best mag opvallen. / Hij is erg zoet en sterk: meer dan twee keer spuiten is te veel.
- Na: Op een feest, in de kroeg of op een verjaardag in de herfst en winter. / Hij is erg zoet en sterk: in een kleine ruimte, zoals de auto, ruikt iedereen mee.
