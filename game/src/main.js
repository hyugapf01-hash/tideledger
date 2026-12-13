// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps,
// events from the world become sounds and screen-reader announcements, and the renderer paints.
// ?seed=N fixes the lake. ?shot=start|play|catch|end stages that scene for a screenshot instead
// of running the loop, paints it and sets window.__shotReady.

import { BEST_KEY, STEP, VIEW } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const input = createInput(canvas, VIEW);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

let best = readBest();
let paused = false;

function handleEvents(events) {
  for (const event of events) {
    if (event === 'cast') audio.cast();
    else if (event === 'splash') audio.splash();
    else if (event === 'jig') audio.nibble();
    else if (event === 'nibble') audio.nibble();
    else if (event === 'bite') { audio.bite(); status.textContent = 'A fish bites! Strike now.'; }
    else if (event === 'strike') audio.strike(false);
    else if (event === 'perfect') { audio.strike(true); status.textContent = 'Perfect strike!'; }
    else if (event === 'reel') audio.reelClick(Math.min(1, (world.state.hooked?.tension ?? 0) / 120));
    else if (event === 'surge') audio.surge();
    else if (event === 'snap') { audio.snap(); status.textContent = 'The line snapped.'; }
    else if (event === 'escape') { audio.escape(); status.textContent = 'The fish escaped.'; }
    else if (event === 'caught') {
      audio.caught();
      audio.coin();
      const e = world.state.lastCatch;
      if (e) status.textContent = `Caught a ${e.name}, ${e.kg.toFixed(1)} kilograms, worth ${e.value} coins.`;
    } else if (event === 'buy' || event === 'nextDay') audio.buy();
    else if (event === 'denied') audio.denied();
    else if (event === 'dayEnd') {
      audio.dayEnd();
      if (world.state.coins > best) { best = world.state.coins; saveBest(best); }
      status.textContent = `Dusk over. Purse: ${world.state.coins} coins.`;
    } else if (event === 'start') audio.unlock();
  }
}

if (shot) {
  stageShot(shot, world);
  renderer.draw(world, { best: 486 });
  renderer.draw(world, { best: 486 });
  window.__shotReady = true;
} else {
  let last = performance.now() / 1000;
  let accumulator = 0;
  function frame(nowMs) {
    const now = nowMs / 1000;
    let frameTime = Math.min(MAX_FRAME, now - last);
    last = now;
    if (input.readMute()) audio.toggleMute();
    if (input.readPause()) paused = !paused;
    if (!paused) {
      accumulator += frameTime;
      let first = true;
      while (accumulator >= STEP) {
        const snapshot = input.read(now);
        if (!first) { snapshot.pressed = false; snapshot.confirm = false; snapshot.upPressed = false; snapshot.downPressed = false; }
        first = false;
        handleEvents(world.step(STEP, snapshot));
        accumulator -= STEP;
      }
    } else {
      input.read(now); // drain edges while paused
    }
    renderer.draw(world, { paused, muted: audio.muted, best });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
