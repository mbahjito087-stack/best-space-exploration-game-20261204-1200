// Senja Voyager — flight physics: thrust, drift, braking, collisions,
// scanning, pickups and docking. Pure state updates, no drawing.

import { WORLD } from './config.js';
import { spawnRelic } from './world.js';

export function createShip(station) {
  return {
    x: station.x + 150,
    y: station.y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: WORLD.startFuel,
    hull: WORLD.maxHull,
    thrusting: false,
    invulnerable: 0,
    trail: [],
  };
}

function clampSpeed(ship) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > WORLD.maxSpeed) {
    ship.vx = (ship.vx / speed) * WORLD.maxSpeed;
    ship.vy = (ship.vy / speed) * WORLD.maxSpeed;
  }
}

function steerToward(ship, tx, ty, dt) {
  const want = Math.atan2(ty - ship.y, tx - ship.x);
  let diff = want - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const turn = Math.max(-WORLD.turnSpeed * dt, Math.min(WORLD.turnSpeed * dt, diff));
  ship.angle += turn;
  return Math.abs(diff) < 0.5;
}

// One simulation step. `events` collects what happened, for sounds + log.
export function stepPhysics(game, dt) {
  const { ship, input, world, state } = game;
  const events = game.events;
  const dtC = Math.min(dt, 0.05);

  // --- steering ---
  let thrust = false;
  if (input.down('a', 'ArrowLeft')) ship.angle -= WORLD.turnSpeed * dtC;
  if (input.down('d', 'ArrowRight')) ship.angle += WORLD.turnSpeed * dtC;

  if (game.autopilot) {
    const target = game.autopilot;
    const dist = Math.hypot(target.x - ship.x, target.y - ship.y);
    const speed = Math.hypot(ship.vx, ship.vy);
    if (dist < 70 || (target.planet && target.planet.charted)) {
      game.autopilot = null;
    } else if (steerToward(ship, target.x, target.y, dtC) && speed < 300) {
      thrust = true;
    } else if (speed > 320) {
      // Too fast to turn: coast until the nose is on target.
      thrust = false;
    } else {
      thrust = steerToward(ship, target.x, target.y, dtC);
    }
  }
  if (input.down('w', 'ArrowUp')) thrust = true;
  if (input.down('s', 'ArrowDown')) {
    ship.vx *= Math.max(0, 1 - WORLD.brake * dtC / 100);
    ship.vy *= Math.max(0, 1 - WORLD.brake * dtC / 100);
  }
  if (input.down(' ')) {
    ship.vx *= Math.max(0, 1 - 3.2 * dtC);
    ship.vy *= Math.max(0, 1 - 3.2 * dtC);
  }
  // Any manual key cancels the autopilot.
  if (input.down('w', 'a', 's', 'd', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ')) {
    game.autopilot = null;
  }

  // --- thrust + fuel ---
  if (thrust && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * WORLD.thrust * dtC;
    ship.vy += Math.sin(ship.angle) * WORLD.thrust * dtC;
    ship.fuel = Math.max(0, ship.fuel - 2.4 * dtC);
    ship.thrusting = true;
  } else {
    ship.thrusting = false;
  }

  // --- drag + integrate ---
  const drag = Math.max(0, 1 - WORLD.drag * dtC);
  ship.vx *= drag;
  ship.vy *= drag;
  clampSpeed(ship);
  ship.x += ship.vx * dtC;
  ship.y += ship.vy * dtC;
  ship.x = Math.max(40, Math.min(WORLD.width - 40, ship.x));
  ship.y = Math.max(40, Math.min(WORLD.height - 40, ship.y));
  if (ship.invulnerable > 0) ship.invulnerable -= dtC;

  // Engine trail particles.
  if (ship.thrusting) {
    ship.trail.push({
      x: ship.x - Math.cos(ship.angle) * 22,
      y: ship.y - Math.sin(ship.angle) * 22,
      life: 0.5,
    });
  }
  ship.trail = ship.trail.filter((p) => (p.life -= dtC) > 0);

  // --- asteroids drift + collide ---
  for (const a of world.asteroids) {
    a.x += a.vx * dtC;
    a.y += a.vy * dtC;
    a.angle += a.spin * dtC;
    if (a.x < 20 || a.x > WORLD.width - 20) a.vx *= -1;
    if (a.y < 20 || a.y > WORLD.height - 20) a.vy *= -1;
    const d = Math.hypot(ship.x - a.x, ship.y - a.y);
    if (d < a.r + 16 && ship.invulnerable <= 0) {
      ship.hull = Math.max(0, ship.hull - WORLD.asteroidDamage);
      ship.invulnerable = 1.2;
      // Bounce off the rock.
      const nx = (ship.x - a.x) / (d || 1);
      const ny = (ship.y - a.y) / (d || 1);
      ship.vx = nx * 220;
      ship.vy = ny * 220;
      events.push({ type: 'hit', text: `Menabrak asteroid! Lambung -${WORLD.asteroidDamage}` });
    }
  }

  // --- planets: gravity-free approach, scan, surface collision ---
  const speed = Math.hypot(ship.vx, ship.vy);
  for (const planet of world.planets) {
    const d = Math.hypot(ship.x - planet.x, ship.y - planet.y);
    if (d < planet.r + 14) {
      // Soft push-out so the ship never sinks into a planet.
      const nx = (ship.x - planet.x) / (d || 1);
      const ny = (ship.y - planet.y) / (d || 1);
      ship.x = planet.x + nx * (planet.r + 14);
      ship.y = planet.y + ny * (planet.r + 14);
      ship.vx = nx * Math.abs(ship.vx) * 0.4;
      ship.vy = ny * Math.abs(ship.vy) * 0.4;
    }
    const inScan = d < planet.r + WORLD.scanRange && speed < 90;
    if (!planet.charted && inScan) {
      planet.scanProgress += dtC / WORLD.scanSeconds;
      if (Math.floor(planet.scanProgress * 8) !== Math.floor((planet.scanProgress - dtC / WORLD.scanSeconds) * 8)) {
        events.push({ type: 'tick' });
      }
      if (planet.scanProgress >= 1) {
        planet.charted = true;
        planet.scanProgress = 1;
        const idx = world.planets.indexOf(planet);
        const hasRelic = idx < world.relicNames.length;
        if (hasRelic) spawnRelic(world, planet, idx);
        game.score += 100;
        game.resources[planet.resource] = (game.resources[planet.resource] || 0) + 1;
        events.push({
          type: 'scan',
          text: `Planet ${planet.name} terpetakan — ditemukan ${planet.resource}: ${planet.blurb}.`,
        });
      }
    } else if (!planet.charted) {
      planet.scanProgress = Math.max(0, planet.scanProgress - dtC * 0.25);
    }
  }

  // --- pickups ---
  const collect = (list, onTake) => {
    for (const pod of list) {
      if (pod.taken) continue;
      const d = Math.hypot(ship.x - pod.x, ship.y - pod.y);
      if (d < WORLD.pickupRange) {
        pod.taken = true;
        onTake(pod);
      }
    }
  };
  collect(world.pods, (pod) => {
    if (pod.kind === 'fuel') {
      ship.fuel = Math.min(WORLD.maxFuel, ship.fuel + 35);
      events.push({ type: 'pickup', text: 'Sel bahan bakar diambil — Bahan bakar +35.' });
    } else if (pod.kind === 'crystal') {
      game.score += 25;
      game.resources['Kristal Senja'] = (game.resources['Kristal Senja'] || 0) + 1;
      events.push({ type: 'pickup', text: 'Kristal Senja diambil. (+25 poin)' });
    } else {
      game.score += 25;
      game.resources['Logam Arunika'] = (game.resources['Logam Arunika'] || 0) + 1;
      events.push({ type: 'pickup', text: 'Logam Arunika diambil. (+25 poin)' });
    }
  });
  collect(world.relics, (pod) => {
    game.score += 250;
    game.relicsFound += 1;
    game.resources[pod.name] = 1;
    events.push({ type: 'relic', text: `${pod.name} ditemukan! (+250 poin)` });
  });

  // --- home station: refuel, repair, win check ---
  const sd = Math.hypot(ship.x - world.station.x, ship.y - world.station.y);
  game.docked = sd < WORLD.dockRange && speed < 60;
  if (game.docked) {
    ship.fuel = Math.min(WORLD.maxFuel, ship.fuel + 30 * dtC);
    ship.hull = Math.min(WORLD.maxHull, ship.hull + 6 * dtC);
  }

  // --- mission clock ---
  state.timeLeft -= dtC;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    events.push({ type: 'timeout' });
  }
  if (ship.hull <= 0) events.push({ type: 'destroyed' });
}
