// Senja Voyager — all canvas drawing: starfield, planets, ship, HUD,
// the discovery log, the minimap and the title/win/lose screens.

import { PALETTE, WORLD, CONTROLS_TEXT, GAME_TITLE, MISSION_BRIEF, SHIP_NAME, HOME_NAME, SYSTEM_NAME } from './config.js';
import { SCREENS } from './game.js';

const VIEW_W = 1760; // world units visible across a 1280-wide canvas

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, color, bg = '#1b2b4a') {
  ctx.fillStyle = bg;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0) {
    roundRect(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2);
    ctx.fill();
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

function label(ctx, text, x, y, font, color = PALETTE.text, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  ctx.fillText(text, x, y);
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  cameraFor(game) {
    const scale = this.canvas.width / VIEW_W;
    const vw = this.canvas.width / scale;
    const vh = this.canvas.height / scale;
    const ship = game.ship;
    const left = Math.max(0, Math.min(WORLD.width - vw, ship.x - vw / 2));
    const top = Math.max(0, Math.min(WORLD.height - vh, ship.y - vh / 2));
    return { left, top, scale, x: 0, y: 0 };
  }

  render(game, now) {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const cam = this.cameraFor(game);
    game.camera = cam;
    ctx.save();
    ctx.fillStyle = PALETTE.space;
    ctx.fillRect(0, 0, W, H);

    this.drawBackdrop(ctx, game, cam, now);
    ctx.save();
    ctx.scale(cam.scale, cam.scale);
    ctx.translate(-cam.left, -cam.top);
    this.drawWorld(ctx, game, cam, now);
    ctx.restore();

    if (game.screen === SCREENS.TITLE) this.drawTitle(ctx, game, now);
    else {
      this.drawHud(ctx, game);
      if (game.screen === SCREENS.PAUSED) this.drawCenterCard(ctx, 'JEDA', 'Tekan P untuk melanjutkan · R untuk mulai lagi');
      if (game.screen === SCREENS.WON) this.drawEndCard(ctx, game, true, now);
      if (game.screen === SCREENS.LOST) this.drawEndCard(ctx, game, false, now);
    }
    ctx.restore();
  }

  drawBackdrop(ctx, game, cam, now) {
    // Nebulae drift slower than the world (parallax 0.5).
    for (const n of game.world.nebulae) {
      const x = (n.x - cam.left * 0.5) * cam.scale;
      const y = (n.y - cam.top * 0.5) * cam.scale;
      const r = n.r * cam.scale;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `hsla(${n.hue}, 70%, 55%, ${n.alpha})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // Parallax star layers.
    for (const layer of game.world.stars) {
      for (const s of layer.points) {
        const x = (s.x - cam.left * layer.par) * cam.scale;
        const y = (s.y - cam.top * layer.par) * cam.scale;
        if (x < -4 || y < -4 || x > this.canvas.width + 4 || y > this.canvas.height + 4) continue;
        const tw = 0.55 + 0.45 * Math.sin(now / 700 + s.tw);
        ctx.globalAlpha = tw;
        ctx.fillStyle = s.warm ? '#ffe9b8' : '#dfeaff';
        ctx.beginPath();
        ctx.arc(x, y, s.r * cam.scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  drawWorld(ctx, game, cam, now) {
    const { world, ship } = game;

    // Home station.
    const st = world.station;
    ctx.save();
    ctx.translate(st.x, st.y);
    ctx.rotate(now / 9000);
    ctx.strokeStyle = '#8fb8ff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, st.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#16294d';
    ctx.beginPath();
    ctx.arc(0, 0, st.r - 12, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (st.r - 6), Math.sin(a) * (st.r - 6), 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    label(ctx, HOME_NAME, st.x, st.y + st.r + 12, 'bold 15px system-ui, sans-serif', '#cfe0ff', 'center');

    // Dock radius hint when close.
    const sd = Math.hypot(ship.x - st.x, ship.y - st.y);
    if (sd < 420) {
      ctx.strokeStyle = game.docked ? PALETTE.good : 'rgba(126,231,255,0.5)';
      ctx.setLineDash([8, 8]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(st.x, st.y, WORLD.dockRange, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (game.docked && game.screen === SCREENS.PLAYING) {
        label(ctx, 'BERLABUH — mengisi bahan bakar & memperbaiki lambung', st.x, st.y - st.r - 30, 'bold 14px system-ui, sans-serif', PALETTE.good, 'center');
      }
    }

    // Planets.
    for (const p of world.planets) this.drawPlanet(ctx, p, game, now);

    // Asteroids.
    for (const a of world.asteroids) {
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(a.angle);
      ctx.fillStyle = `rgb(${Math.round(90 * a.shade + 40)},${Math.round(88 * a.shade + 40)},${Math.round(96 * a.shade + 44)})`;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const rr = a.r * (0.78 + 0.22 * Math.abs(Math.sin(a.x * 0.13 + i * 2.7)));
        const px = Math.cos(ang) * rr;
        const py = Math.sin(ang) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Pickups and relics.
    for (const pod of world.pods) {
      if (pod.taken) continue;
      const bob = Math.sin(now / 500 + pod.bob) * 4;
      this.drawPod(ctx, pod.x, pod.y + bob, pod.kind, now);
    }
    for (const relic of world.relics) {
      if (relic.taken) continue;
      const bob = Math.sin(now / 400 + relic.bob) * 5;
      this.drawRelic(ctx, relic.x, relic.y + bob, now);
    }

    // Autopilot path.
    if (game.autopilot) {
      ctx.strokeStyle = 'rgba(255,209,102,0.75)';
      ctx.setLineDash([10, 10]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ship.x, ship.y);
      ctx.lineTo(game.autopilot.x, game.autopilot.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = PALETTE.accent;
      ctx.beginPath();
      ctx.arc(game.autopilot.x, game.autopilot.y, 14 + 4 * Math.sin(now / 200), 0, Math.PI * 2);
      ctx.stroke();
    }

    this.drawShip(ctx, game, now);
  }

  drawPlanet(ctx, p, game, now) {
    const g = ctx.createRadialGradient(p.x - p.r * 0.35, p.y - p.r * 0.4, p.r * 0.1, p.x, p.y, p.r);
    g.addColorStop(0, p.color);
    g.addColorStop(1, p.dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();

    // Atmosphere glow.
    ctx.strokeStyle = p.color;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Surface spots.
    for (const s of p.spots) {
      const x = p.x + Math.cos(s.a) * s.d * p.r;
      const y = p.y + Math.sin(s.a) * s.d * p.r;
      ctx.fillStyle = s.light ? 'rgba(255,255,255,0.20)' : 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.arc(x, y, s.r * p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Gas giant bands.
    if (p.kind === 'gas') {
      ctx.save();
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.clip();
      for (let i = -2; i <= 2; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,220,170,0.18)' : 'rgba(90,50,20,0.20)';
        ctx.fillRect(p.x - p.r, p.y + i * p.r * 0.42 - 12, p.r * 2, 24);
      }
      ctx.restore();
    }

    // Name + status.
    const status = p.charted ? ' ✓ TERPETAKAN' : '';
    label(ctx, p.name + status, p.x, p.y + p.r + 12, 'bold 16px system-ui, sans-serif', p.charted ? PALETTE.good : '#ffffff', 'center');
    if (!p.charted) {
      label(ctx, p.resource, p.x, p.y + p.r + 32, '13px system-ui, sans-serif', PALETTE.dim, 'center');
    }

    // Scan progress ring.
    if (p.scanProgress > 0 && !p.charted) {
      ctx.strokeStyle = 'rgba(126,231,255,0.25)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + WORLD.scanRange * 0.55, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.scan;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + WORLD.scanRange * 0.55, -Math.PI / 2, -Math.PI / 2 + p.scanProgress * Math.PI * 2);
      ctx.stroke();
      label(ctx, `MEMINDAI ${p.name}… ${Math.round(p.scanProgress * 100)}%`, p.x, p.y - p.r - 26, 'bold 15px system-ui, sans-serif', PALETTE.scan, 'center');
    }
  }

  drawPod(ctx, x, y, kind, now) {
    const colors = { fuel: '#ffb020', crystal: '#7ee7ff', metal: '#ff9a5c' };
    const c = colors[kind] || '#ffffff';
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(now / 600) * 0.3);
    ctx.fillStyle = c;
    ctx.shadowColor = c;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(9, 0);
    ctx.lineTo(0, 11);
    ctx.lineTo(-9, 0);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawRelic(ctx, x, y, now) {
    const pulse = 1 + 0.15 * Math.sin(now / 250);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffd166';
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const rr = i % 2 === 0 ? 16 : 7;
      const px = Math.cos(ang) * rr;
      const py = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    label(ctx, 'RELIK', x, y + 24, 'bold 12px system-ui, sans-serif', PALETTE.accent, 'center');
  }

  drawShip(ctx, game, now) {
    const ship = game.ship;
    ctx.save();
    ctx.translate(ship.x, ship.y);
    // Trail.
    for (const p of ship.trail) {
      const age = p.life / 0.5;
      ctx.globalAlpha = age * 0.6;
      ctx.fillStyle = '#ffb020';
      ctx.beginPath();
      ctx.arc(p.x - ship.x, p.y - ship.y, 4 * age + 1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.rotate(ship.angle);
    if (ship.invulnerable > 0 && Math.floor(now / 120) % 2 === 0) ctx.globalAlpha = 0.45;
    // Engine flame.
    if (ship.thrusting) {
      const fl = 16 + Math.random() * 10;
      ctx.fillStyle = '#ff9a3c';
      ctx.beginPath();
      ctx.moveTo(-14, -7);
      ctx.lineTo(-14 - fl, 0);
      ctx.lineTo(-14, 7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.moveTo(-14, -4);
      ctx.lineTo(-14 - fl * 0.55, 0);
      ctx.lineTo(-14, 4);
      ctx.closePath();
      ctx.fill();
    }
    // Hull: a swept survey ship silhouette.
    ctx.fillStyle = '#dfe9f5';
    ctx.strokeStyle = '#5d7ea6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(-12, -13);
    ctx.lineTo(-18, -6);
    ctx.lineTo(-18, 6);
    ctx.lineTo(-12, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cockpit + stripe.
    ctx.fillStyle = '#7ee7ff';
    ctx.beginPath();
    ctx.arc(8, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffb020';
    ctx.fillRect(-14, -2, 12, 4);
    ctx.restore();
  }

  drawHud(ctx, game) {
    const W = this.canvas.width;
    const H = this.canvas.height;
    const ship = game.ship;
    const timeLeft = Math.max(0, Math.ceil(game.state.timeLeft));
    const mm = String(Math.floor(timeLeft / 60)).padStart(2, '0');
    const ss = String(timeLeft % 60).padStart(2, '0');

    // Top bar.
    panel(ctx, 12, 10, W - 24, 54);
    label(ctx, `${SHIP_NAME}  ·  ${SYSTEM_NAME}`, 26, 22, 'bold 16px system-ui, sans-serif');
    label(ctx, `Skor ${game.score}`, 26, 42, '13px system-ui, sans-serif', PALETTE.dim);

    const bx = W - 560;
    label(ctx, 'BAHAN BAKAR', bx, 20, 'bold 11px system-ui, sans-serif', PALETTE.dim);
    bar(ctx, bx, 36, 150, 12, ship.fuel / WORLD.maxFuel, ship.fuel < 20 ? PALETTE.bad : PALETTE.fuel);
    label(ctx, `${Math.round(ship.fuel)}`, bx + 156, 34, 'bold 13px system-ui, sans-serif', ship.fuel < 20 ? PALETTE.bad : PALETTE.text);

    label(ctx, 'LAMBUNG', bx + 200, 20, 'bold 11px system-ui, sans-serif', PALETTE.dim);
    bar(ctx, bx + 200, 36, 150, 12, ship.hull / WORLD.maxHull, ship.hull < 30 ? PALETTE.bad : PALETTE.hull);
    label(ctx, `${Math.round(ship.hull)}`, bx + 356, 34, 'bold 13px system-ui, sans-serif', ship.hull < 30 ? PALETTE.bad : PALETTE.text);

    label(ctx, 'WAKTU', bx + 400, 20, 'bold 11px system-ui, sans-serif', PALETTE.dim);
    label(ctx, `${mm}:${ss}`, bx + 400, 36, 'bold 20px system-ui, sans-serif', timeLeft < 60 ? PALETTE.bad : PALETTE.text);

    // Objective line.
    const obj = game.missionDone
      ? 'Semua terpetakan! Kembali & berlabuh di Stasiun Senja!'
      : `Misi: petakan ${game.planetsCharted}/7 planet · relik ${game.relicsFound}/${game.totalRelics} · lalu pulang`;
    label(ctx, obj, W / 2, 74, 'bold 15px system-ui, sans-serif', game.missionDone ? PALETTE.good : PALETTE.accent, 'center');

    // Resources panel (left).
    const resKeys = Object.keys(game.resources);
    panel(ctx, 12, 108, 250, 40 + resKeys.length * 24 + 8);
    label(ctx, 'KARGO & TEMUAN', 24, 120, 'bold 12px system-ui, sans-serif', PALETTE.accent);
    if (resKeys.length === 0) {
      label(ctx, 'Belum ada temuan —', 24, 144, '13px system-ui, sans-serif', PALETTE.dim);
      label(ctx, 'pindai planet terdekat!', 24, 164, '13px system-ui, sans-serif', PALETTE.dim);
    } else {
      resKeys.forEach((k, i) => {
        label(ctx, `${k}`, 24, 144 + i * 24, '13px system-ui, sans-serif');
        label(ctx, `×${game.resources[k]}`, 238, 144 + i * 24, 'bold 13px system-ui, sans-serif', PALETTE.good, 'right');
      });
    }

    // Discovery log (right).
    const logW = 320;
    const logH = 30 + Math.min(6, game.log.length) * 20 + 10;
    panel(ctx, W - logW - 12, 108, logW, logH);
    label(ctx, 'LOG PENEMUAN', W - logW, 120, 'bold 12px system-ui, sans-serif', PALETTE.accent);
    game.log.slice(0, 6).forEach((entry, i) => {
      const text = `${entry.time}  ${entry.text}`;
      label(ctx, text.length > 52 ? text.slice(0, 51) + '…' : text, W - logW, 144 + i * 20, '12px system-ui, sans-serif', i === 0 ? PALETTE.text : PALETTE.dim);
    });

    // Minimap (bottom-right).
    const mw = 210;
    const mh = 138;
    const mx = W - mw - 12;
    const my = H - mh - 12;
    panel(ctx, mx, my, mw, mh);
    label(ctx, 'PETA GUGUS SENJA', mx + 10, my + 8, 'bold 11px system-ui, sans-serif', PALETTE.accent);
    const sx = (mw - 20) / WORLD.width;
    const sy = (mh - 30) / WORLD.height;
    const px = mx + 10;
    const py = my + 24;
    ctx.fillStyle = '#0a1430';
    ctx.fillRect(px, py, mw - 20, mh - 30);
    for (const p of game.world.planets) {
      ctx.fillStyle = p.charted ? PALETTE.good : p.color;
      ctx.beginPath();
      ctx.arc(px + p.x * sx, py + p.y * sy, p.charted ? 4 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#8fb8ff';
    ctx.fillRect(px + game.world.station.x * sx - 3, py + game.world.station.y * sy - 3, 6, 6);
    for (const r of game.world.relics) {
      if (r.taken) continue;
      ctx.fillStyle = PALETTE.accent;
      ctx.beginPath();
      ctx.arc(px + r.x * sx, py + r.y * sy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Ship marker.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px + ship.x * sx, py + ship.y * sy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px + ship.x * sx, py + ship.y * sy, 7, 0, Math.PI * 2);
    ctx.stroke();

    // Controls hint (bottom-left).
    label(ctx, 'WASD / panah: terbang · Klik: autopilot · E: pindai · P: jeda · M: suara', 16, H - 22, '12px system-ui, sans-serif', PALETTE.dim);

    // Fuel warning.
    if (ship.fuel < 20 && game.screen === SCREENS.PLAYING) {
      label(ctx, '⚠ BAHAN BAKAR MENIPIS — tekan B untuk suar darurat (1 relik)', W / 2, H - 52, 'bold 14px system-ui, sans-serif', PALETTE.bad, 'center');
    }
  }

  drawTitle(ctx, game, now) {
    const W = this.canvas.width;
    const H = this.canvas.height;
    ctx.fillStyle = 'rgba(4, 8, 20, 0.55)';
    ctx.fillRect(0, 0, W, H);
    // Decorative planet on the cover: Arunika rising at the right edge.
    const px = W * 0.9;
    const py = H * 0.3;
    const pr = 170;
    const g = ctx.createRadialGradient(px - pr * 0.35, py - pr * 0.4, pr * 0.1, px, py, pr);
    g.addColorStop(0, '#e8632c');
    g.addColorStop(1, '#7a2c10');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,99,44,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(px, py, pr + 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.clip();
    for (let i = -2; i <= 2; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,220,170,0.16)' : 'rgba(60,20,5,0.22)';
      ctx.fillRect(px - pr, py + i * pr * 0.42 - 14, pr * 2, 28);
    }
    ctx.restore();
    // A small moon beside it.
    ctx.fillStyle = '#d8cfae';
    ctx.beginPath();
    ctx.arc(px - 190, py + 150, 26, 0, Math.PI * 2);
    ctx.fill();
    label(ctx, GAME_TITLE, W / 2, H * 0.2, 'bold 64px system-ui, sans-serif', '#ffffff', 'center');
    label(ctx, `Misi survei ${SYSTEM_NAME}  ·  Kapal ${SHIP_NAME}`, W / 2, H * 0.2 + 78, '20px system-ui, sans-serif', PALETTE.accent, 'center');
    label(ctx, MISSION_BRIEF, W / 2, H * 0.2 + 118, '16px system-ui, sans-serif', PALETTE.text, 'center');
    label(ctx, 'Hadiah menunggu penjelajah tercepat — 7 planet, 6 relik, 1 jalan pulang.', W / 2, H * 0.2 + 144, '14px system-ui, sans-serif', PALETTE.dim, 'center');

    const cy = H * 0.52;
    CONTROLS_TEXT.forEach((line, i) => {
      label(ctx, line, W / 2, cy + i * 26, '15px system-ui, sans-serif', PALETTE.dim, 'center');
    });

    // Start prompt: always visible, gently pulsing (never blinking off,
    // so the cover screenshot always shows it).
    ctx.globalAlpha = 0.65 + 0.35 * Math.sin(now / 450);
    label(ctx, '— TEKAN ENTER ATAU KLIK UNTUK MULAI —', W / 2, H * 0.78, 'bold 20px system-ui, sans-serif', PALETTE.accent, 'center');
    ctx.globalAlpha = 1;
    label(ctx, 'Game orisinal · dibuat untuk bounty make.fun', W / 2, H - 30, '12px system-ui, sans-serif', PALETTE.dim, 'center');
  }

  drawCenterCard(ctx, title, sub) {
    const W = this.canvas.width;
    const H = this.canvas.height;
    ctx.fillStyle = 'rgba(4, 8, 20, 0.66)';
    ctx.fillRect(0, 0, W, H);
    label(ctx, title, W / 2, H / 2 - 30, 'bold 48px system-ui, sans-serif', '#ffffff', 'center');
    label(ctx, sub, W / 2, H / 2 + 30, '16px system-ui, sans-serif', PALETTE.dim, 'center');
  }

  drawEndCard(ctx, game, won, now) {
    const W = this.canvas.width;
    const H = this.canvas.height;
    ctx.fillStyle = 'rgba(4, 8, 20, 0.82)';
    ctx.fillRect(0, 0, W, H);
    const title = won ? '★ MISI SELESAI ★' : 'MISI GAGAL';
    const color = won ? PALETTE.good : PALETTE.bad;
    label(ctx, title, W / 2, H * 0.24, 'bold 52px system-ui, sans-serif', color, 'center');
    if (!won) label(ctx, game.loseReason, W / 2, H * 0.24 + 64, '18px system-ui, sans-serif', PALETTE.text, 'center');
    const lines = [
      `Skor akhir: ${game.score}`,
      `Planet terpetakan: ${game.planetsCharted} / 7`,
      `Relik ditemukan: ${game.relicsFound} / ${game.totalRelics}`,
      `Temuan kargo: ${Object.keys(game.resources).length} jenis`,
      won ? 'Kancil-1 kembali ke Stasiun Senja dengan selamat.' : 'Kapal Kancil-1 menunggu kapten berikutnya.',
    ];
    lines.forEach((line, i) => {
      label(ctx, line, W / 2, H * 0.42 + i * 30, '17px system-ui, sans-serif', PALETTE.text, 'center');
    });
    ctx.globalAlpha = 0.65 + 0.35 * Math.sin(now / 450);
    label(ctx, 'Tekan R untuk bermain lagi', W / 2, H * 0.72, 'bold 18px system-ui, sans-serif', PALETTE.accent, 'center');
    ctx.globalAlpha = 1;
  }
}
