// Arrivals from Funhaus (linglab.org/funhaus). The pit at the end of its mirrored hallway empties into the top of this
// tower: a player who rolls off the ledge (or is shoved off it) follows a link here and comes down the tube as their own
// cart of TV sets. The link carries only the cart's settings, never free text:
//   ?from=funhaus&sets=<1-6>&styles=<a digit 0-5 for each set>&av=stack|pillar
// and the recipe is built here, in the same format as every other object (js/objects.js).

// where each set sits on the cart: x, y, z (metres, y up from the floor, z forward), half sizes, the way it faces (radians)
const STACK = [
  [0, 1.03, 0, 0.30, 0.22, 0.26, 0],
  [0.13, 0.27, 0.02, 0.16, 0.13, 0.15, 0.55],
  [-0.18, 0.25, -0.02, 0.13, 0.11, 0.12, Math.PI + 0.35],
  [-0.17, 1.38, 0.02, 0.17, 0.13, 0.15, -0.6],
  [0.19, 1.41, -0.03, 0.18, 0.16, 0.17, 1.0],
  [0.01, 1.75, 0, 0.17, 0.17, 0.17, 0],
];
// the six sets: walnut console, black 80s set, silver portable, beige monitor, round space-age set, orange 70s portable
const STYLES = [
  { color: '#6b4226', material: 'wood', kg: 1 },
  { color: '#19191b', material: 'plastic', kg: 0.8 },
  { color: '#b9bdc1', material: 'plastic', kg: 0.7 },
  { color: '#d8cfb4', material: 'plastic', kg: 0.8 },
  { color: '#f1f1ec', material: 'plastic', kg: 0.7, round: true },
  { color: '#e2571e', material: 'plastic', kg: 0.7 },
];
const BARS = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'];
const r3 = (v) => Math.round(v * 1000) / 1000;

export function funhausRecipe({ sets = 6, styles = [], av = 'stack' } = {}) {
  const Y0 = 1.0;   // recipes are centred on the origin
  if (av === 'pillar') {
    return {
      name: 'Mirror pillar from Funhaus', icon: '🪞', mass: 160, impact: 2500, spray: 'glass', sound: 'shatter', inner: '#9fb0ad',
      blend: 'IT BLENDS. Seven hundred years of bad luck.', survive: 'It saw the fan coming.',
      fact: 'A mirror is glass with a film of silver about a ten-thousandth of a millimetre thick on its back.',
      parts: [{ shape: 'cylinder', size: [0.32, 0.32, 2.3], pos: [0, 0, 0], color: '#dfe8e6', material: 'chrome' }],
    };
  }
  const n = Math.max(1, Math.min(6, sets | 0));
  const parts = [];
  const add = (shape, size, pos, color, material, more) => parts.push({ shape, size: size.map(r3), pos: [r3(pos[0]), r3(pos[1] - Y0), r3(pos[2])], color, material, ...more });
  // the AV cart: two shelves on four posts, on casters
  for (const y of [0.12, 0.70]) add('box', [0.64, 0.03, 0.48], [0, y, 0], '#2b2d31', 'metal');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    add('cylinder', [0.012, 0.012, 0.66], [0.29 * sx, 0.41, 0.21 * sz], '#c9cdd0', 'chrome');
    add('sphere', [0.035, 0.035, 0.035], [0.29 * sx, 0.035, 0.21 * sz], '#111111', 'rubber');
  }
  // the VCR on the top shelf (its clock was never set), and the sets stacked on it
  add('box', [0.43, 0.09, 0.30], [0, 0.763, 0.09], '#1c1c1e', 'plastic');
  add('plate', [0.42, 0.035, 0.008], [0, 0.775, 0.243], '#b4b8bb', 'metal');
  let mass = 23;
  for (let i = 0; i < n; i++) {
    const [x, y, z, hx, hy, hz, a] = STACK[i], k = Number.isInteger(styles[i]) && STYLES[styles[i]] ? styles[i] : [0, 1, 5, 2, 3, 4][i];
    const st = STYLES[k], deg = r3(a * 180 / Math.PI), fx = Math.sin(a), fz = Math.cos(a);
    mass += 190 * hx * hy * hz * 8 * st.kg;   // a tube set is mostly glass and air: about 190 kg per cubic metre of cabinet
    if (st.round) {
      add('sphere', [hx, hx, hx], [x, y, z], st.color, st.material);
      add('sphere', [hx * 0.62, hx * 0.62, hx * 0.3], [x + fx * hx * 0.78, y, z + fz * hx * 0.78], '#27322f', 'glass', { rot: [0, deg, 0] });
    } else {
      add('roundbox', [hx * 2, hy * 2, hz * 2], [x, y, z], st.color, st.material, { rot: [0, deg, 0], radius: 0.02 });
      add('plate', [hx * 1.5, hy * 1.5, 0.01], [x + fx * (hz + 0.006), y + hy * 0.06, z + fz * (hz + 0.006)], '#c0c0c0', 'glow', { rot: [0, deg, 0], pattern: { type: 'segments', colors: BARS } });
    }
  }
  // the two boxing arms
  for (const sx of [-1, 1]) {
    add('capsule', [0.032, 0.42], [0.20 * sx, 0.93, 0.50], '#8d9296', 'metal', { rot: [90, 0, 0] });
    add('sphere', [0.09, 0.09, 0.1], [0.20 * sx, 0.93, 0.82], '#e8622a', 'rubber');
  }
  return {
    name: 'TV cart from Funhaus', icon: '📺', mass: Math.round(mass), impact: 3000, spray: 'glass', sound: 'shatter', inner: '#2f3b38',
    blend: 'IT BLENDS. Please stand by.', survive: 'Do not adjust your set.',
    fact: 'A picture tube holds a hard vacuum: the face of a 19-inch set carries about a tonne of air pressure.',
    parts,
  };
}

// The cart that is arriving, if this page was opened from the bottom of the pit; otherwise null.
export function funhausArrival(search = location.search) {
  let q;
  try { q = new URLSearchParams(search); } catch (e) { return null; }
  if (q.get('from') !== 'funhaus') return null;
  const sets = Math.max(1, Math.min(6, parseInt(q.get('sets'), 10) || 6));
  const styles = /^[0-5]{1,6}$/.test(q.get('styles') || '') ? [...q.get('styles')].map(Number) : [];
  return funhausRecipe({ sets, styles, av: q.get('av') === 'pillar' ? 'pillar' : 'stack' });
}
