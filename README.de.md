<p align="right">
  <a href="README.md">🇬🇧 English</a> · <b>🇩🇪 Deutsch</b> · <a href="https://mardrass1337.github.io/Teamspeak-6-Overlay/">🌐 Website</a>
</p>

# TS6 Overlay – Sprecher-Anzeige für TeamSpeak 6 (wie das Discord-Overlay)

Zeigt dir mitten im Spiel, **wer in deinem TeamSpeak-Kanal ist und wer gerade spricht** – mit Avatar-Kreis, grünem Sprech-Ring und Stumm-/Taub-Symbolen, genau wie das Overlay von Discord.
Größe, Position und Durchsichtigkeit stellst du selbst ein. Alles ist auf Deutsch. Für Windows 10/11 (64 Bit).

![Overlay über einem Spiel](screenshots/01-overlay-demo.png)

## ⬇️ Download

**[Neueste Version herunterladen (Releases)](https://github.com/Mardrass1337/Teamspeak-6-Overlay/releases/latest)**

| Datei | Für wen? |
|---|---|
| **`TS6-Overlay-Setup-1.0.1.exe`** | **Empfohlen.** Installer, startet in 1–2 Sekunden, keine Admin-Rechte nötig. |
| `TS6-Overlay-1.0.1-win-x64.zip` | Ohne Installation, z. B. zum Weitergeben an Freunde. |

**Installer:** `TS6-Overlay-Setup-1.0.1.exe` doppelklicken. Installiert einmalig nach `%LOCALAPPDATA%\Programs\…`, legt Desktop- und Startmenü-Verknüpfung an und startet das Overlay. Deinstallieren: Windows-Einstellungen → Apps.

**ZIP:** `TS6-Overlay-1.0.1-win-x64.zip` **komplett entpacken** (nicht aus dem ZIP heraus starten!), z. B. nach `C:\Apps\`, dann im Ordner `TS6 Overlay.exe` starten.

> ⚠️ Windows meldet beim ersten Mal evtl. „Der Computer wurde durch Windows geschützt“ (die App ist nicht digital signiert): **„Weitere Informationen“ → „Trotzdem ausführen“**.

> Die alte „portable.exe“ (1.0.0) gibt es nicht mehr: Sie hat sich bei jedem Start erst in den Temp-Ordner entpackt (langsam, Virenscanner prüft alles) und auf manchen PCs blieben die Fenster leer.

<details>
<summary><b>Aus dem Quellcode starten/bauen</b> (braucht Node.js 20 oder neuer)</summary>

```
npm install
npm start          # normal starten
npm run demo       # Demo-Modus mit Fake-Nutzern (ohne TeamSpeak)
npm run dist       # Windows-Installer + ZIP neu bauen (Ergebnis im Ordner dist/; auf Linux wird "wine" benötigt)
```
</details>

## Erster Start – in TeamSpeak freigeben (einmalig)

1. In **TeamSpeak 6**: *Einstellungen → Remote Apps* → **aktivieren** (Port bleibt 5899).
2. Overlay starten. Das Einstellungsfenster öffnet sich automatisch und zeigt „Warte auf Freigabe“.
3. In TeamSpeak erscheint eine Anfrage **„TS6 Overlay“** → **zulassen**.
4. Fertig. Der Schlüssel wird gespeichert (verschlüsselt, wenn Windows das unterstützt) – ab jetzt ist **keine Freigabe mehr nötig**, auch nicht nach Neustarts.
   Neu anfragen lassen: Einstellungen → „Freigabe zurücksetzen“.

Danach läuft das Programm im Hintergrund (Symbol im **Infobereich neben der Uhr**, ggf. über den kleinen Pfeil ^). Es zeigt automatisch den Kanal, in dem du gerade bist – auch bei Kanalwechsel, und bei mehreren Server-Tabs den aktiven.

## Bedienung

| Was | Wie |
|---|---|
| Einstellungen öffnen | Klick auf das Tray-Symbol (oder Rechtsklick → Einstellungen) |
| **Größe** | Einstellungen: Regler „Größe“ (50–300 %) |
| **Durchsichtigkeit** | Einstellungen: Regler „Deckkraft“ (10–100 %) |
| **Position** | Ecken-Buttons (oben/unten, links/rechts) + Abstand zum Rand, oder **Bearbeitungsmodus** zum freien Verschieben; Monitor wählbar |
| Nur Sprecher | Haken „Nur Sprecher anzeigen“ – es erscheinen nur die, die gerade sprechen (kurzes Nachleuchten) |
| Weitere Haken | Namen, Avatare, Kanalname, „mich selbst“ ein/aus. Ohne Namen bleiben nur die Kreise |
| Mit Windows starten | Haken in den Einstellungen |

<p>
<img src="screenshots/05-bearbeitungsmodus.png" alt="Bearbeitungsmodus" width="60%">
<img src="screenshots/07-einstellungen.png" alt="Einstellungsfenster" width="30%">
</p>

### Bearbeitungsmodus (Overlay verschieben)
Im Normalbetrieb ist das Overlay **klick-durchlässig** (Mausklicks gehen ins Spiel). Zum Anpassen:
**Strg + Umschalt + F9** drücken → das Overlay bekommt einen blauen Rahmen.
- **Ziehen** mit der linken Maustaste = verschieben
- **Mausrad** = Größe, **Umschalt + Mausrad** = Deckkraft
- Nochmal **Strg + Umschalt + F9** = Modus beenden (Einstellungen werden automatisch gespeichert)

### Tastenkürzel (global, auch im Spiel; in den Einstellungen änderbar)
| Kürzel | Funktion |
|---|---|
| Strg + Umschalt + F9 | Bearbeitungsmodus an/aus |
| Strg + Umschalt + F10 | Overlay ein-/ausblenden |
| Strg + Umschalt + F11 | „Nur Sprecher“ an/aus |

### Symbole
Grüner Ring = spricht · rotes Mikro = Mikrofon stumm · rote Kopfhörer = Ton aus (taub) · ausgegraut = abwesend.

## ⚠️ Wichtige Einschränkung: Vollbild
Das Overlay ist ein eigenes, transparentes Fenster **über dem Spiel**. Das funktioniert, wenn das Spiel im **Fenster-** oder **rahmenlosen Fenstermodus („Borderless / Randloses Fenster“)** läuft.
Im **exklusiven Vollbild** („Fullscreen“) übernimmt das Spiel die ganze Grafikkarte – dann kann *kein* Programm dieser Art darüber zeichnen. Lösung: im Spiel auf „Rahmenlos“/„Borderless Windowed“ umstellen (kostet meist kaum Leistung).
Auch Spiele mit Anti-Cheat, die fremde Fenster blockieren, können Probleme machen (das Overlay greift nicht ins Spiel ein, es ist nur ein Fenster).

## Wo liegen meine Einstellungen?
`%APPDATA%\TS6 Overlay\settings.json` (Windows-Adressleiste: `%APPDATA%` eingeben). Löschen = alles zurücksetzen.

## Fehlersuche
| Anzeige | Bedeutung / Lösung |
|---|---|
| „TeamSpeak 6 nicht erreichbar“ | TS6 starten, *Einstellungen → Remote Apps* aktivieren; stimmt der Port (Standard 5899)? Port unter Einstellungen → System anpassen |
| „Warte auf Freigabe“ | Anfrage „TS6 Overlay“ in TeamSpeak bestätigen |
| „Freigabe abgelehnt“ | In TS6 unter Remote Apps zulassen; die App fragt alle 20 s neu |
| Overlay leer | Du bist in TS6 mit keinem Server verbunden / „Overlay einblenden“ ist aus (Strg+Umschalt+F10) |
| **Fenster leer / nur dunkelgrau / schwarz** | Meist ein Grafiktreiber-Problem auf diesem PC. Die App schaltet nach ca. 15 s von selbst in den **Kompatibilitätsmodus** (Software-Darstellung) und startet neu. Manuell: Tray-Symbol → Rechtsklick → **„Grafik-Kompatibilitätsmodus (bei leerem Fenster)“** anhaken, oder die Datei `TS6 Overlay (Kompatibilitaetsmodus).bat` im Programmordner starten. Im Kompatibilitätsmodus ist das Overlay etwas weniger flüssig. |
| Irgendwas anderes klemmt | Tray-Symbol → Rechtsklick → **„Log-Datei öffnen“** und die Datei schicken (`%APPDATA%\TS6 Overlay\ts6-overlay.log`). Dort stehen Startpfade, Grafik-Info, Fehler der Fenster und der TeamSpeak-Verbindungsstatus. |
| Tastenkürzel-Feld rot | Kürzel ist schon von einem anderen Programm belegt – anderes wählen |
| Kein Avatar | Dann wird ein farbiger Buchstabe gezeigt (nur bei Nutzern mit myTeamSpeak-Avatar gibt es Bilder) |

## Für Neugierige
- Technik: Electron (Chromium) – transparentes, immer-oben-Fenster; Daten kommen live über die offizielle TS6-Schnittstelle „Remote Apps“ (WebSocket `127.0.0.1:5899`). Es werden keine Daten ins Internet gesendet (Avatare werden nur von TeamSpeaks eigenen Servern geladen).
- Protokoll und Quellen: [`docs/PROTOKOLL.md`](docs/PROTOKOLL.md)
- Tests: `npm test` (Zustandslogik, Einstellungen, Verbindung gegen einen Mock-TS6-Server). Mock zum Ausprobieren: `node test/mock-cli.js`.
- Screenshots neu erzeugen: `npm run screenshots` (Linux mit xvfb).

## Hinweis zu KI
Dieses Projekt (Code, Dokumentation und Tests) entstand mit Unterstützung von KI.

## Lizenz
[MIT](LICENSE) – nicht mit TeamSpeak (TeamSpeak Systems GmbH) oder Discord verbunden.
