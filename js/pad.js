// pad.js: a controller in the hand (PS5 DualSense, Xbox, anything the browser gives the standard layout), laid out the way the
// Garden of Delight's is (src/gamepad.js there), so a hand that knows one knows the other:
//   the sticks     the left moves, the right looks. Watching from the usual cameras, the left stick carries you round the tower and in
//                  and out, the right turns the view. On foot (Walk Around) the left walks, and how far you push it is how fast: a lean
//                  is a stroll, half way is the ordinary walk, all the way is a run.
//   the triggers   what is in your hands: R2 pulls the DROP IT! lever (on foot: throws at the dot), L2 held is slow motion
//   ✕ ○            your legs, and back: ✕ throws at the middle of the view (on foot: jumps), ○ flushes the Portal Chute
//                  (with a window open or riding along, ○ is back)
//   □ △            Walk Around, and the next camera
//   L1 R1          the tray: the thing before, the next thing
//   the d-pad      the fan: ↑ faster, ↓ slower (and on through stop into reverse), ← stop it, → a gust
//   the sticks     pressed: L3 hole mode, R3 throws eight random things
//   Create         a postcard of your pile.   Options   this sheet (held: full screen).   The touch pad's click: Ride Along.
// Nothing that matters is on the PS / Guide button: the computer usually keeps that one for itself.
//
// Standard layout: 0 cross/A  1 circle/B  2 square/X  3 triangle/Y  4 L1  5 R1  6 L2  7 R2  8 create/view  9 options/menu
//                  10 L3  11 R3  12-15 d-pad up down left right  16 PS/guide  17 touchpad
const NAMES = { ps: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', 'D-pad ↑', 'D-pad ↓', 'D-pad ←', 'D-pad →', 'PS', 'Touch pad'],
  xb: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', 'D-pad ↑', 'D-pad ↓', 'D-pad ←', 'D-pad →', 'Guide', 'Share'] };
// each row: [button, action, what to call it]. An action ending '+' repeats while held; 'hold:' actions hear the button come up too.
const FAN = [[12, 'fanUp+', 'fan faster'], [13, 'fanDown+', 'fan slower (on past stop: reverse)'], [14, 'fanStop', 'stop the fan'], [15, 'gust', 'a gust']];
const TRAY = [[4, 'prev', 'the thing before, in the tray'], [5, 'next', 'the next thing in the tray']];
const MORE = [[10, 'hole', 'hole mode: slide the fan away'], [11, 'chaos', 'throw eight random things'], [8, 'share', 'a postcard of your pile'], [17, 'ride', 'Ride Along on / off']];
export const MAP = {
  any: [[9, 'help', 'this sheet · held: full screen']],
  view: [[7, 'drop', 'DROP IT!: the lever'], [6, 'hold:slow', 'hold: slow motion'], [0, 'throw', 'throw it at the middle of the view'], [1, 'flush', 'FLUSH! the Portal Chute'],
    [2, 'walk', 'Walk Around'], [3, 'cam', 'the next camera'], ...TRAY, ...FAN, ...MORE],
  walk: [[7, 'throw', 'throw it at the dot'], [6, 'hold:slow', 'hold: slow motion'], [0, 'jump', 'jump'], [1, 'flush', 'FLUSH! the Portal Chute'],
    [2, 'walk', 'stop walking'], [3, 'cam', 'back to the cameras'], ...TRAY, ...FAN, ...MORE],
  ride: [[0, 'back', 'skip ahead · back to the Shred Hole'], [1, 'back', 'skip ahead · back to the Shred Hole']],
  window: [[1, 'close', 'close it']],
  sheet: [[1, 'sheetClose', 'close the sheet']],
};

/** o: { context(): a key of MAP, act(name, down, repeat), started(): bool, start(), help(), full(), hint(text), triggerAt(): how far R2 is pulled to count } */
export function createPad(o) {
  const was = [], rep = {}, held = {}; let optAt = 0, index = -1, kind = 'ps', seen = false, used = false;
  const st = { mx: 0, mz: 0, mag: 0, lx: 0, ly: 0, on: false };
  addEventListener('gamepadconnected', e => { index = e.gamepad.index; kind = /xbox|xinput|microsoft/i.test(e.gamepad.id) ? 'xb' : 'ps';
    if (!seen) { seen = true; o.hint && o.hint(`🎮 controller connected · ${NAMES[kind][9]} for its controls`); } });
  addEventListener('gamepaddisconnected', e => { if (e.gamepad.index === index) { index = -1; release(); } });
  function release() { for (const i of Object.keys(held)) { o.act(held[i], false, false); delete held[i]; } was.length = 0; }
  const dead = (x, y, d) => { const m = Math.hypot(x, y); if (m < d) return [0, 0, 0]; const k = Math.min(1, (m - d) / (1 - d)); return [x / m * k, y / m * k, k]; };
  /** Read the controller. Returns the sticks: mx, mz (which way to move, unit) and mag (how hard, 0..1); lx, ly (look, already curved). */
  function poll(dt, t) {
    st.mx = st.mz = st.mag = st.lx = st.ly = 0; st.on = false;
    const pads = navigator.getGamepads ? navigator.getGamepads() : []; let gp = index >= 0 ? pads[index] : null;
    if (!gp) { for (const p of pads) if (p && p.connected && p.buttons.length >= 10) { gp = p; index = p.index; break; } }
    if (!gp) return st;
    // R2 counts as pulled where the lever breaks (set by its trigger effect: haptics.js), and lets go a little short of it
    const at = o.triggerAt ? o.triggerAt() : 0.5;
    const b = i => { const q = gp.buttons[i]; if (!q) return false; if ((i === 6 || i === 7) && q.value > 0) { const th = i === 7 ? at : 0.5; return q.value > (was[i] ? th - 0.08 : th); } return q.pressed || q.value > 0.5; }, ax = gp.axes;
    const [x, y, m] = dead(ax[0] || 0, ax[1] || 0, 0.16), [rx, ry] = dead(ax[2] || 0, ax[3] || 0, 0.14);
    if (m > 0) { st.mx = x / m; st.mz = -y / m; st.mag = m; used = true; }
    const curve = v => v * (0.35 + 0.65 * Math.abs(v)); st.lx = curve(rx); st.ly = curve(ry); if (rx || ry) used = true;
    st.on = used;
    if (!o.started()) { if (gp.buttons.some((q, i) => (i < 4 || i === 9) && q.pressed) && !was.some(Boolean)) o.start(); for (let i = 0; i < gp.buttons.length; i++) was[i] = b(i); return st; }
    const ctx = o.context(), map = (MAP[ctx] || []).concat(ctx === 'sheet' ? [] : MAP.any);
    if (optAt && t - optAt >= 0.5 && b(9)) { optAt = 0; if (o.full) o.full(); }   // Options held half a second: full screen
    for (let i = 0; i < gp.buttons.length; i++) {
      const down = b(i), w = !!was[i]; was[i] = down;
      if (down === w && !(down && rep[i])) continue;
      if (!down) {   // what went down comes up, whatever you are doing by now
        delete rep[i]; if (held[i]) { o.act(held[i], false, false); delete held[i]; }
        if (i === 9 && optAt) { if (t - optAt < 0.5) o.help(); optAt = 0; }   // Options let go quickly: the sheet (held, it was full screen)
        continue;
      }
      const row = map.find(r => r[0] === i); if (!row) continue; used = true;
      let a = row[1]; const again = a.endsWith('+'); if (again) a = a.slice(0, -1);
      if (w) { if (t < rep[i]) continue; rep[i] = t + 0.11; o.act(a, true, true); continue; }   // held: a repeat
      if (a === 'help') { optAt = t; continue; }
      if (a.startsWith('hold:')) { a = a.slice(5); held[i] = a; }
      o.act(a, true, false); if (again) rep[i] = t + 0.32;
    }
    return st;
  }
  return { poll, MAP, get connected() { return index >= 0; }, get used() { return used; }, get kind() { return kind; },
    get pad() { const p = index >= 0 && navigator.getGamepads ? navigator.getGamepads()[index] : null; return p || null; },
    label: (i) => NAMES[kind][i] || 'button ' + i };
}
