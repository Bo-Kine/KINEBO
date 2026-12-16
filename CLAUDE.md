# KINEBO / Kineprotocol: versie 1

## Doel
Webapp in het Nederlands, volledig nieuw opgebouwd (geen oude code hergebruiken), met twee delen op één oefenbibliotheek:
1. **Kinesist**: protocolfiches per aandoening, ingedeeld per regio.
2. **Patiënt**: thuisoefenschema dat de kinesist samenstelt en meegeeft.

Versie 1 is alleen voor eigen gebruik.

## Scope
- De app dekt meerdere regio's, van hoofd naar voet, elk duidelijk te onderscheiden (eigen kleur). Uitbreiding goedgekeurd door de kinesist op 2026-12-13
- Een regio verschijnt in de app zodra er een aandoening of oefening voor is
- Klaar en goedgekeurd:
  - Knie: revalidatie na VKB-reconstructie, patellofemorale pijn, knieartrose
  - Elleboog: tenniselleboog (goedgekeurd op 2026-12-09)
- Gepland, in deze volgorde, telkens één blok nakijken voor het volgende begint:
  1. Heup en lies: heupartrose
  2. Enkel en voet: achillespeestendinopathie (midportion en insertie in één fiche), plantaire hielpijn (hielspoor)
  3. Schouder: supraspinatustendinopathie, frozen shoulder, schouderinstabiliteit (eerst alleen conservatief). Supraspinatustendinopathie is op vraag van de kinesist naar voren gehaald (2026-12-16), voor het nakijken van heupartrose
  4. Heup en lies: heupimpingement (FAI-syndroom), liespijn bij sporters (pubalgie, volgens de Doha-indeling)
  5. Lage rug: aspecifieke lage rugpijn (uitstralende pijn alleen als signaal om door te verwijzen of apart te bekijken); Nek: nek-schouderpijn (trapeziussyndroom)
- De term die de kinesist gebruikt, blijft altijd een zoekterm van de fiche
- Oefeningen worden aangevuld per nieuwe aandoening; een oefening kan bij meerdere regio's horen

## Schermen
- Overzicht aandoeningen per regio, met zoekfunctie
- Protocolfiche: onderzoek en testen, rode vlaggen, behandelstrategie per fase, criteria voor progressie, referenties, datum laatste controle
- Oefenbibliotheek met filters (regio, fase, doel, materiaal)
- Schemabouwer: oefeningen kiezen (ook vanuit een fiche), dosering aanpassen, volgorde wijzigen
- Patiëntweergave: leesbaar op gsm, bereikbaar via link of QR-code
- PDF-export: patiëntversie, met de onderbouwing als apart document

## Datamodel
- Oefening: id, naam, regio('s), doel, materiaal, stappen, sets, herhalingen, frequentie, regressie, progressie, foto/video, referentie-ids
- Aandoening: id, naam, regio, testen, rode vlaggen, fasen, referentie-ids, laatst gecontroleerd
- Fase: naam, doelen, interventies, oefening-ids, progressiecriteria
- Schema: oefening-ids met aangepaste dosering en opmerkingen
- Referentie: id, auteurs, titel, tijdschrift, jaar, DOI, PMID, geverifieerd (ja/nee)

## Techniek
- React, TypeScript, Vite
- Inhoud in gevalideerde JSON-bestanden, los van de code
- Geen backend, geen accounts
- Het schema zit gecodeerd in het deel van de link na `#`

## Harde regels
- Geen patiëntgegevens: geen naam, geboortedatum, diagnose van een persoon of pijnscores, ook niet in vrije tekst of links
- De app doet zelf geen behandelvoorstel aan patiënten; de kinesist kiest
- Verzin nooit referenties. Controleer elke referentie (DOI/PMID) aan de bron
- Niet gecontroleerde inhoud krijgt zichtbaar het label "te controleren"
- Klinische inhoud is pas definitief na goedkeuring door de kinesist
- Niets overnemen van Physiotutors, Prehab of andere apps (tekst, beeld, video, programma's)

## Werkwijze
1. Toon eerst een plan en wacht op akkoord
2. Bouw datamodel en schermen met duidelijk gemarkeerde voorbeelddata
3. Werk daarna één aandoening volledig uit (patellofemorale pijn) en laat die nakijken
4. Pas dan de andere twee
5. Werk zuinig: gebruik subagents alleen waar het echt tijd of tokens bespaart
6. Test na elke stap, ook de weergave op gsm en de PDF
