// The screenshot scenes behind ?shot=start|play|catch|end. Each stages a genuine game state —
// title over the living lake, a mid-fight brass sturgeon on a taut line, a perfect lanternfish
// catch card, and the dusk ledger beside the tackle shop — then steps the real rules briefly so
// the frame is exactly what play looks like, identical for a given seed.

import { SURFACE_Y, speciesById } from './config.js';
import { PHASE } from './world.js';

const IDLE = { left: false, right: false, up: false, down: false, upPressed: false, downPressed: false, hold: false, heldFor: 0, pressed: false, confirm: false, aimAt: null };
const HOLD = { ...IDLE, hold: true, heldFor: 1 };

function stepSeconds(world, seconds, input = IDLE) {
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i += 1) world.step(1 / 60, input);
}

function seedLedger(state) {
  state.log = [
    { speciesId: 'emberperch', name: 'Ember Perch', kg: 0.9, value: 15, day: 1, perfect: false },
    { speciesId: 'mooncarp', name: 'Moon Carp', kg: 3.4, value: 44, day: 1, perfect: true },
    { speciesId: 'reedpike', name: 'Reed Pike', kg: 2.1, value: 31, day: 1, perfect: false },
  ];
  state.coins = 90;
  state.combo = 3;
  state.bestCombo = 3;
}

export function stageShot(name, world) {
  const state = world.state;
  if (name === 'play') {
    world.resetRun();
    seedLedger(state);
    state.dayLeft = 57;
    state.gear = { rod: 1, line: 1, lure: 1, lantern: 1 };
    state.phase = PHASE.FIGHT;
    state.lure = { x: 905, y: SURFACE_Y + 318, vx: 0, vy: 0, inWater: true };
    state.hooked = {
      species: speciesById('brasssturgeon'),
      kg: 8.6, dist: 0.62, tension: 64, surge: 1, surgeTimer: 9, slackTimer: 0,
      perfect: true, x: 700, y: SURFACE_Y + 240, thrash: 2.2,
    };
    state.message = 'It shivers — ease off when it runs!';
    state.messageT = 3;
    stepSeconds(world, 0.4, HOLD);
    state.hooked.tension = 68;
    state.hooked.surge = 1;
    return;
  }
  if (name === 'catch') {
    world.resetRun();
    seedLedger(state);
    state.dayLeft = 44;
    state.combo = 4;
    state.bestCombo = 4;
    const entry = { speciesId: 'lanternfish', name: 'Lanternfish', kg: 1.5, value: 186, day: 1, perfect: true };
    state.log.push(entry);
    state.coins += entry.value;
    state.lastCatch = entry;
    state.phase = PHASE.CAUGHT;
    state.caughtT = 0.2;
    stepSeconds(world, 0.3);
    state.phase = PHASE.CAUGHT;
    state.caughtT = 0.2;
    state.message = '';
    state.messageT = 0;
    return;
  }
  if (name === 'end') {
    world.resetRun();
    state.day = 2;
    state.gear = { rod: 1, line: 1, lure: 0, lantern: 1 };
    state.log = [
      { speciesId: 'emberperch', name: 'Ember Perch', kg: 1.1, value: 17, day: 2, perfect: false },
      { speciesId: 'reedpike', name: 'Reed Pike', kg: 2.8, value: 36, day: 2, perfect: false },
      { speciesId: 'violeteel', name: 'Violet Eel', kg: 2.2, value: 71, day: 2, perfect: true },
      { speciesId: 'mooncarp', name: 'Moon Carp', kg: 4.1, value: 49, day: 2, perfect: false },
      { speciesId: 'brasssturgeon', name: 'Brass Sturgeon', kg: 7.9, value: 118, day: 2, perfect: false },
    ];
    state.coins = 412;
    state.escaped = 2;
    state.snapped = 1;
    state.bestCombo = 4;
    state.phase = PHASE.SHOP;
    state.shopCursor = 2;
    state.dayLeft = 0;
    stepSeconds(world, 0.4);
    state.phase = PHASE.SHOP;
    state.message = '';
    state.messageT = 0;
    return;
  }
  // start: the title over the living lake
  state.phase = PHASE.TITLE;
  stepSeconds(world, 2.5);
}
