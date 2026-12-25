/* 블록 자동차: 상자만 쌓아서 만든 스포츠카(가솔린)와 트럭(디젤) */
import { THREE, PI, mat, add, text, weld, at, B } from './core.js';

const dim = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();
const DK = 0x23272f, GL = 0x2c4258, W = 0xf6f7f2, LT = 0xfff0a8, GY = 0xaab4c0;
const both = f => [-1, 1].flatMap(s => { const r = f(s); return Array.isArray(r[0]) ? r : [r]; });
function sport(c) {
  const d = dim(c, .74), h = dim(c, .88); return [
    B(1.3, .36, 4.1, d, 0, .4), ...both(s => [B(.24, .36, 1.84, d, s * .78, .42), B(.24, .3, .32, d, s * .78, .5, 1.94), B(.24, .3, .32, d, s * .78, .5, -1.94)]),
    B(1.8, .2, 4.2, c, 0, .8), B(1.66, .06, 1.1, h, 0, .93, 1.36), B(1.66, .06, .62, h, 0, .93, -1.76),
    B(1.46, .36, 1.9, GL, 0, 1.08, -.3), B(1.46, .18, .24, GL, 0, .99, .77), B(1.46, .18, .24, GL, 0, .99, -1.37), B(1.5, .12, 1.62, c, 0, 1.31, -.36),
    ...both(s => [.6, -.3, -1.2].map(z => B(.09, .36, .13, c, s * .71, 1.08, z))),
    B(.4, .03, 1.12, W, 0, .97, 1.36), B(.4, .03, 1.64, W, 0, 1.38, -.36), B(.4, .03, .3, W, 0, .97, -1.62),
    ...both(s => [B(.12, .24, .14, DK, s * .6, 1.06, -1.95), B(.36, .14, .08, LT, s * .64, .78, 2.1), B(.2, .1, .14, GY, s * .42, .3, -2.08), B(.16, .12, .16, c, s * .98, 1.0, .62)]), B(1.86, .1, .36, DK, 0, 1.22, -1.97),
    B(1.84, .14, .3, DK, 0, .29, 2.0), B(1.84, .14, .26, DK, 0, .29, -1.99), B(.84, .12, .06, DK, 0, .74, 2.11), B(.5, .1, .5, DK, 0, 1.0, 1.1),
  ];
}
function truck(c) {
  const d = dim(c, .74), h = dim(c, .88); return [
    B(1.3, .4, 4.1, d, 0, .44), ...both(s => [B(.26, .4, 1.84, d, s * .79, .46), B(.26, .34, .32, d, s * .79, .56, 1.94), B(.26, .34, .32, d, s * .79, .56, -1.94)]),
    B(1.86, .3, 2.75, c, 0, .87, .73), B(1.7, .1, 1.05, h, 0, 1.07, 1.5), B(1.86, .16, 1.5, c, 0, .8, -1.38), B(1.5, .04, 1.4, DK, 0, .9, -1.38),
    ...both(s => B(.16, .36, 1.5, c, s * .85, 1.05, -1.38)), B(1.86, .36, .14, c, 0, 1.05, -2.06),
    B(1.56, .5, 1.42, GL, 0, 1.27, .1), B(1.6, .14, 1.5, c, 0, 1.58, .08), ...both(s => [.74, .08, -.54].map(z => B(.11, .5, .14, c, s * .75, 1.27, z))),
    B(1.2, .1, .16, DK, 0, 1.7, .5), ...both(s => [B(.22, .12, .1, LT, s * .4, 1.71, .58), B(.34, .2, .08, LT, s * .68, .88, 2.1), B(.14, .7, .14, GY, s * .72, 1.45, -.78), B(.16, .16, .2, DK, s * 1.02, 1.12, .66)]),
    B(1.94, .22, .26, DK, 0, .38, 2.06), B(1.94, .18, .24, DK, 0, .36, -2.06), ...[-.3, 0, .3].map(x => B(.12, .22, .06, DK, x, .88, 2.12)), B(1.0, .07, .1, GY, 0, .66, 2.16),
    B(.5, .34, .5, 0xc98f4e, -.35, 1.08, -1.6), B(.42, .26, .42, 0xe0aa62, .38, 1.04, -1.1),
  ];
}
export function carShell(color, mats, plate = '기술 1', kind = plate === '디젤' ? 1 : 0) {
  const g = new THREE.Group(), pm = mat(0xffffff, 0, 1, { vertexColors: true }), tm = mat(0x9d1b16, 0, 1, { emissive: 0xff2a1a, emissiveIntensity: 0 }), pl = new THREE.MeshLambertMaterial({ map: text(plate, 256, 72, '#f7f8fa', '#1a2333', 50) });
  mats && mats.push(pm, tm, pl); add(g, weld((kind ? truck : sport)(color)), pm);
  add(g, weld(both(s => B(kind ? .22 : .44, kind ? .26 : .13, .08, 0xffffff, s * (kind ? .76 : .62), kind ? .98 : .79, kind ? -2.13 : -2.1))), tm);
  const a = add(g, new THREE.BoxGeometry(.62, .18, .03), pl, 0, kind ? .62 : .58, -2.12); a.rotation.y = PI; add(g, new THREE.BoxGeometry(.56, .16, .03), pl, 0, kind ? .5 : .52, 2.18);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.brake = v => { tm.emissiveIntensity = v ? 1 : .12; }; return g;
}
/* 바퀴: 각진 타이어와 십자 휠 (돌아가는 게 보이게) */
const wg = weld([[new THREE.CylinderGeometry(.33, .33, .24, 12), 0x24262c, at(0, 0, 0, 1, 1, 1, 0, 0, PI / 2)], [new THREE.CylinderGeometry(.2, .2, .26, 8), 0xe3e8ee, at(0, 0, 0, 1, 1, 1, 0, 0, PI / 2)], B(.28, .34, .07, 0x59616d), B(.28, .07, .34, 0x59616d), B(.3, .11, .11, 0xffb020)]);
export const wheelMats = () => ({ tyre: mat(0xffffff, 0, 1, { vertexColors: true, flatShading: true }) });
export function wheelG(side, m = wheelMats()) { const g = new THREE.Group(), s = g.s = new THREE.Group(); g.add(s); g.m = m; add(s, wg, m.tyre).castShadow = true; return g; }
export const WH = [[.765, 1.35], [-.765, 1.35], [.765, -1.35], [-.765, -1.35]];
export function rival(color, plate, kind) { const g = new THREE.Group(), m = wheelMats(); g.body = carShell(color, null, plate, kind); g.add(g.body); g.w = WH.map(([x, z]) => { const w = wheelG(Math.sign(x), m); w.position.set(x, .33, z); g.add(w); return w; }); return g; }
