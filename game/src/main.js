// Senja Voyager — bootstrap: canvas, game loop, screenshot poses,
// and a small read-only test hook for the maker's own playtest driver.

import { Game, SCREENS } from './game.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const input = new Input(canvas);
const game = new Game(input);
const renderer = new Renderer(canvas);

input.onFirstGesture = () => game.sfx.unlock();

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  applyShot(game, shot);
  // Posed shots render on their own; the loop still runs for twinkle.
}

let last = performance.now();
let statusTick = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  game.update(dt);
  renderer.render(game, now);
  if (++statusTick % 30 === 0) {
    const s = game.ship;
    statusEl.textContent =
      game.screen === SCREENS.TITLE
        ? 'Senja Voyager: tekan Enter untuk memulai misi survei Gugus Senja.'
        : `Skor ${game.score}. Bahan bakar ${Math.round(s.fuel)}, lambung ${Math.round(s.hull)}, ` +
          `planet ${game.planetsCharted} dari 7, relik ${game.relicsFound} dari ${game.totalRelics}.`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hook for the maker's headless playtest: read-only state plus the
// same autopilot the mouse click uses. Not part of normal play.
window.__senja = {
  game,
  state() {
    return {
      screen: game.screen,
      score: game.score,
      fuel: Math.round(game.ship.fuel),
      hull: Math.round(game.ship.hull),
      x: Math.round(game.ship.x),
      y: Math.round(game.ship.y),
      speed: Math.round(Math.hypot(game.ship.vx, game.ship.vy)),
      charted: game.planetsCharted,
      relics: game.relicsFound,
      timeLeft: Math.round(game.state.timeLeft),
      log: game.log.slice(0, 3).map((e) => e.text),
      docked: game.docked,
    };
  },
  flyToPlanet(name) {
    const p = game.world.planets.find((pl) => pl.id === name || pl.name === name);
    if (!p) return false;
    game.autopilot = { x: p.x, y: p.y, planet: p };
    return true;
  },
};
