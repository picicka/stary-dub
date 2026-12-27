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
import { CROW } from './rows/winged.js';
import plan from './plan.json' with { type: 'json' };
import { createApp, setFrame, setStyle, withUrlEnv, STEP, bakeScene, blockoutScene, buildPalette, registerPalette, hexToLinear,
  createWind, createLife, createField, createPart, createWarp, liftArt, planShapeBox, shapeOf, formOf, materialOf, paintSurface, createPathCamera, createSprite, rampFrom } from './engine/pixelcore.js';

const T = 20;  // the road shot, seconds (the film cuts to close.html at 19)
const [W, H] = plan.size, S = setFrame(W, H); setStyle({ seed: plan.seed });
const SHAPES = /** @type {any[]} */ (plan.shapes), TURNS = (plan.motion ?? []).map((/** @type {any} */ m) => m.op === 'turn' && m.shape);
const B = blockoutScene({ ...plan, shapes: SHAPES.map((s) => {
  const b = planShapeBox(s.shape);
  return !b || !TURNS.includes(s.id) || /plane|round/.test(s.form?.kind) ? s : { ...s, form: { kind: 'round', of: b[2] * W < b[3] * H ? 'cylinder' : 'cylinderX', bands: 3 } };
}) }, { view: [W, H], paint: { shapeOf, formOf, materialOf, paintSurface } });
const NUT = rampFrom([0x8a4a1c, 0xe09a3c, 0xffe08a], 5), CUP = rampFrom([0x5a3a24, 0x9a6e44, 0xd0a870], 5);
registerPalette('plan', buildPalette({ colors: [...B.colors, ...NUT, ...CUP, 0x9a8ac0, 0xf4ecc8] }));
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
  // ---- the film's own life: grass, leaves, wires, the crow, the acorn
  const STRAW = rampFrom([0x24402f, 0x4f7a4a, 0xc9b46a], 5), DARK = rampFrom([0x10142c, 0x1c2440, 0x2c3a58], 4), LEAF = [0xa8481c, 0xd8782c, 0xf0b048];
  life.add(createThreads({ held: standing({ edge: [0, 148, 800], high: 10, gap: 4, stiff: 65, damp: 6, head: 2, even: false }), colors: STRAW, gain: 1.3, front: 0 }));
  life.add(createThreads({ held: standing({ edge: [0, 182, 800], high: 22, gap: 6, stiff: 48, damp: 5, head: 3, even: false }), colors: DARK, gain: 1.5, front: 1 }));
  life.add(createMarks({ go: falling({ density: 0.45, speed: [26, 60], angle: 18, sway: 5, rate: 3, size: [2, 3], wind: 70 }), look: 'tumble', colors: LEAF }));
  const hills = B.stack.planes.find((p) => p.name === 'hills'), [hw, hh] = B.layerBox[B.layerOf.hills], PY = [0.06, 0.33, 0.6, 0.87];
  for (let i = 0; i < PY.length - 1; i++) for (const dx of [-0.011, 0.014])
    life.add(createThreads({ held: strung({ from: [(PY[i] + dx) * hw, 0.39 * hh], to: [(PY[i + 1] + dx) * hw, 0.39 * hh], sag: 9 }), colors: [0x241f48, 0x241f48], plane: hills, gain: 0.8 }));
  const fp = B.stack.planes.find((p) => p.name === 'field'), [fw, fh] = B.layerBox[B.layerOf.field];
  // dry stalks in three rows across the overgrown field, shorter with distance
  for (const [v, high, gap] of [[0.79, 8, 5], [0.755, 6, 7], [0.725, 4, 9]])
    life.add(createThreads({ held: standing({ edge: [0, Math.round(v * fh), fw], high, gap, stiff: 65, damp: 6, head: 2, even: false }), colors: STRAW, plane: fp, gain: 1.2, seed: high }));
  const fox = createBody({ built: onFour(), row: FOX, size: 16, name: 'fox' }).take({ T, x: 600, y: 148, heading: Math.PI, pose: 'sit',
    cues: [{ t: 11.4, pose: 'stand', in: 0.8 }, { t: 12.4, face: 1 }, { t: 12.8, gait: 'trot', speed: 62, to: 730 }, { t: 16.2, face: -1 }, { t: 16.8, pose: 'sit', in: 0.7 }] });
  const bird = createBody({ built: winged(), row: CROW, size: 24, name: 'crow' });
  const crow = bird.take({ T, x: 346, y: 108, cues: [{ t: 8.5, fly: [700, -30], in: 5 }] });
  // the acorn: a nut and its cup, rolled by the wind along the keys of src/ui/intro.ts (ACORN, HOPS)
  const AW = 15, art = createSprite(AW, AW, { z: 0.36 }), abox = [0, 0, AW, AW], po = { short: AW, seed: 3 };
  const lay = (/** @type {any} */ sh, /** @type {any} */ f, /** @type {any} */ ramp, /** @type {string} */ pattern) => {
    const shape = shapeOf(sh, abox, po);
    paintSurface(art, shape, formOf(f, abox, { ...po, shape }), materialOf({ ramp, body: 3, light: { ramp: true }, pattern: { kind: pattern, cell: 0.2 } }, {}, { ...po, detail: 1 }), { z: 0.36, ztest: false });
  };
  lay({ box: [0.19, 0.12, 0.62, 0.84], kind: 'ellipse' }, { kind: 'round', of: 'sphere' }, NUT, 'none');
  lay({ box: [0.1, 0.06, 0.8, 0.42], kind: 'ellipse' }, { kind: 'round', of: 'dome' }, CUP, 'scales');
  lay({ box: [0.42, 0, 0.16, 0.12] }, { kind: 'flat' }, CUP, 'none');
  const acorn = life.add(createPart({ layer: baked.buffers[B.layerOf.play], name: B.layerOf.play, art, x: -20, y: 140, pivot: [7, 7], angles: 16 }));
  return { life, turns, todo, crow, fox, acorn, cue: B.event && life.cue({ at: T * 0.4, kind: 'gust', ...B.event }) };
}

/** @type {[number, number][]} */ const ACORN = [[1.5, -14], [5, 120], [6.2, 130], [10, 400], [11.2, 416], [17.4, 684]];
/** @type {[number, number][]} gusts that toss it: second, px */ const HOPS = [[3.2, 5], [8.4, 7], [13.6, 4], [15.4, 6]];
const T_DROP = 17.4;
/** @param {[number, number][]} keys @param {number} t */
const at = (keys, t) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [t0, a] = keys[i - 1], [t1, b] = keys[i]; return a + (b - a) * (t - t0) / (t1 - t0); }
  return keys[keys.length - 1][1];
};
/** The camera follows the acorn down the road: the keys of src/ui/intro.ts (CAM). @param {any} app */
function pathCamera(app) {
  const path = createPathCamera([{ t: 0, x: 0, y: 0 }, { t: 3, x: 0, y: 0 }, { t: 6, x: 40, y: 0 }, { t: 10, x: 268, y: 0 }, { t: 11.5, x: 300, y: 0 }, { t: 17, x: 480, y: 0 }, { t: 20, x: 480, y: 0 }]);
  return { x: 0, y: 0, interp(/** @type {number} */ alpha, /** @type {any} */ out) {
    const t = app.timeOverride ?? (app.loop.frame + alpha) * STEP + app.timeOffset;
    path.at(t); out.x = path.x; out.y = path.y;
  } };
}
/** @type {ReturnType<typeof createMovers>} */ let M;
/** @param {any} app */
const scene = (app) => {
  let tick = 0;
  /** dt 0 places the movers: frame 0 */
  const step = (/** @type {number} */ dt) => {
    if (dt > 0) tick++;
    for (const t of M.turns) t.part.turnTo((Math.floor(tick / t.hold + 1e-6) % t.n) * (360 / t.n));
    const t = tick * STEP, x = at(ACORN, t), hop = HOPS.reduce((h, [g, up]) => (t > g && t < g + 0.5 ? Math.sin((t - g) * 2 * Math.PI) * up : h), 0);
    M.acorn.moveTo(t < T_DROP + 0.3 ? Math.round(x) : -100, Math.round(140 - hop + Math.min(9, Math.max(0, (t - T_DROP) * 30))));
    M.acorn.turnTo(((x + 14) / 36 * 360) % 360);
    M.life.update(dt, scene.camera);
  };
  const scene = {
    camera: pathCamera(app),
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
      // a few stars that blink, each on its own slow clock; fixed to the sky, so they ride with the camera
      for (let i = 0; i < 14; i++) {
        const sx = (i * 97 + 31) % 320, sy = 4 + (i * 53) % 52, k = Math.sin(r.time * (0.7 + (i % 5) * 0.23) + i * 1.9);
        if (k > -0.55 && !(sx > 30 && sx < 76 && sy < 46)) r.fx.rect(Math.floor(r.camera.x) + sx, sy, 1, 1, k > 0.6 ? 0xf4ecc8 : 0x9a8ac0, 1);
      }
      M.fox.at(r.time).draw(r);
      M.crow.at(r.time).draw(r);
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
