# Besluitenlog voorstellen (nacht-voorstellen), 20 december 2026

- **`kort` en `als_cadeau` in een eigen bestand `data/cadeau.jsonl`**, niet in `data/verhalen.jsonl` zoals het plan zei. De verhalen kregen op nacht-basis tegelijk een tweede taalronde; twee wijzigingen op dezelfde regels geven bij het samenvoegen botsingen. Een apart bestand botst nooit en `check_verhalen.py` hoeft niet om.
- **Losse stijlbestanden per onderdeel** (`src/assets/css/*.css`) worden bij het bouwen achter `style.css` geplakt. Zo kunnen meerdere bouwers tegelijk werken zonder in hetzelfde stijlbestand te botsen, en laadt de bezoeker nog steeds één bestand.
