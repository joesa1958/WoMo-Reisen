# WoMo-Reisen

**Verbindlicher Arbeitsbeginn für Chat und Work:** Zuerst [PROJEKTSTATUS.md](PROJEKTSTATUS.md) und die aktuelle Versionsnummer lesen. Nach Entwicklungsänderungen und relevanten Tests den Projektstatus aktualisieren.

Reiseplanung fürs Wohnmobil – fürs iPhone gemacht, auf Basis der Reise-App [Urlaubspackliste](https://github.com/joesa1958/Urlaubspackliste).

- **Eingabe:** ein großes freies Feld für Ideen, Orte, Wünsche, Kriterien, Links und KI-Antworten (auch Fotos/PDFs)
- **Bewertung:** Claude prüft die Einträge auf Anstoß im Chat und legt pro Vorschlag einen Prüfbericht mit Folgen für die Route, Alternativen A–D und Empfehlung an. Jörg oder Anne entscheiden direkt – oder markieren eine Alternative als sichtbaren Vorschlag für den anderen. Nur wenn der andere etwas anderes vorgeschlagen hat, fragt die App vor dem Entscheiden nach.
- **Route:** Zeitleiste mit Stationen, Nächten, Daten, Etappen (km, Fahrzeit, Hinweise), Kandidaten mit Noten, Tour-Note mit Begründung, Karte (OpenStreetMap). Kompakt/ausführlich.
- **Verlauf:** jede Änderung an der Route wird gespeichert und lässt sich zurücknehmen.
- **Stammprofil:** Kriterien mit Gewichten 1–10 (Abzüge negativ) und Grundangaben; gilt für alle Reisen, pro Reise anpassbar.

## Wo liegt was?

| Was | Wo |
|---|---|
| Programm | dieses Repo – öffentlich, **enthält keine persönlichen Daten** |
| Webseite | https://joesa1958.github.io/WoMo-Reisen/ (GitHub Pages, Branch `main`, Ordner `/`) |
| Planung (Profil, Reisen) | Dropbox: `Apps/Wohnmobil-Checkliste/womo-reisen.json` |
| Hochgeladene Fotos/PDFs | Dropbox: `Apps/Wohnmobil-Checkliste/womo-reisen/<Reise>/` |
| Dropbox-Zugang | App **Wohnmobil-Checkliste** (gemeinsam mit Checkliste und Reise-App); Redirect URI `https://joesa1958.github.io/WoMo-Reisen/` |

Ohne Dropbox-Verbindung zeigt die Seite nur „Verbindung zur Dropbox herstellen“.

## Einrichten auf dem iPhone

1. In Safari https://joesa1958.github.io/WoMo-Reisen/ öffnen, Teilen → **Zum Home-Bildschirm**.
2. Über das neue Symbol öffnen, **Verbindung zur Dropbox herstellen**, mit dem gemeinsamen Konto anmelden, Code einfügen.
3. Einmal wählen, wer das iPhone benutzt (Jörg oder Anne).

## Sicherung

Dropbox hebt frühere Versionen von `womo-reisen.json` auf (Versionsverlauf). In der App: Einstellungen → Exportieren.

Datenformat und Arbeitsweise für Claude: [DATENFORMAT.md](DATENFORMAT.md).

Neues iPhone oder neuer Mac, Notfall: [INSTALLATION.md](INSTALLATION.md) (gilt für alle Reise-Apps).
