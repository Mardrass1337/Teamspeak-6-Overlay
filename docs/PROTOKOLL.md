# TeamSpeak-6-Schnittstelle („Remote Apps“) – was die App nutzt

**Gewählter Weg:** Remote-Apps-WebSocket des TS6-Clients (`ws://127.0.0.1:5899`).
Das ist die einzige Client-Schnittstelle, die TS6 offiziell anbietet (die alte ClientQuery auf Port 25639 gibt es in TS6 nicht mehr nachweisbar – TS6 hat bisher keine Plugin-/ClientQuery-Unterstützung).

## Quellen
1. **Offizielle Doku**, liegt im TS6-Client-Download unter `docs/Remote Apps.md` (Kopie: `TS6-Remote-Apps-offiziell.md`, geprüft mit Client 6.0.0-beta5.2).
   Wichtig daraus: Port 5899 (einstellbar/abschaltbar), Auth-Nachricht, API-Key wird nach Freigabe geliefert und beim nächsten Mal wieder mitgeschickt, **die `identifier` darf nur Buchstaben a–z und Punkte enthalten**, Events kommen danach automatisch.
2. TeamSpeak-Forum „TeamSpeak Remote Apps": https://community.teamspeak.com/t/teamspeak-remote-apps/23250
   (Beispiel-Auth-Antwort; Hinweis: Wenn der Client beim Verbinden schon auf einem Server ist, steht alles in der Auth-Antwort, sonst kommen die Daten als Einzel-Events.)
3. Quellcode bestehender Projekte (Nachrichtenformate der Events):
   - https://github.com/DerTyp7/react-teamspeak-remote-app-api (`src/interfaces/teamspeak.ts`, `messageHandler.ts`)
   - https://github.com/eliora90/Voice-Overlay-TeamSpeak-6 (C#, `Ts6Client.cs`)
   - https://github.com/h4ppywastaken/rainyTS (PowerShell/Rainmeter, `TS6Client.ps1`)
   - https://github.com/xillo/Speaker-Scene-Director (Rust)
4. TeamSpeak-Support: Offiziell keine Plugins/ClientQuery für TS6: https://support.teamspeak.com/hc/en-us/articles/360002744858

## Ablauf
```
App  -> TS6   {"type":"auth","payload":{"identifier":"de.wuttke.tsoverlay","version":"1.0.0","name":"TS6 Overlay","description":"…","content":{"apiKey":""}}}
TS6  -> App   (Nutzer bestätigt im Client)  {"type":"auth","payload":{"apiKey":"…","connections":[…],"currentConnectionId":N},"status":{"code":0,"message":"ok"}}
```
`connections[]` enthält je Server: `id`, `clientId` (= ich), `properties.name`, `channelInfos{rootChannels[],subChannels{parentId:[]}}`, `clientInfos[{id,channelId,properties{nickname,inputMuted,outputMuted,away,myteamspeakAvatar,type,…}}]`.

## Events, die ausgewertet werden
| Event | Wirkung |
|---|---|
| `talkStatusChanged` {connectionId, clientId, status} | status 1 = spricht (grüner Ring); 0 = still; 2 = „spricht bei deaktiviertem Mikro“ wird nicht angezeigt |
| `clientMoved` {clientId, oldChannelId, newChannelId, visibility, properties} | Kanalwechsel, Beitritt (`oldChannelId` 0) und Verlassen (`newChannelId` 0 bzw. `visibility` 2) |
| `clientPropertiesUpdated` {clientId, properties} | Stumm (`inputMuted`), Taub (`outputMuted`), Abwesend (`away`), Nickname, Avatar |
| `connectStatusChanged` {connectionId, status, info.clientId} | status 4 = mit Server verbunden, 0 = getrennt |
| `channels`, `channelCreated`, `serverPropertiesUpdated` | Kanal- und Servernamen |
| `clientSelfPropertyUpdated` {flag:"inputHardware"} | Wechsel des aktiven Server-Tabs (bei mehreren Servern) |

Avatar: `properties.myteamspeakAvatar` im Format `"<zahl>,https://…"`; wird nur geladen, wenn die URL mit `https://` beginnt, sonst farbiger Anfangsbuchstabe.

## Bekannte Unsicherheiten
- Doku ist laut TeamSpeak „alpha, kann sich ändern“.
- Die Freigabe-Abfrage im Client konnte auf der Test-Box nicht gesehen werden (TS6 verlangt vor der Nutzung ein myTeamSpeak-Konto).
- Welcher Server-Tab „aktiv“ ist, ist nur indirekt erkennbar (`currentConnectionId` / `inputHardware`-Event / eigenes Sprechen).
