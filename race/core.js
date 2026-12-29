import * as THREE0 from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
/* 경주 전용 게임(/racing/)이면 참: 만들기 과정 없이 바로 달리고, 기록과 방을 따로 씀 */
export const GP = document.documentElement.dataset.game === 'race', GK = k => (GP ? 'gp-' : '') + k;
/* 경주 전용 게임은 같은 이름의 재질을 실제 같은 재질로 바꿔 씀 (X). 수업용 게임은 원래 THREE 그대로 */
export const X = GP ? await import('/racing/real/gfx.js') : null, THREE = GP ? X.SWAP : THREE0;
export { RoundedBoxGeometry };
export const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);
export const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = t => t * t * (3 - 2 * t);
export const step = (a, b, x) => ease(clamp((x - a) / (b - a))), damp = (a, b, k, dt) => mix(a, b, 1 - Math.exp(-k * dt));
export const mat = (c, m = 0, r = .6, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });       // 단색 재질 하나로 통일 (가벼움)
export const glow = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...o });
export const add = (p, g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
export const box = (p, w, h, d, m, x = 0, y = 0, z = 0, r = 0) => add(p, r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d), m, x, y, z);
export const cylZ = (p, r, l, m, x = 0, y = 0, z = 0, r2 = r, s = 32) => { const o = add(p, new THREE.CylinderGeometry(r, r2, l, s), m, x, y, z); o.rotation.x = PI / 2; return o; };
export const cylX = (p, r, l, m, x = 0, y = 0, z = 0, r2 = r, s = 32) => { const o = add(p, new THREE.CylinderGeometry(r, r2, l, s), m, x, y, z); o.rotation.z = PI / 2; return o; };
export const cylY = (p, r, l, m, x = 0, y = 0, z = 0, r2 = r, s = 24) => add(p, new THREE.CylinderGeometry(r, r2, l, s), m, x, y, z);
/* 늘 같은 모양이 나오는 난수와 노이즈 */
export function rng(sd) { return () => (sd = sd * 16807 % 2147483647) / 2147483647; }
const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), a = ease(x - i), b = ease(y - j); return mix(mix(h2(i, j), h2(i + 1, j), a), mix(h2(i, j + 1), h2(i + 1, j + 1), a), b); }
export const fbm = (x, y, o = 4) => { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { s += noise(x, y) * a; t += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; a *= .5; } return s / t; };
export function canvas(w, h, f, o = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (!o.data) t.colorSpace = THREE.SRGBColorSpace; if (o.rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.rep); } t.anisotropy = 8; return t; }
export const FONT = '"Pretendard","Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
export const text = (t, w, h, bg, fg, size, extra) => canvas(w, h, x => { x.fillStyle = bg; x.fillRect(0, 0, w, h); extra && extra(x, w, h); x.fillStyle = fg; x.font = `900 ${size}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w / 2, h / 2 + size * .04); });
/* 여러 도형을 색까지 칠해 하나로 합치기 */
export function weld(list) {
  const P = [], N = [], C = [], I = []; let n = 0; const c = new THREE.Color();
  for (const [g0, col, m, shade] of list) { const g = g0.index ? g0 : g0; const g1 = g.clone(); if (m) g1.applyMatrix4(m); const p = g1.attributes.position, q = g1.attributes.normal; g1.computeBoundingBox(); const b = g1.boundingBox; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(q.getX(i), q.getY(i), q.getZ(i)); c.set(col); const k = shade ? mix(shade, 1, (p.getY(i) - b.min.y) / (b.max.y - b.min.y || 1)) : 1; C.push(c.r * k, c.g * k, c.b * k); } if (g1.index) for (const i of g1.index.array) I.push(i + n); else for (let i = 0; i < p.count; i++) I.push(i + n); n += p.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}
export const at = (x, y, z, sx = 1, sy = sx, sz = sx, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
export const B = (w, h, d, c, x = 0, y = 0, z = 0, ry = 0) => [new THREE.BoxGeometry(w, h, d), c, at(x, y, z, 1, 1, 1, ry)];   // 색 블록 하나
