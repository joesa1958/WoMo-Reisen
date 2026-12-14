# WoMo-Reisen – verbindlicher Projektstatus

Stand: 2026-12-14

## Aktueller Stand · V41 · KI-Abgleich · 14.12.2026

- „Bericht zurücksetzen“ entfernt den letzten Importbericht auf diesem Gerät. Es gibt keinen Schreib- oder Löschzugriff auf Dropbox durch diese Aktion. Bewertungsdateien, Entscheidungen, Entwürfe, Synchronisation und Work-Zeitplan bleiben erhalten.
- Der Import unterscheidet fehlende Reise-IDs nach erfolgreichem Hauptabgleich von echten Importfehlern. Pakete zu fehlenden Reisen werden für diesen Durchlauf ausgelassen und bei Wiederherstellung wieder geprüft. Kein Abgleich über Reisenamen. Bei manueller Prüfung zeigt die App die Anzahl übersprungener Dateien. Automatische Prüfungen ohne neue Übernahmen, Fehler oder Aufschub hinterlassen keine Berichtskarte.
- Syntax und 48 fachliche Prüffälle (17 bestehende Importfälle und 31 weitere Node-Fälle) erfolgreich. WebKit und Chromium mit je 12 Ansichten und fünf Breiten erfolgreich. Der neue Browsertest kontrolliert, dass Zurücksetzen nur den Bericht entfernt und keine Anfrage auslöst. Künstliche Testdaten, kein produktiver Login und kein kostenpflichtiger Aufruf. Echter iPhone-Test offen.

## Historischer Stand · V40 · Datensicherheit und Routenkonsistenz · 14.12.2026

**Programmstand** [5848041](https://github.com/joesa1958/WoMo-Reisen/commit/58480411cb31e4fde19053edee68e7a4ee1839d6) · **gesicherte Referenz** [V39, e9bfa8c](https://github.com/joesa1958/WoMo-Reisen/tree/referenz/v39-e9bfa8c) · [Prüfbefunde V39](QUALITAETSPRUEFUNG.md)

**Veröffentlicht und live geprüft am 14.12.2026.** [Freigabe ba45a84](https://github.com/joesa1958/WoMo-Reisen/commit/ba45a845930438310fc603353425111124628be7) auf main, GitHub Pages „pages build and deployment“ erfolgreich. Nach Abschluss HTML, beide Skripte, CSS und version.json live bytegleich mit der getesteten Fassung. Öffentlicher Einstieg in WebKit mit HTTP 200 und tatsächlich geladener Version 40 bei 390 CSS-Pixeln. Keine produktive Dropbox-Anmeldung im Browsertest.

V40 bündelt die folgenden fünf Entwicklungsstufen. Alle wurden vor der gemeinsamen Freigabe mit künstlichen Daten getestet. Keine Änderung an Worker, API-Budget oder Work-Auftrag. Keine neue kostenpflichtige Anfrage. Produktive Daten wurden nur lesend für eine private Kompatibilitätsprüfung verwendet. Die automatische Aufgabe wurde nur eingesehen. Ein aktiver WoMo-Auftrag, unverändert täglich 10 Uhr Europe/Berlin, nächster Termin bei Prüfung 15.12.2026. Dieser Lauf und seine Übernahme bleiben separat nachzuweisen.

| Stufe | Geprüfte Änderungen | Ergebnis der jeweiligen Zwischenprüfung |
|---|---|---|
| 1 · P1-1/2, P2-01/02/03/11 | Ein atomarer lokaler Stand statt vier getrennter Datenstände, Speicherfehler sichtbar, Ablauf der Anmeldung erhält Warteschlange, Abmeldung mit offenen Aktionen gesperrt. Frische Daten mit zugehöriger Revision vor Schreiben, Zielwert statt Umschalten, Wiederholungsschutz, Fehler nach vier Konflikten, Schutz bearbeiteter Formulare. | 17 vorhandene + 7 neue Fälle, WebKit |
| 2 · P1-3 | Vergleich betroffener Felder, automatische Zusammenführung unabhängiger Eingaben, persistente Konflikte und bewusste Auswahl. Bei schwierigen Fällen Sicherung und erneute Prüfung statt erzwungener Übernahme. | 17 + 11, WebKit |
| 3 · P1-4, P2-05 | Vorherstand auch beim ersten Eingriff, Schutz fester Plätze und ihrer Termine sowie bestätigter Orte, Rücknahme markiert zurückgesetzte Entscheidungen, spätere Platzkommentare bleiben verfügbar, Nachfolgebeziehung bleibt nach Löschung des Eingangs bestehen. | 17 + 15, WebKit |
| 4 · P1-5/6, P2-04 | Ausschlüsse bei Auswahl, Paket, Karte und Summen vereinheitlicht. Keine Tour-Note bei verletztem Ausschluss. Typen, Koordinaten und IDs strenger geprüft. Keine routenwirksame Altentscheidung ohne gesicherte aktuelle Basis. | 17 + 18, WebKit |
| 5 · P1-7, Teilaspekte P2-06/07/08 | Verbindungen einschließlich Rückfahrt anhand beider Endpunkte prüfen. Alte Werte nach Änderung verwerfen. Plausibilitätswarnung über Neuberechnung bei positiver Strecke ohne Zeit oder über 180 km/h Durchschnitt. Unbekannte Maut, Teilnoten, Tageshalte und ungültige Datumsangaben behandelt. | 17 + 23, WebKit |
| 6 · Gesamtprüfung | Zusätzliche Fälle für Kontowechsel, defekte Hauptdaten, Teilkonflikt, V39-Übernahme, Erstplanung und erneuten Paketimport nach simuliertem Uploadfehler. | **17 + 29 = 46 erfolgreich**. Chromium und WebKit, je 12 Ansichten bei 320/390/430/820/1440 CSS-Pixeln. |

### Wiederholbare Prüfungen

- Node 24, aus dem Repository-Stamm: `node --check app.js`, `node --check ai-reviews.js`, `node --test tests/*.test.cjs`. Die frühere Testdatei meldet 17 Einzelprüfungen innerhalb eines Node-Testeintrags. Daher 30 Einträge im zusammengefassten Testlauf.
- [Browserprüfung](tests/browser.py) mit Python und Playwright, installierte Browser vorausgesetzt. `python tests/browser.py` und `ENGINE=chromium python tests/browser.py`. Bei Bedarf `BROWSER_PATH` setzen. Eigene Browserprofile, alle externen Anfragen blockiert. Lokale Leaflet-Dateien sind optional für die zusätzliche Karteninitialisierung. Die Veröffentlichungskopie bestand beide Durchläufe auch ohne sie.
- [Fehler- und Konflikttests](tests/quality.test.cjs) und [künstliche Daten](tests/fixtures.js). Geprüft wurde auch eine verlorene Serverantwort nach bereits erfolgtem Speichern. Der Paket-Uploadtest mit künstlichem API-Ergebnis brauchte nur eine simulierte Modellanforderung.
- Die private Kompatibilitätsprüfung mit einer frisch gelesenen Kopie ergab gleiche Werte von `AiReviews.basis` für alle vorhandenen Reisen unter V39 und V40 und erfolgreiche Erzeugung der Ansichten. Die Daten selbst gehören ausdrücklich nicht ins Repository.

### Umstieg und Rückkehr

Beide Geräte vor paralleler Bearbeitung auf Version 40 bringen. Offene Eingaben vorher speichern. Bei einem Konflikt beide Werte lesen und zuerst sichern. Bei geschützten Änderungen kann die App die unsichere Übernahme verweigern. Lokale Konflikte sind nur auf dem betroffenen Gerät verfügbar. Eine feste Markierung bewusst lösen, bevor der gebuchte Platz oder seine Termine geändert werden. Dies ändert keine externe Buchung.

V39 bleibt auf dem Referenzzweig und unter dem vollständigen Commit `e9bfa8c515f240912824eb57c24b7d1acb5b16b3` erhalten. Für einen Rückbau zuerst alle V40-Warteschlangen und Konflikte prüfen und privat sichern. V39 kennt den neuen lokalen Speicher nicht. Die geprüften Programmdateien aus dem Referenzstand in einem neuen Commit wiederherstellen und für bereits aktualisierte Geräte eine höhere Auslieferungsnummer mit passenden Cache-Parametern vergeben. Kein Zurücksetzen des Hauptzweigs, keine automatische Rücksicherung der Reisedatei. Einen unveränderten V39-Stand bei Bedarf zunächst isoliert testen.

### Grenzen und offene Entscheidungen

- Die sieben P1-Reproduktionen aus dem Bericht sind im Testbestand abgesichert. Ein echtes Gerätepaar, Home-Bildschirm-Safari, Dropbox-Neuanmeldung und der Betrieb bei Netzwechsel sind noch nicht auf Endgeräten bestätigt. Die Versionsdatei ersetzt keinen Endgerätetest.
- Der lokale Speicher bleibt begrenzt. Ein fehlgeschlagener Schreibvorgang wird sichtbar und lässt den letzten vollständigen Stand intakt. Keine Zusage für vom Betriebssystem gelöschte Websitedaten. Ein Bearbeitungsfenster je Gerät verwenden. Ein erkannter fremder Fensterstand stoppt die Speicherung. Historie maximal 60 Stände, Wiederholungsschutz für die letzten 512 bestätigten Operationskennungen. Alte Verläufe können fehlende Vorversionen nicht nachträglich erzeugen.
- P2-04 betrifft hier die geprüften Strukturfehler, keine universelle Reparatur beliebiger Altdateien. Bestätigte Konflikte bei alten Buchungen manuell klären. Keine automatische Rückrechnung alter Fahrten ohne Vorherzustand, keine Straßenrouting-Engine. Gelieferte neue Etappenwerte bleiben inhaltlich zu verifizieren.
- Zur Besprechung bleiben Zielnächte bzw. Rückkehrdatum, die Gewichtung unvollständiger Bewertungen und persönlicher Präferenzen sowie eine umfangreichere Bedienänderung. Keine neue Abstimmungsregel. Weitere unabhängige P2-Themen aus dem Bericht bleiben offen, insbesondere Profilpflege, API-Gleichwertigkeit, geräteübergreifende Kostenkontrolle, Dokumentationsbereinigung, Datenschutz und gezielte Ergänzung von Platzdaten. Die frühere Installationsvorlage 4a ist nicht zur Einrichtung eines zweiten Zeitplans zu verwenden.

## Historischer Stand · V39 · Qualitätsprüfung 14.12.2026

- [Vollständiger Prüfbericht mit Prioritäten und Testprotokoll](QUALITAETSPRUEFUNG.md) zum Stand [3b4dcfe](https://github.com/joesa1958/WoMo-Reisen/commit/3b4dcfeada8ba2e4f5c146311e4720bf2631d9a3). Reiner Analyse- und Dokumentationsstand. Keine Fehlerbehebung beschlossen oder umgesetzt.
- GitHub Pages V39 online in Chromium und WebKit geöffnet. HTML, CSS, beide JS-Dateien, Manifest und Version bytegleich mit main. Syntax und 17 vorhandene Prüffälle erfolgreich. Zusätzlich isolierte Funktions-, Browser-, Rechen- und Konflikttests mit künstlichen Daten. Kein neuer Test auf echten Apple-Geräten.
- Sieben P1-Befunde betreffen offene Änderungen bei Anmelde- und Speicherfehlern, konkurrierende Bearbeitung, Rücknahme, ausgeschlossene Plätze, veraltete Entscheidungen und überholte Etappen. Nachweise aus Simulationen sind keine Meldung über einen produktiven Datenverlust.
- Lokaler Worker V2.2 mit simuliertem Modell und lokaler Datenbank geprüft. Ausführbare Operationen abgelehnt. Allgemeiner Live-Gesundheitscheck bestätigt keine WoMo-Version. Keine kostenpflichtige Anfrage.
- Maßgeblich ist der lesend bestätigte Work-Zeitplan täglich 10 Uhr Europe/Berlin ab 15.12.2026. Ältere Zeitangaben sind historisch. Erfolgreicher einmaliger Schreibtest und interaktiver Pakettest bleiben vom noch ausstehenden Regelbetrieb getrennt. Keine Änderungen an Zeitplänen, App, Worker oder produktiven Daten.
- Nächster Schritt ist die gemeinsame Besprechung. Empfehlung zuerst Datenerhalt und Konfliktverhalten vereinbaren, danach Rücknahme, Pflichtbedingungen und Routenkonsistenz. Umsetzung erst nach Entscheidung. Die alte Einrichtung in INSTALLATION.md Abschnitt 4a ist kein aktueller Arbeitsauftrag.

## Work-Cloud-Prüfung 14.12.2026 · V39 · main df492c6

- Der einmalige Zeitlauf im neuen Work-Kontext wurde als completed protokolliert. Eine neutrale JSON-Prüfdatei war anschließend im Zielordner vorhanden und wurde unabhängig zurückgelesen. Der zuvor fehlgeschlagene Morgenlauf bleibt ungeklärt.
- Interaktiver Work-Test mit aktuellem main und frischen Daten erfolgreich. Echtes Paket nach ensure und AiReviews.basis erzeugt, Import auf Kopie, duplicate, unveränderte Route und Entscheidungen, Konflikt bei veränderter Basis, aiImport-Replay sowie alle Optionen über applyOp und tourInfo geprüft. Upload per dropbox_upload_file mit absolutem Cloud-Pfad, Abschluss per dropbox_check_upload_file_status, Rücklesen und erneuter Import erfolgreich. dropbox_fetch lieferte ein zusätzliches LF nach der bestätigten Dateigröße. JSON identisch und alle Bytes bis zur gemeldeten Größe identisch.
- Ein separater zweiter Prüftermin hatte bei der Kontrolle keinen protokollierten Start. run_now lieferte inline_run. Die erfolgreiche Wiederholung im Chat ist kein Nachweis eines weiteren Zeitlaufs. Dieser Zusatztest ist pausiert.
- Den erfolgreichen Work-Schreibtest auf täglichen Bewertungsauftrag umgestellt, 10 Uhr Europe/Berlin ab 15.12.2026. Nur ein aktiver WoMo-Zeitplan. Altaufgabe pausiert. Keine separate KI-API. Nächster Nachweis: tatsächlicher regulärer Zeitlauf, bei unveränderter Basis und bereits abgedecktem Auftrag kein neues Paket. Keine Aussage über die Übernahme dieses Pakets auf einem Endgerät. Keine Änderung der App oder des Workers.

## Verbindliches API-Ziel nach V38
- Alle drei Bewertungswege sollen dieselbe fachliche Leistungsfähigkeit besitzen: erste vollständige Routenplanung, Recherche, Rückfragen, Gegenvorschläge, Anhänge, Datenlücken und Etappen einschließlich Rückfahrt, strukturierte Routenoperationen. Ausschließlich Auslösung und Abrechnung unterscheiden sich. Keine künstliche Beschränkung auf Texte oder reine Empfehlungen.
- Erneute Prüfung der lokal vorliegenden Worker-Quelldatei V2.2 bestätigt: WOMO_RULES schreibt ausdrücklich leere ops vor; serverseitiger Antwortvalidator verwirft jede nichtleere ops-Liste. Außerdem feste Obergrenzen von drei Web-Tool-Aufrufen, 6000 Ausgabetokens, 60 KB Kontext, 90 Sekunden; App höchstens zehn offene Textaufträge, keine replies. Diese Pilotgrenzen insbesondere für eine komplette Reise nicht als Zielzustand übernehmen. Worker-Datei und tatsächlich laufende Version nicht erneut live abgeglichen.
- Nächste integrierte Entwicklungsstufe: Worker und App zusammen weiterentwickeln, gemeinsame Paketvalidierung und vollständige Aufgabenabdeckung, bedarfsgerechte Recherche/Verarbeitung innerhalb des genehmigten Kostenrahmens. Kleine und umfangreiche Aufträge unterscheiden; keine unbemerkten Teilresultate als vollständig markieren. GutEssen-Endpunkte unverändert lassen. Keine zusätzliche kostenpflichtige Anfrage ohne bewussten Start. Schutz bestehender Entscheidungen, Buchungen, Zugangsdaten, Budget und Dropbox-Konflikten bleibt erhalten.
- Akzeptanz: neue Reise als vollständiger, ausführbarer Routenvorschlag; Antwort auf Rückfrage; Datenlücken des bereits gewählten Platzes und Etappen ergänzen, ohne die Wahl zu ändern; Entscheidung übernimmt tatsächliche Route inkl. GPS und Quellen. End-to-End prüfen, bevor Gleichwertigkeit behauptet wird. V38 bleibt bis dahin unverändert. Kein Worker-Deployment oder Programmänderung im Zuge dieser Dokumentation.

## Automatik-Praxistest 14.12.2026, 10 Uhr – fehlgeschlagen
- Um 11:33 Uhr Status der bestehenden täglichen Aufgabe „WoMo-Reisen automatisch bewerten“ (10 Uhr Europe/Berlin) geprüft. Lauf vorgesehen für 14.12. 10 Uhr, laut Protokoll begonnen 09:57:13,949 MEZ, beendet 09:57:15,201 MEZ, Status failed; keine Chat-Referenz und keine neue Ergebnisnachricht. Aufgabe inzwischen pausiert. Exakter technischer Fehlergrund nicht verfügbar. Auch der Lauf vom 13.12. 16 Uhr scheiterte in rund einer Sekunde; die zwei früheren Cornwall-Testläufe am 13.12. waren erfolgreich. Letztes veröffentlichtes Ergebnis stammt vom früheren Cornwall-Lauf, nicht vom heutigen Test.
- V39 main und Dropbox frisch gelesen: Baltikum mit 0 Stationen, genau einem offenen ersten Planungsauftrag, 0 Bewertungen; ausschließlich die sieben alten Pakete vorhanden. Kein neuer Routenvorschlag gespeichert. App-Anlage/Dropbox-Persistenz funktionieren nachweislich; Fehler des geplanten Starts separat untersuchen, ohne eine App-Ursache auszuschließen, solange keine Detaildiagnose vorliegt.
- Keine Änderung am Worker, an der App, an privaten Reisedaten oder am Zeitplan vorgenommen. Auftrag bleibt als Testfall erhalten; nicht manuell oder per kostenpflichtiger API bearbeiten, sofern nicht ausdrücklich gewünscht. Automatik-Konfiguration und erneuten Test vor weiteren Aussagen zur Zuverlässigkeit prüfen. Die gemeinsam vereinbarte Weiterentwicklung von Worker und App bleibt eigener Arbeitspunkt.

## V39 – Nachholen des ersten Planungsauftrags (13.12.2026)
- Praxistest 20:45: V39 veröffentlicht, neu angelegte Reise erzeugt sichtbar genau einen offenen ersten Planungsauftrag; manueller ChatGPT-Knopf aktiviert. Offener Auftrag zusätzlich read-only in Dropbox bestätigt. Für den nächsten täglichen Lauf als Test belassen; tatsächliche automatische Bewertung noch offen. Alte sieben Bewertungspakete gelöschter Reisen führen zu Meldungen; Archivierung als nächster separater Entwicklungspunkt, keine Löschung vorgenommen.
- iPhone-Hinweis 20:29: neu angelegte Reise ohne Planungsauftrag. Aktuelle Dropbox-Hauptdatei read-only geprüft, tatsächlich eine leere Reise (0 Stationen, 0 Eingänge, 0 Bewertungen); V38 GitHub-Pages-Deployment erfolgreich, laufende Version zum Anlagezeitpunkt nicht bestätigt.
- App ergänzt beim normalen Dropbox-Abgleich einmalig einen ersten Planungsauftrag für vollständig leere Reisen ohne bisherigen Planungsmarker. Neue Anlage setzt Marker atomar, Löschung des automatisch angelegten Auftrags respektiert, vorhandene Eingänge/Stationen/Bewertungen/Verlauf geschützt. Konflikt-Replay prüft Leerzustand erneut, kein doppelter Auftrag. Keine API-Kosten, kein Worker-Update, keine direkte Bearbeitung der privaten Hauptdatei durch ChatGPT.
- Neun isolierte Prüfungen einschließlich Altanlage, Duplikat, bewusster Löschung, Konflikt und bestehender Daten bestanden; Syntax geprüft. Veröffentlichung und realer iPhone-/Dropbox-Abgleich noch offen. V38 Rückfallversion. Gemeinsame Worker-/App-Weiterentwicklung wie vereinbart am Mac separat.

## V38 – automatischer erster Planungsauftrag und fehlende Angaben (13.12.2026)
- Beim Anlegen einer neuen Reise wird zusammen mit der Reise ein eindeutiger offener Textauftrag für einen vollständigen ersten Routenvorschlag angelegt. Aktuelle Reisedaten/Stammprofil lesen, nicht veralteten Zeitraum aus Auftrag kopieren. Keine doppelte Anlage bei Wiederanwendung; bestehende Reisen bleiben unverändert. Damit kann die tägliche ChatGPT-Prüfung und der manuelle Anstoß die Reise ohne zusätzliche Eingabe erkennen. Der kostenpflichtige API-Knopf bleibt manuell; die Ausgabe vollständiger API-Routenoperationen durch den Worker ist noch offen.
- Fehlende Kartenlage (auch genaue Campingplatzlage bei vorhandener Ortskoordinate), Preis, Bewertung, Platz und unberechnete/fehlende Etappen stehen direkt am Routenpunkt, auch kompakt, sowie im Detail. In aiTodo erfasst, einschließlich Rückfahrt. Fehlende oder veraltete km/h nicht als gültige Summen behandeln. Hinweise verschwinden bei vollständigen Angaben. Keine Veränderung getroffener Entscheidungen.
- KI-Arbeitsanweisung ergänzt: bestehende Auswahl erhalten, Lücken bearbeiten, nicht neu entscheiden oder doppelte Vorschläge erzeugen. Automatische Ergänzung direkt in die Hauptdatei ist noch nicht implementiert; Ergänzung über validierte Bewertungsvorschläge. API-Client kann automatische Lückenaufgaben weiterhin nicht selbst abarbeiten (nur Text-/Folgeaufträge). Bestehender Zeitplan unverändert; tatsächlicher nächster automatischer Lauf nicht live bestätigt.
- Zwölf isolierte Prüfungen und Syntax erfolgreich; Veröffentlichung/iPhone-Test offen. V37 bleibt Rückfallversion; keine Änderung privater Reisedaten oder API-Aufruf.

## V37 – zusammengesetzte Ortsnamen und Kartenlage (13.12.2026)
- iPhone-Praxistest V36 20:04/20:05: Campingplatzentscheidung wurde tatsächlich gespeichert, jedoch wegen zusammengesetztem Stationsnamen am Ende statt vor dem Vergleichsort eingefügt. Fehlende Koordinaten führten zur Auslassung auf der Karte. Nutzerhinweis bestätigt Fehler; keine private Reisedatei verändert.
- V37 berücksichtigt eindeutige Teilnamen von durch Schrägstrich getrennten Stationen und Zusätze in Klammern; mehrdeutige Vergleichsorte werden nicht als eindeutiger Treffer behandelt. Neue Stationen mit nicht gelieferten GPS-Daten bleiben unvollständig; keine Koordinaten erfinden. API-Auftrag verlangt nun exakte Stations-ID und verifizierte Koordinaten.
- Stationsansicht „Position und Kartenlage“: Position in einem Schritt auswählen, bei eindeutig identifizierbarer Herkunftsentscheidung passende Vergleichsstation vorauswählen, GPS des ausgewählten Platzes in Dezimalformat ergänzen. Zusammen in einem menschlichen Operationsprotokoll gespeichert, Konfliktprüfung auf aktuelle Reihenfolge und Platzwahl, Historie und Neuberechnung betroffener Etappen. Keine KI-Kosten. Bereits gespeicherte Route wird nicht ungefragt verändert.
- Karte kennzeichnet fehlende Stationen und zeichnet keine scheinbar vollständige Linie über unbekannte Positionen. 14 isolierte Prüfungen einschließlich zusammengesetztem Namen, Position und GPS, Konflikt, Historie und Validierung bestanden; Syntax geprüft. Live-Test/Veröffentlichung offen. V36 bleibt Rückfallversion. Vollständige Worker-Routenoperationen weiterhin offen.

## V36 – Entscheidung übernimmt benannten Campingplatz in die Route (13.12.2026)
- Korrektur nach Nutzerhinweis 19:43: Die alte V33-Abfrage „ohne die Route zu ändern“ war in V35 noch vorhanden und entsprach nicht der Vereinbarung. V36 entfernt diese zusätzliche Abfrage. Für eindeutig benannte Campingplatzalternativen mit passenden vorhandenen Recherchequellen und leeren ops erzeugt der menschliche Entscheidungsablauf lokal eine Route: vorhandenen passenden Ort/Platz nutzen oder vor dem in der Auswirkung genannten Vergleichsort einfügen, andernfalls am Ende. Kein bestehender Ort wird ungefragt gelöscht, kein gebuchter Platz überschrieben. Neuer Ort zunächst eine Nacht, anpassbar. Das ist eine explizite vorläufige Implementierungsentscheidung, nicht eine behauptete KI-Routenberechnung.
- Die gewählten Campingplatzdaten und passenden Recherchelinks werden übernommen; vorhandene Kandidatendaten bleiben erhalten. Betroffene Etappen, unbekannte Preise, Koordinaten und Noten bleiben offen; unvollständige Übernachtungskosten werden als Teilwert gekennzeichnet. Historie enthält Stand vor und nach Übernahme. Negativoptionen erzeugen keine Station; bekannte ausgeschlossene Plätze und offene Gegenaufträge bleiben geschützt.
- Keine API-Anfrage bei Entscheidung. Weiterhin volle Basisprüfung für bestehende vorbereitete Routenoperationen, wenn die Basis geändert wurde. Beliebige andere Freitext-Routenwünsche ohne strukturierte Operationen werden nicht automatisch interpretiert; volle Gleichwertigkeit und Worker-Änderung weiterhin offen. Bestehende Quellenanzeige und Verschieben unverändert.
- Dreizehn isolierte Prüfungen (zusätzlich nachgebildeter Screenshot-Fall mit vorhandenen Quellen, veränderter Basis und Vergleichsort; keine privaten Reisedaten im Repository) einschließlich des konkreten Musters „Campingplatz, Ort“, geänderter Basis, Quellenübernahme, Einfügen/Bestand, Ablehnung, Konflikt und Historie bestanden; Syntax geprüft. Live-Test/Veröffentlichung offen. Keine privaten Reisedaten geändert. V35 bleibt Rückfallversion.

## V35 – Recherchelinks an den Alternativen (13.12.2026)
- Nutzerwunsch: Im Prüfbericht die Recherchelinks direkt beim jeweils vorgeschlagenen Campingplatz anzeigen, PiNCAMP zuerst. V35 ordnet vorhandene Quellen anhand des konkreten Namens im Quellentitel sowie vorhandener Kandidatenlinks aus Routenoperationen zu. Nicht zuordenbare Quellen bleiben im vollständigen Quellenverzeichnis; keine erfundenen Links. Auch bereits importierte V32-Bewertungen profitieren ohne neue Recherche.
- Links als separate anklickbare Elemente außerhalb der Auswahl-Schaltfläche, keine Änderung der Auswahl, keine API-Kosten, keine Änderung am Datenformat, am Worker oder an privaten Reisedaten. Acht isolierte Prüfungen einschließlich Zuordnung der drei Beispielplätze, PiNCAMP-Priorität, Ablehnung, Deduplikation, URL-Prüfung und Darstellung sowie Syntax erfolgreich. Veröffentlichung/iPhone-Test offen. V34 bleibt Rückfallversion.
- Vollständige Routenoperationen älterer API-Bewertungen weiterhin offen; diese Änderung betrifft nur die Quellenanzeige.

## V34 – Routenpunkte direkt verschieben (13.12.2026)
- Nutzerwunsch: Routenpunkte müssen ohne KI-Aufruf frei verschiebbar sein. In der Routenübersicht „Reihenfolge ändern ↑↓“, danach Pfeile pro Station; zusätzlich Pfeile in der Stationsansicht. Auch bestätigte und gebuchte Stationen sind durch den Menschen verschiebbar; Buchungen selbst werden nicht geändert. Nächte, Kandidaten, Auswahl und übrige Stationsdaten bleiben erhalten.
- Direktes Speichern über bestehendes Dropbox-Operationsprotokoll, Prüfung des erwarteten Nachbarn bei Konflikten, Duplikatschutz. Vorheriger und neuer Stand im Verlauf. Nur Etappen mit geändertem Vorgänger und ggf. die Rückfahrt werden als neu zu berechnen markiert; keine erfundenen km/h. Unvollständige Summen gekennzeichnet. Keine zusätzliche KI-Anfrage.
- Zwölf isolierte Prüfungen einschließlich Verschieben, Grenzen, Konflikt, unveränderter Stationsdaten, Rückfahrt, Historie und Wiederherstellung sowie Syntaxprüfung bestanden. Live-Test/Veröffentlichung offen.
- Noch offen: vollständige Routenoperationen für alle API-Bewertungen, insbesondere ältere importierte Alternativen ohne ops (z.B. positiver Campingplatzvorschlag). V34 enthält keine automatische Interpretation solcher Freitext-Alternativen und keine Änderung am Worker. Keine privaten Reisedaten geändert. V33 bleibt Rückfallversion.

## V33 – selektive Aktualitätsprüfung und API-Folgeaufträge (13.12.2026)
- Ziel: funktionale Gleichwertigkeit aller drei Auslöser. V33 beseitigt die pauschale Entscheidungssperre für ausgewählte Alternativen ohne Routenoperationen: sichtbarer Hinweis auf geänderte Basis, Bestätigung vor Entscheidung, keine Routenänderung. Gilt auch für bereits importierte Bewertungen. Routenoperationen behalten vorerst vollständige Basisprüfung und vorhandenen Validator; selektive Prüfung einzelner Routenabhängigkeiten noch offen.
- API akzeptiert verknüpfte offene Textaufträge (erneute Bewertung, Gegenvorschlag, Antwort/Ergänzung zur Bewertung) und übermittelt die frühere Bewertung mit. Neue separate Eingabemöglichkeit im Prüfbericht; kein automatischer kostenpflichtiger Auftrag. Verknüpfte neue Bewertung ersetzt alte im vorhandenen Importverfahren. Normale Kommentar-Rückfragen, Anhänge sowie automatisch erzeugte Platz-/Etappenaufgaben bleiben vorerst bei bisherigen Wegen.
- API-Client übernimmt zulässige Routenoperationslisten statt sie pauschal abzulehnen. Bestehende Paket-/Stationsprüfung vor Upload und Entscheidung, keine unmittelbare Änderung der Route. Worker V2.2 unverändert; tatsächliche Ausgabe von Folgeaufträgen und Routenoperationen im Livebetrieb noch nicht bestätigt. Keine Annahme voller Gleichwertigkeit.
- Zwölf isolierte Prüfungen (Aktualität, Schutz bestätigter Stationen, Folgeauftrag, Import ohne Routenänderung, Entscheidung im Operationsprotokoll und Konfliktschutz bei Wiederanwendung) und Syntaxprüfung erfolgreich; GitHub-Pages-Veröffentlichung auf dem ersten iPhone um 18:35 anhand Screenshot bestätigt: neue Antwort-/Ergänzungseingabe und Entscheidungsbuttons für ältere reine Recherchebewertung sichtbar. Tatsächliches Speichern einer solchen Entscheidung und Live-Folgeauftrag noch nicht bestätigt. Kein kostenpflichtiger API-Aufruf im Zuge der Entwicklung, keine Änderungen an privaten Reisedaten. V32 bleibt bestätigte Rückfallversion.

## V32 – erfolgreicher iPhone-Praxistest am 13.12.2026, 18:15 Uhr

- V32 veröffentlicht und auf dem iPhone bestätigt: direkter API-Auftrag, Kostenbestätigung, Recherche, validiertes separates Dropbox-Paket und automatischer Import erfolgreich. Neues Paket durch Dropbox-Verzeichnisabfrage zusätzlich bestätigt. Offene API-Texteingänge danach 0, neue Bewertung sichtbar, keine Kostenreservierung offen. Kein erneuter Test nötig.
- Worker-Kostenschätzung insgesamt gerundet 0,1567 USD bei fünf Anfragen (einschließlich zwei abgelehnter Testanfragen); vorläufiges Budget 4 USD. Letzte erfolgreiche Anfrage rund 0,0722 USD. Rechnungsabgleich noch offen.
- Fünf alte Pakete einer gelöschten Testreise verursachen weiterhin Meldungen; getrennt behandeln. Keine Dateien löschen ohne Abstimmung. Inhaltliche Sichtprüfung der neuen Bewertung auf dem ersten iPhone um 18:18 erfolgt: differenzierte Recherche, individuelle Kriterien einschließlich deaktivierter bzw. nullgewichteter Kriterien und bestehender Route berücksichtigt, Unsicherheiten gekennzeichnet, acht verlinkte Quellen, Alternativen und Empfehlung vollständig dargestellt. Quellen nicht einzeln extern verifiziert. Verbesserungspotenzial: bekannte Reiseparameter möglichst vollständig und datensparsam übergeben (Anzahl Reisender wurde erneut erfragt); Empfehlungen ohne Routenoperationen ausdrücklich als reine Bewertung behandeln. Test auf zweitem iPhone noch offen.
- 18:24 iPhone-Test: nach Übernahme einer anderen Bewertung zeigt die ältere noch offene API-Bewertung nur „Erneut bewerten“. Aktueller Code bestätigt Basis-Hash-Schutz; erneuter Auftrag wird mit `re`-Referenz erzeugt und ist im API-Textpilot ausgeschlossen. Über die bestehenden ChatGPT-Wege neu bewerten; keine Sicherheitsprüfung umgehen. Konkrete Reisedaten bleiben privat.
- V32 Referenzcommit: `4cbebb4d8050057e84da9d11548a19c8c77be510`. Keine Programmänderung im Zuge dieser Dokumentation.

## V31 iPhone-Praxistest und V32 Diagnose – 13.12.2026
- V31 auf dem iPhone sichtbar, Zugang und Verbrauchsabruf bestätigt. Kolberg-Test gegen 18:08: API-Anfrage und Kostenerfassung erfolgreich (4 Anfragen insgesamt, 0,0845 USD gerundet, keine Reservierung). Eingang blieb offen; Dropbox enthielt weiterhin nur sechs alte Pakete. Keine neue Bewertungsdatei gespeichert. Exakte Ablehnungsursache unbekannt, da V31 Fehlermeldung nur kurz anzeigt und die Antwort bei Fehlern nicht sichert.
- Fünf alte Pakete einer gelöschten Testreise verursachen separate Importmeldungen. Dateien unverändert belassen.
- V32 ergänzt persistenten lokalen API-Status, lokale Zwischensicherung neuer API-Antworten, erneute Importprüfung ohne KI-Anfrage, strikten Upload ohne automatische Umbenennung. Kein Abruf alter Antwort aus V31 möglich über die App. Keine neue kostenpflichtige Recherche im Rahmen dieser Änderung. Syntax geprüft; zehn simulierte Abläufe erfolgreich (Erfolg, fehlerhafte ID, geänderter Eingang, leer, abgebrochen, fehlender Zugang, Upload- und Importfehler mit je einer erfolgreichen kostenfreien Wiederholung; bei vorhandenem Entwurf kein zweiter API-Aufruf). Veröffentlichung und erster Live-Praxistest anschließend erfolgreich bestätigt (siehe oben).
- V31 Referenzcommit: 33e470692962aea199ea646392985157331f0d8d.

## API-Infrastruktur – 13.12.2026

- Bestehender Cloudflare Worker `gutessen-api` erweitert, V2.2 aktiv; D1 `app-api-usage`, Binding `API_USAGE_DB`, separater WoMo-Zugang als Secret. Nach Schlüsselwechsel neuer Zugang erfolgreich geprüft; Ablehnung des alten Schlüssels nicht separat getestet.
- Authentifizierter Verbrauchsendpunkt und leere Anfrage erfolgreich getestet. Zwei HTTP-400-Testanfragen (Websuche mit JSON-Modus) nach Korrektur ohne erfasste Kosten; Reservierungen gezielt freigegeben. Eine erfolgreiche Webrecherche: 13.008 Input-, 696 Output-Token, eine Suche, Worker-Kostenschätzung 0,026488 USD, keine offene Reservierung. Vorläufiges serverseitiges Monatsbudget 4 USD; Abgleich mit Rechnung und reale Budgetgrenze offen. GutEssen-Fototest nach Worker-Update offen.
- V31 API-Pilot: optionaler zusätzlicher Knopf für maximal zehn offene Texteingänge der ausgewählten Reise (keine Anhänge, Gegenvorschläge, Rückfragen, Platz-/Etappenaufträge oder Routenoperationen); bisherige Wege bleiben unverändert. Zugang lokal pro Gerät, Kostenanzeige per Abruf. Paketformat wird clientseitig normalisiert, gegen tatsächliche Eingänge und bestehenden AiReviews-Validator geprüft, separat in Dropbox gespeichert und über vorhandenen Import übernommen. Kein Upload bei erkennbar geänderter Basis oder Eingang. Gleichzeitige Auslösung auf zwei Geräten kann weiterhin doppelte Recherchekosten verursachen; bestehende Importprüfung verhindert doppelte Übernahme.
- V31: neun isolierte Prüfungen der Normalisierung/Filterung in der Entwicklungsumgebung erfolgreich. Zusätzlich JavaScript-Syntax von app.js und ai-reviews.js geprüft; sechs simulierte Integrationsfälle mit unverändertem AiReviews-Validator bestanden (Erfolg, falsche ID, geänderter Eingang, leer, abgebrochen, fehlender Zugang). Kein echter API-Aufruf in diesen Tests. Browser-, echte Dropbox- und iPhone-Tests sowie GitHub-Pages-Veröffentlichungsnachweis noch offen. Keine realen Reiseinhalte oder Zugangsdaten im Repo.
- Historischer Auslöser 16:00 Uhr, inzwischen durch den oben dokumentierten Work-Zeitplan abgelöst.

## Historischer Arbeitsstand V37 und V30

- **V37** implementiert und technisch geprüft; Veröffentlichung/Live-Test offen. V36 auf dem ersten iPhone für die Übernahme bestätigt, Positions-/Kartenfehler dokumentiert. V35 als Vorversion. V34 als Vorversion, iPhone-Verschiebetest noch offen. V33 auf dem ersten iPhone als Oberfläche bestätigt. **V32** bleibt der letzte auf dem ersten iPhone bestätigte Stand. V30 und V31 sind historische Referenzen.

- **V30 (bisheriger Referenzstand):** Programmänderungen auf GitHub gespeichert; Syntax, kopierter Auftrag und Cache-Versionsnummer geprüft. Veröffentlichung und iPhone-Test noch offen.
- Referenzcommit V30: `7b3ac873dd546994eccff2bab8bb3c3b7440b619`.
- Änderung: „ChatGPT anstoßen“ kopiert einen eigenständigen Bewertungsauftrag mit Projektname, Repository, Projektstatus, Versionsprüfung, Arbeitsanweisungen und Dropbox-Datenquelle. Ein neuer Chat kann sich selbst einlesen. Einfügen und Senden bleiben manuell; die Projektwahl wird nicht erzwungen.
- Keine Reisedaten, Bewertungslogik oder Automatik-Zeitplanung geändert.

## Historischer auf dem iPhone bestätigter Arbeitsstand (vor API-Integration)

- App-Version: **29** (GitHub `main`, `version.json` und `app.js` stimmen überein).
- Referenzcommit der Anwendung: `a78a7edf58f8aa605b9b8be1b23e9969736be0cc`.
- Veröffentlichung über GitHub Pages: für diesen Commit erfolgreich bestätigt.
- Erster vollständiger Test auf dem iPhone: vom Nutzer als erfolgreich bestätigt; die dazugehörige Testreise wurde anschließend absichtlich gelöscht.
- Nächster Schritt: weitere bestehende Testplanung mit manuellem Anstoß und anschließend erneutem zeitgesteuertem Durchlauf erproben. Konkrete Reisedaten bleiben ausschließlich in Dropbox.
- Testbetrieb: Zeitpunkt der bestehenden täglichen ChatGPT-Aufgabe kann für schnelle Entwicklungstests vorverlegt werden. Stand 2026-12-13: 16:00 Uhr (Europe/Berlin). Tatsächlichen Zeitplan stets in der Aufgabe prüfen.

## Verbindliches Funktionsprinzip

- Zwei bestehende Auslöser: manueller Knopf „ChatGPT anstoßen“ und tägliche automatische Prüfung; zusätzlich optionaler kostenpflichtiger API-Pilot ab V31, auf dem ersten iPhone mit V32 erfolgreich getestet.
- KI recherchiert und bewertet offene Eingänge, erste Entwürfe, Gegenvorschläge, Rückfragen, fehlende Plätze und neu zu berechnende Etappen.
- Direkte Dropbox-Verbindung ohne laufenden Mac; die zwei bisherigen Wege nutzen keine separat abgerechnete KI-API.
- Ergebnisse ausschließlich als separate, validierte Bewertungspakete in Dropbox. Keine direkte Änderung der Hauptdatei, Route, Stimmen oder Entscheidungen durch die KI.
- Die App übernimmt neue Pakete beim Öffnen bzw. Zurückkehren automatisch; manuelle Übernahme bleibt möglich.
- Bei offenem Gegenvorschlag sind die alten Alternativen gesperrt. Die neue Bewertung ersetzt sie für die Entscheidung; die Historie bleibt erhalten.
- „Vorschlagen“ ist keine Entscheidung. Erst „Entscheiden“ führt die hinterlegten Routenoperationen aus. Ziel ist, dass leere Operationen keine Routenänderung auslösen. Seit V36 existiert eine Ausnahme für benannte Campingplätze, siehe Qualitätsprüfung P1-6.
- Bereits importierte, anderweitig bearbeitete oder nicht mehr passende Pakete sind korrekt zu behandeln; die Basisprüfung und der Konfliktschutz bleiben erhalten.
- Testplanungen sind keine festgelegten Reiseziele. Ausschließlich die Nutzer treffen Reiseentscheidungen.

## Belegte Meilensteine

| Version / Zeitpunkt | Ergebnis |
|---|---|
| V24 | Validiertes Format für getrennte KI-Bewertungspakete |
| V25 | Automatische Übernahme beim Öffnen, Neu-Kennzeichnung und sichtbarer Importstatus |
| V26 | Entscheidungssperre bei Gegenvorschlägen; ersetzte Bewertungen bleiben als Historie erhalten |
| V29 | Historischer iPhone-Teststand; weitere Korrekturen sind im Git-Verlauf nachvollziehbar |
| V30 | Eigenständiger manueller ChatGPT-Auftrag; technische Prüfung erfolgreich | 
| V32 | Direkte API-Textbewertung einschließlich Dropbox-Import auf dem ersten iPhone erfolgreich bestätigt |
| 2026-12-13, 12:00 | Zeitgesteuerter Testlauf ausgeführt; neues Bewertungspaket um 12:04 Uhr nachweislich in Dropbox gespeichert; anschließender App-Test vom Nutzer bestätigt |

## Frühere offene Prüfungen (historisch, aktueller Stand oben)

- V30: Veröffentlichung prüfen; auf dem iPhone neuen Auftrag über „ChatGPT anstoßen“ kopieren, einfügen und auf eigenständiges Einlesen prüfen.

- Weitere Testfälle einschließlich echter Routenoperationen, mehrerer aufeinanderfolgender Gegenvorschläge und Abgleich zwischen beiden iPhones.
- Manuelle Auslösung und zeitgesteuerte Auslösung getrennt testen.
- Frühere Zeitangabe 16:00 Uhr überholt. Aktueller Zeitplan siehe oben.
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

- [QUALITAETSPRUEFUNG.md](QUALITAETSPRUEFUNG.md) – Qualitätsprüfung und offene Entscheidungen zu V39
- [README.md](README.md) – Einstieg und Architektur
- [DATENFORMAT.md](DATENFORMAT.md) – Datenmodell und Routenoperationen
- [KI-BEWERTUNGEN.md](KI-BEWERTUNGEN.md) – Arbeitsauftrag und Paketformat
- [version.json](version.json) – maßgebliche aktuelle Versionsnummer
- [app.js](app.js), [ai-reviews.js](ai-reviews.js) – tatsächliches Programmverhalten

