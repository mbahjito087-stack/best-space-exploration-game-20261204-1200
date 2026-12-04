// Senja Voyager — keyboard + mouse input, with an autopilot target
// set by clicking anywhere on the star map.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressedKeys = new Set(); // edge-triggered: survives a fast keyup
    this.mouse = { x: 0, y: 0, inside: false };
    this.clicked = null; // {x, y} in canvas pixels, consumed by the game
    this.onFirstGesture = null;
    this._gestured = false;

    const gesture = () => {
      if (!this._gestured) {
        this._gestured = true;
        if (this.onFirstGesture) this.onFirstGesture();
      }
    };

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      this.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      this.pressedKeys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      gesture();
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    window.addEventListener('blur', () => this.keys.clear());

    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - rect.left;
      this.mouse.y = e.clientY - rect.top;
      this.mouse.inside = true;
    });
    canvas.addEventListener('mouseleave', () => { this.mouse.inside = false; });
    canvas.addEventListener('mousedown', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.clicked = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      gesture();
    });
  }

  down(...names) {
    return names.some((n) => this.keys.has(n));
  }

  // Edge-triggered: true once per physical press, even a very quick tap.
  pressed(name) {
    if (this.pressedKeys.has(name)) {
      this.pressedKeys.delete(name);
      return true;
    }
    return false;
  }

  takeClick() {
    const c = this.clicked;
    this.clicked = null;
    return c;
  }
}
