<p align="right">
  <b>🇬🇧 English</b> · <a href="README.de.md">🇩🇪 Deutsche Version</a> · <a href="https://mardrass1337.github.io/Teamspeak-6-Overlay/">🌐 Website</a>
</p>

# TS6 Overlay – Discord-Style Voice Overlay for TeamSpeak 6

**TS6 Overlay** is a free, open-source **TeamSpeak 6 overlay** for Windows. It shows you right on top of your game **who is in your TeamSpeak channel and who is talking**, with avatar circles, a green Discord-style speaking ring and mute/deafen icons – just like the Discord overlay.

Size, position and opacity are fully adjustable. It uses the official **TeamSpeak 6 Remote Apps** interface, so nothing has to be injected into the game or into TeamSpeak.

> Note: the app's user interface is currently in **German**. The buttons and labels are simple (e.g. *Größe* = size, *Deckkraft* = opacity, *Nur Sprecher anzeigen* = show speakers only), and this README explains every option.

![TeamSpeak 6 overlay on top of a game](screenshots/01-overlay-demo.png)

## ⬇️ Download (Windows 10/11, 64-bit)

**[Download the latest release](https://github.com/Mardrass1337/Teamspeak-6-Overlay/releases/latest)**

| File | For whom? |
|---|---|
| **`TS6-Overlay-Setup-1.0.1.exe`** | **Recommended.** Installer, starts in 1–2 seconds, no admin rights needed. |
| `TS6-Overlay-1.0.1-win-x64.zip` | No installation, e.g. to pass it on to friends. |

**Installer:** double-click `TS6-Overlay-Setup-1.0.1.exe`. It installs once to `%LOCALAPPDATA%\Programs\…`, creates desktop and Start menu shortcuts and launches the overlay. Uninstall via Windows Settings → Apps.

**ZIP:** extract `TS6-Overlay-1.0.1-win-x64.zip` **completely** (don't start it from inside the ZIP!), e.g. to `C:\Apps\`, then run `TS6 Overlay.exe` in that folder.

> ⚠️ On first start Windows may show *"Windows protected your PC"* (the app is not code-signed): click **"More info" → "Run anyway"**.

## ✨ Features

- **See who is talking** – everyone in your current channel is listed with avatar (or coloured initial letter), nickname and a **green Discord-style ring while speaking**
- **Mute/deafen icons** – red microphone = microphone muted, red headphones = sound muted (deafened), greyed out = away
- **Speakers-only mode** – show only the people who are talking right now (with a short afterglow)
- **Adjustable size, position & opacity** – size 50–300 %, opacity 10–100 %, corners + edge distance, free placement with the mouse, monitor selection
- **Show/hide options** – names, avatars, channel name and "myself" can be toggled; without names only the circles remain
- **Click-through** – mouse clicks go straight to the game during normal use
- **Tray menu & global hotkeys** – works even while gaming
- **Follows you automatically** – always shows the channel you are in, also after channel switches and on the active tab when several servers are open
- **Remembers the approval** – you only approve the app once in TeamSpeak 6
- **Compatibility mode** – automatic fallback to software rendering if the windows stay blank on some PCs, plus a diagnostic log file
- **Windows installer + portable ZIP**
- **Privacy-friendly** – talks only to TeamSpeak on your own PC (`127.0.0.1`); no data is sent to the internet (avatars are only loaded from TeamSpeak's own servers)

<p>
<img src="screenshots/05-bearbeitungsmodus.png" alt="Edit mode: move the overlay with the mouse" width="60%">
<img src="screenshots/07-einstellungen.png" alt="TS6 Overlay settings window" width="30%">
</p>

## 🚀 Quick setup

1. In **TeamSpeak 6** open *Settings → Remote Apps* and **enable** it (leave the port at 5899).
2. Start TS6 Overlay. The settings window opens and shows *"Warte auf Freigabe"* (waiting for approval).
3. TeamSpeak shows a request **"TS6 Overlay"** → **allow** it.
4. Done. The key is stored (encrypted if Windows supports it), so **you won't be asked again**, even after restarts.
   To request approval again: Settings → *"Freigabe zurücksetzen"*.

The program then runs in the background (icon in the **system tray next to the clock**, possibly behind the small ^ arrow).

### Controls

| What | How |
|---|---|
| Open settings | Click the tray icon (or right-click → *Einstellungen*) |
| **Size** | Settings: slider *Größe* (50–300 %) |
| **Opacity** | Settings: slider *Deckkraft* (10–100 %) |
| **Position** | Corner buttons (top/bottom, left/right) + edge distance, or **edit mode** for free placement; monitor selectable |
| Speakers only | Checkbox *Nur Sprecher anzeigen* |
| Start with Windows | Checkbox in the settings |

### Edit mode (moving the overlay)
Normally the overlay is **click-through**. To adjust it, press **Ctrl + Shift + F9** → the overlay gets a blue frame.
- **Drag** with the left mouse button = move
- **Mouse wheel** = size, **Shift + mouse wheel** = opacity
- Press **Ctrl + Shift + F9** again = leave edit mode (settings are saved automatically)

### Global hotkeys (also work in-game; can be changed in the settings)
| Hotkey | Function |
|---|---|
| Ctrl + Shift + F9 | Edit mode on/off |
| Ctrl + Shift + F10 | Show/hide overlay |
| Ctrl + Shift + F11 | Speakers-only mode on/off |

## ⚠️ Important limitation: fullscreen
The overlay is its own transparent window **on top of the game**. This works when the game runs in **windowed** or **borderless windowed** mode.
In **exclusive fullscreen** the game takes over the whole GPU – then *no* program of this kind can draw on top of it. Fix: switch the game to "Borderless" (usually costs almost no performance).
Games with anti-cheat that block foreign windows may also cause problems (the overlay does not touch the game, it is just a window).

## Where are my settings stored?
`%APPDATA%\TS6 Overlay\settings.json` (type `%APPDATA%` into the Windows address bar). Deleting it resets everything.

## 🛠️ Troubleshooting

| Symptom | Meaning / fix |
|---|---|
| *"TeamSpeak 6 nicht erreichbar"* (not reachable) | Start TS6, enable *Settings → Remote Apps*; is the port correct (default 5899)? Change the port under Settings → System |
| *"Warte auf Freigabe"* (waiting for approval) | Confirm the "TS6 Overlay" request in TeamSpeak |
| *"Freigabe abgelehnt"* (approval denied) | Allow it in TS6 under Remote Apps; the app asks again every 20 s |
| Overlay empty | You are not connected to a server in TS6 / the overlay is hidden (Ctrl+Shift+F10) |
| **Windows blank / only dark grey / black** | Usually a graphics driver issue on that PC. After about 15 s the app switches to **compatibility mode** (software rendering) by itself and restarts. Manually: tray icon → right-click → tick **"Grafik-Kompatibilitätsmodus (bei leerem Fenster)"**, or run `TS6 Overlay (Kompatibilitaetsmodus).bat` in the program folder. In compatibility mode the overlay is a bit less smooth. |
| Something else is wrong | Tray icon → right-click → **"Log-Datei öffnen"** (open log file) and send the file (`%APPDATA%\TS6 Overlay\ts6-overlay.log`). It contains start paths, graphics info, window errors and the TeamSpeak connection status. |
| Hotkey field red | The hotkey is already used by another program – choose another one |
| No avatar | A coloured initial letter is shown instead (images only exist for users with a myTeamSpeak avatar) |

<details>
<summary><b>Build from source</b> (requires Node.js 20 or newer)</summary>

```
git clone https://github.com/Mardrass1337/Teamspeak-6-Overlay.git
cd Teamspeak-6-Overlay
npm install
npm start          # start normally
npm run demo       # demo mode with fake users (no TeamSpeak needed)
npm test           # run tests
npm run dist       # build Windows installer + ZIP (output in dist/; on Linux "wine" is required)
```
</details>

## Under the hood
- Built with Electron (Chromium) – transparent, always-on-top window; data comes live from the official TS6 **"Remote Apps"** interface (WebSocket `127.0.0.1:5899`).
- Protocol notes and sources: [`docs/PROTOKOLL.md`](docs/PROTOKOLL.md) (German)
- Tests: `npm test` (state logic, settings, connection against a mock TS6 server). Mock to play with: `node test/mock-cli.js`.
- Regenerate screenshots: `npm run screenshots` (Linux with xvfb).

## Note on AI
This project (code, documentation, and tests) was created with AI assistance.

## License
[MIT](LICENSE) – not affiliated with TeamSpeak (TeamSpeak Systems GmbH) or Discord.
