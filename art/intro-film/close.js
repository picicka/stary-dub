// @ts-check
// A loop or a film (`new-project --kind loop`, film): the still page plus a loop length T and
// the plan's motion rows as movers under ONE life manager.
//   turn             its px turn on their centre, or the row's `pin`: whole turns per loop, in held steps. A flat face is
//                    ONE tone at every step: a shape that is not a plane or round turns as a BAR in three facets
//   warp, flow, move its rows shift in the scene's ONE wind, held at the foot or at its `pin`
//   cycle, flicker   yours to write (inspect().todo)
// ONE THING HAPPENS: the plan's `event` (left out: a gust, false: nothing). All feel it (ref.mjs api life.cue)
// Every period divides T: `record.mjs … --seconds <T> --check` says so. A film lists its beats
import { createThreads } from './engine/threads.js';
import { createMarks } from './engine/marks.js';
import { createBody } from './engine/body.js';
import { standing } from './engine/threads/standing.js';
import { strung } from './engine/threads/strung.js';
import { falling } from './engine/marks/falling.js';
import { onFour } from './engine/body/onFour.js';
import { FOX } from './rows/onFour.js';
import { winged } from './engine/body/winged.js';
import { CROW, MOTH } from './rows/winged.js';
import plan from './plan-close.json' with { type: 'json' };
import { createApp, setFrame, setStyle, withUrlEnv, STEP, bakeScene, blockoutScene, buildPalette, registerPalette, hexToLinear,
  createWind, createLife, createField, createPart, createWarp, liftArt, planShapeBox, shapeOf, formOf, materialOf, paintSurface, createPathCamera, createSprite, rampFrom } from './engine/pixelcore.js';

const GREEN = [0x2f7a34, 0x57ad43, 0x8ed65a, 0xc8f08a], FLESH = [0x6a4a34, 0xf0e2b8];
const T = 14;  // the close shot, seconds
/** where the sprout's tip ends up */ const TIP = [169, 80];
const [W, H] = plan.size, S = setFrame(W, H); setStyle({ seed: plan.seed });
const SHAPES = /** @type {any[]} */ (plan.shapes), TURNS = (plan.motion ?? []).map((/** @type {any} */ m) => m.op === 'turn' && m.shape);
const B = blockoutScene({ ...plan, shapes: SHAPES.map((s) => {
  const b = planShapeBox(s.shape);
  return !b || !TURNS.includes(s.id) || /plane|round/.test(s.form?.kind) ? s : { ...s, form: { kind: 'round', of: b[2] * W < b[3] * H ? 'cylinder' : 'cylinderX', bands: 3 } };
}) }, { view: [W, H], paint: { shapeOf, formOf, materialOf, paintSurface } });
registerPalette('plan', buildPalette({ colors: [...B.colors, ...GREEN, ...FLESH, ...MOTH.colors.coat, ...MOTH.colors.pale, 0xf8f0d0, 0xffffff] }));
// loop: T: the engine's own drifts repeat too. Lamp bodies at emissive 90–130, no bloom halo
const ENV = withUrlEnv(B.stack.apply({ ...B.env, palette: 'plan', loop: T, bloom: { halo: 0 }, lights: { dither: 0.02 } }));
/** The plan's lamps. One on a pane or opening that lies on a wall is SOFT at .3: plain, its pool is hard rings (ref.mjs light 7). */
const LIGHTS = B.lamps.map((l, i) => {
  const [w, h] = B.layerBox[l.layer], on = [0, 0];
  for (const s of SHAPES) {
    const b = B.layerOf[s.plane] === l.layer && !s.figure && planShapeBox(s.shape), u = b && l.x / w - b[0], v = b && l.y / h - b[1];
    if (b && u >= 0 && u <= b[2] && v >= 0 && v <= b[3]) on[/light|opening/.test(s.role) ? 0 : 1]++;
  }
  return { name: `lamp${i + 1}`, ...l, color: hexToLinear(l.color), kind: 'point', ...(on[0] && on[1] ? { soft: true, intensity: 0.3 } : {}) };
});

/** Steps in a turn: the count nearest 24 whose hold is a multiple of 12 ticks (whole frames at 60, 30 and 25 fps),
 *  else of 2, else of one. @param {number} frames ticks per turn */
function turnSteps(frames) {
  for (const unit of [12, 2, 1]) {
    let best = 0;
    for (let n = 12; n <= 40; n++) if (frames % (n * unit) === 0 && Math.abs(n - 24) < Math.abs(best - 24)) best = n;
    if (best) return best;
  }
  return 24;
}

/** The plan's motion rows as kits. @param {any} baked @param {any} events */
function createMovers(baked, events) {
  const wind = createWind({ x: S.len(10), gust: S.len(16), seed: B.seed, loop: T });
  const life = createLife({ wind, events, view: [W, H], seed: B.seed, loop: T, layers: B.stack });
  const air = life.add(createField('wind', { amp: S.len(3) }));
  /** @type {any[]} */ const turns = [], todo = [];
  for (const m of B.motion) {
    const layer = baked.buffers[m.layer], plane = B.stack.planes.find((p) => p.name === m.layer), [x, y, w, h] = m.box;
    if (!layer) continue;
    const on = { layer, name: m.layer, ...(plane ? { plane } : {}) };
    if (m.op === 'turn') {
      const frames = (T * 60) / Math.max(1, Math.round(T / (m.period ?? T))), n = turnSteps(frames), q = m.pin ?? [0.5, 0.5], p = [(w * q[0]) | 0, (h * q[1]) | 0];
      turns.push({ n, hold: frames / n, part: life.add(createPart({ ...on, art: liftArt(layer, x, y, w, h), x: x + p[0], y: y + p[1], pivot: p, angles: n })) });
    } else if (m.op === 'cycle' || m.op === 'flicker') todo.push(m.shape);
    else life.add(createWarp({ ...on, x, y, w, h, field: air, pin: 'bottom', ...m.held, amp: m.amp }));
  }
  // ---- the close shot's own life: grass at the crack, pollen, far birds, a moth that comes to the sprout
  const BLADE = rampFrom([0x1f4a2c, 0x3f8a40, 0x9ad060], 5), PALE = [0xf8f0d0, 0xffffff];
  life.add(createThreads({ held: standing({ edge: [0, 112, 320], high: 9, gap: 5, stiff: 65, damp: 6, head: 2, even: false }), colors: BLADE, gain: 1.2, front: 0 }));
  life.add(createThreads({ held: standing({ edge: [0, 184, 130], high: 34, gap: 5, stiff: 48, damp: 5, head: 3, even: false }), colors: BLADE, gain: 1.5, front: 1 }));
  life.add(createThreads({ held: standing({ edge: [236, 184, 60], high: 28, gap: 5, stiff: 48, damp: 5, head: 3, even: false }), colors: BLADE, gain: 1.5, front: 1 }));
  life.add(createMarks({ go: falling({ density: 0.25, speed: [5, 12], angle: -20, sway: 8, rate: 1.5, size: [1, 2], wind: 30, waves: 0 }), colors: PALE, alpha: 0.8 }));
  const moth = createBody({ built: winged(), row: MOTH, size: 26, name: 'moth' }).take({ T, x: 340, y: 60, cues: [{ t: 5.5, fly: [240, 40], in: 1.6 }, { t: 7.2, fly: [TIP[0] + 25, TIP[1] - 15], in: 1.8 }] });
  return { life, turns, todo, moth, cue: B.event && life.cue({ at: T * 0.4, kind: 'gust', ...B.event }) };
}

const T_GROW = 2.5, GROW = 3.6, ROOT = [163, 141], TALL = 62;
/** One oak leaf from the tip: lobed, i px long along angle a. @param {any} fx */
function leaf(fx, x, y, a, len, dark, lit) {
  const ca = Math.cos(a), sa = Math.sin(a);
  for (let i = 0; i < len; i += 0.5) {
    const u = i / Math.max(1, len - 1), w = Math.round(Math.sin(Math.PI * Math.min(1, u * 1.08)) * (0.55 + 0.45 * Math.abs(Math.sin(u * Math.PI * 3.5))) * len * 0.3);
    for (let j = -w; j <= w; j += 0.5) fx.rect(Math.round(x + ca * i - sa * j), Math.round(y + sa * i + ca * j), 1, 1, j === 0 ? GREEN[3] : j < 0 ? lit : dark, 1);
  }
}
/** The acorn lies out of sight in the crack: a shoot climbs out of the hole px by px and opens two oak leaves that sway. Growing only adds px.
 *  @param {any} fx @param {number} t */
function sprout(fx, t) {
  if (t < T_GROW) return;
  // crumbs of soil it pushes out of the crack: each hops once and stays where it lands
  for (let i = 0; i < 6; i++) {
    const u = Math.min(1, (t - T_GROW - i * 0.07) / 0.5); if (u < 0) continue;
    const dx = (i - 2.5) * 9 + (i % 2 ? 4 : -3);
    fx.rect(Math.round(ROOT[0] + dx * u), Math.round(ROOT[1] - 3 - Math.sin(Math.PI * u) * (7 + i % 3 * 2) - u * (15 + i % 2 * 3)), 2, i % 3 ? 1 : 2, FLESH[0], 1);
  }
  const g = Math.min(1, Math.max(0, (t - T_GROW) / GROW)), h = Math.round(TALL * (1 - (1 - g) * (1 - g)));  // eases out: quick at first
  const sway = Math.sin(t * 1.7) * 1.5 + Math.sin(t * 0.6) * 1;
  let tx = ROOT[0], ty = ROOT[1];
  for (let i = 0; i < h; i++) {
    const u = i / TALL, x = Math.round(ROOT[0] + Math.sin(u * 2.2) * 7 + sway * u * u), y = ROOT[1] - i;
    fx.rect(x, y, 2, 1, GREEN[1], 1); fx.rect(x + 2, y, 1, 1, GREEN[0], 1); if (i % 7 < 4) fx.rect(x, y, 1, 1, GREEN[2], 1);
    tx = x; ty = y;
  }
  if (g < 0.35) { fx.rect(tx - 1, ty - 1, 3, 2, GREEN[2], 1); return; }   // the hooked bud
  const open = Math.min(1, (g - 0.35) / 0.65), L = Math.round(4 + 24 * open), tilt = sway * 0.05;
  leaf(fx, tx + 1, ty, -0.5 + tilt, L, GREEN[1], GREEN[2]);
  leaf(fx, tx, ty, Math.PI + 0.42 + tilt, Math.round(L * 0.8), GREEN[0], GREEN[1]);
}
/** @type {ReturnType<typeof createMovers>} */ let M;
/** @param {any} app */
const scene = (app) => {
  let tick = 0;
  /** dt 0 places the movers: frame 0 */
  const step = (/** @type {number} */ dt) => {
    if (dt > 0) tick++;
    for (const t of M.turns) t.part.turnTo((Math.floor(tick / t.hold + 1e-6) % t.n) * (360 / t.n));
    M.life.update(dt, scene.camera);
  };
  const scene = {
    camera: { x: 0, y: 0 },
    enter() {
      const baked = bakeScene({ layers: B.stack.layers, stages: B.stages, view: [W, H], size: B.size, seed: B.seed });
      app.renderer.setEnvironment(ENV);
      app.renderer.preloadPalette('plan');
      app.setLayers(baked);
      M = createMovers(baked, app.events);
      step(0);
    },
    update() { step(STEP); },
    /** @param {number} t */
    time(t) { M.life.reset(); tick = 0; for (let i = 0, n = Math.round(t / STEP); i < n; i++) step(STEP); step(0); },
    /** @param {any} r */
    render(r) {
      M.life.draw(r.batch, 0, r.camera);
      M.life.draw(r.batch, 1);
      sprout(r.fx, r.time);
      M.moth.at(r.time).draw(r);
      M.life.drawFx(r.fx);
      M.life.lights(r);
      for (const l of LIGHTS) r.addLight(M.cue ? M.cue.lit(l) : l);
    },
    inspect: () => ({ warnings: [...B.warnings, ...M.life.warnings], lamps: LIGHTS.length, motion: B.motion.length, todo: M.todo, regions: B.regions.length, loop: T, life: { ...M.life.stats } }),
    boxes: () => B.figures.map((f) => ({ name: f.id, x: f.box[0], y: f.box[1], w: f.box[2], h: f.box[3] })),
  };
  return scene;
};

const app = await createApp({ canvas: /** @type {HTMLCanvasElement} */ (document.getElementById('view')), width: W, height: H,
  seed: B.seed, rendererOptions: { depth: B.stack.depth }, scenes: { main: scene }, initial: 'main' });
const px = /** @type {any} */ (globalThis).__px;
if (px) { px.life = () => (M ? M.life.stats : null); px.lights = () => LIGHTS; }
app.start();
