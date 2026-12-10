# KINEBO: kineprotocol knie en elleboog (versie 1)

Protocolfiches voor de kinesist en thuisoefenschema's voor de patiënt, op één oefenbibliotheek.
Zie [CLAUDE.md](CLAUDE.md) voor doel, scope en harde regels.

## Starten

```bash
npm install
npm run dev        # ontwikkelserver
npm run valideer   # inhoud in /content controleren
npm test           # unittests
npm run e2e        # end-to-endtests (desktop, iPhone- en Android-formaat, PDF)
npm run build      # valideert eerst de inhoud, bouwt daarna naar /dist
```

## Inhoud

Alle klinische inhoud staat in `/content`, los van de code:

- `oefeningen/<id>.json`: één bestand per oefening (bestandsnaam = id), met de regio('s) waar de oefening bij hoort
- `aandoeningen/<id>.json`: één fiche per aandoening, met de regio en de fasen
- `referenties.json`: alle referenties
- `lijsten.json`: de regio's (in de volgorde van de app) en de toegelaten waarden voor doel en materiaal

Een oefening in een fiche moet bij de regio van die fiche horen; de validatie controleert dat. Een nieuwe regio voeg je toe in `lijsten.json`, met een eigen kleur in `src/index.css` (`.regio-<id>`).

Een build met ongeldige inhoud stopt met een foutmelding.

### Status en goedkeuring

| status | betekenis |
|---|---|
| `voorbeeld` | testdata, nooit voor patiënten |
| `te controleren` | nog niet goedgekeurd door de kinesist (zichtbaar label) |
| `goedgekeurd` | goedgekeurd: zet ook `goedgekeurdOp` (JJJJ-MM-DD) |

Alleen de kinesist zet iets op `goedgekeurd`. Een referentie krijgt `geverifieerd: true` pas na controle van DOI of PMID aan de bron, met `geverifieerdOp`.
De pagina **Nakijken** in de app toont alles wat nog open staat. Het tabblad verschijnt alleen als er iets na te kijken is.

## Privacy

- Het schema zit gecomprimeerd in het deel van de link na `#`. Dat deel wordt nooit naar een server gestuurd.
- Een schema bevat geen naam, datum of aandoening. Vrije tekst wordt gecontroleerd op datums, pijnscores, leeftijden, aansprekingen, diagnoses, lange nummers en e-mailadressen. Bij een treffer kan het schema niet gedeeld worden.
- Het concept in de schemabouwer staat alleen in het geopende tabblad (sessionStorage).
- Sjablonen staan alleen op het toestel van de kinesist (localStorage van de browser). De naam wordt gecontroleerd zoals de vrije tekst; een sjabloon bevat dezelfde code als de patiëntlink.
- Opent de kinesist de patiëntweergave of de PDF vanuit de schemabouwer, dan verschijnt een balk "Terug naar schema". Die informatie zit in de browsergeschiedenis, niet in de link: een patiënt ziet de balk nooit.
- De PDF's worden in de browser gemaakt (Afdrukken / Opslaan als PDF). De app stuurt ze nergens naartoe en bewaart ze niet.
- De onderbouwing noemt geen aandoening, maar de titels van de referenties kunnen die wel laten vermoeden. Bewuste keuze van de kinesist (2026-12-06): zo laten, de PDF blijft lokaal.

## Publiceren

Elke push naar `main` wordt getest en daarna gepubliceerd op GitHub Pages (`.github/workflows/publiceer.yml`).
Eenmalig instellen: repository → Settings → Pages → Source: **GitHub Actions**.
