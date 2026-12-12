// Pure logic: turns a helper output line into pressed / released key names such as "A" or "LT+X".
const BITS = {
  UP: 0x1, DOWN: 0x2, LEFT: 0x4, RIGHT: 0x8, START: 0x10, BACK: 0x20, LS: 0x40, RS: 0x80,
  LB: 0x100, RB: 0x200, A: 0x1000, B: 0x2000, X: 0x4000, Y: 0x8000,
};
const TRIGGER = 100; // out of 255

function createReader() {
  let prev = null; // whatever is already held when the pad appears is ignored
  const held = new Map(); // button -> key name it was pressed as
  return (line) => {
    const pressed = [];
    const released = [];
    if (line === 'none') {
      prev = null;
      released.push(...held.values());
      held.clear();
      return { connected: false, lt: false, pressed, released };
    }
    const [buttons, lt, rt] = line.split(' ').map(Number);
    const now = new Set(Object.keys(BITS).filter((name) => buttons & BITS[name]));
    if (rt > TRIGGER) now.add('RT');
    const shift = lt > TRIGGER;
    if (prev) {
      for (const name of now) {
        if (prev.has(name)) continue;
        const key = shift ? `LT+${name}` : name;
        held.set(name, key);
        pressed.push(key);
      }
    }
    for (const [name, key] of held) {
      if (now.has(name)) continue;
      held.delete(name);
      released.push(key);
    }
    prev = now;
    return { connected: true, lt: shift, pressed, released };
  };
}

module.exports = { createReader };
