// Pure logic: helper output lines to key names ("A", "LT+X", "LS_UP"), and "ctrl+s" to key codes.
const BITS = {
  UP: 0x1, DOWN: 0x2, LEFT: 0x4, RIGHT: 0x8, START: 0x10, BACK: 0x20, LS: 0x40, RS: 0x80,
  LB: 0x100, RB: 0x200, A: 0x1000, B: 0x2000, X: 0x4000, Y: 0x8000,
};
const STICKS = ['LS_UP', 'LS_DOWN', 'LS_LEFT', 'LS_RIGHT', 'RS_UP', 'RS_DOWN', 'RS_LEFT', 'RS_RIGHT'];
const TRIGGER = 100; // out of 255

function createReader() {
  let prev = null; // whatever is already held when the pad appears is ignored
  const held = new Map(); // button -> key name it was pressed as
  const taps = new Map(); // held modifier -> still a tap (nothing else pressed meanwhile)
  return (line, modifiers = ['LT']) => {
    const pressed = [];
    const released = [];
    const tapped = [];
    if (line === 'none') {
      prev = null;
      released.push(...held.values());
      held.clear();
      taps.clear();
      return { connected: false, layer: '', pressed, released, tapped };
    }
    const [buttons, lt, rt, sticks = 0] = line.split(' ').map(Number);
    const now = new Set(Object.keys(BITS).filter((name) => buttons & BITS[name]));
    STICKS.forEach((name, i) => { if (sticks & (1 << i)) now.add(name); });
    if (lt > TRIGGER) now.add('LT');
    if (rt > TRIGGER) now.add('RT');
    const layer = modifiers.find((name) => now.has(name)) || '';
    if (prev) {
      for (const name of now) {
        if (prev.has(name)) continue;
        for (const other of taps.keys()) taps.set(other, false);
        if (modifiers.includes(name)) {
          taps.set(name, [...now].every((other) => other === name));
          continue;
        }
        const key = layer ? `${layer}+${name}` : name;
        held.set(name, key);
        pressed.push(key);
      }
    }
    for (const [name, clean] of taps) {
      if (now.has(name)) continue;
      taps.delete(name);
      if (clean) tapped.push(name);
    }
    for (const [name, key] of held) {
      if (now.has(name)) continue;
      held.delete(name);
      released.push(key);
    }
    prev = now;
    return { connected: true, layer, pressed, released, tapped };
  };
}

const VK = {
  ctrl: 0x11, shift: 0x10, alt: 0x12, win: 0x5b, enter: 0x0d, esc: 0x1b, tab: 0x09, space: 0x20,
  backspace: 0x08, delete: 0x2e, insert: 0x2d, home: 0x24, end: 0x23, pageup: 0x21, pagedown: 0x22,
  left: 0x25, up: 0x26, right: 0x27, down: 0x28,
};
for (let i = 1; i <= 12; i++) VK[`f${i}`] = 0x6f + i;
for (const c of 'abcdefghijklmnopqrstuvwxyz0123456789') VK[c] = c.toUpperCase().charCodeAt(0);

function parseKeys(combo) {
  return combo.toLowerCase().split('+').map((name) => {
    const code = VK[name.trim()];
    if (!code) throw new Error(`unknown key "${name}" in "${combo}"`);
    return code;
  });
}

module.exports = { createReader, parseKeys };
