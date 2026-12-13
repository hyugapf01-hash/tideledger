// Painting Tideledger: a dusk sky that deepens into night as each day runs out, a cutaway lake
// so every fish, zone and the line itself stay readable, the dock and angler with a bending rod,
// and the ledger furniture — HUD, tension meter, depth gauge, catch log, shop and day summary.
// All shapes are drawn in code; there are no image assets.

import { DAY_SECONDS, DAYS_TOTAL, GEAR, LAKE_BOTTOM, RENT_GOAL, ROD_TIP, SPECIES, SURFACE_Y, VIEW, ZONES } from './config.js';
import { PHASE } from './world.js';

const W = VIEW.width;
const H = VIEW.height;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(16, 22, 42, ${alpha})`;
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 214, 140, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function text(ctx, str, x, y, { size = 18, color = '#f4ead2', align = 'left', weight = 600, font = 'Georgia, serif' } = {}) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) {
  return `rgb(${Math.round(lerp(c1[0], c2[0], t))},${Math.round(lerp(c1[1], c2[1], t))},${Math.round(lerp(c1[2], c2[2], t))})`;
}

// One fish, drawn from its species colours and shape: body, tail, fins, eye, and the markings
// (stripes, armoured scutes, a lantern glow) that make species readable at a glance.
export function drawFish(ctx, species, x, y, dir, scale, wobble, thrash = 0) {
  const len = species.size * scale;
  const depthRatio = { slim: 0.34, deep: 0.52, long: 0.3, round: 0.46, eel: 0.2 }[species.shape] ?? 0.4;
  const hgt = len * depthRatio;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(Math.sin(wobble) * 0.06 + Math.sin(thrash * 3) * 0.12);
  if (species.glow) {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, len * 0.9);
    g.addColorStop(0, 'rgba(160, 220, 255, 0.5)');
    g.addColorStop(1, 'rgba(160, 220, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, len * 0.9, 0, Math.PI * 2); ctx.fill();
  }
  const tailSwing = Math.sin(wobble * 2.2) * hgt * 0.28;
  // Tail
  ctx.fillStyle = species.body[2];
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.lineTo(-len * 0.68, -hgt * 0.62 + tailSwing);
  ctx.lineTo(-len * 0.6, tailSwing * 0.4);
  ctx.lineTo(-len * 0.68, hgt * 0.62 + tailSwing);
  ctx.closePath(); ctx.fill();
  // Body
  const grad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, species.body[0]);
  grad.addColorStop(0.55, species.body[0]);
  grad.addColorStop(1, species.body[1]);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.18, -hgt * 0.62, -len * 0.3, -hgt * 0.34);
  ctx.quadraticCurveTo(-len * 0.48, 0, -len * 0.3, hgt * 0.34);
  ctx.quadraticCurveTo(len * 0.18, hgt * 0.62, len * 0.5, 0);
  ctx.fill();
  // Dorsal + pectoral fins
  ctx.fillStyle = species.body[2];
  ctx.beginPath();
  ctx.moveTo(-len * 0.05, -hgt * 0.42);
  ctx.quadraticCurveTo(len * 0.08, -hgt * 0.85, len * 0.22, -hgt * 0.4);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.ellipse(len * 0.12, hgt * 0.22, len * 0.13, hgt * 0.16, 0.7, 0, Math.PI * 2);
  ctx.fill();
  if (species.stripes) {
    ctx.strokeStyle = 'rgba(60, 30, 18, 0.55)';
    ctx.lineWidth = Math.max(2, len * 0.045);
    for (let i = 0; i < 4; i += 1) {
      const sx = len * (0.28 - i * 0.17);
      ctx.beginPath();
      ctx.moveTo(sx, -hgt * 0.42);
      ctx.quadraticCurveTo(sx - len * 0.05, 0, sx, hgt * 0.42);
      ctx.stroke();
    }
  }
  if (species.scutes) {
    ctx.fillStyle = 'rgba(255, 240, 190, 0.75)';
    for (let i = 0; i < 6; i += 1) {
      const sx = len * (0.34 - i * 0.14);
      ctx.beginPath();
      ctx.moveTo(sx, -hgt * 0.3);
      ctx.lineTo(sx - len * 0.05, 0);
      ctx.lineTo(sx, hgt * 0.3);
      ctx.lineTo(sx + len * 0.04, 0);
      ctx.closePath(); ctx.fill();
    }
  }
  if (species.glow) {
    // The little harbour light on a stalk.
    ctx.strokeStyle = species.body[1];
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(len * 0.34, -hgt * 0.34);
    ctx.quadraticCurveTo(len * 0.52, -hgt * 0.8, len * 0.62, -hgt * 0.62);
    ctx.stroke();
    ctx.fillStyle = '#bfe9ff';
    ctx.beginPath(); ctx.arc(len * 0.62, -hgt * 0.62, Math.max(3, len * 0.07), 0, Math.PI * 2); ctx.fill();
  }
  // Gill + eye + mouth
  ctx.strokeStyle = 'rgba(20, 30, 40, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(len * 0.26, 0, hgt * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#10151f';
  ctx.beginPath(); ctx.arc(len * 0.36, -hgt * 0.12, Math.max(2.2, len * 0.045), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.375, -hgt * 0.16, Math.max(1, len * 0.018), 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawSky(ctx, state, night) {
  const grad = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  grad.addColorStop(0, mix([64, 62, 128], [10, 14, 38], night));
  grad.addColorStop(0.55, mix([198, 110, 96], [38, 42, 84], night));
  grad.addColorStop(1, mix([250, 178, 106], [84, 76, 110], night));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, SURFACE_Y);
  // Stars come out as night falls.
  if (night > 0.25) {
    ctx.fillStyle = `rgba(255, 246, 220, ${0.75 * night})`;
    for (let i = 0; i < 70; i += 1) {
      const sx = (i * 173) % W;
      const sy = (i * 97) % 190;
      const tw = 0.6 + 0.4 * Math.sin(state.time * 2 + i);
      ctx.globalAlpha = tw * night;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // Sun sinking, moon rising.
  const sunY = lerp(150, SURFACE_Y + 30, night);
  const sun = ctx.createRadialGradient(980, sunY, 4, 980, sunY, 130);
  sun.addColorStop(0, 'rgba(255, 226, 160, 0.95)');
  sun.addColorStop(0.25, 'rgba(255, 180, 110, 0.55)');
  sun.addColorStop(1, 'rgba(255, 160, 100, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(830, sunY - 140, 300, 280);
  ctx.fillStyle = '#ffe3ae';
  ctx.beginPath(); ctx.arc(980, sunY, 34, 0, Math.PI * 2); ctx.fill();
  if (night > 0.4) {
    ctx.fillStyle = '#f2ecd8';
    ctx.beginPath(); ctx.arc(1206, 122, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = mix([64, 62, 128], [10, 14, 38], night);
    ctx.beginPath(); ctx.arc(1217, 114, 19, 0, Math.PI * 2); ctx.fill();
  }
  // Clouds
  ctx.fillStyle = `rgba(255, 205, 180, ${0.32 * (1 - night * 0.7)})`;
  for (let i = 0; i < 5; i += 1) {
    const cx = ((i * 330 + state.time * (4 + i)) % (W + 260)) - 130;
    const cy = 52 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 92, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 52, cy + 6, 66, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Far hills + pine shore
  ctx.fillStyle = mix([74, 66, 110], [16, 22, 48], night);
  ctx.beginPath();
  ctx.moveTo(0, SURFACE_Y);
  ctx.lineTo(0, 268); ctx.lineTo(210, 208); ctx.lineTo(430, 262); ctx.lineTo(660, 196);
  ctx.lineTo(900, 258); ctx.lineTo(1120, 214); ctx.lineTo(W, 262); ctx.lineTo(W, SURFACE_Y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = mix([38, 52, 66], [10, 16, 34], night);
  for (let i = 0; i < 26; i += 1) {
    const tx = 340 + i * 37;
    const th = 26 + ((i * 53) % 30);
    ctx.beginPath();
    ctx.moveTo(tx, SURFACE_Y);
    ctx.lineTo(tx + 9, SURFACE_Y - th);
    ctx.lineTo(tx + 18, SURFACE_Y);
    ctx.closePath(); ctx.fill();
  }
}

function drawLake(ctx, state, night) {
  const grad = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  grad.addColorStop(0, mix([46, 116, 140], [18, 44, 78], night));
  grad.addColorStop(0.45, mix([24, 82, 112], [10, 32, 64], night));
  grad.addColorStop(1, mix([10, 40, 70], [4, 14, 36], night));
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURFACE_Y, W, H - SURFACE_Y);
  // Sun glitter path: short broken dashes, not a ladder
  ctx.fillStyle = `rgba(255, 205, 140, ${0.13 * (1 - night)})`;
  for (let i = 0; i < 30; i += 1) {
    const gy = SURFACE_Y + 8 + i * 7;
    const spread = 30 + i * 5;
    const gx = 980 + Math.sin(i * 12.9898) * spread + Math.sin(state.time * 2.2 + i * 1.7) * 9;
    const gw = 14 + ((i * 37) % 26);
    ctx.fillRect(gx - gw / 2, gy, gw, 2.5);
  }
  // Zone bands + labels down the right edge
  for (const zone of ZONES) {
    const y = SURFACE_Y + zone.top;
    ctx.strokeStyle = 'rgba(190, 230, 240, 0.13)';
    ctx.setLineDash([6, 8]);
    ctx.beginPath(); ctx.moveTo(330, y); ctx.lineTo(W - 64, y); ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, zone.name, W - 70, y + 16, { size: 13, color: 'rgba(205, 235, 245, 0.55)', align: 'right', weight: 500 });
  }
  // Sandy floor, rocks, weed
  ctx.fillStyle = mix([96, 84, 62], [34, 36, 48], night);
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, LAKE_BOTTOM + 6);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, LAKE_BOTTOM + Math.sin(x * 0.02) * 7);
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(30, 44, 54, 0.8)';
  for (const [rx, rw] of [[420, 70], [760, 96], [1080, 64], [600, 44]]) {
    ctx.beginPath(); ctx.ellipse(rx, LAKE_BOTTOM + 4, rw / 2, 17, 0, Math.PI, 0); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(52, 130, 96, 0.75)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 18; i += 1) {
    const wx = 380 + i * 50 + ((i * 37) % 22);
    const wh = 44 + ((i * 61) % 66);
    ctx.beginPath();
    ctx.moveTo(wx, LAKE_BOTTOM + 4);
    ctx.quadraticCurveTo(wx + Math.sin(state.time * 1.4 + i) * 12, LAKE_BOTTOM - wh * 0.6, wx + Math.sin(state.time * 1.4 + i * 1.3) * 18, LAKE_BOTTOM - wh);
    ctx.stroke();
  }
  // Surface shimmer
  ctx.strokeStyle = 'rgba(220, 245, 250, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = SURFACE_Y + Math.sin(x * 0.045 + state.time * 2.4) * 2.2;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // Ripples + bubbles
  for (const r of state.ripples) {
    ctx.strokeStyle = `rgba(215, 242, 248, ${0.55 * (1 - r.t / 1.4)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, SURFACE_Y + 2, r.r, r.r * 0.22, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(200, 235, 245, 0.55)';
  ctx.lineWidth = 1.2;
  for (const b of state.bubbles) {
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawDockAndAngler(ctx, state) {
  // Lantern glow grows with the lantern tier and the dark.
  const lanternTier = state.gear.lantern;
  const glowR = 90 + lanternTier * 70;
  const glow = ctx.createRadialGradient(150, 238, 4, 150, 238, glowR);
  glow.addColorStop(0, 'rgba(255, 205, 120, 0.5)');
  glow.addColorStop(1, 'rgba(255, 205, 120, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(150 - glowR, 238 - glowR, glowR * 2, glowR * 2);
  // Dock planks + posts
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(0, 316, 330, 14);
  ctx.fillStyle = '#6e5040';
  for (let x = 6; x < 330; x += 42) ctx.fillRect(x, 316, 36, 5);
  ctx.fillStyle = '#46301f';
  for (const px of [36, 150, 292]) ctx.fillRect(px, 330, 13, 120);
  // Bucket + crate + lantern post
  ctx.fillStyle = '#7a8a94';
  ctx.beginPath(); ctx.moveTo(96, 316); ctx.lineTo(104, 288); ctx.lineTo(132, 288); ctx.lineTo(140, 316); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a6a44';
  ctx.fillRect(24, 282, 44, 34);
  ctx.strokeStyle = '#5f472c'; ctx.lineWidth = 3; ctx.strokeRect(24, 282, 44, 34);
  ctx.fillStyle = '#3a2c20';
  ctx.fillRect(146, 238, 7, 78);
  ctx.fillStyle = '#ffd98a';
  rr(ctx, 138, 218, 23, 28, 5); ctx.fill();
  ctx.strokeStyle = '#3a2c20'; ctx.lineWidth = 2.5; ctx.stroke();
  // Angler: coat, hat, legs; arm + rod bend with tension
  const ax = 238;
  const ay = 316;
  const tension01 = state.hooked && state.phase === PHASE.FIGHT ? Math.min(1, state.hooked.tension / 120) : 0;
  const bob = Math.sin(state.time * 1.8) * 1.6;
  ctx.strokeStyle = '#2c3448';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax - 4, ay - 52 + bob); ctx.lineTo(ax - 12, ay); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 6, ay - 52 + bob); ctx.lineTo(ax + 16, ay); ctx.stroke();
  ctx.fillStyle = '#b3543e'; // rust-red coat
  ctx.beginPath();
  ctx.moveTo(ax - 17, ay - 46 + bob);
  ctx.quadraticCurveTo(ax - 20, ay - 104 + bob, ax, ay - 112 + bob);
  ctx.quadraticCurveTo(ax + 20, ay - 104 + bob, ax + 17, ay - 46 + bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath(); ctx.arc(ax + 2, ay - 126 + bob, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#31556e'; // sou'wester hat
  ctx.beginPath(); ctx.ellipse(ax + 2, ay - 134 + bob, 21, 6, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ax + 2, ay - 136 + bob, 12, Math.PI, 0); ctx.fill();
  // Rod: from hands to tip, bending toward the fish under load
  const handX = ax + 26;
  const handY = ay - 88 + bob;
  const bend = tension01 * 46 + (state.phase === PHASE.CHARGE ? state.power * 22 : 0);
  const tipX = ROD_TIP.x - bend * 0.4;
  const tipY = ROD_TIP.y + bend;
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(handX - 16, handY + 14);
  ctx.quadraticCurveTo(handX + 44, handY - 34 + bend * 0.3, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = '#2c3448';
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(ax + 10, ay - 96 + bob); ctx.lineTo(handX, handY); ctx.stroke();
  return { tipX, tipY };
}

function drawLineAndLure(ctx, state, tip) {
  const l = state.lure;
  const fighting = state.phase === PHASE.FIGHT && state.hooked;
  const target = fighting ? { x: state.hooked.x, y: state.hooked.y } : l;
  if (state.phase === PHASE.TITLE || state.phase === PHASE.SHOP || state.phase === PHASE.FINAL) return;
  if (state.phase === PHASE.AIM || state.phase === PHASE.CHARGE) {
    // Aim guide: dotted arc of the cast to come
    if (state.phase === PHASE.AIM || state.phase === PHASE.CHARGE) {
      const power = state.phase === PHASE.CHARGE ? state.power : 0.55;
      const speed = (430 + power * 560) * [1, 1.18, 1.38][state.gear.rod];
      let px = ROD_TIP.x; let py = ROD_TIP.y;
      let vx = Math.cos(state.angle) * speed;
      let vy = Math.sin(state.angle) * speed;
      ctx.fillStyle = 'rgba(255, 240, 200, 0.65)';
      for (let i = 0; i < 42; i += 1) {
        vy += 900 * 0.045; px += vx * 0.045; py += vy * 0.045;
        if (py > SURFACE_Y) break;
        if (i % 2 === 0) { ctx.beginPath(); ctx.arc(px, py, 2.6, 0, Math.PI * 2); ctx.fill(); }
      }
    }
    // Lure dangling from the tip
    ctx.strokeStyle = 'rgba(240, 244, 248, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(tip.tipX, tip.tipY); ctx.lineTo(tip.tipX + 4, tip.tipY + 30); ctx.stroke();
    drawLure(ctx, tip.tipX + 4, tip.tipY + 36, state);
    if (state.phase === PHASE.CHARGE) {
      // Power bar
      panel(ctx, 196, 150, 220, 34, 0.75);
      ctx.fillStyle = '#2a3350'; rr(ctx, 208, 162, 196, 12, 6); ctx.fill();
      const grad = ctx.createLinearGradient(208, 0, 404, 0);
      grad.addColorStop(0, '#7fd08a'); grad.addColorStop(0.7, '#ffd76a'); grad.addColorStop(1, '#ff7a5c');
      ctx.fillStyle = grad; rr(ctx, 208, 162, 196 * state.power, 12, 6); ctx.fill();
      text(ctx, 'CAST POWER', 306, 142, { size: 13, align: 'center', color: '#ffe9a8' });
    }
    return;
  }
  // The line itself: sag when slack, bar-taut and trembling under tension
  const tension = fighting ? state.hooked.tension : 20;
  const sag = fighting ? Math.max(0, 42 - tension * 0.5) : 26;
  const midX = (tip.tipX + target.x) / 2;
  const midY = (tip.tipY + target.y) / 2 + sag + (fighting ? Math.sin(state.time * 46) * Math.min(3, tension / 40) : 0);
  ctx.strokeStyle = fighting && tension > 85 ? 'rgba(255, 170, 140, 0.95)' : 'rgba(240, 244, 248, 0.9)';
  ctx.lineWidth = fighting ? 2.2 : 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.tipX, tip.tipY);
  ctx.quadraticCurveTo(midX, midY, target.x, target.y);
  ctx.stroke();
  if (!fighting) drawLure(ctx, l.x, l.y, state);
  if (state.phase === PHASE.BITE) {
    text(ctx, '!', l.x, l.y - 52, { size: 46, align: 'center', color: '#ffd76a', weight: 800 });
    ctx.strokeStyle = 'rgba(255, 215, 106, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(l.x, l.y, 26 + Math.sin(state.time * 18) * 5, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawLure(ctx, x, y, state) {
  const tier = state.gear.lure;
  if (tier === 2) {
    const g = ctx.createRadialGradient(x, y, 1, x, y, 34);
    g.addColorStop(0, 'rgba(170, 255, 200, 0.75)');
    g.addColorStop(1, 'rgba(170, 255, 200, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, 34, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = ['#f2e3c2', '#d89a4a', '#a8ffc8'][tier];
  ctx.beginPath(); ctx.ellipse(x, y, 8, 5, 0.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#dfe6ec';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x + 3, y + 7, 5, Math.PI * 0.1, Math.PI * 1.25); ctx.stroke();
}

function drawHud(ctx, state, world) {
  panel(ctx, 14, 12, 560, 52, 0.72);
  text(ctx, `Dusk ${state.day}/${DAYS_TOTAL}`, 30, 38, { size: 20, color: '#ffe9a8' });
  // Day timer as a sinking sun bar
  const frac = Math.max(0, state.dayLeft / DAY_SECONDS);
  ctx.fillStyle = '#2a3350'; rr(ctx, 128, 30, 150, 14, 7); ctx.fill();
  const tg = ctx.createLinearGradient(128, 0, 278, 0);
  tg.addColorStop(0, '#5a6ab0'); tg.addColorStop(1, '#ffb36a');
  ctx.fillStyle = tg; rr(ctx, 128, 30, 150 * frac, 14, 7); ctx.fill();
  text(ctx, `${Math.ceil(state.dayLeft)}s`, 292, 38, { size: 16, color: '#cfd8f2' });
  text(ctx, `● ${state.coins} coins`, 352, 38, { size: 20, color: '#ffd76a' });
  text(ctx, `rent ${RENT_GOAL}`, 478, 38, { size: 15, color: '#9fb2d8' });
  panel(ctx, W - 330, 12, 316, 52, 0.72);
  text(ctx, `Caught ${state.log.length}`, W - 314, 38, { size: 19, color: '#bfe9c8' });
  text(ctx, state.combo > 1 ? `Combo ×${state.combo}` : `Best combo ×${Math.max(1, state.bestCombo)}`, W - 196, 38, { size: 17, color: state.combo > 1 ? '#ffd76a' : '#9fb2d8' });
  text(ctx, `Day ${world.dayTotal()}c`, W - 30, 38, { size: 17, align: 'right', color: '#ffe9a8' });

  // Catch log ticker: the last three entries of the ledger
  const recent = state.log.slice(-3).reverse();
  if (recent.length > 0 && state.phase !== PHASE.SHOP && state.phase !== PHASE.FINAL) {
    panel(ctx, 14, H - 118, 330, 104, 0.68);
    text(ctx, '— LEDGER —', 30, H - 98, { size: 14, color: '#ffd98a' });
    recent.forEach((e, i) => {
      text(ctx, `${e.name}`, 30, H - 72 + i * 24, { size: 16 });
      text(ctx, `${e.kg.toFixed(1)} kg`, 196, H - 72 + i * 24, { size: 15, color: '#cfd8f2' });
      text(ctx, `+${e.value}c${e.perfect ? ' ★' : ''}`, 326, H - 72 + i * 24, { size: 16, align: 'right', color: '#ffd76a' });
    });
  }

  // Depth gauge
  if (state.lure.inWater) {
    const depth = world.lureDepth();
    const zone = ZONES.find((z) => depth >= z.top && depth < z.bottom) ?? ZONES[3];
    panel(ctx, W - 58, SURFACE_Y - 6, 46, 470, 0.6);
    for (const z of ZONES) {
      ctx.fillStyle = z === zone ? 'rgba(255, 215, 106, 0.5)' : 'rgba(120, 170, 200, 0.22)';
      ctx.fillRect(W - 50, SURFACE_Y + z.top, 30, z.bottom - z.top - 2);
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(W - 56, SURFACE_Y + depth);
    ctx.lineTo(W - 44, SURFACE_Y + depth - 6);
    ctx.lineTo(W - 44, SURFACE_Y + depth + 6);
    ctx.closePath(); ctx.fill();
    text(ctx, `${Math.round(depth / 10)}m`, W - 35, SURFACE_Y - 22, { size: 14, align: 'center', color: '#cfeef5' });
  }

  // Tension meter during a fight — the heart of the game, kept big and readable
  if (state.phase === PHASE.FIGHT && state.hooked) {
    const h = state.hooked;
    const cap = world.gearEffect('tensionCap');
    panel(ctx, W / 2 - 240, 76, 480, 86, 0.85);
    text(ctx, `${h.species.name} · ${h.kg.toFixed(1)} kg`, W / 2, 96, { size: 19, align: 'center', color: '#ffe9a8' });
    ctx.fillStyle = '#2a3350'; rr(ctx, W / 2 - 210, 112, 420, 18, 9); ctx.fill();
    // Safe zone shading
    ctx.fillStyle = 'rgba(127, 208, 138, 0.35)';
    ctx.fillRect(W / 2 - 210 + 420 * (10 / cap), 112, 420 * (Math.min(78, cap) / cap) - 420 * (10 / cap), 18);
    ctx.fillStyle = 'rgba(255, 90, 70, 0.5)';
    ctx.fillRect(W / 2 - 210 + 420 * 0.85, 112, 420 * 0.15, 18);
    const fracT = Math.min(1, h.tension / cap);
    const tgrad = ctx.createLinearGradient(W / 2 - 210, 0, W / 2 + 210, 0);
    tgrad.addColorStop(0, '#7fd08a'); tgrad.addColorStop(0.65, '#ffd76a'); tgrad.addColorStop(1, '#ff5a46');
    ctx.fillStyle = tgrad; rr(ctx, W / 2 - 210, 112, 420 * fracT, 18, 9); ctx.fill();
    text(ctx, 'LINE TENSION', W / 2 - 210, 146, { size: 12, color: '#9fb2d8' });
    const hint = h.surge === 2 ? 'IT RUNS — EASE OFF!' : h.surge === 1 ? 'It shivers…' : h.tension < 10 ? 'Slack! Reel or lose it!' : 'Hold to reel';
    text(ctx, hint, W / 2 + 210, 146, { size: 15, align: 'right', color: h.surge === 2 ? '#ff9a86' : '#ffe9a8' });
    // Landing progress
    ctx.fillStyle = '#2a3350'; rr(ctx, W / 2 - 210, 152, 420, 6, 3); ctx.fill();
    ctx.fillStyle = '#8fd0ff'; rr(ctx, W / 2 - 210, 152, 420 * (1 - Math.min(1, h.dist)), 6, 3); ctx.fill();
  }

  if (state.messageT > 0 && state.message) {
    ctx.globalAlpha = Math.min(1, state.messageT);
    panel(ctx, W / 2 - 265, H - 64, 530, 44, 0.78);
    text(ctx, state.message, W / 2, H - 42, { size: 19, align: 'center' });
    ctx.globalAlpha = 1;
  }
  for (const f of state.floaters) {
    ctx.globalAlpha = 1 - f.t / 1.8;
    text(ctx, f.text, f.x, f.y - f.t * 44, { size: 26, align: 'center', color: f.color, weight: 800 });
    ctx.globalAlpha = 1;
  }
  // Context prompt, bottom centre
  const prompts = {
    [PHASE.AIM]: '← → aim · hold SPACE / mouse to charge the cast',
    [PHASE.CHARGE]: 'Release to cast!',
    [PHASE.WAIT]: 'W/S depth · tap SPACE to jig · hold to reel in',
    [PHASE.BITE]: 'STRIKE! SPACE / click — now!',
    [PHASE.FIGHT]: 'Hold SPACE / mouse to reel · release when it surges',
  };
  const prompt = prompts[state.phase];
  if (prompt && state.messageT <= 0) {
    text(ctx, prompt, W / 2, H - 30, { size: 17, align: 'center', color: 'rgba(240, 234, 210, 0.9)' });
  }
}

function drawTitle(ctx, state, best) {
  panel(ctx, W / 2 - 360, 96, 720, 470, 0.88);
  text(ctx, 'TIDELEDGER', W / 2, 168, { size: 76, align: 'center', color: '#ffd98a', weight: 800 });
  text(ctx, '— The Dusk Catch —', W / 2, 222, { size: 26, align: 'center', color: '#bfe0ea' });
  const lines = [
    'Three dusks. One dock. The harbourmaster wants 650 coins of rent.',
    'Cast far for deep water, sink the lure to the right zone, read the',
    'nibbles, strike on the bite — then reel without snapping the line.',
    'Every catch is weighed, priced and written in the ledger.',
  ];
  lines.forEach((line, i) => text(ctx, line, W / 2, 272 + i * 30, { size: 19, align: 'center', color: '#e9e2cc' }));
  // Species teaser row
  SPECIES.forEach((s, i) => {
    const x = W / 2 - 300 + i * 86;
    drawFish(ctx, s, x, 430, 1, 0.62, state.time * 3 + i);
    text(ctx, `${s.value}c`, x, 466, { size: 14, align: 'center', color: '#ffd76a' });
  });
  text(ctx, '←→ aim · hold & release SPACE cast · W/S depth · tap jig · hold reel', W / 2, 502, { size: 16, align: 'center', color: '#9fb2d8' });
  const pulse = 0.75 + 0.25 * Math.sin(state.time * 4);
  ctx.globalAlpha = pulse;
  text(ctx, 'Press ENTER or click to open the ledger', W / 2, 538, { size: 22, align: 'center', color: '#ffe9a8', weight: 800 });
  ctx.globalAlpha = 1;
  if (best > 0) text(ctx, `Best ledger so far: ${best} coins`, W / 2, 592, { size: 16, align: 'center', color: '#8fa5cc' });
}

function drawCaught(ctx, state) {
  const e = state.lastCatch;
  if (!e) return;
  const species = SPECIES.find((s) => s.id === e.speciesId);
  panel(ctx, W / 2 - 260, 150, 520, 300, 0.9);
  text(ctx, e.perfect ? '★ PERFECT CATCH ★' : 'CAUGHT!', W / 2, 192, { size: 34, align: 'center', color: '#ffd98a', weight: 800 });
  drawFish(ctx, species, W / 2, 262, 1, 1.5, state.time * 4);
  text(ctx, `${e.name} · ${e.kg.toFixed(1)} kg`, W / 2, 332, { size: 26, align: 'center' });
  text(ctx, species.blurb, W / 2, 366, { size: 17, align: 'center', color: '#b8c6e2' });
  text(ctx, `+${e.value} coins   ·   combo ×${state.combo}`, W / 2, 404, { size: 22, align: 'center', color: '#ffd76a', weight: 800 });
}

function ledgerRows(ctx, world, x, y, day) {
  const rows = world.dayLog(day);
  if (rows.length === 0) {
    text(ctx, 'Nothing landed. The lake keeps its secrets.', x, y, { size: 17, color: '#9fb2d8' });
    return y + 28;
  }
  rows.slice(-7).forEach((e, i) => {
    text(ctx, e.name, x, y + i * 27, { size: 17 });
    text(ctx, `${e.kg.toFixed(1)} kg`, x + 210, y + i * 27, { size: 16, color: '#cfd8f2' });
    text(ctx, `${e.value}c${e.perfect ? ' ★' : ''}`, x + 330, y + i * 27, { size: 17, align: 'right', color: '#ffd76a' });
  });
  return y + Math.min(rows.length, 7) * 27;
}

function drawShop(ctx, state, world) {
  panel(ctx, 120, 64, 1040, 672, 0.92);
  text(ctx, `Dusk ${state.day} ledger — what the day was worth`, W / 2, 112, { size: 34, align: 'center', color: '#ffd98a', weight: 800 });
  // Left: the day's catch log
  text(ctx, 'CATCH LOG', 190, 162, { size: 17, color: '#8fd0ff' });
  const after = ledgerRows(ctx, world, 190, 196, state.day);
  text(ctx, `Day total`, 190, after + 18, { size: 19 });
  text(ctx, `${world.dayTotal()}c`, 520, after + 18, { size: 20, align: 'right', color: '#ffd76a', weight: 800 });
  text(ctx, `Purse: ${state.coins}c  ·  rent ${RENT_GOAL}c`, 190, after + 54, { size: 18, color: '#bfe9c8' });
  text(ctx, `Caught ${state.log.length} · escaped ${state.escaped} · snapped ${state.snapped}`, 190, after + 86, { size: 15, color: '#9fb2d8' });
  // Right: the tackle shop
  text(ctx, 'TACKLE SHOP  (↑↓ choose · ENTER buy)', 600, 162, { size: 17, color: '#8fd0ff' });
  GEAR.forEach((line, i) => {
    const tier = state.gear[line.id];
    const y = 196 + i * 92;
    const selected = state.shopCursor === i;
    if (selected) { ctx.fillStyle = 'rgba(255, 215, 106, 0.16)'; rr(ctx, 592, y - 30, 520, 84, 12); ctx.fill(); }
    ctx.strokeStyle = selected ? '#ffd76a' : 'rgba(150, 170, 210, 0.35)';
    ctx.lineWidth = selected ? 2.5 : 1.2;
    rr(ctx, 592, y - 30, 520, 84, 12); ctx.stroke();
    text(ctx, `${line.name}: ${line.tiers[tier].name}`, 612, y - 6, { size: 20, color: '#ffe9a8' });
    text(ctx, '●'.repeat(tier + 1) + '○'.repeat(2 - tier), 1092, y - 6, { size: 16, align: 'right', color: '#ffd76a' });
    if (tier < 2) {
      const next = line.tiers[tier + 1];
      text(ctx, `→ ${next.name} — ${next.note}`, 612, y + 24, { size: 15, color: '#cfd8f2' });
      text(ctx, `${next.price}c`, 1092, y + 24, { size: 18, align: 'right', color: state.coins >= next.price ? '#bfe9c8' : '#ff9a86', weight: 800 });
    } else {
      text(ctx, 'The finest there is.', 612, y + 24, { size: 15, color: '#9fb2d8' });
    }
  });
  const nextY = 196 + GEAR.length * 92;
  const nextSel = state.shopCursor === GEAR.length;
  if (nextSel) { ctx.fillStyle = 'rgba(143, 208, 255, 0.18)'; rr(ctx, 592, nextY - 28, 520, 60, 12); ctx.fill(); }
  ctx.strokeStyle = nextSel ? '#8fd0ff' : 'rgba(150, 170, 210, 0.35)';
  ctx.lineWidth = nextSel ? 2.5 : 1.2;
  rr(ctx, 592, nextY - 28, 520, 60, 12); ctx.stroke();
  text(ctx, `▶  Fish dusk ${state.day + 1}`, 852, nextY + 2, { size: 22, align: 'center', color: '#bfe9ff', weight: 800 });
  if (state.messageT > 0) text(ctx, state.message, W / 2, 700, { size: 18, align: 'center', color: '#ffe9a8' });
}

function drawFinal(ctx, state, world, best) {
  panel(ctx, 190, 70, 900, 660, 0.93);
  const met = world.rentMet();
  text(ctx, met ? 'THE RENT IS PAID' : 'THE LEDGER FALLS SHORT', W / 2, 130, { size: 42, align: 'center', color: met ? '#bfe9c8' : '#ff9a86', weight: 800 });
  text(ctx, met
    ? 'The harbourmaster stamps your page and grunts approval.'
    : `You needed ${RENT_GOAL} coins. The dock is yours for one more season of trying.`,
  W / 2, 176, { size: 18, align: 'center', color: '#e9e2cc' });
  for (let d = 1; d <= DAYS_TOTAL; d += 1) {
    const x = 280 + (d - 1) * 300;
    text(ctx, `Dusk ${d} — ${world.dayTotal(d)}c`, x, 232, { size: 19, color: '#8fd0ff' });
    const rows = world.dayLog(d);
    if (rows.length === 0) text(ctx, '— empty —', x, 266, { size: 15, color: '#9fb2d8' });
    rows.slice(0, 8).forEach((e, i) => {
      text(ctx, `${e.name} ${e.kg.toFixed(1)}kg`, x, 266 + i * 26, { size: 15 });
      text(ctx, `${e.value}c`, x + 238, 266 + i * 26, { size: 15, align: 'right', color: '#ffd76a' });
    });
  }
  const biggest = state.log.reduce((a, e) => (e.kg > (a?.kg ?? 0) ? e : a), null);
  text(ctx, `Final purse: ${state.coins} coins`, W / 2, 540, { size: 30, align: 'center', color: '#ffd76a', weight: 800 });
  text(ctx, `Caught ${state.log.length} fish · best combo ×${Math.max(1, state.bestCombo)} · escaped ${state.escaped} · lines snapped ${state.snapped}`, W / 2, 582, { size: 17, align: 'center', color: '#cfd8f2' });
  if (biggest) text(ctx, `Biggest: ${biggest.name}, ${biggest.kg.toFixed(1)} kg`, W / 2, 612, { size: 17, align: 'center', color: '#bfe0ea' });
  if (best > 0) text(ctx, `Best ledger: ${best} coins`, W / 2, 642, { size: 16, align: 'center', color: '#8fa5cc' });
  text(ctx, 'Press ENTER to fish again', W / 2, 686, { size: 20, align: 'center', color: '#ffe9a8', weight: 800 });
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
  }
  resize();
  window.addEventListener('resize', resize);

  function draw(world, { paused = false, muted = false, best = 0 } = {}) {
    const state = world.state;
    const scale = Math.min(canvas.width / W, canvas.height / H);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0b1020';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
    const night = state.phase === PHASE.TITLE ? 0.35
      : state.phase === PHASE.SHOP || state.phase === PHASE.FINAL ? 0.9
        : 1 - Math.max(0, state.dayLeft / DAY_SECONDS);
    drawSky(ctx, state, night);
    drawLake(ctx, state, night);
    // Ambient fish under the surface
    for (const f of state.fish) {
      drawFish(ctx, f.species, f.x, f.y, f.dir, f.scale, f.wobble);
    }
    const tip = drawDockAndAngler(ctx, state);
    drawLineAndLure(ctx, state, tip);
    // The hooked fish, on the end of the line
    if ((state.phase === PHASE.FIGHT || state.phase === PHASE.BITE) && state.hooked) {
      const h = state.hooked;
      const dir = h.x > 340 ? -1 : 1;
      drawFish(ctx, h.species, h.x, h.y, dir, 1.05 + h.kg / h.species.kg[1] * 0.35, h.thrash, h.thrash);
    }
    // Particles over everything
    for (const p of state.particles) {
      ctx.globalAlpha = 1 - p.t / p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (state.phase === PHASE.TITLE) drawTitle(ctx, state, best);
    else if (state.phase === PHASE.SHOP) drawShop(ctx, state, world);
    else if (state.phase === PHASE.FINAL) drawFinal(ctx, state, world, best);
    else {
      drawHud(ctx, state, world);
      if (state.phase === PHASE.CAUGHT) drawCaught(ctx, state);
    }
    if (muted) text(ctx, 'muted (M)', W - 24, H - 22, { size: 14, align: 'right', color: 'rgba(200,210,235,0.7)' });
    if (paused) {
      ctx.fillStyle = 'rgba(8, 12, 26, 0.55)';
      ctx.fillRect(0, 0, W, H);
      panel(ctx, W / 2 - 200, H / 2 - 80, 400, 160, 0.92);
      text(ctx, 'PAUSED', W / 2, H / 2 - 26, { size: 40, align: 'center', color: '#ffd98a', weight: 800 });
      text(ctx, 'P / Esc to resume · M mute', W / 2, H / 2 + 28, { size: 17, align: 'center', color: '#cfd8f2' });
    }
  }
  return { draw };
}
