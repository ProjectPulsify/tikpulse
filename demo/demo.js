'use strict';
// Stands in for the TikPulse app on the website: wheel.js thinks it is connected, and a message from the page starts a spin.
window.EventSource = class {
  constructor() {
    const reward = (big, small, colour) => ({ big, small, colour, chance: 10 });
    const settings = {
      autoHide: false, title: 'Lucky wheel', cards: innerWidth < 480 ? 3 : 4, spinSeconds: 5, showSeconds: 4, volume: 0, sound: false, showWho: true,
      rewards: [reward('Choose', 'Game', 'orange'), reward('Instant', 'Mod', 'cyan'), reward('Dance', 'Break', 'green'), reward('Change', 'Name', 'gold'), reward('Sing', 'A Song', 'purple'), reward('+1', 'Prize', 'red')],
    };
    const send = (message) => this.onmessage({ data: JSON.stringify(message) });
    let busy = false;
    setTimeout(() => send({ type: 'config', config: settings, shown: true }));
    addEventListener('message', (event) => {
      if (event.source !== parent || event.data !== 'spin' || busy) return;
      busy = true;
      send({ type: 'spin', config: settings, winner: Math.floor(Math.random() * settings.rewards.length), who: 'Your viewer', delay: 0, seed: Math.floor(Math.random() * 2 ** 31) });
      setTimeout(() => {
        busy = false;
        send({ type: 'rest' });
        parent.postMessage('ready', '*');
      }, (settings.spinSeconds + settings.showSeconds) * 1000);
    });
  }
};
