// The lake and its rules. One dusk at a time you aim and charge a cast from the dock, sink the
// lure to a chosen depth (the zone decides which species can find it), read the nibbles, strike
// inside the bite window, then fight the fish home: hold to reel, ease off when it surges, and
// never let tension pass your line's cap or slack let the hook fall out. Catches are weighed,
// priced and written into the ledger; between dusks the shop sells better rod, line, lure and
// lantern. Three dusks to earn the harbourmaster's rent.

import {
  DAY_SECONDS, DAYS_TOTAL, GEAR, GEAR_EFFECTS, LAKE_BOTTOM, RENT_GOAL, ROD_TIP, SPECIES,
  SURFACE_Y, VIEW, ZONES, speciesById, zoneAtDepth,
} from './config.js';

export const PHASE = {
  TITLE: 'title', AIM: 'aim', CHARGE: 'charge', CAST: 'cast', WAIT: 'wait',
  BITE: 'bite', FIGHT: 'fight', CAUGHT: 'caught', SHOP: 'shop', FINAL: 'final',
};

const GRAVITY = 900;
const AMBIENT_FISH = 15;

export function createWorld(rng) {
  const state = {
    phase: PHASE.TITLE,
    time: 0,
    day: 1,
    dayLeft: DAY_SECONDS,
    dayOver: false,
    coins: 0,
    gear: { rod: 0, line: 0, lure: 0, lantern: 0 },
    log: [],            // every catch this run: {speciesId, name, kg, value, day, perfect}
    combo: 0,
    bestCombo: 0,
    escaped: 0,
    snapped: 0,
    angle: -0.72,       // cast angle, radians from horizontal (negative = up)
    power: 0,
    powerDir: 1,
    lure: { x: ROD_TIP.x, y: ROD_TIP.y, vx: 0, vy: 0, inWater: false },
    attract: 0,         // jigging builds interest
    biteTimer: 0,
    nibbles: 0,
    biteWindow: 0,
    hooked: null,       // {species, kg, dist, tension, surge, surgeTimer, slackTimer, perfect, x, y}
    lastCatch: null,
    message: '',
    messageT: 0,
    shopCursor: 0,
    fish: [],
    particles: [],
    ripples: [],
    bubbles: [],
    floaters: [],       // floating text: {x, y, text, t, color}
    reelClickT: 0,
  };

  function gearEffect(name) {
    const line = { castPower: 'rod', reelSpeed: 'rod', tensionCap: 'line', rarityBoost: 'lure', biteRate: 'lantern' }[name];
    return GEAR_EFFECTS[name][state.gear[line]];
  }

  function say(text, seconds = 2.6) {
    state.message = text;
    state.messageT = seconds;
  }

  function floater(x, y, text, color = '#ffe9a8') {
    state.floaters.push({ x, y, text, t: 0, color });
  }

  function splash(x, big = false) {
    state.ripples.push({ x, r: 4, t: 0, big });
    const n = big ? 26 : 14;
    for (let i = 0; i < n; i += 1) {
      state.particles.push({
        x, y: SURFACE_Y, vx: rng.range(-90, 90), vy: rng.range(-260, -60) * (big ? 1.3 : 1),
        t: 0, life: rng.range(0.35, 0.8), size: rng.range(1.5, 3.5), color: '#cfeef5',
      });
    }
  }

  function spawnAmbient() {
    state.fish = [];
    for (let i = 0; i < AMBIENT_FISH; i += 1) {
      const species = rng.weighted(SPECIES, (s) => s.rarity);
      const zone = ZONES.find((z) => z.id === species.zone);
      state.fish.push({
        species,
        x: rng.range(360, VIEW.width - 60),
        y: SURFACE_Y + rng.range(zone.top + 24, zone.bottom - 18),
        dir: rng.chance(0.5) ? 1 : -1,
        speed: rng.range(14, 38),
        wobble: rng.range(0, Math.PI * 2),
        scale: rng.range(0.7, 1.15),
        curious: false,
      });
    }
  }

  function resetRun() {
    state.day = 1;
    state.coins = 0;
    state.gear = { rod: 0, line: 0, lure: 0, lantern: 0 };
    state.log = [];
    state.combo = 0;
    state.bestCombo = 0;
    state.escaped = 0;
    state.snapped = 0;
    state.lastCatch = null;
    startDay();
  }

  function startDay() {
    state.dayLeft = DAY_SECONDS;
    state.dayOver = false;
    state.phase = PHASE.AIM;
    state.hooked = null;
    state.lure = { x: ROD_TIP.x, y: ROD_TIP.y, vx: 0, vy: 0, inWater: false };
    state.power = 0;
    spawnAmbient();
    say(`Dusk ${state.day} of ${DAYS_TOTAL} — the ledger is open.`, 3.2);
  }

  function depthCapAt(x) {
    // A shallow shelf hugs the dock; the far water is deep. Cast far to fish the abyss.
    const t = Math.min(1, Math.max(0, (x - 380) / 620));
    return 90 + t * 360;
  }

  function lureDepth() {
    return Math.max(0, state.lure.y - SURFACE_Y);
  }

  function beginCast() {
    const speed = (430 + state.power * 560) * gearEffect('castPower');
    state.lure.vx = Math.cos(state.angle) * speed;
    state.lure.vy = Math.sin(state.angle) * speed;
    state.lure.x = ROD_TIP.x;
    state.lure.y = ROD_TIP.y;
    state.lure.inWater = false;
    state.phase = PHASE.CAST;
    return 'cast';
  }

  function scheduleBite() {
    const depth = lureDepth();
    const zone = zoneAtDepth(depth);
    const zoneRate = { shallows: 1.25, midwater: 1.0, deep: 0.8, abyss: 0.62 }[zone.id];
    const nightFade = 0.55 + 0.45 * (state.dayLeft / DAY_SECONDS); // bites fade as dark falls
    const rate = zoneRate * gearEffect('biteRate') * nightFade * (1 + state.attract * 0.9);
    state.biteTimer = rng.range(2.2, 5.2) / rate;
    state.nibbles = 0;
  }

  function pickSpecies() {
    const zone = zoneAtDepth(lureDepth());
    const boost = gearEffect('rarityBoost');
    const pool = SPECIES.filter((s) => {
      const zi = ZONES.findIndex((z) => z.id === zone.id);
      const si = ZONES.findIndex((z) => z.id === s.zone);
      return Math.abs(zi - si) <= 1; // neighbours wander one zone over
    });
    return rng.weighted(pool, (s) => {
      const sameZone = s.zone === zone.id ? 1 : 0.22;
      const rare = s.rarity <= 6 ? boost : 1;
      return s.rarity * sameZone * rare;
    });
  }

  function startBite() {
    const species = pickSpecies();
    const kg = Math.round(rng.range(species.kg[0], species.kg[1]) * 10) / 10;
    state.hooked = {
      species, kg, dist: 1, tension: 18, surge: 0, surgeTimer: rng.range(1.2, 2.4),
      slackTimer: 0, perfect: false, x: state.lure.x, y: state.lure.y, thrash: 0,
    };
    state.phase = PHASE.BITE;
    state.biteWindow = 0.85;
    return 'bite';
  }

  function strike() {
    const h = state.hooked;
    h.perfect = state.biteWindow > 0.5; // struck in the first flash of the window
    state.phase = PHASE.FIGHT;
    h.tension = 34;
    splash(h.x, true);
    say(h.perfect ? 'Perfect strike!' : 'Hooked!', 1.6);
    return h.perfect ? 'perfect' : 'strike';
  }

  function loseFish(kind, events) {
    if (kind === 'snap') { state.snapped += 1; say('The line snaps! Too much tension.', 2.8); events.push('snap'); }
    if (kind === 'escape') { state.escaped += 1; say('It shakes the hook free…', 2.8); events.push('escape'); }
    if (kind === 'missed') { say('Too slow — it spits the lure.', 2.4); events.push('escape'); }
    state.combo = 0;
    state.hooked = null;
    backToAim(events);
  }

  function backToAim(events) {
    state.lure = { x: ROD_TIP.x, y: ROD_TIP.y, vx: 0, vy: 0, inWater: false };
    state.power = 0;
    state.attract = 0;
    if (state.dayOver) endDay(events);
    else state.phase = PHASE.AIM;
  }

  function landFish(events) {
    const h = state.hooked;
    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    const comboMult = 1 + 0.1 * Math.min(state.combo - 1, 8);
    const perfectMult = h.perfect ? 1.25 : 1;
    const value = Math.max(1, Math.round(h.species.value * (0.7 + h.kg / h.species.kg[1] * 0.6) * comboMult * perfectMult));
    const entry = { speciesId: h.species.id, name: h.species.name, kg: h.kg, value, day: state.day, perfect: h.perfect };
    state.log.push(entry);
    state.coins += value;
    state.lastCatch = entry;
    state.phase = PHASE.CAUGHT;
    state.caughtT = 0;
    splash(330, true);
    floater(360, 300, `+${value} coins`, '#ffd76a');
    events.push('caught');
  }

  function endDay(events) {
    state.hooked = null;
    state.lure = { x: ROD_TIP.x, y: ROD_TIP.y, vx: 0, vy: 0, inWater: false };
    state.shopCursor = 0;
    state.phase = state.day >= DAYS_TOTAL ? PHASE.FINAL : PHASE.SHOP;
    events.push('dayEnd');
  }

  function dayLog(day = state.day) {
    return state.log.filter((e) => e.day === day);
  }

  function dayTotal(day = state.day) {
    return dayLog(day).reduce((sum, e) => sum + e.value, 0);
  }

  function buySelected() {
    if (state.shopCursor >= GEAR.length) { // "Next dusk" row
      state.day += 1;
      startDay();
      return 'nextDay';
    }
    const line = GEAR[state.shopCursor];
    const tier = state.gear[line.id];
    if (tier >= line.tiers.length - 1) { say('Already the finest there is.', 2); return 'denied'; }
    const price = line.tiers[tier + 1].price;
    if (state.coins < price) { say(`Not enough coins — that is ${price}.`, 2.2); return 'denied'; }
    state.coins -= price;
    state.gear[line.id] = tier + 1;
    say(`${line.tiers[tier + 1].name} — fitted and ready.`, 2.4);
    return 'buy';
  }

  function updateAmbient(dt) {
    const lureIn = state.lure.inWater && (state.phase === PHASE.WAIT || state.phase === PHASE.BITE);
    let nearest = null;
    let nearestD = Infinity;
    for (const f of state.fish) {
      f.wobble += dt * 3;
      if (lureIn) {
        const d = Math.hypot(f.x - state.lure.x, f.y - state.lure.y);
        if (d < nearestD) { nearestD = d; nearest = f; }
      }
    }
    for (const f of state.fish) {
      f.curious = lureIn && f === nearest && nearestD < 340;
      if (f.curious && state.phase === PHASE.WAIT) {
        // Drift toward the lure, keeping a cautious distance until the bite.
        const dx = state.lure.x - f.x;
        const dy = state.lure.y - f.y;
        const d = Math.max(1, Math.hypot(dx, dy));
        const want = state.nibbles > 0 ? 34 : 90;
        if (d > want) { f.x += (dx / d) * 55 * dt; f.y += (dy / d) * 55 * dt; }
        f.dir = dx >= 0 ? 1 : -1;
      } else {
        f.x += f.dir * f.speed * dt;
        f.y += Math.sin(f.wobble) * 6 * dt;
        if (f.x > VIEW.width - 50) f.dir = -1;
        if (f.x < 350) f.dir = 1;
        const zone = ZONES.find((z) => z.id === f.species.zone);
        const lo = SURFACE_Y + zone.top + 22;
        const hi = SURFACE_Y + zone.bottom - 16;
        f.y = Math.min(hi, Math.max(lo, f.y));
      }
    }
    // Bubbles rise from the weed beds.
    if (rng.chance(dt * 6)) {
      state.bubbles.push({ x: rng.range(380, VIEW.width - 60), y: LAKE_BOTTOM - rng.range(0, 60), r: rng.range(1.5, 4), t: 0 });
    }
    for (const b of state.bubbles) { b.y -= 26 * dt; b.x += Math.sin(b.t * 5) * 8 * dt; b.t += dt; }
    state.bubbles = state.bubbles.filter((b) => b.y > SURFACE_Y + 6);
  }

  function updateFx(dt) {
    for (const p of state.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 700 * dt; }
    state.particles = state.particles.filter((p) => p.t < p.life);
    for (const r of state.ripples) { r.t += dt; r.r += (r.big ? 90 : 55) * dt; }
    state.ripples = state.ripples.filter((r) => r.t < 1.4);
    for (const f of state.floaters) f.t += dt;
    state.floaters = state.floaters.filter((f) => f.t < 1.8);
    if (state.messageT > 0) state.messageT -= dt;
  }

  // input: {left, right, up, down, hold, pressed, confirm, aimAt|null}
  function step(dt, input) {
    const events = [];
    state.time += dt;
    updateAmbient(dt);
    updateFx(dt);

    const fishing = [PHASE.AIM, PHASE.CHARGE, PHASE.CAST, PHASE.WAIT, PHASE.BITE, PHASE.FIGHT, PHASE.CAUGHT].includes(state.phase);
    if (fishing && !state.dayOver) {
      state.dayLeft -= dt;
      if (state.dayLeft <= 0) {
        state.dayLeft = 0;
        state.dayOver = true;
        say('Darkness settles over the lake…', 2.6);
        if (state.phase === PHASE.AIM || state.phase === PHASE.CHARGE) endDay(events);
      }
    }

    switch (state.phase) {
      case PHASE.TITLE:
        if (input.confirm || input.pressed) { resetRun(); events.push('start'); }
        break;

      case PHASE.AIM: {
        if (input.aimAt) {
          const a = Math.atan2(input.aimAt.y - ROD_TIP.y, input.aimAt.x - ROD_TIP.x);
          state.angle = Math.min(-0.18, Math.max(-1.25, a));
        }
        if (input.left) state.angle = Math.max(-1.25, state.angle - 1.1 * dt);
        if (input.right) state.angle = Math.min(-0.18, state.angle + 1.1 * dt);
        if (input.pressed) { state.phase = PHASE.CHARGE; state.power = 0; state.powerDir = 1; }
        break;
      }

      case PHASE.CHARGE: {
        if (input.left) state.angle = Math.max(-1.25, state.angle - 0.7 * dt);
        if (input.right) state.angle = Math.min(-0.18, state.angle + 0.7 * dt);
        state.power += state.powerDir * dt * 1.15;
        if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
        if (state.power <= 0 && state.powerDir < 0) { state.power = 0; state.powerDir = 1; }
        if (!input.hold) events.push(beginCast());
        break;
      }

      case PHASE.CAST: {
        const l = state.lure;
        l.vy += GRAVITY * dt;
        l.x += l.vx * dt;
        l.y += l.vy * dt;
        if (l.y >= SURFACE_Y && l.vy > 0) {
          l.y = SURFACE_Y + 4;
          l.inWater = true;
          state.phase = PHASE.WAIT;
          state.attract = 0;
          splash(l.x, state.power > 0.75);
          scheduleBite();
          events.push('splash');
        }
        if (l.x > VIEW.width - 24) { l.x = VIEW.width - 24; l.vx = 0; }
        break;
      }

      case PHASE.WAIT: {
        const l = state.lure;
        const cap = depthCapAt(l.x);
        // Depth control: let it sink, or wind it up. Jigging (tapping) draws interest.
        if (input.down) l.y += 95 * dt;
        else if (input.up) l.y -= 95 * dt;
        else l.y += 16 * dt; // gentle sink
        l.y = Math.min(SURFACE_Y + cap, Math.max(SURFACE_Y + 14, l.y));
        if (input.pressed) {
          state.attract = Math.min(1, state.attract + 0.34);
          l.y -= 10;
          events.push('jig');
        }
        state.attract = Math.max(0, state.attract - dt * 0.05);
        if (input.hold && input.heldFor > 0.45) {
          // Reel the lure home to recast.
          const dx = ROD_TIP.x - l.x;
          const dy = SURFACE_Y - 6 - l.y;
          const d = Math.max(1, Math.hypot(dx, dy));
          l.x += (dx / d) * 340 * dt;
          l.y += (dy / d) * 340 * dt;
          if (d < 26) { say('Reeled in. Cast again.', 1.6); backToAim(events); }
          break;
        }
        state.biteTimer -= dt;
        // Nibbles telegraph the bite: ticks and twitches as the timer runs down.
        const nibbleAt = [1.5, 0.9, 0.45];
        while (state.nibbles < 3 && state.biteTimer < nibbleAt[state.nibbles]) {
          state.nibbles += 1;
          l.y += 5;
          state.ripples.push({ x: l.x, r: 3, t: 0, big: false });
          events.push('nibble');
        }
        if (state.biteTimer <= 0) events.push(startBite());
        break;
      }

      case PHASE.BITE: {
        state.biteWindow -= dt;
        state.lure.y += Math.sin(state.time * 40) * 22 * dt;
        if (state.hooked) { state.hooked.x = state.lure.x; state.hooked.y = state.lure.y; }
        if (input.pressed || input.confirm) events.push(strike());
        else if (state.biteWindow <= 0) loseFish('missed', events);
        break;
      }

      case PHASE.FIGHT: {
        const h = state.hooked;
        const cap = gearEffect('tensionCap');
        h.thrash += dt * (4 + h.species.fight * 5);
        // Surge cycle: calm, a shiver of warning, then a hard run.
        h.surgeTimer -= dt;
        if (h.surge === 0 && h.surgeTimer <= 0) { h.surge = 1; h.surgeTimer = 0.55; events.push('surgeWarn'); }
        else if (h.surge === 1 && h.surgeTimer <= 0) { h.surge = 2; h.surgeTimer = rng.range(0.8, 1.5); events.push('surge'); splash(h.x); }
        else if (h.surge === 2 && h.surgeTimer <= 0) { h.surge = 0; h.surgeTimer = rng.range(1.4, 2.8) / h.species.fight; }

        const fight = h.species.fight * (0.75 + h.kg / h.species.kg[1] * 0.5);
        if (input.hold) {
          const gain = (h.surge === 2 ? 42 : 19) * fight;
          h.tension += gain * dt;
          h.dist -= dt * 0.2 * gearEffect('reelSpeed') * (h.surge === 2 ? 0.25 : 1) / (0.6 + fight * 0.55);
          state.reelClickT -= dt;
          if (state.reelClickT <= 0) { state.reelClickT = 0.09; events.push('reel'); }
        } else {
          h.tension -= 42 * dt;
          h.dist += dt * (h.surge === 2 ? 0.055 * fight : 0.01);
        }
        h.tension = Math.max(0, h.tension);
        h.dist = Math.min(1.12, h.dist);
        // Slack line lets the hook fall out; over-tension snaps it.
        if (h.tension < 7) h.slackTimer += dt; else h.slackTimer = Math.max(0, h.slackTimer - dt * 2);
        // The fish hangs on the line between lure point and dock, thrashing.
        const anchorX = state.lure.x;
        const anchorY = state.lure.y;
        h.x = ROD_TIP.x + (anchorX - ROD_TIP.x) * h.dist + Math.sin(h.thrash * 2.1) * 14 * fight;
        h.y = Math.min(LAKE_BOTTOM - 30, SURFACE_Y + 40 + (anchorY - SURFACE_Y - 40) * h.dist + Math.cos(h.thrash * 1.7) * 12);
        if (rng.chance(dt * 8)) state.bubbles.push({ x: h.x + rng.range(-20, 20), y: h.y, r: rng.range(1.5, 3.5), t: 0 });
        if (h.tension >= cap) loseFish('snap', events);
        else if (h.slackTimer > 3.4 || h.dist >= 1.12) loseFish('escape', events);
        else if (h.dist <= 0.04) landFish(events);
        break;
      }

      case PHASE.CAUGHT: {
        state.caughtT += dt;
        if (state.caughtT > 0.5 && (input.confirm || input.pressed || state.caughtT > 4.5)) {
          state.lastCatch = null;
          backToAim(events);
        }
        break;
      }

      case PHASE.SHOP: {
        if (input.upPressed) state.shopCursor = (state.shopCursor + GEAR.length) % (GEAR.length + 1);
        if (input.downPressed) state.shopCursor = (state.shopCursor + 1) % (GEAR.length + 1);
        if (input.confirm || input.pressed) events.push(buySelected());
        break;
      }

      case PHASE.FINAL:
        if (input.confirm || input.pressed) { state.phase = PHASE.TITLE; spawnAmbient(); }
        break;

      default:
        break;
    }
    return events;
  }

  spawnAmbient();
  return {
    state, step, resetRun, startDay, dayLog, dayTotal, gearEffect, lureDepth, depthCapAt,
    rentGoal: RENT_GOAL, rentMet: () => state.coins >= RENT_GOAL,
    speciesName: (id) => speciesById(id)?.name ?? id,
  };
}
