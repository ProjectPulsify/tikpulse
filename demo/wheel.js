'use strict';
// Draws what TikPulse says: it never decides the winner itself, so the stream and the preview always match.
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const preview = params.has('preview');
document.body.classList.toggle('preview', preview);

const WIDTH = 1080;
let config;
let pitch = 0; // distance between two cards
let cards = []; // the rewards now on the strip, in order
let centre = 0; // which card is under the pointer
let run = 0; // goes up with every spin, so an old animation knows it has been replaced
let previewSound = false; // the settings page switches this on for its own preview

function fit() {
  const scale = Math.min(innerWidth / WIDTH, innerHeight / 700);
  $('stage').style.transform = `scale(${scale})`;
}
addEventListener('resize', fit);
fit();

// The same seed gives the same cards on every page
function seeded(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function filler(rewards, random) {
  const usable = rewards.filter((r) => r.chance > 0);
  const list = usable.length ? usable : rewards;
  const total = list.reduce((sum, r) => sum + (r.chance || 1), 0);
  return () => {
    let at = random() * total;
    return list.find((r) => (at -= r.chance || 1) < 0) || list[list.length - 1];
  };
}

const side = () => Math.ceil(config.cards / 2) + 1; // cards needed on each side of the pointer
function move(position) {
  $('strip').style.transform = `translate3d(${WIDTH / 2 - (position + 0.5) * pitch}px, 0, 0)`;
}
function draw(list, at) {
  cards = list;
  centre = at;
  pitch = WIDTH / (config.cards + 1);
  const size = Math.min(pitch * 0.86, 212);
  $('strip').replaceChildren(...list.map((reward) => {
    const slot = document.createElement('div');
    slot.className = 'slot';
    slot.style.width = `${pitch}px`;
    slot.append(rewardCard(reward, size));
    return slot;
  }));
  move(at);
}
function idle() {
  $('title').textContent = config.title;
  document.body.classList.remove('rolling', 'landed');
  const n = side();
  draw(Array.from({ length: n * 2 + 1 }, (_, i) => config.rewards[(i + config.rewards.length * n - n) % config.rewards.length]), n);
}

/* Sounds, made on the spot so there are no files to load */
let audio;
function tone(frequency, start, length, type, level) {
  if (!config.sound || !config.volume || (preview && !previewSound)) return;
  audio = audio || new AudioContext();
  if (audio.state === 'suspended') audio.resume();
  const at = audio.currentTime + start;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime((config.volume / 100) * level, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(audio.destination);
  osc.start(at);
  osc.stop(at + length);
}
const tick = () => tone(1150, 0, 0.045, 'square', 0.16);
const fanfare = () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, i === 4 ? 0.7 : 0.22, 'triangle', 0.5));

function confetti(random) {
  const colours = ['#ff5470', '#63e6be', '#ffd957', '#54dcf5', '#b98af8', '#ffffff'];
  $('confetti').replaceChildren(...Array.from({ length: 34 }, (_, i) => {
    const bit = document.createElement('i');
    const angle = random() * Math.PI * 2;
    bit.style.background = colours[i % colours.length];
    bit.style.setProperty('--x', `${Math.cos(angle) * (180 + random() * 330)}px`);
    bit.style.setProperty('--y', `${Math.sin(angle) * (120 + random() * 170) - 60}px`);
    bit.style.setProperty('--r', `${random() * 900 - 450}deg`);
    return bit;
  }));
}

function spin(message) {
  const mine = ++run;
  config = message.config;
  const random = seeded(message.seed);
  const next = filler(config.rewards, random);
  const n = side();
  // Start from the cards already showing, roll past a lot more, and stop on the winner
  const start = Array.from({ length: n * 2 + 1 }, (_, i) => cards[centre - n + i] || next());
  const target = n + Math.max(16, Math.round(config.spinSeconds * 6));
  const list = [...start, ...Array.from({ length: target - n }, next)];
  list[target] = config.rewards[message.winner];
  while (list.length < target + n + 1) list.push(next());
  document.body.classList.remove('landed');
  document.body.classList.add('shown', 'rolling');
  $('title').textContent = config.title;
  $('who').textContent = config.showWho ? message.who : '';
  $('confetti').replaceChildren();
  draw(list, target);
  move(n);

  const begin = performance.now() + message.delay;
  const total = config.spinSeconds * 1000;
  const roll = total - 380; // the last moment slides the winner to the exact middle
  const off = target + (random() - 0.5) * 0.7;
  let passed = n;
  let lastTick = 0;
  const land = () => {
    if (mine !== run || document.body.classList.contains('landed')) return;
    move(target);
    $('strip').children[target].classList.add('won');
    document.body.classList.remove('rolling');
    document.body.classList.add('landed');
    confetti(random);
    fanfare();
  };
  const frame = (now) => {
    if (mine !== run || document.body.classList.contains('landed')) return;
    const t = Math.max(0, now - begin);
    if (t >= total) { land(); return; }
    let position;
    if (t < roll) position = n + (off - n) * (1 - (1 - t / roll) ** 3.4);
    else {
      const s = (t - roll) / (total - roll);
      position = off + (target - off) * (1 - (1 - s) ** 2);
    }
    move(position);
    if (Math.round(position) !== passed) {
      passed = Math.round(position);
      if (now - lastTick > 38) { tick(); lastTick = now; }
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  setTimeout(land, message.delay + total + 60); // still lands if the page was too busy to draw
}

let pending = null; // settings changed during a spin: use them once it is over
const spinning = () => document.body.classList.contains('rolling') || document.body.classList.contains('landed');
function settle() {
  if (pending) config = pending;
  pending = null;
  idle();
}
const source = new EventSource(preview ? '/events?preview' : '/events');
source.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.type === 'config') {
    if (config && spinning()) { pending = message.config; return; }
    run += 1;
    config = message.config;
    document.body.classList.toggle('shown', message.shown);
    idle();
  } else if (message.type === 'spin') {
    pending = null;
    spin(message);
  } else if (message.type === 'rest') {
    run += 1;
    settle();
  } else if (message.type === 'hide') {
    const mine = ++run;
    document.body.classList.remove('shown');
    setTimeout(() => { if (mine === run) settle(); }, preview ? 0 : 400);
  }
};
source.onerror = () => { // TikPulse was closed: don't leave a stuck wheel on the stream
  run += 1;
  document.body.classList.remove('shown');
  if (config) settle();
};
addEventListener('message', (event) => {
  if (preview && event.source === parent && event.data && typeof event.data.sound === 'boolean') previewSound = event.data.sound;
});
