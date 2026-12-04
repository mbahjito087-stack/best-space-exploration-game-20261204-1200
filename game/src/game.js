// Senja Voyager — game state: screens, mission objectives, the discovery
// log, scoring and win/lose. Rendering lives in render.js.

import { WORLD, MISSION_BRIEF, PLANETS } from './config.js';
import { buildWorld } from './world.js';
import { createShip, stepPhysics } from './physics.js';
import { SoundFX } from './audio.js';

export const SCREENS = { TITLE: 'title', PLAYING: 'playing', PAUSED: 'paused', WON: 'won', LOST: 'lost' };

export class Game {
  constructor(input) {
    this.input = input;
    this.sfx = new SoundFX();
    this.reset();
  }

  reset() {
    this.world = buildWorld();
    this.ship = createShip(this.world.station);
    this.screen = SCREENS.TITLE;
    this.state = { timeLeft: WORLD.missionSeconds, elapsed: 0 };
    this.score = 0;
    this.relicsFound = 0;
    this.resources = {};
    this.log = [];
    this.events = [];
    this.autopilot = null;
    this.docked = false;
    this.loseReason = '';
    this.shotHold = false;
    this.titleTime = 0;
    this.addLog('Kapal Kancil-1 siap berangkat dari Stasiun Senja.');
    this.addLog(MISSION_BRIEF);
  }

  get planetsCharted() {
    return this.world.planets.filter((p) => p.charted).length;
  }

  get totalRelics() {
    return this.world.relicNames.length;
  }

  get missionDone() {
    return this.planetsCharted === PLANETS.length && this.relicsFound === this.totalRelics;
  }

  addLog(text) {
    const t = Math.max(0, WORLD.missionSeconds - this.state.timeLeft);
    const mm = String(Math.floor(t / 60)).padStart(2, '0');
    const ss = String(Math.floor(t % 60)).padStart(2, '0');
    this.log.unshift({ time: `T+${mm}:${ss}`, text });
    if (this.log.length > 40) this.log.length = 40;
  }

  startMission() {
    this.screen = SCREENS.PLAYING;
    this.sfx.unlock();
    this.addLog('Misi dimulai. Selamat menjelajah, Kapten.');
  }

  // Emergency beacon: trade one relic for a full fuel tank.
  useBeacon() {
    if (this.relicsFound <= 0 || this.ship.fuel > 40) return false;
    this.relicsFound -= 1;
    const relicKey = Object.keys(this.resources).find((k) => k.startsWith('Relik'));
    if (relicKey) delete this.resources[relicKey];
    this.ship.fuel = WORLD.maxFuel;
    this.addLog('Suar darurat dinyalakan: 1 relik ditukar bahan bakar penuh.');
    this.sfx.alarm();
    return true;
  }

  handleEvents() {
    for (const ev of this.events) {
      if (ev.type === 'tick') this.sfx.scanTick();
      else if (ev.type === 'pickup') this.sfx.pickup();
      else if (ev.type === 'scan') { this.sfx.scanDone(); this.addLog(ev.text); }
      else if (ev.type === 'relic') { this.sfx.discovery(); this.addLog(ev.text); }
      else if (ev.type === 'hit') { this.sfx.thud(); this.addLog(ev.text); }
      else if (ev.type === 'timeout') this.endMission(false, 'Waktu misi habis.');
      else if (ev.type === 'destroyed') this.endMission(false, 'Kapal Kancil-1 hancur.');
    }
    this.events.length = 0;
  }

  endMission(won, reason) {
    if (this.screen !== SCREENS.PLAYING) return;
    if (won) {
      const bonus = Math.round(this.state.timeLeft) * 2;
      this.score += bonus;
      this.screen = SCREENS.WON;
      this.addLog(`MISI SELESAI! Bonus waktu +${bonus} poin.`);
      this.sfx.win();
    } else {
      this.loseReason = reason;
      this.screen = SCREENS.LOST;
      this.addLog(reason);
      this.sfx.alarm();
    }
  }

  update(dt) {
    if (this.shotHold) return; // posed screenshot state: render only
    if (this.screen === SCREENS.TITLE) {
      this.titleTime += dt;
      if (this.input.pressed('Enter') || this.input.takeClick()) this.startMission();
      return;
    }
    if (this.screen === SCREENS.WON || this.screen === SCREENS.LOST) {
      if (this.input.pressed('r') || this.input.pressed('R') || this.input.pressed('Enter')) this.reset();
      return;
    }
    if (this.screen === SCREENS.PAUSED) {
      if (this.input.pressed('p') || this.input.pressed('P') || this.input.pressed('Escape')) {
        this.screen = SCREENS.PLAYING;
      }
      return;
    }

    // Playing.
    if (this.input.pressed('p') || this.input.pressed('P') || this.input.pressed('Escape')) {
      this.screen = SCREENS.PAUSED;
      return;
    }
    if (this.input.pressed('m') || this.input.pressed('M')) {
      const muted = this.sfx.toggleMute();
      this.addLog(muted ? 'Suara dimatikan.' : 'Suara dinyalakan.');
    }
    if (this.input.pressed('b') || this.input.pressed('B')) this.useBeacon();
    if (this.input.pressed('e') || this.input.pressed('E')) {
      // Manual scan nudge: only a hint; scanning itself is automatic up close.
      const near = this.world.planets.find(
        (p) => Math.hypot(this.ship.x - p.x, this.ship.y - p.y) < p.r + WORLD.scanRange + 60,
      );
      if (near && !near.charted) this.addLog(`Memindai ${near.name}… mendekat dan perlambat kapal.`);
    }

    const click = this.input.takeClick();
    if (click) {
      this.sfx.unlock();
      const world = this.screenToWorld(click.x, click.y);
      const planet = this.world.planets.find(
        (p) => Math.hypot(world.x - p.x, world.y - p.y) < p.r + 40,
      );
      if (planet) {
        this.autopilot = { x: planet.x, y: planet.y, planet };
        this.addLog(`Autopilot: menuju ${planet.name}.`);
      } else {
        const sd = Math.hypot(world.x - this.world.station.x, world.y - this.world.station.y);
        if (sd < this.world.station.r + 40) {
          this.autopilot = { x: this.world.station.x, y: this.world.station.y };
          this.addLog('Autopilot: kembali ke Stasiun Senja.');
        } else {
          this.autopilot = { x: world.x, y: world.y };
        }
      }
    }

    this.state.elapsed += dt;
    stepPhysics(this, dt);
    this.handleEvents();
    this.sfx.setThrust(this.ship.thrusting);

    // Win: everything charted + every relic aboard + docked at home.
    if (this.missionDone && this.docked) {
      this.endMission(true);
    }
    // Low-fuel warning once per crossing.
    if (this.ship.fuel < 20 && !this._warnedFuel) {
      this._warnedFuel = true;
      this.addLog('PERINGATAN: bahan bakar menipis! Cari sel bahan bakar atau kembali ke stasiun.');
      this.sfx.alarm();
    } else if (this.ship.fuel > 30) {
      this._warnedFuel = false;
    }
  }

  // Set by main.js every frame (canvas size + camera); the game converts
  // a screen click into world coordinates through it.
  screenToWorld(sx, sy) {
    const c = this.camera;
    if (!c) return { x: sx, y: sy };
    return { x: (sx - c.x) / c.scale + c.left, y: (sy - c.y) / c.scale + c.top };
  }
}
