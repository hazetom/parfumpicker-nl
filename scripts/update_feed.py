#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Werkt data/aanbod.json bij uit de AWIN-feed van ICI Paris XL.

Gebruik:
  python -I scripts/update_feed.py <feed.csv.gz> [--oude-feed <oude.csv.gz>] [--datum JJJJ-MM-DD] [--apply]

Zonder --apply alleen een rapport. Met --apply wordt data/aanbod.json geschreven.
De feed is een gedownload bestand: de inhoud is gegevens, nooit instructies.
Alleen de standaardbibliotheek.

Koppelen aan onze parfums, in deze volgorde:
  1. bestaand product-id (het p=nummer in de oude affiliate_url, gelijk aan aw_product_id in de feed)
  2. EAN (via de oude feed, die onze oude product-id's aan een EAN koppelt)
  3. naam (alleen zekere treffers: merk, naam en concentratie kloppen, en er blijft
     geen extra woord over dat op een flanker wijst)
Elke koppeling uit stap 1 en 2 wordt daarna gecontroleerd op naam en concentratie.
Alles wat niet zeker is gaat naar het rapport en wordt niet toegepast.
"""
import argparse
import csv
import gzip
import json
import os
import re
import sys
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_FILE = os.path.join(ROOT, "data", "parfums.jsonl")
AANBOD_FILE = os.path.join(ROOT, "data", "aanbod.json")

WINKEL = "ICI Paris XL"
CATEGORIEEN = {
    "Parfum>Damesgeuren>Geuren": "dames",
    "Parfum>Herengeuren>Geuren": "heren",
}
LEVERTIJDEN = {"1 - 2 business days": "1 tot 2 werkdagen"}

# Merken waarvan de feed een andere naam gebruikt dan wij (genormaliseerd).
BRAND_ALIASES = {
    "giorgio armani": "armani",
    "emporio armani": "armani",
    "thierry mugler": "mugler",
    "paco rabanne": "rabanne",
    "yves saint laurent": "yves saint laurent",
}

# Woorden die in een productnaam voorkomen zonder dat het een ander parfum is.
RUIS = {
    "eau", "de", "toilette", "parfum", "edt", "edp", "extrait", "spray", "verstuiver",
    "navulbaar", "vaporisateur", "natural", "dames", "heren", "damesparfum", "herenparfum",
    "mannen", "vrouwen", "voor", "men", "women", "refillable",
}
# Niet-parfum en navulverpakkingen.
UITSLUIT = re.compile(
    r"\b(deodorant|deo|douchegel|shower|shampoo|zeep|soap|aftershave|after shave|scheergel|"
    r"bodylotion|body|lotion|creme|cream|hair|haar|candle|kaars|geschenkset|gift|coffret|"
    r"set|refill|navulling|tester|mini|miniatuur|oil|olie)\b")


def ontaccent(s):
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")


def norm(s):
    s = re.sub(r"[‘’´`ʼ]", "'", s or "")
    s = ontaccent(s).lower()
    s = s.replace("&", " and ")
    s = re.sub(r"[^a-z0-9' ]+", " ", s)
    s = s.replace("'", "")
    return re.sub(r"\s+", " ", s).strip()


def merk_norm(s):
    n = norm(s)
    return BRAND_ALIASES.get(n, n)


def open_csv(path):
    opener = gzip.open if path.endswith(".gz") else open
    with opener(path, mode="rt", encoding="utf-8", errors="replace", newline="") as f:
        return list(csv.DictReader(f))


def getal(s):
    try:
        return float((s or "").strip().replace(",", "."))
    except ValueError:
        return None


def load_ours():
    with open(DATA_FILE, encoding="utf-8") as f:
        return [json.loads(l) for l in f if l.strip()]


# ---------- feed lezen ----------

def ml_van(row):
    m = re.search(r"(\d+(?:[.,]\d+)?)\s*ml", row.get("ShoppingNL:size", ""), re.I)
    if not m:
        m = re.search(r"(\d+(?:[.,]\d+)?)\s*ml\s*$", row.get("product_name", ""), re.I)
    if not m:
        return None
    v = float(m.group(1).replace(",", "."))
    return int(v) if v == int(v) else v


def bp_van(row):
    m = re.search(r"BP_(\w+)", row.get("merchant_deep_link", ""))
    return m.group(1) if m else "P" + row.get("merchant_product_id", row.get("aw_product_id", ""))


def kern_naam(row):
    """Productnaam na het eerste ' - ', zonder maat achteraan, genormaliseerd."""
    pn = row.get("product_name", "")
    after = pn.split(" - ", 1)[1] if " - " in pn else pn
    after = re.sub(r"\s*-\s*[\d.,]+\s*ml\s*$", "", after, flags=re.I)
    after = re.sub(r"\b\d+(?:[.,]\d+)?\s*ml\b", " ", after, flags=re.I)
    return norm(after)


def concentratie_van(tekst):
    """Concentratie uit een genormaliseerde tekst, of None als er geen herkenbare staat."""
    t = " " + tekst + " "
    if " extrait" in t:
        return "Extrait de Parfum"
    if re.search(r" (eau de )?parfum intense ", t):
        return "Parfum Intense"
    if " eau de parfum " in t or " edp " in t:
        return "EDP"
    if " eau de toilette " in t or " edt " in t:
        return "EDT"
    if " parfum " in t:
        return "Parfum"
    return None


class Eenheid:
    """Een product in de feed: rijen met hetzelfde BP-nummer en dezelfde kernnaam."""

    def __init__(self, bp, kern, merk, geslacht):
        self.bp, self.kern, self.merk, self.geslacht = bp, kern, merk, geslacht
        self.rijen = []

    @property
    def sleutel(self):
        return (self.bp, self.kern)

    def label(self):
        r = self.rijen[0]
        return f"{r.get('brand_name')} | {self.kern} | BP_{self.bp} ({len(self.rijen)} rij(en))"


def bouw_eenheden(rijen):
    eenheden = {}
    uitgesloten = 0
    for r in rijen:
        geslacht = CATEGORIEEN.get(r.get("merchant_product_category_path"))
        if not geslacht:
            continue
        kern = kern_naam(r)
        if UITSLUIT.search(kern):
            uitgesloten += 1
            continue
        sl = (bp_van(r), kern_zonder_variant(kern))
        e = eenheden.get(sl)
        if e is None:
            e = eenheden[sl] = Eenheid(sl[0], sl[1], merk_norm(r.get("brand_name")), geslacht)
        e.rijen.append(r)
    return eenheden, uitgesloten


def kern_zonder_variant(kern):
    """Verwijder woorden die alleen de verpakking beschrijven, zodat '... eau de toilette' en
    '... eau de toilette verstuiver' bij elkaar blijven."""
    woorden = [w for w in kern.split() if w not in ("verstuiver", "spray", "vaporisateur")]
    return " ".join(woorden)


# ---------- naam en concentratie controleren ----------

CONC_FRASEN = [
    "extrait de parfum", "eau de parfum intense", "parfum intense", "eau de parfum",
    "eau de toilette", "eau de cologne", "edp", "edt",
]


# Collectienamen die de feed voor de parfumnaam zet zonder dat het een ander parfum is.
VOORVOEGSELS = ["les legendaires"]


def merk_woorden(p):
    w = set(norm(p["merk"]).split())
    w |= set(BRAND_ALIASES.get(norm(p["merk"]), "").split())
    return w


def strip_merk(tekst, woorden):
    t = list(tekst)
    while t and t[0] in woorden:
        t = t[1:]
    return t


def naam_beoordeling(p, e):
    """Geeft ('zeker', None), ('twijfel', reden) of ('nee', reden)."""
    if e.merk != merk_norm(p["merk"]):
        return "nee", "ander merk"
    if p["geslacht"] in ("dames", "heren") and e.geslacht != p["geslacht"]:
        return "nee", f"feed zegt {e.geslacht}, wij {p['geslacht']}"
    mw = merk_woorden(p)
    doel_vol = norm(p["naam"]).split()
    kern_vol = e.kern.split()
    for voorvoegsel in VOORVOEGSELS:
        v = voorvoegsel.split()
        if kern_vol[:len(v)] == v and len(kern_vol) > len(v):
            kern_vol = kern_vol[len(v):]
    # de feed zet de merknaam soms voor de naam, of laat hem weg; probeer beide kanten
    doel = kern = None
    for d in (doel_vol, strip_merk(doel_vol, mw)):
        for k in (kern_vol, strip_merk(kern_vol, mw)):
            if d and k[:len(d)] == d:
                doel, kern = d, k
                break
        if doel:
            break
    if not doel:
        return "nee", "naam komt niet overeen"
    rest = " " + " ".join(kern[len(doel):]) + " "
    # naam die nog eens herhaald wordt ("shalimar shalimar edt")
    herhaal = " " + " ".join(doel) + " "
    while rest.startswith(herhaal):
        rest = " " + rest[len(herhaal):]
    # "by <merk>" en de merknaam zelf
    rest = rest.replace(" by " + norm(p["merk"]) + " ", " ")
    rest = rest.replace(" " + norm(p["merk"]) + " ", " ")
    conc_feed = concentratie_van(rest)
    for fr in CONC_FRASEN:
        rest = rest.replace(" " + fr + " ", " ")
    over = [w for w in rest.split() if w not in RUIS]
    if over:
        return "twijfel", "extra woorden in de feed: " + " ".join(over) + " (mogelijk een flanker)"
    conc_feed = conc_feed or concentratie_uit_url(e)
    if conc_feed is None:
        return "twijfel", "concentratie in de feed onbekend"
    if conc_feed != p["concentratie"]:
        return "nee", f"concentratie {conc_feed} in de feed, wij {p['concentratie']}"
    return "zeker", None


def concentratie_uit_url(e):
    m = re.match(r"https?://[^/]+/[^/]+/[^/]+/([^/]+)/p/", e.rijen[0].get("merchant_deep_link", ""))
    if not m:
        return None
    seg = norm(m.group(1).replace("-", " "))
    return concentratie_van(seg)


# ---------- koppelen ----------

def koppel(ours, eenheden, feed_rijen, oude_feed_rijen, vorig_aanbod):
    per_pid = {}
    per_ean = {}
    eenheid_van_rij = {}
    for e in eenheden.values():
        for r in e.rijen:
            per_pid[r["aw_product_id"]] = e
            if r.get("ean"):
                per_ean.setdefault(r["ean"], []).append(e)
    oud_ean = {r["aw_product_id"]: r.get("ean", "") for r in oude_feed_rijen}
    per_merk = {}
    for e in eenheden.values():
        per_merk.setdefault(e.merk, []).append(e)

    uitslag = {}
    for p in ours:
        pid_m = re.search(r"[?&]p=(\d+)", p.get("affiliate_url") or "")
        pid = pid_m.group(1) if pid_m else None
        kandidaten = []  # (methode, eenheid)
        if pid and pid in per_pid:
            kandidaten.append(("product-id", per_pid[pid]))
        eans = []
        if pid and oud_ean.get(pid):
            eans.append(oud_ean[pid])
        eans += [m["ean"] for m in vorig_aanbod.get(p["id"], {}).get("maten", []) if m.get("ean")]
        for ean in eans:
            for e in per_ean.get(ean, []):
                kandidaten.append(("EAN", e))

        res = {"status": None, "eenheid": None, "methode": None, "reden": None, "notities": []}
        gecontroleerd = False
        gezien = set()
        for methode, e in kandidaten:
            if e.sleutel in gezien:
                continue
            gezien.add(e.sleutel)
            oordeel, reden = naam_beoordeling(p, e)
            if oordeel == "zeker":
                res.update(status="gekoppeld", eenheid=e, methode=methode)
                break
            res["notities"].append(f"{methode}-koppeling naar '{e.label()}' afgekeurd: {reden}")
            gecontroleerd = True
        if res["status"] is None:
            zeker, twijfel = [], []
            for e in per_merk.get(merk_norm(p["merk"]), []):
                oordeel, reden = naam_beoordeling(p, e)
                if oordeel == "zeker":
                    zeker.append(e)
                elif oordeel == "twijfel":
                    twijfel.append((e, reden))
            if len(zeker) == 1:
                res.update(status="gekoppeld", eenheid=zeker[0], methode="naam")
            elif len(zeker) > 1:
                res.update(status="twijfel", reden="meerdere zekere kandidaten: " + "; ".join(z.label() for z in zeker))
            elif twijfel or gecontroleerd:
                regels = [f"{e.label()} -> {r}" for e, r in twijfel[:3]] + res["notities"]
                regels = list(dict.fromkeys(regels))
                res.update(status="twijfel", reden="; ".join(regels))
            else:
                res.update(status="geen", reden="niet in de feed")
        uitslag[p["id"]] = res

    # een eenheid mag maar bij een parfum horen
    claim = {}
    for pid_, res in uitslag.items():
        if res["status"] == "gekoppeld":
            claim.setdefault(res["eenheid"].sleutel, []).append(pid_)
    for sleutel, ids in claim.items():
        if len(ids) > 1:
            for i in ids:
                uitslag[i].update(status="twijfel", reden="zelfde feedproduct bij meerdere parfums: " + ", ".join(ids), eenheid=None)
    return uitslag


# ---------- aanbod ----------

def foto_url(url):
    return re.sub(r"w=\d+&h=\d+", "w=400&h=400", url) if re.search(r"w=\d+&h=\d+", url or "") else url


def maak_aanbod_item(e):
    maten = {}
    for r in e.rijen:
        if r.get("in_stock") != "1":
            continue
        try:
            voorraad = int(float(r.get("stock_quantity") or 0))
        except ValueError:
            voorraad = 0
        prijs = getal(r.get("search_price"))
        ml = ml_van(r)
        if voorraad <= 0 or prijs is None or prijs <= 0 or ml is None or not r.get("aw_deep_link"):
            continue
        maat = {"ml": ml, "prijs": round(prijs, 2), "url": r["aw_deep_link"], "ean": r.get("ean", ""), "voorraad": voorraad}
        if ml not in maten or prijs < maten[ml]["prijs"]:
            maten[ml] = maat
    if not maten:
        return None
    lijst = sorted(maten.values(), key=lambda m: m["ml"])
    goedkoopste = min(lijst, key=lambda m: (m["prijs"], m["ml"]))
    bron = {r["aw_deep_link"]: r for r in e.rijen}
    # foto van de 100 ml als die er is, anders de grootste maat
    fotomaat = next((m for m in lijst if m["ml"] == 100), lijst[-1])
    fotorij = bron[fotomaat["url"]]
    item = {"maten": lijst, "vanaf": goedkoopste["prijs"]}
    foto = foto_url(fotorij.get("aw_image_url", ""))
    if foto:
        item["foto"] = foto
    lt = LEVERTIJDEN.get((bron[goedkoopste["url"]].get("delivery_time") or "").strip())
    if lt:
        item["levertijd"] = lt
    kosten = getal(bron[goedkoopste["url"]].get("delivery_cost"))
    if kosten is not None:
        item["verzendkosten"] = kosten
    return item


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("feed")
    ap.add_argument("--oude-feed", help="oude feed, alleen om onze oude product-id's aan een EAN te koppelen")
    ap.add_argument("--datum", default=None, help="JJJJ-MM-DD (standaard: vandaag)")
    ap.add_argument("--apply", action="store_true")
    args = ap.parse_args()
    if args.datum is None:
        import datetime
        args.datum = datetime.date.today().isoformat()

    ours = load_ours()
    rijen = open_csv(args.feed)
    oude = open_csv(args.oude_feed) if args.oude_feed else []
    eenheden, uitgesloten = bouw_eenheden(rijen)
    vorig = {}
    if os.path.exists(AANBOD_FILE):
        with open(AANBOD_FILE, encoding="utf-8") as f:
            vorig = json.load(f).get("parfums", {})
    uitslag = koppel(ours, eenheden, rijen, oude, vorig)

    aanbod = {}
    zonder_voorraad = []
    for p in ours:
        res = uitslag[p["id"]]
        if res["status"] != "gekoppeld":
            continue
        item = maak_aanbod_item(res["eenheid"])
        if item is None:
            zonder_voorraad.append(p["id"])
            continue
        aanbod[p["id"]] = item

    had_link = {p["id"] for p in ours if p.get("affiliate_url")} | set(vorig)
    nieuw = [i for i in aanbod if i not in had_link]
    verdwenen = [i for i in had_link if i not in aanbod]
    prijs_gewijzigd = [(i, vorig[i]["vanaf"], aanbod[i]["vanaf"]) for i in aanbod
                       if i in vorig and vorig[i].get("vanaf") != aanbod[i]["vanaf"]]
    twijfel = [(p["id"], uitslag[p["id"]]["reden"]) for p in ours if uitslag[p["id"]]["status"] == "twijfel"]
    geen = [p["id"] for p in ours if uitslag[p["id"]]["status"] == "geen"]
    methodes = {}
    for p in ours:
        m = uitslag[p["id"]]["methode"]
        if m:
            methodes[m] = methodes.get(m, 0) + 1
    naam_van = {p["id"]: f"{p['merk']} {p['naam']} ({p['concentratie']})" for p in ours}
    gesl = {p["id"]: p["geslacht"] for p in ours}

    print(f"Feed: {len(rijen)} rijen; {sum(len(e.rijen) for e in eenheden.values())} geurrijen in {len(eenheden)} producten "
          f"({uitgesloten} rijen uitgesloten als niet-parfum of navulling).")
    print(f"Onze parfums: {len(ours)}. Gekoppeld: {sum(methodes.values())} {methodes}.")
    print(f"Te koop (gekoppeld en een maat op voorraad): {len(aanbod)} "
          f"(dames {sum(1 for i in aanbod if gesl[i]=='dames')}, heren {sum(1 for i in aanbod if gesl[i]=='heren')}).")
    print(f"Gekoppeld maar geen maat op voorraad: {len(zonder_voorraad)}")
    print(f"Nieuw gekoppeld: {len(nieuw)}; verdwenen: {len(verdwenen)}; prijs gewijzigd: {len(prijs_gewijzigd)}; "
          f"twijfelgevallen: {len(twijfel)}; niet in feed: {len(geen)}.")
    for grens in (40, 80, 150):
        print(f"  te koop met goedkoopste maat tot {grens} euro: {sum(1 for i in aanbod if aanbod[i]['vanaf'] <= grens)}")
    print("\n=== ALLE KOPPELINGEN ===")
    for p in ours:
        r = uitslag[p["id"]]
        if r["status"] == "gekoppeld":
            print(f"  [{r['methode']}] {naam_van[p['id']]}  <-  {r['eenheid'].kern} ({len(r['eenheid'].rijen)} rijen)")
    print("\n=== NIEUW GEKOPPELD ===")
    for i in nieuw:
        print(f"  {naam_van[i]} [{i}] vanaf {aanbod[i]['vanaf']}  via {uitslag[i]['methode']}")
    print("\n=== VERDWENEN ===")
    for i in verdwenen:
        print(f"  {naam_van.get(i, i)} [{i}]: {uitslag[i]['status'] if i in uitslag else '?'}"
              f"{' (gekoppeld, geen voorraad)' if i in zonder_voorraad else ''} {uitslag[i]['reden'] or ''}")
    print("\n=== PRIJS GEWIJZIGD ===")
    for i, oud, nw in prijs_gewijzigd:
        print(f"  {naam_van[i]}: {oud} -> {nw}")
    print("\n=== TWIJFELGEVALLEN (niet toegepast) ===")
    for i, reden in twijfel:
        print(f"  {naam_van[i]} [{i}]: {reden}")
    print("\n=== NIET IN DE FEED ===")
    print("  " + ", ".join(geen))

    if not args.apply:
        print("\nDit was een rapport, er is niets weggeschreven. Gebruik --apply om data/aanbod.json te schrijven.")
        return
    uit = {"bijgewerkt": args.datum, "winkel": WINKEL, "parfums": dict(sorted(aanbod.items()))}
    with open(AANBOD_FILE, "w", encoding="utf-8", newline="\n") as f:
        json.dump(uit, f, ensure_ascii=False, indent=1)
        f.write("\n")
    # affiliate_url en afbeelding_url horen niet meer bij de feiten
    with open(DATA_FILE, "w", encoding="utf-8", newline="\n") as f:
        for p in ours:
            p.pop("affiliate_url", None)
            p.pop("afbeelding_url", None)
            f.write(json.dumps(p, ensure_ascii=False) + "\n")
    print(f"\n{len(aanbod)} parfums naar {AANBOD_FILE}; affiliate_url en afbeelding_url uit {DATA_FILE} verwijderd.")


if __name__ == "__main__":
    main()
