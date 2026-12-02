# Reise-Apps – Installation, Gerätewechsel, Notfall

Gilt für alle vier Web-Apps von Jörg und Anne:

| App | Adresse | Repo | Daten |
|---|---|---|---|
| WoMo-Reisen (Planung) | https://joesa1958.github.io/WoMo-Reisen/ | `joesa1958/WoMo-Reisen` | Dropbox `Apps/Wohnmobil-Checkliste/womo-reisen.json` (+ Ordner `womo-reisen/` für Fotos/PDFs) |
| Reisen (Urlaubspackliste) | https://joesa1958.github.io/Urlaubspackliste/ | `joesa1958/Urlaubspackliste` | Dropbox `Apps/Wohnmobil-Checkliste/urlaubspackliste.json` (+ Ordner `reisen/`) |
| WoMo-Check (Wohnmobil-Checkliste) | https://joesa1958.github.io/Wohnmobil-Checkliste/ | `joesa1958/Wohnmobil-Checkliste` | Dropbox `Apps/Wohnmobil-Checkliste/listen.json` |
| Linas Futterplan | https://joesa1958.github.io/Linas-Futterplan/ | `joesa1958/Linas-Futterplan` | nur lokal auf dem Gerät |

## 1. Was ist wo gesichert?

**In der Cloud – bleibt bei jedem Gerätewechsel erhalten:**
- **Programme:** vollständig auf GitHub (Konto `joesa1958`). Die Webseiten laufen über GitHub Pages, unabhängig von Mac oder iPhone.
- **Alle Planungs- und Listendaten:** in der gemeinsamen Dropbox (App-Ordner „Wohnmobil-Checkliste“). Dropbox hebt frühere Versionen auf.
- **Dropbox-Zugang der Apps:** Dropbox App Console → App „Wohnmobil-Checkliste“ (App-Key steht im Code, Redirect-URIs der drei Dropbox-Apps sind dort eingetragen).
- **Claude:** Gedächtnis, Projekt „Reise-Apps“ und die geplante Aufgabe „WoMo-Reisen Eingang verarbeiten“ hängen am Claude-Konto.

**Nur auf dem Gerät – muss neu eingerichtet werden:**
- Die Anmeldung der Apps bei Dropbox (je iPhone und je App einmal).
- In WoMo-Reisen: „Wer benutzt dieses iPhone?“ (Jörg/Anne), Entwürfe im Eingabefeld.
- **Noch nicht abgeglichene Änderungen** (Statuszeile zeigt dann „Änderungen noch nicht gespeichert“).
- Laufender Fortschritt beim Prüfen/Packen in WoMo-Check und Reisen.
- Linas Futterplan: die gewählten Einstellungen.
- Auf dem Mac: die Bindung der geplanten Claude-Aufgabe an genau diesen Mac.

## 2. Vor dem Wechsel (5 Minuten)

1. Jede Dropbox-App einmal öffnen und warten, bis unten **„Dropbox synchron“** steht – dann ist nichts mehr nur lokal.
2. Optional eine Handsicherung: in WoMo-Check, Reisen und WoMo-Reisen jeweils **Einstellungen → Exportieren**.
3. Linas Futterplan: aktuelle Einstellungen kurz notieren oder einen Screenshot machen.
4. Prüfen, dass die Zugangsdaten im Passwortmanager liegen: **GitHub** (`joesa1958`, inkl. Zwei-Faktor), **Dropbox** (gemeinsames Konto), **Claude**.

## 3. Neues iPhone einrichten

Für jede App:
1. Adresse aus der Tabelle oben in **Safari** öffnen.
2. Teilen → **Zum Home-Bildschirm** → „Als Web-App öffnen“ eingeschaltet lassen → Hinzufügen.
3. App **über das neue Symbol** öffnen.
4. Bei den Dropbox-Apps: **„Verbindung zur Dropbox herstellen“** → mit dem gemeinsamen Konto anmelden → erlauben → den angezeigten **Code kopieren** → zurück in die App → einfügen → „Code bestätigen“.
5. WoMo-Reisen: **Jörg** oder **Anne** wählen.
6. Linas Futterplan: Einstellungen neu wählen.

Hinweis: Auch nach einer Wiederherstellung aus einem iPhone-Backup müssen die Apps meist neu verbunden werden – die Daten selbst kommen aus der Dropbox.

## 4. Neuen Mac einrichten

Der Mac wird nur für Claude gebraucht (Lesen/Schreiben der Dropbox-Datei, abendlicher Lauf). Die Apps selbst laufen ohne Mac.

1. **Dropbox** für macOS installieren und mit dem gemeinsamen Konto anmelden. Der Ordner liegt dann unter `~/Library/CloudStorage/Dropbox/` – darin `Apps/Wohnmobil-Checkliste/`.
2. **Claude Desktop** installieren und mit demselben Claude-Konto anmelden.
3. In einem Claude-Chat den Zugriff erlauben, wenn Claude nach dem Ordner `~/Library/CloudStorage` fragt.
4. **Geplante Aufgabe umziehen:** Die Aufgabe „WoMo-Reisen Eingang verarbeiten“ (täglich 20:57 Uhr) ist an den alten Mac gebunden. Auf dem neuen Mac in Claude Desktop bei dieser Aufgabe „Diesen Computer verwenden“ einschalten – oder im Chat sagen: **„Richte die geplante Aufgabe WoMo-Reisen für diesen Mac neu ein.“**
5. Test: im Chat „Bitte Eingang von WoMo-Reisen verarbeiten“ – Claude muss die Datei lesen können.

## 5. Notfall – etwas ist weg

- **Daten verändert oder gelöscht:** dropbox.com → `Apps/Wohnmobil-Checkliste/` → Datei → **Versionsverlauf** → ältere Version wiederherstellen (gelöschte Dateien unter „Gelöschte Dateien“). Danach in der App aktualisieren. Alternativ eine exportierte Sicherung importieren (WoMo-Check, Reisen).
- **WoMo-Reisen zeigt eine Reise nicht mehr:** im Reiter Route → **Verlauf** → „Zurück auf hier“; ganze Reise gelöscht → Dropbox-Versionsverlauf.
- **Webseite nicht erreichbar:** im jeweiligen Repo Settings → **Pages** → „Deploy from a branch“, `main`, `/ (root)`.
- **Anmeldung klappt nicht:** Dropbox App Console → App „Wohnmobil-Checkliste“ → Settings → OAuth 2 → **Redirect URIs** müssen genau so enthalten sein (mit Schrägstrich am Ende):
  `https://joesa1958.github.io/Wohnmobil-Checkliste/` · `https://joesa1958.github.io/Urlaubspackliste/` · `https://joesa1958.github.io/WoMo-Reisen/`; „Öffentliche Clients zulassen“ eingeschaltet.
- **Dropbox-App gelöscht:** neue App mit Zugriff „App-Ordner“ anlegen, „Öffentliche Clients zulassen“ einschalten, die drei Redirect-URIs eintragen, den neuen App-Key in allen drei Repos in `app.js` (`DROPBOX_APP_KEY`) eintragen und die Datendateien in den neuen App-Ordner kopieren.
- **Code zusätzlich sichern:** im Repo → Code → **Download ZIP**.

## 6. Nicht Teil dieser Anleitung

Die **Ablage-Automatik** (Hazel/Python auf dem Mac) ist ein eigenes Projekt und läuft lokal – für sie gilt diese Anleitung nicht.
