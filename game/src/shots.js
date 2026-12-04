// Senja Voyager — scripted states for the maker's screenshots.
// `?shot=start|play|scan|victory` poses the game deterministically so the
// screenshots are real renders of this code in a browser.

import { SCREENS } from './game.js';

function setShipNear(game, planet, dist = 150) {
  game.ship.x = planet.x + dist;
  game.ship.y = planet.y - 40;
  game.ship.vx = 0;
  game.ship.vy = 0;
  game.ship.angle = Math.PI;
}

export function applyShot(game, shot) {
  const world = game.world;
  const byId = (id) => world.planets.find((p) => p.id === id);

  if (shot === 'start') {
    game.screen = SCREENS.TITLE;
    return;
  }

  game.screen = SCREENS.PLAYING;
  game.state.timeLeft = 278; // T-04:38 on the clock

  if (shot === 'play') {
    // Mid-flight: two planets charted, one relic aboard, heading for Tirta.
    const kala = byId('kala');
    const arunika = byId('arunika');
    kala.charted = true;
    kala.scanProgress = 1;
    arunika.charted = true;
    arunika.scanProgress = 1;
    game.resources['Kristal Kala'] = 1;
    game.resources['Logam Arunika'] = 1;
    game.resources['Kristal Senja'] = 2;
    game.resources['Relik Kala'] = 1;
    game.relicsFound = 1;
    game.score = 475;
    game.ship.fuel = 71;
    game.ship.hull = 88;
    setShipNear(game, byId('tirta'), 260);
    game.ship.vx = -40;
    game.autopilot = { x: byId('tirta').x, y: byId('tirta').y, planet: byId('tirta') };
    game.addLog('Planet Kala terpetakan — ditemukan Kristal Kala: bebatuan gelap yang menyimpan kristal.');
    game.addLog('Relik Kala ditemukan! (+250 poin)');
    game.addLog('Autopilot: menuju Tirta.');
    return;
  }

  if (shot === 'scan') {
    // The scan ring at 62% over Wening, log full of discoveries.
    const wening = byId('wening');
    const tirta = byId('tirta');
    tirta.charted = true;
    tirta.scanProgress = 1;
    game.resources['Air Tirta'] = 1;
    game.resources['Kristal Senja'] = 3;
    game.resources['Relik Tirta'] = 1;
    game.relicsFound = 1;
    game.score = 640;
    game.ship.fuel = 58;
    game.ship.hull = 94;
    setShipNear(game, wening, wening.r + 120);
    wening.scanProgress = 0.62;
    game.shotHold = true; // freeze the frame mid-scan for the screenshot
    game.addLog('Planet Tirta terpetakan — ditemukan Air Tirta: samudra biru tanpa daratan.');
    game.addLog('Relik Tirta ditemukan! (+250 poin)');
    game.addLog('Kristal Senja diambil. (+25 poin)');
    game.addLog('Memindai Wening… mendekat dan perlambat kapal.');
    return;
  }

  if (shot === 'victory') {
    // Everything done: the win card over a rich cargo.
    for (const p of world.planets) {
      p.charted = true;
      p.scanProgress = 1;
    }
    for (const name of ['Relik Arunika', 'Relik Tirta', 'Relik Kala', 'Relik Wening', 'Relik Rembulan', 'Relik Puspa']) {
      game.resources[name] = 1;
    }
    game.resources['Kristal Senja'] = 4;
    game.resources['Logam Arunika'] = 2;
    game.resources['Air Tirta'] = 1;
    game.relicsFound = 6;
    game.score = 2840;
    game.state.timeLeft = 96;
    game.ship.x = world.station.x + 60;
    game.ship.y = world.station.y - 20;
    game.ship.vx = 0;
    game.ship.vy = 0;
    game.ship.fuel = 64;
    game.ship.hull = 92;
    game.docked = true;
    game.screen = SCREENS.WON;
    game.addLog('MISI SELESAI! Bonus waktu +192 poin.');
    return;
  }
}
