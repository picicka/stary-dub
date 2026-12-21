import Phaser from 'phaser'
import { lens } from './tiltMath.ts'

const NAME = 'FilterTilt'
// Vstupem je obraz kamery s přesahem přes okraj obrazovky; uRect říká, kde v něm obrazovka leží (x, y odshora, šířka, výška v podílech).
const FRAG = `
#pragma phaserTemplate(shaderName)
precision mediump float;
uniform sampler2D uMainSampler;
uniform vec3 uLens;   // zvětšení horní řady, zploštění, počet výšek obrazovky v záběru
uniform vec4 uRect;
uniform vec2 uTexel;  // velikost jednoho bodu obrazu kamery
uniform float uT;
uniform vec2 uLight;  // střed světla lampy na obrazovce
varying vec2 outTexCoord;
#pragma phaserTemplate(fragmentHeader)
void main()
{
    vec2 s = (vec2(outTexCoord.x, 1.0 - outTexCoord.y) - uRect.xy) / uRect.zw;   // bod obrazovky 0–1
    float m = uLens.x + (1.0 - uLens.x) * s.y;
    vec2 src = vec2(0.5 + (s.x - 0.5) / m, 0.5 - uLens.z / 2.0 + s.y / (uLens.y * uLens.x * m));
    vec2 uv = uRect.xy + src * uRect.zw;
    uv.y = 1.0 - uv.y;
    // Obraz se zmenšuje, proto čtyři vzorky kolem bodu místo jednoho: řádky kresby při posunu neblikají.
    vec2 d = uTexel * 0.25 * vec2(1.0 / m, 1.0 / (uLens.y * m * m));
    d.x *= clamp((1.0 / m - 1.0) * 4.0, 0.0, 1.0);   // nejbližší řady jsou 1 : 1, tam se vodorovně nevyhlazuje a kresba zůstane ostrá
    vec4 c = (texture2D(uMainSampler, uv + d) + texture2D(uMainSampler, uv - d)
        + texture2D(uMainSampler, uv + vec2(d.x, -d.y)) + texture2D(uMainSampler, uv + vec2(-d.x, d.y))) * 0.25;
    // opar: čím dál od oka, tím víc barva bledne do modrošeda
    float far = (1.0 - m) / max(1.0 - uLens.x, 0.001);
    c.rgb = mix(c.rgb, vec3(0.52, 0.68, 0.92) * c.a, far * far * 0.12 * uT);
    // světlo lampy nad stolem: kraje obrazu se stmívají do teplé tmy
    vec2 q = s - uLight;   // střed světla je blíž lampě; lampa visí nad stolem a s deskou se otáčí
    float shade = smoothstep(0.16, 0.62, dot(q, q) * 1.2) * 0.4 * uT;
    c.rgb *= mix(vec3(1.0), vec3(0.42, 0.34, 0.36), shade);
    gl_FragColor = c;
}`

class TiltNode extends Phaser.Renderer.WebGL.RenderNodes.BaseFilterShader {
  constructor(manager: Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager) { super(NAME, manager, undefined, FRAG) }
  setupUniforms(c: TiltFx): void {
    const pm = this.programManager, { m0, c: squash, span } = lens(c.t)
    pm.setUniform('uLens', [m0, squash, span])
    pm.setUniform('uRect', c.rect)
    pm.setUniform('uTexel', c.texel)
    pm.setUniform('uT', c.t)
    pm.setUniform('uLight', c.light)
  }
}

/** Filtr kamery, který její obraz nakloní jako desku na stole; `t` je síla náklonu 0–1. */
export class TiltFx extends Phaser.Filters.Controller {
  t = 0
  /** Kde v obrazu kamery leží obrazovka: x, y (odshora), šířka, výška jako podíly. */
  rect = [0, 0, 1, 1]
  texel = [0, 0]
  light = [0.42, 0.32]
  constructor(cam: Phaser.Cameras.Scene2D.Camera) { super(cam, NAME) }
}

let registered = false
export function addTilt(scene: Phaser.Scene): TiltFx | undefined {
  const r = scene.renderer
  if (!(r instanceof Phaser.Renderer.WebGL.WebGLRenderer)) return undefined
  if (!registered) { r.renderNodes.addNodeConstructor(NAME, TiltNode); registered = true }
  const fx = new TiltFx(scene.cameras.main)
  fx.active = false
  scene.cameras.main.filters.internal.add(fx)
  return fx
}
