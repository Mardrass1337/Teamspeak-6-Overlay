'use strict';
const { EventEmitter } = require('events');

// Demo-Modus: erzeugt erfundene Nutzer, die abwechselnd sprechen (ohne TeamSpeak).
const NAMES = ['Dominik', 'Max', 'Lena', 'Tobi_KFZ', 'Sarah', 'Der Schrauber', 'Kai', 'Nina'];

class Demo extends EventEmitter {
  constructor() {
    super();
    this.timer = null;
    this.users = NAMES.map((name, i) => ({
      id: i + 1, name, talking: false, inputMuted: false, outputMuted: false, away: false,
      avatarUrl: '', isSelf: i === 0,
    }));
    this.users[3].inputMuted = true;
    this.users[5].inputMuted = true;
    this.users[5].outputMuted = true;
    this.users[6].away = true;
  }

  start() {
    this.stop();
    this.timer = setInterval(() => this._tick(), 900);
    this._tick();
  }

  stop() { clearInterval(this.timer); this.timer = null; }

  _tick() {
    for (const u of this.users) {
      if (u.inputMuted) { u.talking = false; continue; }
      if (u.talking) { if (Math.random() < 0.45) u.talking = false; }
      else if (Math.random() < 0.28) u.talking = true;
    }
    // Immer ein paar Sprecher zeigen
    if (!this.users.some((u) => u.talking)) this.users[1].talking = true;
    this.emit('update');
  }

  // Für Screenshots: festen Zustand setzen
  freeze(talkingIds) {
    this.stop();
    for (const u of this.users) u.talking = talkingIds.includes(u.id);
  }

  view() {
    return {
      hasServer: true,
      channelName: 'Lobby – Werkstatt-Talk',
      serverName: 'Demo-Server',
      selfId: 1,
      clients: this.users.map((u) => ({ ...u })),
    };
  }
}

module.exports = { Demo };
