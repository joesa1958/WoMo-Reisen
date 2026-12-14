# WoMo-Reisen · Qualitätsprüfung V39

**Prüfstand 14. Dezember 2026** · [Quellstand 3b4dcfe](https://github.com/joesa1958/WoMo-Reisen/tree/3b4dcfeada8ba2e4f5c146311e4720bf2631d9a3) · [Veröffentlichte App](https://joesa1958.github.io/WoMo-Reisen/)

**Entscheidungsvorlage.** Alle Änderungen an Programm, Datenmodell, Worker und Zeitplan stehen zur Besprechung aus. Dieser Bericht und der Projektstatus sind die einzigen Änderungen im Repository. Alle Beispiele sind künstlich. Keine produktive Reise, Entscheidung, Buchung oder Bewertungsdatei wurde verändert. Keine kostenpflichtige KI-Anfrage.

## 1. Gesamturteil

V39 eignet sich zum gemeinsamen Sammeln von Ideen, Vergleichen von Plätzen und Erarbeiten eines Entwurfs. Für unterwegs würde ich die App derzeit **nicht als einzige verlässliche Aufzeichnung von Buchungen und Entscheidungen** einsetzen. Die größten Risiken betreffen den Erhalt lokaler Arbeit, Konflikte zwischen zwei Geräten und die Aussagekraft einer vermeintlich vollständigen Route.

Der zentrale Entwurf trägt. Recherche und Entscheidung sind getrennt. Ein Bewertungspaket kann geprüft, erneut eingelesen und verworfen werden, bevor es die Route verändert. Auch die frühe Entscheidung, anstelle einer unbedingten Überschreibung die Dropbox-Revision zu verwenden, war sinnvoll. Die bisherigen Tests deckten jedoch vor allem den Paketimport ab. Zwischen einem erfolgreichen Dateiabgleich und der sachlich richtigen Zusammenführung zweier Bearbeitungen bleibt eine Lücke.

Drei Beispiele aus den Tests erklären die Tragweite.

- Gerät A markierte einen Platz als fest. Gerät B entfernte dieselbe Station auf einem älteren Stand. Nach dem automatischen Wiederholen fehlte die Station, die App meldete „Dropbox synchron“. Das betrifft den Vermerk in der App. Eine externe Reservierung wird dadurch nicht storniert.
- Eine Reise erhielt **9,5 von 10** trotz einer Nacht auf einem ausdrücklich ausgeschlossenen Platz. Eine andere bekam **10 von 10**, obwohl nur ein Zehntel des positiven Kriteriengewichts am bewerteten Platz bekannt war und die zweite Station gar keine Note hatte.
- Ein akzeptierter Routenvorschlag entfernte den ersten Halt. Die bisherige Fahrt vom entfernten Halt zum nächsten Ort blieb als Anreise stehen. Die App wies keine offene Etappe aus.

**Bis zur Klärung** vor größeren Änderungen auf beiden Geräten abgleichen, dieselbe Station möglichst nacheinander bearbeiten, offene Eingaben vor Gerätewechsel speichern und bei ausstehendem Abgleich angemeldet bleiben. Vor Löschungen einen privaten Export sichern. Der JSON-Export enthält keine Kopien der angehängten Dateien. Buchungsbelege separat aufbewahren. Nach jeder Routenänderung Anfahrt, Folgefahrt, Rückfahrt, Termine und Pflichtbedingungen selbst gegenprüfen.

### Einordnung je Bereich

| Bereich | Urteil für V39 | Ausschlaggebend |
|---|---|---|
| Reiseverwaltung | Grundablauf funktioniert | Anlegen, Ändern und Löschen gelingen. Entwürfe können verschwinden. |
| Erstplanung | Auftrag zuverlässig im Test, Ergebnis abhängig vom Bearbeitungsweg | Ein Auftrag ist noch kein ausführbarer Streckenplan. |
| Profil und Kriterien | Gewichte gut bedienbar, Grunddaten nur eingeschränkt pflegbar | Gemeinsames Profil, keine verlässliche Sperre bei Pflichtverletzungen |
| Route und Karte | Als Übersicht brauchbar | Gute manuelle Korrektur, uneinheitliche Behandlung neuer Verbindungen und Ersatzplätze |
| Termine, Reisezeit, Kosten | Rechenwerk für vollständige Werte korrekt | Kein Soll-Abgleich, keine Straßenberechnung, nur Teilbudget |
| Ideen, Dialog, Recherche | Gute Grundstruktur | Anhänge und Rückfragen je nach Kanal, instabile Verknüpfungen |
| Abstimmung und Verlauf | Für Vorschläge brauchbar, Rücknahme unvollständig | Einzelentscheidung möglich, keine durchgängige Vorversion |
| Dropbox und parallele Nutzung | Kritisch | Wiederholungen, Speicherfehler und konkurrierende Aktionen |
| GitHub Pages und Update | V39 konsistent ausgeliefert | Kein garantierter Offline-Start, Update kann Entwürfe verdrängen |
| KI und Worker | Zwei flexible Wege, begrenzter API-Pilot | Technischer Schreibtest gelungen, Regelbetrieb und Gleichwertigkeit offen |
| Bedienung | Kompakte gute Basis | Viele Aktionen, kleine Hinweise, unklare Unterscheidung zwischen Entwurf und gespeichertem Stand |

## 2. Prüfgrundlage und Beweismaß

**T** bedeutet in diesem Durchgang reproduziert, **C** direkt aus Code, Konfiguration oder Dokumentation abgelesen, **H** historisch belegt, **R** plausibles Risiko mit offener Eintrittswahrscheinlichkeit, **E** eigener Gestaltungsvorschlag. Ein Test mit simuliertem Dienst belegt das Verhalten des echten geprüften Programmcodes unter der vorgegebenen Antwort. Er belegt keinen Vorfall im echten Konto. Die Zeilen beziehen sich auf den verlinkten Prüfstand. Ohne Dateinamen ist immer [app.js](https://github.com/joesa1958/WoMo-Reisen/blob/3b4dcfeada8ba2e4f5c146311e4720bf2631d9a3/app.js) gemeint.

- Gesamter Git-Baum geprüft, alle 17 Dateien mit Git-Blob-Prüfsummen abgeglichen. Berücksichtigt wurden Projektstatus, README, Installation, CLAUDE, Datenformat, KI-Anleitung, beide JS-Dateien, Stylesheet, HTML, Manifest, Version, Testdatei und Bildressourcen. Kein Worker-Quelltext in diesem Baum. GitHub dient der Veröffentlichung und als Informationsquelle für die Bearbeitung. Die App speichert Reisen über Dropbox.
- Die sechs geprüften Textressourcen der App (HTML, beide Skripte, CSS, Manifest und Version) stimmten bytegenau mit dem Quellstand überein. Vier Bilddateien abgerufen. Online-Start ohne Anmeldung in Chromium und WebKit, V39, Dropbox-Einstieg sichtbar. Die produktive Hauptdatei wurde ausschließlich lesend auf JSON und Grundstruktur geprüft. Kein produktiver App-Login für Tests, weil schon der Start automatisch schreiben kann.
- Node 24, Syntaxprüfung beider Skripte, alle **17 Prüffälle** aus [tests/ai-reviews.test.cjs](tests/ai-reviews.test.cjs) erfolgreich. Darunter Gruppenimport, zweite Reise, Duplikat, parallele Eingänge, Basisänderungen, Schutz fester Stationen, unzulässige Paketfelder, Quellenlinks und Antworten auf Rückfragen. Die Datei enthält eigene Einzelprüfungen, der Node-Testläufer zählt sie als eine Datei.
- Zusätzliche isolierte Testläufe mit den veröffentlichten Skripten, künstlichen Daten, getrennten Gerätezuständen, simulierten Dropbox-Antworten und bewusst unterbrochenen Abläufen. Zwei separate Browser-Engines mit kopierten Originalressourcen und abgefangenen Netzaufrufen. Echtes Leaflet, keine externen Kartenkacheln während der Funktionstests. Worker V2.2 aus zwei bytegleichen bereitgestellten Kopien, SHA-256 beginnt mit 639230f97598. Lokaler Worker mit SQLite im Speicher, nachgebildeter D1-Schnittstelle und vollständig ersetztem Modellaufruf.
- Grenzen der Aussagekraft sind echte iPhones, iPad, macOS Safari, Home-Bildschirm-Speicher, Funkwechsel, reale zweite Anmeldung, komplexe PDF-Inhalte, reale Straßendistanzen und aktuelle Preise, Live-Abrechnung, produktive D1 und der nächste reguläre Zeitlauf. Kein Angriffstest, keine Prüfung fremder Dienste auf Schwachstellen. Die einmaligen zusätzlichen Prüfskripte gehören nicht zum Produkt oder zum hinterlegten Testbestand.

## 3. P1 · Kritische Feststellungen

Aufwand in **Personentagen (PT)** für eine mit dem Projekt vertraute Person, einschließlich zugehöriger Regressionstests. Schätzungen, keine Termine. Gemeinsame Änderungen überschneiden sich.

### P1-1 · Offene Arbeit geht bei Anmeldefehler verloren · T · 1–2 PT

**Fundstelle** 423–432, 534–565, 1193. Ein ausstehender Eintrag wurde lokal gespeichert. Beim nächsten Abgleich beantwortete der simulierte Token-Dienst die Erneuerung mit `invalid_grant`. Der Aufruf von `logout()` beseitigte Basis, Revision und Warteschlange. Im Speicher und nach dem Persistieren blieben null offene Aktionen. Die normale Abmeldung verwendet denselben Weg.

**Abhilfe und Abnahme** Anmeldung von Datenbereinigung trennen. Bei abgelaufener Sitzung Änderungen geschützt zurückhalten, Export ermöglichen, nach Anmeldung dasselbe Konto prüfen. Bei Kontowechsel keine automatische Übertragung. Test mit zwei lokalen Änderungen, Neustart und erneuter Anmeldung muss beide genau einmal erhalten.

### P1-2 · Unvollständiger lokaler Speicherstand überschreibt neuere Daten · T/R · 2–4 PT

**Fundstelle** 70–72, 384–388, 540–562, 1343. Jeder Speicherfehler wird verschluckt. Basis, Revision, offene Aktionen und Uhrzeit werden einzeln geschrieben. Im ersten Versuch blieb eine sichtbare Aktion nur im Arbeitsspeicher. Im zweiten Versuch scheiterte gezielt das Speichern der großen Basis, die neue Revision wurde gespeichert. Nach simuliertem Neustart ging beim Speichern von Idee B die bereits synchronisierte Idee A verloren. Die Revision passte zum Server, der Inhalt war älter. Die Fehlerfolge ist belegt, ein Auftreten auf einem realen Gerät ist nicht nachgewiesen.

**Abhilfe und Abnahme** Zusammengehörenden Zustand transaktional sichern, etwa in IndexedDB. Fehler sichtbar melden, erfolgreiche lokale Speicherung bestätigen, bei inkonsistentem Stand zuerst neu laden und offene Aktionen gegenprüfen. Speichergrenze, erzwungenen Abbruch und Wiederanlauf an jedem Schreibschritt testen.

### P1-3 · Konflikte werden technisch aufgelöst, fachlich übergangen · T · 3–6 PT

**Fundstelle** 297–340, 519–527, 534–575, 1202–1232. Die Revision schützt den ersten Schreibversuch. Nach Konflikt spielt die App die offenen Aktionen auf dem neuen Stand ab. Für viele Aktionen fehlt eine Prüfung des erwarteten Ausgangszustands. Bei entfernter Reise kehrt `applyOp` still zurück. Der Abgleich kann die Aktion trotzdem aus der Warteschlange nehmen.

**Gegenprobe** Zwei unabhängige Ideen blieben beide erhalten. Bei parallel gelöschter Reise verschwand die neue Idee des zweiten Geräts ohne Konfliktmeldung. Eine zwischenzeitlich feste Station wurde durch eine ältere Löschaktion entfernt. Auch gleichzeitige Änderungen derselben Nachtzahl können so einander ersetzen.

**Abhilfe und Abnahme** Je Aktion stabile Kennung, erwarteter Objektstand und Ergebnis „angewandt / bereits erledigt / Konflikt“. Nur bestätigte Aktionen ausbuchen. Löschung, Änderung eines festen Platzes und Wiederherstellung bei abweichendem Stand anhalten. Auf beiden Geräten den Unterschied verständlich anzeigen und die lokale Eingabe retten. Unabhängige Eingaben weiter automatisch zusammenführen.

### P1-4 · Die zugesagte Rücknahme fehlt in wichtigen Fällen · T · 2–4 PT

**Fundstelle** 189–207, 265, 290–340, 1019–1027, 1230. Bei erster Stationslöschung in einer Reise ohne Verlauf enthielt der einzige Eintrag bereits die verkürzte Route. Die Oberfläche bezeichnet ihn als aktuellen Stand und bietet keine Rücknahme. Bei strukturierten Entscheidungen und normalen Stationsänderungen wird ebenfalls oft erst danach gespeichert. Manuelles Verschieben legt dagegen einen brauchbaren Vorzustand an. Beim Wiederherstellen eines älteren Stands verschwand im Test ein späterer Platzkommentar. Nach Rückkehr von fünf auf vier Nächte blieb die Entscheidung für fünf Nächte als übernommen markiert.

**Abhilfe und Abnahme** Vor jeder einschneidenden Änderung einen wiederherstellbaren Stand sichern. Dialoge und Buchungsinformationen beim Zurücksetzen gesondert vergleichen, betroffene Entscheidungen als zurückgenommen kennzeichnen. Klare Vorschau des Umfangs. Der erste Schritt ist rücknehmbar, spätere Kommentare bleiben erhalten. Die Begrenzung auf 60 Einträge und die separate Behandlung kompletter Reiselöschungen offen anzeigen.

### P1-5 · Ausschluss und feste Auswahl sind nicht durchgängig geschützt · T/C · 2–4 PT

**Fundstelle** 18–27, 324–357, 365–377, 930–940, 980–1001, 1124, 1226–1234 sowie [ai-reviews.js](ai-reviews.js) 37–80. Das Datenformat nennt ein bestätigtes Verbot ausdrücklich als Ausschluss. Der Befehl `choose` prüft dies. Eine neu eingefügte Station durfte dagegen einen ausgeschlossenen Platz als gewählten Platz enthalten. Die manuelle Auswahl hat keine gleichwertige Prüfung. Im Browser ließ sich ein fest markierter Kandidat verwerfen. Zurück blieb „fest“ ohne gewählten Platz. Bei 19 Nächten mit Note 10 und einer ausgeschlossenen Nacht entstand 9,5 ohne entsprechende Pflichtwarnung im Arbeitsbedarf.

Eine zweite Inkonsistenz zeigte sich bei einem ausgeschlossenen Platz mit Note 0 und einem erlaubten, noch unbewerteten Platz. Die Route schlug den erlaubten vor, die Summe verwendete den Preis des ausgeschlossenen Platzes. Statt 2 × 99 + 30 = 228 EUR erschienen 90 EUR. Dieselbe uneinheitliche Wahl betrifft die Kartenlogik.

**Abhilfe und Abnahme** Eine gemeinsame Funktion für Zulässigkeit und Auswahl in Liste, Karte, Preis, Note, Import und Entscheidung. „Fest“ setzt genau einen gültigen Platz voraus. Bei neu bekanntem Verbot bestehende Buchung sichtbar als Konflikt behalten. Keine kommentarlos gute Tour-Note. Unbekannte Pflichtangaben klar als offen behandeln. Alle Eingangswege mit denselben Beispielen testen.

### P1-6 · Veraltete Alternative kann die Route trotzdem ändern · T · 1–3 PT

**Fundstelle** ai-reviews.js 141–147 und app.js 211–265, 312–323, 820–829, 1202–1213. Bei leeren Operationen entfällt die Basisprüfung, weil ursprünglich nur eine Entscheidung dokumentiert werden sollte. Seit V36 deutet eine zweite Funktion Titel und Quellen als Platzwahl. Nach Gewichtsänderung wurde „Camping West, Musterort“ mit passendem Quellentitel trotz veralteter Basis als dritte Station mit einer Nacht eingefügt. Eine Variante mit expliziter Nachtänderung wurde bei geänderter Basis korrekt abgewehrt.

**Abhilfe und Abnahme** Auch für alte Pakete zuerst die konkrete Änderung ermitteln, dann Aktualität und Schutzregeln prüfen. Leere Operationen künftig eindeutig als „nur merken“ behandeln. Für Altbestände bei Bedarf eine sichtbare Umwandlung mit Ort, Position, Nächten und betroffenen Fahrten anbieten. Kein automatischer Rückschluss allein aus einem Komma und einem Quellentitel.

### P1-7 · Geänderte Route übernimmt alte Fahrdaten · T · 2–4 PT

**Fundstelle** 15–28, 174–207, 273–292, 312–333, 358–378, 1226–1230. Bei der Folge Start → X → Y → Start mit 100, 100 und 160 km entfernte eine Paketoperation X. Die App rechnete 260 km, ohne eine offene Verbindung zu melden. Die Strecke Start → Y war unbekannt. Die manuelle Wahl eines anderen Platzes mit anderer Lage ließ ebenfalls null offene Etappen. Beim manuellen Tausch wurden dagegen alle drei geänderten Fahrten korrekt geöffnet.

**Abhilfe und Abnahme** Vorher und nachher je Verbindung Start, Ziel, gewählten Platz und Koordinaten vergleichen. Nur nachweislich passende neue Fahrdaten übernehmen, sonst Zahlen aus Summen und Detailzeilen entfernen. Auch die Rückfahrt prüfen. Bei manueller Löschung markiert V39 alte Zahlen zwar zur Neuberechnung, kann sie in der Detailzeile aber weiter zeigen. Eine Änderung am Anfang, in der Mitte und am Ende muss mit und ohne mitgelieferte Etappen getestet werden.

## 4. P2 · Wichtige Fehler und Einschränkungen

| ID und Nachweis | Befund, Ursache und Fundstelle | Empfohlene Korrektur und Abnahmekriterium | PT |
|---|---|---|---|
| 01 T | Nach erfolgreicher Speicherung ging die simulierte Antwort verloren. Beim nächsten Abgleich kehrte das erneute Umschalten von `dropped` die Verwerfung um. Die Auswahl blieb leer. 335–338, 540–554. | Zielwert statt Umschalten speichern. Aktionen mit ID erkennen. Zweimalige Zustellung ergibt exakt denselben Endstand. Gemeinsam mit P1-3 lösen. | 0,5–1 |
| 02 T/R | Nach vier Konflikten setzt die Schleife intern „ok“ und eine neue Zeit. Mit offener Aktion zeigte die Oberfläche immerhin „Änderungen noch nicht gespeichert“. Bei vier Konflikten während einer Neuanlage ohne Warteschlange meldete sie fälschlich „Dropbox synchron“. 534–575. Bei fehlendem Revisionsheader kann ein späterer Metadatenabruf einen anderen Stand bezeichnen, 434–442. | Erfolg nur mit bestätigter Revision zum gesicherten Inhalt. Bei fehlender Kopplung erneut laden. Konflikt und erneuten Versuch anzeigen. Keine ungeprüfte Wiederanlage nach unerwartetem Verschwinden der Hauptdatei. | 1–2 |
| 03 T | In beiden Browsern ersetzte ein Abgleich nach Fokusverlust den ungespeicherten Reisenamen durch den alten Wert. Der 60-Sekunden-Takt kann dies auslösen. Der Ideentext überstand den Test. 559–564, 1039–1054, 1274–1278, 1335–1350. | Veränderte Formulare unabhängig vom Fokus als Entwurf sichern. Beim Abgleich nur betroffene Ansichten aktualisieren. Neue Version nach Sicherung anbieten. | 1–2 |
| 04 T/C | `tags` als Text statt Liste wurde akzeptiert. Nach Entscheidung brach die ausführliche Route mit „(S.tags \|\| []).map is not a function“ ab. Auch Breitengrad 107 und doppelte Kandidaten-IDs bestanden die Prüfung. Ungültiges Startdatum in einer Testkopie führte zu „Invalid time value“. 95, 118–131, 940, ai-reviews.js 21–85. | Schema für Hauptdatei und Paket, eindeutige IDs, gültige Datentypen, Wertebereiche, Kalenderdaten und Querverweise prüfen. Probeweise alle betroffenen Ansichten auswerten. Fehlerhaftes Objekt isolieren, letzten guten Stand erhalten. | 2–4 |
| 05 T | Nach Gegenvorschlag wechselte die alte Bewertung korrekt von offen über wartend zu ersetzt. Löschen des bewerteten Folgeeingangs öffnete die alte Bewertung wieder. Die Verbindung lebt nur im Eingang. 132–138, 308–313, 1215, 1257–1267. | Nachfolgebeziehung direkt an Bewertungen halten. Entfernen eines Eingangstextes darf keine erledigte Alternative reaktivieren. | 1–2 |
| 06 T/C | Grober Zeitraum „10 Nächte“ und drei geplante Nächte erzeugten keinen Widerspruch. Das Enddatum folgt ausschließlich Start plus Nächten. Null Nächte sind im Import erlaubt, die Tasten erzwingen mindestens eine. Null Nächte zählen bei der Note wie eine Nacht. 358–380, 927, 1043–1049, 1234, ai-reviews.js 45–75. | Wahlweise Rückkehrdatum oder Zielnächte erfassen, Freitext zusätzlich zulassen. Abweichung in Nächten anzeigen. Tageshalt eigens behandeln und aus der Übernachtungsnote nehmen. | 1–3 |
| 07 T/C | 900 km in einer Stunde blieben ohne Warnung. Vorhandene km und Stunden ohne Maut galten als vollständig. Die Kontrollsumme fiel von 15 auf 11 EUR. Keine eigene Straßen- oder Fahrzeitberechnung. 15–27, 358–378, 927–956, 1122–1141. | Unbekannt, kostenfrei und kostenpflichtig unterscheiden. Reisedauer, Durchschnitt, Luftlinien-Untergrenze und vereinbartes Tageslimit prüfen. Jede Etappe mit Datenquelle, Fahrzeugklasse und Stand versehen. | 2–4 |
| 08 T/C | Fehlende positive Einzelnoten verkleinern den Nenner. Unbewertete Stationen entfallen. `clarify` allein erzeugte keinen offenen Auftrag. 19–28, 50–63, 347–380. | Eignung, Abdeckung, offene Pflichtfragen und Planungsreife getrennt ausweisen. Bei offener Pflichtfrage keine Freigabe. Siehe Abschnitt 6. | 1–3 |
| 09 C/T | V2.2 weist nichtleere Operationen zurück. Der Client schließt Dateieingänge und direkte Antworten aus. 653–688, 714–725, Worker 83, 114–145. | Leistungsumfang vor Bestätigung offen zeigen. Gemeinsamen Vertrag und Tests für alle Wege schaffen. Kostenpflichtige Vollplanung erst nach separater Freigabe testen. | 4–8 |
| 10 T/C | Profiltexte sind nur lesbar. Ein neuer leerer Datensatz hat keine Kriterien. Der Hinweis auf Profilpflege im Chat führt im aktuellen Paketformat zu keinem erlaubten Schreibweg für neue Kriterien oder Grundangaben. 117–130, 300–303, 1071–1086, ai-reviews.js 53–85. | Geführte Ersteinrichtung, editierbare Grundangaben und getrennte, ausdrücklich bestätigte Profilanpassung. Leere Installation ohne direkten JSON-Eingriff nutzbar machen. | 2–4 |
| 11 T/R | Nach Abmeldung blieben ein künstlicher API-Zugang und ein Ideenentwurf lesbar. `localStorage` enthält weitere Entwürfe. Der eigene Präfix trennt Namen, keine Sicherheitsbereiche. Die Migration kann ältere gemeinsame Werte übernehmen. 70–84, 423–432, 644, 689, 1190–1193. | Gesicherte Entwürfe und Zugänge je Konto trennen. „Verbindung trennen“ und „Daten auf diesem Gerät entfernen“ klar unterscheiden. Nach Export oder bestätigter Synchronisation vollständige Bereinigung anbieten. | 1–3 |
| 12 C/R | Nur Client-Sperre während einer API-Anfrage. Zwei Geräte können denselben offenen Text vor dem ersten Import unabhängig abschicken. Identische Pakete werden beim Import erkannt, verschiedene Paket-IDs für freie Vorschläge ohne Eingang wurden im Test beide angenommen. 471–506, 754–784, ai-reviews.js 87–138, Worker 92–145. | Gemeinsame Auftragskennung aus Reise, Eingängen, deren Inhalt und Planungsstand. Vor Modellaufruf reservieren, Ergebnis bei Wiederholung zurückgeben. Unverknüpfte Vorschläge nach Anlass erkennen. | 2–4 |
| 13 C/R | Gerätewechsel-Anleitung beschreibt noch Mac-Zugriff und Rückschreiben, DATENFORMAT.md alte Direktbearbeitung, README frühere Zuständigkeit. Historische Angaben zu 16 Uhr und V37 widersprechen aktuellem Betrieb. INSTALLATION.md Abschnitt 4a, DATENFORMAT.md Zeilen 3 und 64–75, Projektstatus vor diesem Bericht. | Alte Einrichtung als historisch markieren, eine verbindliche Anleitung für Wiederanlauf und separate Pakete. Keine zweite Zeitplanung aus der alten Vorlage einrichten. | 0,5–1 |
| 14 T/C | Zwei simulierte Fehler des Modelldienstes ließen zusammen 3 USD reserviert. Der dritte Versuch wurde mit HTTP 429 blockiert. Die vorsichtige Sperre ist sinnvoll. Ein Klärungsweg fehlt in V2.2. Die Abrechnung prüft die Zahl veränderter Zeilen beim Abschluss nicht. Worker 79–98, 122–147. | Einzelne Vorgänge mit Status führen. Nach Kostenprüfung kontrolliert abgleichen, niemals blind freigeben. Abschluss genau einmal buchen. | 1–3 |
| 15 C/R | Ein gewählter Platz mit fehlendem Preis oder GPS kann nicht gezielt per Paket ergänzt werden. `patch` betrifft die Station, `addCand` lehnt dieselbe ID ab, Ersetzen scheitert an bestätigten Stationen. 174–186, ai-reviews.js 67–82. | Eng begrenzte Ergänzung fehlender Kandidatendaten mit Quellen und Vorschau. Wahl, feste Zusage und Kommentare bleiben erhalten. | 1–2 |

**Datenschutz und Betrieb.** PKCE, getrennte WoMo-Zugangskontrolle, ausdrückliche Kostenbestätigung, strenger Dropbox-Schreibmodus und die Trennung von Bewertungsdatei und Hauptdatei sind sinnvoll. Das Frontend enthält einen öffentlichen Dropbox-App-Schlüssel. Dieser allein ist kein Nachweis eines veröffentlichten geheimen Zugangs. Die Personenauswahl bezeichnet die handelnde Person im gemeinsamen Konto und ist keine individuelle Anmeldung.

**P2-16 · C/R · 1–3 PT.** Unter derselben Webherkunft gehostete Anwendungen teilen den Speicherkontext. Leaflet wird als externes Skript nachgeladen. Kartenanbieter erhalten Anfragen für die sichtbaren Gebiete. Die Satellitenansicht unterdrückt die automatische Quellenanzeige. Der API-Kontext kann über Freitext, Notizen und frühere Bewertungen mehr persönliche Angaben enthalten als die gefilterten Profilüberschriften vermuten lassen. Fundstellen 70–84, 714–725, 767–776, 1113–1159, index.html. Empfehlung für das öffentliche Projekt sind eine eigene Herkunft, lokal ausgelieferte geprüfte Kartenbibliothek, restriktive Ressourcenfreigaben, sichtbare Kartenquellen, optionales Laden externer Karten und eine überprüfbare Vorschau der zu sendenden Angaben. Nur erforderliche Ortspräzision übertragen. Kein Hinweis aus diesen Tests auf einen tatsächlich erfolgten Datenabfluss.

## 5. Drei KI-Wege im direkten Vergleich

| Fähigkeit | Täglich über Work | Manuell über ChatGPT | Direkte API V39 / Worker-Kopie V2.2 |
|---|---|---|---|
| Auslösung | Ein aktiver WoMo-Auftrag, täglich 10 Uhr Europe/Berlin, nächster Termin 15.12.2026 laut lesender Kontrolle | Schaltfläche kopiert Auftrag und öffnet ChatGPT. Einfügen und Senden bleiben nötig. | Bewusste Bestätigung je neuer Anfrage. Keine automatische Kostenfreigabe. |
| Recherche und vollständige Erstplanung | Im aktiven Auftrag ausdrücklich verlangt. Frühere interaktive Paketprüfung belegt die technische Möglichkeit. Vollständiger regulärer Lauf offen. | Nach Arbeitsauftrag und KI-Anleitung möglich, aktueller vollständiger Durchlauf aus dem Knopf offen | Websuche vorgesehen, Textentwurf möglich. Keine durchgängig ausführbare Erstplanung mit V2.2. |
| Ideen und Gegenvorschläge | Auftrag prüft auch bereits vorbereitete Pakete und verknüpfte Anliegen | Gemeinsam mit früheren Bewertungen verarbeitbar | Höchstens zehn passende Texte, Folgeauftrag mit offener Bezugsbewertung möglich |
| Rückfragen und Anhänge | Antworten und bedarfsweises Lesen gefordert, konkreter Dateityp und Zugriff im jeweiligen Lauf zu prüfen | Paketantworten unterstützt. Anhangzugriff vom jeweiligen Chat abhängig. | Dateieingänge ausgefiltert. Direkte Antworten im Paket vom Client abgelehnt. Texteingabe zur erneuten Bewertung ist möglich. |
| Fehlende Platzdaten und Rückfahrt | Eigenständig zu prüfen. Grenzen des gemeinsamen Paketformats bleiben. | Nach Anleitung ebenso | Ohne neuen Text kein Auftrag. Ausgangspunkt fehlt als eigenes Feld im API-Kontext, ebenso einzelne Kandidatenkoordinaten, Links und Klärungspunkte. |
| Ausführbare Änderungen | Entsprechende Pakete möglich, tatsächliche Entscheidung in der App | Gleicher Importweg | Client akzeptiert zulässige Listen. Worker verlangt leere Listen und verwirft nichtleere. Die lokale Titeldeutung ist kein Ersatz. |
| Nachweis | H und aktuelle lesende Zeitplankontrolle | H und simulierte Importkette | H für frühere iPhone-Textbewertung, T für lokalen Worker und Client |

**Was bereits gelang.** Laut Projektchronik waren V24–26 die Schritte zu getrennten Paketen, automatischer Übernahme und Sperre bei Gegenvorschlägen. V29 wurde auf einem iPhone erprobt, V30 erweiterte den manuellen Auftrag. Am 13.12. wurde ein zeitgesteuertes Paket mit anschließender App-Prüfung dokumentiert. Nach Problemen in V31 gelang in V32 die kostenpflichtige Textbewertung mit Dropbox-Import. V33 erweiterte den Client, V34–37 ergänzten Verschieben, Quellen, lokale Übernahme und GPS-Korrektur. V38/39 führten den ersten Planungsauftrag und dessen Nachholung ein. Die früheren isolierten Prüfzahlen sind historische Nachweise. Nur die 17 im Repository vorhandenen Fälle wurden aus der damaligen Suite erneut ausgeführt.

**Work am 14.12.** Der gescheiterte Morgenlauf bleibt ungeklärt. Der spätere einmalige Work-Lauf ist als abgeschlossen protokolliert. In diesem Verlauf wurden GitHub, Dropbox-Lesen, reale Basisberechnung in Node, eine Websuche, Erstellen, Hochladen und Rücklesen einer neutralen Datei nachgewiesen. Das zusätzliche abschließende LF des Textabrufs änderte das JSON nicht. Der Projektstatus belegt außerdem eine getrennte interaktive Prüfung mit echtem Paket, Duplikat-, Konflikt- und Entscheidungstests auf Kopie. Ein weiterer Termin ohne protokollierten Start ist kein Erfolg. Diese Nachweise belegen weder einen regulären täglichen Bewertungsdurchlauf mit dem neuen Auftrag noch die anschließende Übernahme auf beiden Geräten.

**Was der Worker-Test bedeutet.** Der öffentliche, kostenfreie Gesundheitsaufruf antwortete und bezeichnete den allgemeinen Dienst mit Version 1. Laut Quelltext Zeile 48 prüft er nur die allgemeine Konfiguration. Er identifiziert den produktiven WoMo-Code nicht. Die geprüfte Kopie begrenzt den Kontext auf 60.000 Bytes, die Ausgabe auf 6.000 Tokens, die Werkzeugaufrufe auf drei und die Wartezeit auf 90 Sekunden. Die App wartet bis zu 110 Sekunden. Das sind Obergrenzen, kein Beleg für tatsächlich erfolgte Recherche. Im Test akzeptierte der Worker sogar einen unvollständigen Entwurf mit leeren Operationen ohne nachgewiesene Suche. Die App validiert anschließend strenger. Eine nichtleere Nachtoperation lieferte HTTP 502 „Ungültiges Bewertungspaket.“. Verbrauch wird vor der inhaltlichen Endprüfung verbucht. Die angezeigte Kostenrechnung ist eine Schätzung anhand hinterlegter Sätze. Es erfolgte kein Rechnungsabgleich.

**Empfehlung.** Zuerst eine gemeinsame fachliche Prüfung für alle drei Wege definieren. Ein Auftrag darf erst als vollständig gelten, wenn pro Alternative die konkrete Vorschau, alle betroffenen Verbindungen, Pflichtbedingungen, Quellen und offenen Angaben vorliegen. Eine Frage darf auch ausdrücklich als Rückfrage offenbleiben. Ein einzelner pauschaler Status „bewertet“ reicht dafür nicht. Die direkte API bis zur Klärung sichtbar als Textpilot behandeln. Kein höheres Budget allein behebt den Vertragswiderspruch.

## 6. Bewertung, Fahrplan und Kosten neu gedacht

### P2-08 · Eine gute Zahl darf keine ungeklärte Pflicht verdecken

Die Rechenformel ist als gewichteter Vergleich nachvollziehbar. Im Kontrollfall wurden zwei positive Kriterien mit Gewichten 1 und 9 sowie Werten 10 und 8 zu 8,2 verrechnet. Bei zwei Werten von 8 senkte ein Abzug mit Gewicht −5 und Ausprägung 6 den Wert von 8 auf 5. Die Ausgabe „Stark / Schwach“ betrachtet nur positive Gewichte. Ein entscheidender Abzug kann deshalb in der Erklärung fehlen.

**Vorschlag für eine verständliche Anzeige**

1. **Zulässigkeit zuerst.** Pro Reise Pflichtbedingungen festlegen. Pro Platz jeweils erfüllt, ungeklärt oder verletzt, mit Quelle und Stand. Ein Verstoß ergibt „ungeeignet“, eine offene Pflicht „noch zu klären“. Beides unabhängig von Punkten. Gleiches gilt für unumgängliche Abschnitte einer Route.
2. **Abdeckung offenlegen.** Bekanntes positives Gewicht geteilt durch gesamtes aktives positives Gewicht. Beispiel „10 Punkte aus 10 % der Kriterien, 2 von 3 Nächten bewertet“. Unbekanntes weder als 0 noch als erfüllt verbuchen. Negative Kriterien mit eigener Vollständigkeit ausweisen. Bei zu schmaler Basis auf Rangfolge verzichten.
3. **Nutzen vergleichen.** Für vergleichbare Plätze positive Werte und Abzüge getrennt erklären. Gewählte und lediglich vorgeschlagene Plätze getrennt kennzeichnen. Nächte nur bei Übernachtungsqualität gewichten. Tageshalte können trotzdem für Erreichbarkeit oder Fahrbelastung wichtig sein.
4. **Gemeinsame Entscheidung schützen.** Heute existieren zwei Stimmen, aber ein gemeinsamer Gewichtssatz. Eine Person darf ohne Gegenstimme entscheiden, bei abweichendem Vorschlag erscheint eine Rückfrage. Das entspricht dem vorgesehenen Ablauf. Optional je Person wenige besonders wichtige Wünsche ergänzen und bei stark abweichender Einschätzung beide Urteile nebeneinander zeigen. Zwei vollständige Parallelprofile würden unnötig viel Pflege erzeugen.

### P2-06/07 · Eine Reise ist mehr als die Summe der Platznoten

Die heutige Tour-Note misst vor allem Übernachtungsqualität. Lange Fahrtage, Umwege, ungeklärte Rückfahrt und Budgetüberschreitung drücken die Zahl nicht automatisch. Die Beschriftung „Platzqualität“ wäre ehrlicher. Daneben gehören **Termin passt**, **Fahrtage plausibel**, **Kostenstand** und **offene Pflichten**. Eine abgeschlossene Rundreise mit n Stationen braucht n + 1 Verbindungen. Bei null Stationen gibt es noch keinen Rundreiseplan. Fehlende Startdaten erlauben eine relative Darstellung ab Tag 1.

Ein Enddatum aus Start plus Übernachtungen ist als Rückkehrtag brauchbar, wenn die Rückfahrt an dem Tag machbar ist. Eine zusätzliche Nacht unterwegs muss selbst als Halt erscheinen. Fährübernachtungen und Tageshalte verdienen eigene Kategorien. Die Karte verbindet Koordinaten geradlinig. Sie ist keine Straßennavigation und belegt weder Fahrzeit noch Eignung für das Fahrzeug.

**Kostenbeispiel** für drei Nächte zu je 30 EUR und Maut 4 + 4 + 7 EUR ergibt 90 EUR für Übernachtungen und 15 EUR Maut. Die App zeigt diese Positionen separat. Die bekannte Zwischensumme beträgt 105 EUR. Kraftstoff, Fähren, Zuschläge, Strom, lokale Abgaben und weitere Reiseausgaben sind damit nicht automatisch abgedeckt. Bei Erweiterung zunächst nur eine nachvollziehbare Zwischensumme mit Preisbasis, Währung und offenen Positionen zeigen. Verbrauch und Kraftstoffpreis als freiwillige Rechengrößen. Ein schon im Stellplatzpreis enthaltener Zuschlag darf kein zweites Mal gezählt werden.

## 7. Prüftagebuch und Gegenproben

| Tatsächlicher Versuch | Ergebnis und Bewertungsgrenze |
|---|---|
| Browserdurchlauf in Chromium und WebKit | Je 12 Ansichten bei 320, 390, 430, 820 und 1.440 CSS-Pixeln. Start, Profil, Bearbeiten, Einstellungen, Reiseformular, Eingang, Bewertungsliste, Detail, Route, Station, Kriterien und Verlauf. Bei üblichen Testtexten kein horizontaler Seitenüberlauf. Ein 85 Zeichen langer ungetrennter Titel erzeugte in WebKit 1.157 Pixel Seitenbreite bei 390 Pixeln. |
| Bedienung mit echten Formularen | Neu → ein Erstauftrag. Identische Idee unmittelbar zweimal eingereicht → nur eine zusätzliche Idee. Zwei Testanhänge → zwei simulierte Dateiablagen und zwei Eingangseinträge. Umbenennung gespeichert, vollständige Löschung nach zwei Bestätigungen. Keine echte PDF-Auswertung. |
| Profil, reisespezifische Einstellung und Gegenvorschlag | Profilkriterium ausgeschaltet, für diese Reise aktiviert, Gewicht wirksam. Gegenvorschlag sperrte vorherige Optionen. Nach späterer Entfernung des Folgeeintrags siehe P2-05. |
| Erstauftrag und Wiederholung | Neuanlage plus Reparatur → ein Auftrag. Leere Altanlage repariert, Auftrag bewusst gelöscht, nächste Reparatur erzeugte keinen neuen. |
| Paket mit zwei neuen Stationen und Rückfahrt | Simulierte Dropbox-Liste über zwei Seiten, Paket beim ersten Durchgang einmal übernommen, beim zweiten übersprungen. Vor Entscheidung und nach Stimme null Stationen. Danach korrekte Reihenfolge A → B, 360 km einschließlich Rückfahrt. Beide Durchgänge luden dieselbe Paketdatei. |
| Stimmen und konkrete Änderungen | Schaltfläche für Vorschlag speicherte die Stimme. Entscheidung setzte im Browser zwei auf vier Nächte. Im getrennten Normalisierungstest änderte sich der Wert zwei erst bei Entscheidung auf drei. Ein geänderter Stand blockierte explizite veraltete Operationen. Die reale Rückfrage auf dem zweiten Gerät bleibt offen. |
| Stationen, GPS und Karte | Tausch zweier Stationen öffnete drei Fahrten. Rücknahme stellte 360 km wieder her. Breitengrad 91 abgewiesen, 50.25 und 8.5 übernommen, zwei Fahrten geöffnet. Leaflet initialisiert, vier interaktive Kartenobjekte im Kontrollfall. Externe Kacheln, Satellitenbild und Navigation nicht verifiziert. |
| Kalender und fehlende Beträge | 28.02.2028 + drei Nächte = 02.03.2028. Beide deutschen Zeitumstellungen 2027 im Test korrekt. 360 km, sieben Stunden, 90 EUR Übernachtung, 15 EUR Maut. Ohne Rückfahrt eine offene Etappe. Fehlender Preis beim ersten Halt führte korrekt zu 30 EUR Teilwert. |
| API-Ersatzdienst und Entwurf | Ein künstlicher Modellaufruf, eine Bestätigung, simuliertes Dropbox-HTTP 500 beim Paket-Upload. Entwurf blieb lokal. Wiederholung übernahm eine Bewertung ohne zweiten Modellaufruf. Kein echter API-Verkehr. |
| Worker-Kopie und lokale Datenbank | Leerer Auftrag → 200 ohne Modell, übergroßer Kontext → 413 ohne Modell, Entwurf ohne Operationen → 200, mit Operation → 502. Lokaler Verbrauchsabruf möglich. Fehler- und Reservierungsfolge siehe P2-14. |
| Abgleich und Wiederanlauf | Unabhängige Eingaben vereinigt. Gezielte Störungen umfassten veraltete Revision, ausbleibende Antwort, vier Konflikte, verlorene Anmeldung, vollen bzw. teilweise beschreibbaren Gerätespeicher und konkurrierende Löschungen. Siehe P1-1 bis P1-4 und P2-01/02. |
| Versionswechsel | Simulierte V40 bei fokussiertem Feld ohne Neuladen. Nach Fokusverlust Navigation zu `?u=40` mit bisheriger Ansicht. Kein echtes Update ausgerollt. Kein Service Worker im Git-Baum. |
| Datenmenge | 40 Stationen, vier Kandidaten je Station, je drei längere Zusatzbeschreibungen, 60 Verlaufsschritte ergaben rund 3,38 Mio. JSON-Zeichen. Eine vollständige JSON-Kopie dauerte in mehreren lokalen Node-Läufen rund 22–30 ms im Mittel über jeweils zehn Kopien. Keine iPhone-Messung, keine garantierte Speichergrenze. |

### P3 · Bedienkomfort und technische Vereinfachung

| ID | Beobachtung und Empfehlung | Aufwand |
|---|---|---|
| 01 T/C | Auf 390 Pixeln beanspruchen Karte und Kopf viel Platz. Kompakt blendet die Karte nicht aus. Auf Fahrt nächste Station, offene Fragen und letzten bestätigten Abgleich zuerst zeigen. Karte einklappbar machen. 925–963. | 1–2 PT |
| 02 T/C | Normale Textgrößen sind brauchbar, Status und Warnungen nutzen teils 11–13 px. Lange Begriffe umbrechen, Warnungen und Schaltflächen bei vergrößerter Schrift prüfen. Einheitliche große Berührungsflächen, beschriftete Symbole. style.css 31–46, app.js 912–924. | 1–2 PT |
| 03 C/E | Nach Wahl einer Alternative reichen aktuell Auswahl und Entscheidung, bei abweichender Stimme kommt eine Bestätigung hinzu. Den kurzen Ablauf für reine Merkpunkte behalten. Bei Routenänderungen zuvor kompakt „vorher → nachher“ mit Ort, Nächten, Fahrten und Kosten zeigen. 820–829, 1202–1213. | 1–3 PT |
| 04 C | Der manuelle Knopf öffnet ChatGPT, kopiert asynchron und ignoriert Kopierfehler. Zwei weitere Handlungen bleiben nötig. Klarer „Auftrag kopieren und ChatGPT öffnen“, mit sichtbarem Ersatztext bei Fehlschlag. Die drei KI-Aktionen nach Zweck ordnen. 5–6, 801–808, 1185. | 0,5–1 PT |
| 05 T/C | Nur die letzten 30 Eingänge sind sichtbar, nur zehn passende Texte gehen pro API-Lauf mit. Arbeitsvorrat und ausgeblendete offene Eingänge separat anzeigen. Die doppelte Idee wird nur direkt hintereinander während zehn Sekunden unterdrückt. 653–655, 785–789, 1270. | 1 PT |
| 06 T/C | Ein Paket ohne Quellen wurde im allgemeinen Import akzeptiert. Quellen an Optionen werden teilweise über Namensvergleich zugeordnet. Fundstelle, Abrufdatum und Zuordnung je Behauptung bzw. Platz strukturiert führen. Für reine Rückfragen keine Quelle erzwingen. 852–883, ai-reviews.js 82–87. | 1–3 PT |
| 07 T/C | Volle Verlaufsstände, wiederholte Kopien, komplette Dateiübertragung und erneutes Laden alter Pakete kosten Speicher und Mobilfunkdaten. Leerlaufabgleich jede Minute bei sichtbarer App. Paketrevisionen merken, unterbrochene Verarbeitung nachholen, Verlauf kompakter sichern. 293–296, 386–388, 443–505, 519–526, 1349. | 2–5 PT |
| 08 C/R | Authentifizierung, Datenmodell, UI und Synchronisation liegen in einem großen Skript. Prüfer und Ausführung verwenden getrennte Operationslogik. Eine gemeinsame reine Funktion für Vorschau, Prüfung und Übernahme schaffen. Alte Befehle wie `weight` nur nach Bestandsprüfung entfernen. 174–186, 297–340, ai-reviews.js 53–82. | 3–5 PT |
| 09 C/R | Fotos und PDFs werden vor dem zugehörigen Eintrag einzeln hochgeladen. Abbruch kann verwaiste Dateien hinterlassen. Lokale Dateiauswahl überlebt keinen Neustart. Pro Anhang den Fortschritt ausweisen, Fortsetzen erlauben, keine ungefragte Bereinigung. 1288–1310. | 1–3 PT |
| 10 C/R | Versionstest fängt Fehler still ab. Bei vorauseilender Versionsdatei ist wiederholtes Laden denkbar. Manifest-Icons tragen noch v=2. Build-Kennung vereinheitlichen, einmaligen Aktualisierungsversuch und sichtbaren Wiederholknopf vorsehen. 1335–1350, manifest.webmanifest. | 0,5–1 PT |

**P4 · Optional, erst nach Stabilisierung.** Eine ausdrücklich offline verfügbare, datierte Lesekopie der nächsten Tage mit letzter bestätigter Route und Notfallangaben wäre unterwegs besonders nützlich (2–4 PT). Daneben kommen ein Export an vorhandene Navigation (1–3 PT) und eine gemeinsame Vergleichsansicht von höchstens drei konkreten Routenvarianten (2–4 PT) infrage. Einen eigenen Navigationsdienst, weitere Bewertungszahlen und zusätzliche Automatikschalter würde ich vorerst weglassen. Externe Kosten und Nutzungsrechte wären vor einer späteren Integration gesondert zu klären.

## 8. Empfohlene Reihenfolge und Freigabe

| Schritt | Umfang | Richtwert | Nachweis vor dem nächsten Schritt |
|---|---|---|---|
| 1. Arbeit sichern | P1-1 bis P1-3, P2-01/02/03/11, automatische Regressionstests | 8–14 PT | Zwei Geräte, Speicherfehler, Ablauf der Anmeldung und verlorene Antwort ohne stillen Verlust |
| 2. Entscheidungen absichern | P1-4 bis P1-7, P2-04/05, gemeinsame Routenvorschau | 8–15 PT | Jede Alternative ergibt genau die Vorschau, Rücknahme ab erster Änderung, feste und ausgeschlossene Plätze geschützt |
| 3. Aussagekraft herstellen | P2-06/07/08/10/15, klare Hinweise auf fehlende Daten, Pflege des Profils | 6–12 PT | Pflichtverletzung und offene Pflichtfrage unterscheidbar, Rückkehr und Kostenteile plausibel |
| 4. KI-Wege angleichen | P2-09/12/14, Quellen, gemeinsamer Auftragsvertrag | 6–12 PT | Gleicher anonymisierter Musterauftrag für alle Wege, Prüfung auf Kopie vor jeder Übernahme, keine doppelte Abrechnung |
| 5. Unterwegs erproben | Bedienung, Paketverkehr, Karten und Aktualisierung nach Auswahl | 3–7 PT | Zwei echte iPhones, iPad und Mac mit Testkonto, schlechtem Netz, Neustart und Versionswechsel |

Dokumentationswidersprüche und Schutz der Datenübertragung sollten bereits in Schritt 1 behandelt werden. Die Schätzungen überschneiden sich und enthalten keine Wartezeiten für echte Zeitläufe oder Freigaben. Der wichtigste nächste Abnahmetest ist keine neue Funktion. **Beide Personen müssen nach einer unterbrochenen und anschließend konkurrierenden Bearbeitung sehen können, was tatsächlich gespeichert wurde und was noch entschieden werden muss.**

Für die nächste gemeinsame Besprechung empfehle ich, zuerst die Regeln für Löschkonflikte, feste Plätze und den Umfang von „Zurück auf hier“ festzulegen. Danach lässt sich die technische Umsetzung abgrenzen. Zur fachlichen Freigabe der Automatik braucht es zusätzlich einen regulären Lauf ohne neue Arbeit, einen mit offenem Musterauftrag, einen Wiederholungslauf ohne Duplikat und die sichtbare Übernahme auf beiden Geräten. Ein kostenpflichtiger Vergleichslauf bleibt einer ausdrücklichen gesonderten Freigabe vorbehalten.
