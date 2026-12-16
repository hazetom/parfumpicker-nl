# -*- coding: utf-8 -*-
"""Het uitlegblok over de berekening (homepage en "Hoe het werkt").

Alle getallen komen uit data/uitleg.json, dat tools/maak-uitleg.js uit de engine haalt.
"""
import html, json, os

_PAD = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "uitleg.json")
with open(_PAD, encoding="utf-8") as _f:
    U = json.load(_f)

CRITERIA = [
    ("gelijkenis", "Gelijkenis", "Ken je een parfum dat diegene draagt? Dan vergelijken we elk parfum daarmee, noot voor noot."),
    ("richting", "Geurrichting", "Ken je er geen, dan kies je een richting: fris, bloemig, warm of houtig."),
    ("karakter", "Karakter", "Elegant, stoer, speels: hoeveel van jouw woorden passen bij de geur?"),
    ("sterkte", "Sterkte", "Dicht op de huid of merkbaar in de kamer. Net ernaast telt half."),
    ("moment", "Moment", "Voor elke dag, op kantoor, in de avond of om uit te gaan."),
    ("seizoen", "Seizoen", "Een geur die bij de kou past, is in de zomer soms te zwaar."),
]
DEEL_NAAM = {
    "accords": ("Hoofdtonen", "Wat je als eerste in de geur herkent"),
    "noten": ("Geurnoten", "Top, hart en basis samen"),
    "groepen": ("Geurgroepen", "De bredere hoek, zoals houtig of zoet"),
}

def _g(v):
    return f"{v:,}".replace(",", ".") if isinstance(v, int) else str(v).replace(".", ",")

def _rij(items):
    items = [html.escape(i) for i in items]
    return items[0] if len(items) == 1 else ", ".join(items[:-1]) + " en " + items[-1]

def criteria_html():
    hoogste = max(U["gewicht"].values())
    rijen = "\n".join(
        f'''    <li class="uitleg-criterium" style="--w:{U["gewicht"][s] / hoogste:.2f}">
      <span class="uitleg-naam">{naam}</span>
      <span class="uitleg-gewicht"><b>{U["gewicht"][s]}</b> {"punt" if U["gewicht"][s] == 1 else "punten"}</span>
      <span class="uitleg-balk" aria-hidden="true"><i></i></span>
      <span class="uitleg-zin">{zin}</span>
    </li>''' for s, naam, zin in CRITERIA)
    g = U["gewicht"]
    hooguit = sum(g.values()) - min(g["gelijkenis"], g["richting"])
    return (f'<ul class="uitleg-criteria" aria-label="Waar we op wegen, met het hoogste aantal punten">\n{rijen}\n</ul>\n'
            f'<p class="uitleg-maximum">Gelijkenis en geurrichting wisselen elkaar af: je krijgt het een of het ander. Samen zijn er dus hooguit {hooguit} punten te halen. Sla je een vraag over, dan zijn het er minder.</p>')

def vergelijking_html():
    """Twee echte geuren naast elkaar, met dezelfde som die de engine maakt."""
    v = U["voorbeeld"]
    a, b = html.escape(v["bekend"]["naam"]), html.escape(v["gevonden"]["naam"])
    delen = ""
    for d in v["delen"]:
        naam, sub = DEEL_NAAM[d["sleutel"]]
        n = len(d["gedeeld"])
        delen += f'''
    <li class="uitleg-deel" style="--w:{n / d["samen"]:.3f}">
      <span class="uitleg-naam">{naam} <small>{sub}</small></span>
      <span class="uitleg-gewicht"><b>{n}</b> van {d["samen"]} gedeeld</span>
      <span class="uitleg-balk" aria-hidden="true"><i></i></span>
      <span class="uitleg-zin">{_rij(d["gedeeld"]).capitalize()}. Telt voor {d["gewicht"]}%.</span>
    </li>'''
    zelfde = v["zelfdeFamilie"]
    delen += f'''
    <li class="uitleg-deel" style="--w:{1 if zelfde else 0}">
      <span class="uitleg-naam">Familie <small>Een van de vier kleuren</small></span>
      <span class="uitleg-gewicht"><b>{"Dezelfde" if zelfde else "Verschillend"}</b></span>
      <span class="uitleg-balk" aria-hidden="true"><i></i></span>
      <span class="uitleg-zin">{html.escape(v["bekend"]["familie"])}{"" if zelfde else " en " + html.escape(v["gevonden"]["familie"])}. Telt voor 10%.</span>
    </li>'''
    return f'''<div class="uitleg-vergelijking">
  <p class="uitleg-paar"><span>{a} <small>{html.escape(v["bekend"]["merk"])}</small></span><span class="uitleg-paar-teken" aria-hidden="true"></span><span class="sr-only"> vergeleken met </span><span>{b} <small>{html.escape(v["gevonden"]["merk"])}</small></span></p>
  <ul class="uitleg-delen">{delen}
  </ul>
  <p class="uitleg-som"><b>{v["overlap"]}%</b> overlap, goed voor <b>{_g(v["punten"])} van {U["gewicht"]["gelijkenis"]} punten</b></p>
</div>'''

def meer_html():
    g = U["grenzen"]
    return f'''<details class="uitleg-meer">
  <summary>Meer over de berekening</summary>
  <div class="uitleg-meer-binnen">
    <h3>Hoe vergelijk je twee geuren?</h3>
    <p>Stel, ze draagt {html.escape(U["voorbeeld"]["bekend"]["naam"])}. Dan leggen we elk parfum ernaast en kijken we op vier niveaus wat ze gemeen hebben. Zo ziet dat eruit voor {html.escape(U["voorbeeld"]["gevonden"]["naam"])}:</p>
    {vergelijking_html()}
    <p>Een beetje overlap zegt weinig, want vanille of bergamot zit in heel veel parfums. Daarom beginnen de punten pas boven {g["onder"]}%. Vanaf {g["boven"]}% krijgt een parfum alle punten. Zoveel hebben twee parfums zelden gemeen: minder dan 1 op de {g["zeldzaam"]} paren in onze lijst.</p>
    <h3>Daarna komt de rest erbij</h3>
    <p>De andere antwoorden tellen we erbij op. Wat je overslaat, telt niet mee. Pas daarna kijken we naar je budget en wat er te koop is. Wat wij verdienen speelt in de volgorde geen rol.</p>
    <p>Smaak blijft persoonlijk, dus ruiken is altijd het beste bewijs. Maar je begint wel met een parfum dat ergens op gebaseerd is.</p>
  </div>
</details>'''

def kop_html():
    a = U["aantallen"]
    return f'''<p class="eyebrow eyebrow--klein">Zo werkt het</p>
      <h2 id="kleur-kop" class="sectie-titel">Elke geur heeft een kleur.<br>En nog veel meer.</h2>
      <p>De vier families zijn het begin. Van elk parfum kennen we ook de noten, het karakter, de sterkte en wanneer het goed tot zijn recht komt. Samen zijn dat {_g(a["kenmerken"])} geurkenmerken van {_g(a["parfums"])} parfums. Daar zitten {a["noten"]} verschillende noten in, en we delen ze in {a["groepen"]} geurgroepen in.</p>
      <p class="zacht">Jouw zes antwoorden leggen we daarnaast. Elk parfum krijgt punten, en je ziet altijd waar die vandaan komen.</p>'''
