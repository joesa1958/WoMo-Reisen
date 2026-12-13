# WoMo-Reisen – verbindlicher Projektstatus

Stand: 2026-12-13

## Aktueller Arbeitsstand

- **V30:** Programmänderungen auf GitHub gespeichert; Syntax, kopierter Auftrag und Cache-Versionsnummer geprüft. Veröffentlichung und iPhone-Test noch offen.
- Referenzcommit V30: `7b3ac873dd546994eccff2bab8bb3c3b7440b619`.
- Änderung: „ChatGPT anstoßen“ kopiert einen eigenständigen Bewertungsauftrag mit Projektname, Repository, Projektstatus, Versionsprüfung, Arbeitsanweisungen und Dropbox-Datenquelle. Ein neuer Chat kann sich selbst einlesen. Einfügen und Senden bleiben manuell; die Projektwahl wird nicht erzwungen.
- Keine Reisedaten, Bewertungslogik oder Automatik-Zeitplanung geändert.

## Letzter auf dem iPhone bestätigter Arbeitsstand

- App-Version: **29** (GitHub `main`, `version.json` und `app.js` stimmen überein).
- Referenzcommit der Anwendung: `a78a7edf58f8aa605b9b8be1b23e9969736be0cc`.
- Veröffentlichung über GitHub Pages: für diesen Commit erfolgreich bestätigt.
- Erster vollständiger Test auf dem iPhone: vom Nutzer als erfolgreich bestätigt; die dazugehörige Testreise wurde anschließend absichtlich gelöscht.
- Nächster Schritt: weitere bestehende Testplanung mit manuellem Anstoß und anschließend erneutem zeitgesteuertem Durchlauf erproben. Konkrete Reisedaten bleiben ausschließlich in Dropbox.
- Testbetrieb: Zeitpunkt der bestehenden täglichen ChatGPT-Aufgabe kann für schnelle Entwicklungstests vorverlegt werden. Stand 2026-12-13: 12:00 Uhr (Europe/Berlin); regulärer Abendtermin erst nach Abschluss der Tests wieder festlegen. Tatsächlichen Zeitplan stets in der Aufgabe prüfen.

## Verbindliches Funktionsprinzip

- Zwei gleichberechtigte Auslöser: manueller Knopf „ChatGPT anstoßen“ und tägliche automatische Prüfung.
- KI recherchiert und bewertet offene Eingänge, erste Entwürfe, Gegenvorschläge, Rückfragen, fehlende Plätze und neu zu berechnende Etappen.
- Direkte Dropbox-Verbindung ohne laufenden Mac und ohne separat abgerechnete KI-API.
- Ergebnisse ausschließlich als separate, validierte Bewertungspakete in Dropbox. Keine direkte Änderung der Hauptdatei, Route, Stimmen oder Entscheidungen durch die KI.
- Die App übernimmt neue Pakete beim Öffnen bzw. Zurückkehren automatisch; manuelle Übernahme bleibt möglich.
- Bei offenem Gegenvorschlag sind die alten Alternativen gesperrt. Die neue Bewertung ersetzt sie für die Entscheidung; die Historie bleibt erhalten.
- „Vorschlagen“ ist keine Entscheidung. Erst „Entscheiden“ führt die hinterlegten Routenoperationen aus. Leere Operationen bedeuten bewusst keine Routenänderung.
- Bereits importierte, anderweitig bearbeitete oder nicht mehr passende Pakete sind korrekt zu behandeln; die Basisprüfung und der Konfliktschutz bleiben erhalten.
- Testplanungen sind keine festgelegten Reiseziele. Ausschließlich die Nutzer treffen Reiseentscheidungen.

## Belegte Meilensteine

| Version / Zeitpunkt | Ergebnis |
|---|---|
| V24 | Validiertes Format für getrennte KI-Bewertungspakete |
| V25 | Automatische Übernahme beim Öffnen, Neu-Kennzeichnung und sichtbarer Importstatus |
| V26 | Entscheidungssperre bei Gegenvorschlägen; ersetzte Bewertungen bleiben als Historie erhalten |
| V29 | Letzter auf dem iPhone bestätigter Arbeitsstand; weitere Korrekturen sind im Git-Verlauf nachvollziehbar |
| V30 | Eigenständiger manueller ChatGPT-Auftrag; technische Prüfung erfolgreich, Veröffentlichung und Praxistest offen |
| 2026-12-13, 12:00 | Zeitgesteuerter Testlauf ausgeführt; neues Bewertungspaket um 12:04 Uhr nachweislich in Dropbox gespeichert; anschließender App-Test vom Nutzer bestätigt |

## Offene Prüfungen

- V30: Veröffentlichung prüfen; auf dem iPhone neuen Auftrag über „ChatGPT anstoßen“ kopieren, einfügen und auf eigenständiges Einlesen prüfen.

- Weitere Testfälle einschließlich echter Routenoperationen, mehrerer aufeinanderfolgender Gegenvorschläge und Abgleich zwischen beiden iPhones.
- Manuelle Auslösung und zeitgesteuerte Auslösung getrennt testen.
- Regulären Zeitplan erst nach erfolgreicher Testphase wieder festlegen.
- Keine unnötigen neuen Bewertungsdateien für bereits bearbeitete Anliegen.

## Verbindliche Arbeitsweise für Chat und Work

1. Vor jeder projektbezogenen Bearbeitung diese Datei, `version.json` und den aktuellen Commit auf `main` lesen. Bei Bewertungsaufträgen zusätzlich `KI-BEWERTUNGEN.md`, `DATENFORMAT.md`, relevante aktuelle Programmfunktionen und die frischen Dropbox-Daten lesen.
2. Tatsächlicher Programmstand und bestätigte Testergebnisse haben Vorrang vor früheren Chats. Bei Abweichungen die Ursache klären, niemals eine ältere Fassung blind überschreiben.
3. Vor jeder Programmänderung nochmals den Branch-Stand prüfen; vorhandene Änderungen anderer Sitzungen erhalten. Keine parallelen Änderungen an denselben Programmdateien ohne Abstimmung.
4. Nach jeder Entwicklungsänderung oder relevantem Test diesen Status aktualisieren: Datum, Version, Commit, Änderung, Testnachweis, offene Punkte, nächster Schritt. Reine tägliche Bewertungsdurchläufe verändern den Programmstand nicht.
5. „Implementiert“, „technisch getestet“, „veröffentlicht“ und „auf dem echten iPhone bestätigt“ strikt unterscheiden.
6. Bei Wechsel zwischen Chat und Work den aktuellen Status lesen und ohne erneute Grundsatzdiskussion fortsetzen. Innerhalb des zugehörigen Projekts bleiben.
7. Keine personenbezogenen Daten, Zugangsdaten, Reiseinhalte, private Anhänge oder vollständigen Dropbox-Dateien in diesem öffentlichen Repository ablegen. Diese Projektakte enthält nur den technischen Projektstand.

## Referenzen

- [README.md](README.md) – Einstieg und Architektur
- [DATENFORMAT.md](DATENFORMAT.md) – Datenmodell und Routenoperationen
- [KI-BEWERTUNGEN.md](KI-BEWERTUNGEN.md) – Arbeitsauftrag und Paketformat
- [version.json](version.json) – maßgebliche aktuelle Versionsnummer
- [app.js](app.js), [ai-reviews.js](ai-reviews.js) – tatsächliches Programmverhalten

