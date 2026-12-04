// Senja Voyager — the world: planets, the home station, asteroid belts,
// drifting resource pods and the starfield. Built once from a fixed seed.

import { PLANETS, RELIC_NAMES, WORLD } from './config.js';
import { mulberry32, range } from './random.js';

export function buildWorld() {
  const rng = mulberry32(WORLD.seed);

  const planets = PLANETS.map((p) => ({
    ...p,
    charted: false,
    relicTaken: false,
    scanProgress: 0,
    // Surface detail dots, seeded per planet so they never move.
    spots: Array.from({ length: 26 }, () => ({
      a: rng() * Math.PI * 2,
      d: Math.sqrt(rng()) * 0.82,
      r: range(rng, 0.03, 0.09),
      light: rng() > 0.5,
    })),
  }));

  const station = {
    name: 'Stasiun Senja',
    x: 700,
    y: 2100,
    r: 64,
    angle: 0,
  };

  // Two asteroid belts between the inner planets and the far ones.
  const asteroids = [];
  const belts = [
    { cx: 3050, cy: 1900, rx: 950, ry: 420, n: 42 },
    { cx: 4900, cy: 2500, rx: 800, ry: 380, n: 34 },
  ];
  for (const belt of belts) {
    for (let i = 0; i < belt.n; i++) {
      const a = rng() * Math.PI * 2;
      const d = Math.sqrt(rng());
      asteroids.push({
        x: belt.cx + Math.cos(a) * belt.rx * d,
        y: belt.cy + Math.sin(a) * belt.ry * d,
        r: range(rng, 10, 30),
        spin: range(rng, -0.6, 0.6),
        angle: rng() * Math.PI * 2,
        vx: range(rng, -6, 6),
        vy: range(rng, -6, 6),
        shade: range(rng, 0.35, 0.7),
      });
    }
  }

  // Drifting pickups: fuel cells and crystals worth collecting en route.
  const pods = [];
  const podKinds = ['fuel', 'fuel', 'crystal', 'metal', 'fuel', 'crystal'];
  for (let i = 0; i < 26; i++) {
    let x = range(rng, 350, WORLD.width - 350);
    let y = range(rng, 300, WORLD.height - 300);
    // Keep pods out of planets and out of the station's apron.
    const clear = [...planets, station].every(
      (p) => Math.hypot(x - p.x, y - p.y) > p.r + 160,
    );
    if (!clear) continue;
    pods.push({
      x, y,
      kind: podKinds[i % podKinds.length],
      taken: false,
      bob: rng() * Math.PI * 2,
    });
  }

  // Three parallax star layers, fixed in world space.
  const stars = [0.25, 0.5, 1].map((par, layer) => ({
    par,
    points: Array.from({ length: 170 - layer * 40 }, () => ({
      x: rng() * WORLD.width,
      y: rng() * WORLD.height,
      r: range(rng, 0.6, 1.4 + layer * 0.7),
      tw: rng() * Math.PI * 2,
      warm: rng() > 0.75,
    })),
  }));

  // Soft nebula blobs for depth.
  const nebulae = Array.from({ length: 9 }, () => ({
    x: range(rng, 400, WORLD.width - 400),
    y: range(rng, 300, WORLD.height - 300),
    r: range(rng, 380, 800),
    hue: [265, 210, 330, 20][Math.floor(rng() * 4)],
    alpha: range(rng, 0.05, 0.1),
  }));

  return {
    planets,
    station,
    asteroids,
    pods,
    stars,
    nebulae,
    relics: [], // relic pods spawned by finished scans
    relicNames: [...RELIC_NAMES],
  };
}

// A relic pod appears just off a planet once its scan completes.
export function spawnRelic(world, planet, index) {
  const angle = (index * 2.4 + 0.6) % (Math.PI * 2);
  world.relics.push({
    x: planet.x + Math.cos(angle) * (planet.r + 150),
    y: planet.y + Math.sin(angle) * (planet.r + 150),
    kind: 'relic',
    name: world.relicNames[index],
    taken: false,
    bob: 0,
  });
}
