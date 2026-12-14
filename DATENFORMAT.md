# Datenformat `womo-reisen.json` (Dropbox, App-Ordner Wohnmobil-Checkliste)

**Ab V40.** Nur die App führt bestätigte Benutzeraktionen und den Import getrennter Bewertungspakete mit Dropbox-Revisionsprüfung aus. Work und manueller Chat schreiben ausschließlich neue Bewertungspakete gemäß KI-BEWERTUNGEN.md. Sie ändern niemals die Hauptdatei.

Das Reiseformat bleibt v1. Optional verwaltet die App auf Dokumentebene `appliedOps` als begrenzte Liste quittierter Aktionskennungen. Hinzu kommen bei Bedarf `history[].decisions`, `reviews[].replacedBy`, `done.route`, `done.reversed`, `done.checkRoute` und `archivedComments` der Reise. Diese Verwaltungsfelder nicht in KI-Pakete aufnehmen. Lokale Aktionen, Ausgangswerte und ungelöste Konflikte liegen im gemeinsamen lokalen Datensatz `wreisen.state40`. Unklare Altaktionen aus V39 werden zur Prüfung zurückgehalten.

Die App wählt keine ausgeschlossenen Plätze. Feste Buchungen schützen auch das Ankunftsdatum. Benannte Altvorschläge benötigen für Änderungen eine gültige Basis und eine Bestätigung. Neue Verbindungen brauchen passende `legIn`- bzw. `homeLeg`-Daten, andernfalls bleiben die Werte offen. Bei geänderten Fahrten auch alle betroffenen Folgefahrten prüfen.

```jsonc
{
  "v": 1,
  "profile": {
    "criteria": [{ "k": "sanitaer", "label": "Gute Sanitäranlagen", "group": "Campingplatz", "hint": "optional", "off"?: true (standardmäßig aus) }],
    "weights": { "sanitaer": 9, "laerm": -3 },          // −10…10, negativ = Abzug, 0 = egal
    "info": [{ "title": "WoMo", "lines": ["…"] }],        // Reiter im Stammprofil (Texte)
    "home": { "name": "Zuhause", "address", "lat", "lon" } // Start und Ende jeder Route
  },
  "order": ["t-…"],
  "trips": {
    "t-…": {
      "name": "Baltikum", "period": "Juni/Juli 2027", "start": "2027-06-07",   // start optional; Daten ergeben sich aus den Nächten
      "notes": "Freitext",
      "weights": { "wasser": 9 },                          // Abweichungen nur für diese Reise
      "crit": { "oepnv": true, "wlan": false },            // Kriterien pro Reise ein-/ausschalten (überschreibt criteria[].off); aus = zählt nicht in die Noten
      "home"?: { "name", "address", "lat", "lon" },        // abweichender Start/Ende nur für diese Reise
      "homeLeg"?: { "km", "h", "toll"?, "warn"?, "note"? }, // Rückfahrt von der letzten Station nach Hause
      "inbox": [{ "id", "who": "J|A", "text", "file"?, "ts", "status": "neu|bewertet", "review"?: "r-…", "re"?: "r-…" (Gegenvorschlag zu dieser Bewertung) }],
      "reviews": [{
        "id": "r-…", "title", "who": "J|A" (Vorschlag von), "ts",
        "verdict": "lohnt|knapp|nein", "fit": 8.0, "rules": "Regeln ✓",
        "noteBefore": 7.9, "noteAfter": 8.1, "cost": "+EUR 60,-",
        "summary", "facts": ["✓ …", "⚠ …", "→ …"], "recommendation", "sources": [{ "title", "url" }],
        "options": [{ "k": "A", "title", "effect", "note", "rec": true, "ops": [ /* Routen-Operationen, s. u. */ ] }],
        "votes": { "J": "A", "A": "A" }, "comments": [{ "id", "who", "text", "ts" }],
        "done": { "k", "who", "ts" }                      // gesetzt von der App beim Übernehmen
      }],
      "stations": [{
        "id": "s-…", "name", "nights": 3, "ort": "offen|ok|optional", "status": "offen|fav|fest" (Campingplatz), "chosen": "c-…|null",
        "lat"?, "lon"?, "cc"? (Ländercode, z. B. "SE" – sonst aus Koordinaten), "note"?, "tags": ["Zwischenstopp", "+Info (blau)", "!Hinweis (gelb)"],
        "legIn": { "km", "h", "toll"?, "warn": true|false, "note"? },   // Etappe von der vorigen Station hierher
        "candidates": [{
          "id": "c-…", "name", "place", "lat", "lon", "price" (EUR/Nacht),
          "scores": { "sanitaer": 8, … },                 // 0–10 je Kriterium; bei Abzugs-Kriterien = Stärke des Mangels
          "hardFail"?: true, "clarify"?: ["Hundeerlaubnis anfragen"], "checks": ["✓ Hunde", "? Waschmaschine", "✗ …"],
          "summary", "links": [{ "title", "url" }], "comments": [{ "id", "who": "J|A|C", "text", "ts" }], "dropped"?: true
        }]
      }],
      "history": [{ "id", "ts", "who", "title", "lines": [], "stations": [/* Stand danach */], "weights": {} }]
    }
  }
}
```

**Routen-Operationen** in `options[].ops`: `insert {after, station}`, `remove {id}`, `replace {id, station}`, `patch {id, patch}`, `nights {id, n}`, `choose {id, cand}`, `addCand {id, cand}`, `weight {key, val}`, `homeLeg {leg}` (Rückfahrt setzen).

**Manuelles Verschieben ab V34:** App-Operation `moveStation` mit Stations-ID, Richtung (-1/+1) und erwarteter Nachbar-ID. Tausch nur bei übereinstimmendem Nachbarn; vorheriger Stand im Verlauf. Betroffene legIn bzw. homeLeg werden ohne alte km/h mit Hinweis „Reihenfolge geändert – KI-Assistent rechnet neu“ markiert. Nicht als KI-Paketoperation zulässig.

**Lokale Campingplatzübernahme V36:** Bei eindeutig benannter und durch vorhandene Quellen gestützter Campingplatzalternative ohne ops ergänzt ausschließlich die menschliche decide-Operation einen ausgewählten Kandidaten oder eine neue Station. IDs sind aus der Entscheidung deterministisch abgeleitet; fehlende Werte bleiben offen. Neue Station vor genanntem Vergleichsort oder am Ende, vorläufig eine Nacht. Betroffene Etappen werden zur Neuberechnung vorgemerkt. Keine neue KI-Paketoperation.

**Position und Kartenlage (V37):** Menschliche App-Operation `stationPlacement` mit aktueller Stationsreihenfolge, gewählter Kandidaten-ID, Zielposition (vor Stations-ID oder null = Ende) und optionalem Koordinatenpaar. Betroffene Etappen werden neu gerechnet; keine KI-Paketoperation.

**Erster Routenvorschlag (V38):** Beim Anlegen einer Reise mit App-Operation `addTrip` und `plan:true` entsteht atomar der offene Eingang `in-plan-<Reise-ID>`. Die App erkennt außerdem fehlende Kartenlagen, Preise, Bewertungen und Etappen aus dem aktuellen Zustand; kein separater dauerhafter Eingang für jede Datenlücke.

**Zuhause:** Jede Route beginnt und endet am Zuhause (`trip.home`, sonst `profile.home`). `legIn` der ersten Station ist die Hinfahrt ab Zuhause, `homeLeg` die Rückfahrt. Alternativen mit Routenvorschlag setzen immer auch `homeLeg`.

**Noten:** Kandidat = (Σ w·s für w>0 − Σ |w|·s für w<0) / Σ w>0, begrenzt auf 0–10. Tour-Note = nach Nächten gewichteter Schnitt der gewählten (sonst besten) Kandidaten.

## Historische Arbeitsweise Claude („Bitte Eingang verarbeiten“) · für aktuelle Abläufe gilt KI-BEWERTUNGEN.md

1. Datei frisch lesen. Bearbeiten: Einträge mit `status: "neu"`, unbeantwortete Kommentare (letzter nicht von `C`), **Stationen ohne Campingplatz-Kandidaten** (konkrete Plätze vorschlagen; passt die Route grob nicht zum Zeitraum, vollständigen Routenvorschlag als Bewertung anlegen) und Etappen mit „rechnet … neu“. Die App graut „Claude anstoßen“ aus, wenn nichts davon ansteht.
2. Je Eintrag (oder sinnvoll zusammengefasst) prüfen: Fakten, harte Regeln aus dem Stammprofil, Note, **lohnt der Einbau?**, Auswirkungen (Strecke, Nächte, Termine, Kosten, Tour-Note vorher/nachher), Alternativen A–D mit `ops`, Empfehlung.
3. Gegenvorschläge (`re` gesetzt) in der genannten Bewertung als neue Alternative(n) E, F … mit `ops` ergänzen oder eine neue Bewertung anlegen. Sonst: Review anlegen, Eintrag auf `bewertet` setzen und `review` verknüpfen. Kandidaten/Kommentare ergänzen, Rückfragen (`comments` mit `who: "C"`) beantworten.
4. **Kriterien pro Reise:** Nur eingeschaltete Kriterien bewerten (Stammprofil-Standard, überschrieben durch `trip.crit`) und dafür `scores` liefern – z. B. `oepnv` (Bus/Bahn am Platz) nur, wo eingeschaltet. Gewichte = `trip.weights` vor `profile.weights`.
5. **Quellen:** PiNCAMP (ADAC) ist der bevorzugte Campingführer – je Platz zuerst die PiNCAMP-Seite prüfen und als ersten Link eintragen (ADAC-Note, Ausstattung, Hunde); andere Seiten (camping.info, Campercontact, park4night …) nur ergänzend. Eingänge mit PiNCAMP-Link oder -Screenshot direkt dort nachschlagen.
6. **Hunde:** Reist der Hund mit, sind Plätze mit bestätigtem Hundeverbot tabu (`hardFail: true`). Unklare oder widersprüchliche Angaben **nicht** ausschließen, sondern als `clarify` („Hundeerlaubnis anfragen“) markieren – der Platz bleibt im Rennen, bis Jörg/Anne ihn in der App als geklärt markieren oder verwerfen. Gleiches gilt für andere offene Muss-Fragen (z. B. Zufahrt).
7. **Nichts an der Route selbst ändern** – Änderungen nur als Alternativen; entschieden wird in der App. Als `fest` markierte Stationen und Orte mit `ort: "ok"` (bestätigt) nie anfassen oder zum Streichen vorschlagen; `optional` darf als Kürzungsvorschlag genannt werden. Etappen mit Hinweis „rechnet … neu“ (nach Entfernen eines Orts) beim nächsten Lauf als Bewertung mit korrigierten `legIn`/`homeLeg` vorschlagen.
8. Vor dem Schreiben Bescheid geben, was eingetragen wird.


**V39:** Vollständig leere Reisen ohne `initialPlanRequested` erhalten beim Abgleich einmalig über `repairInitialPlan` den Planungsauftrag; Marker bleibt auch nach bewusstem Löschen erhalten. Konflikt-Replay schützt vorhandene Daten.
