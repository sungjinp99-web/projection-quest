/* 섬 트랙: 풀밭, 사막, 눈 언덕 */
import { THREE, PI, mix, ease, step, mat, add, rng, noise, fbm, weld, B, GP } from './core.js';
import { track, Quads, many, fences, stand, startLine, boards, sign, arrows, cloudy, crowdG, crowdM, twoM, oneM, WR } from './base.js';

export default function island() {
const R = new THREE.Group(), HTOP = 15;
const HU = 95, HF = 40, T = track([[-70, 0], [20, 0], [120, 0], [196, 8], [236, 52], [222, 108], [168, 128], [128, 100], [84, 92], [44, 122], [10, 176], [-60, 204], [-150, 206], [-240, 200], [-304, 168], [-312, 108], [-270, 70], [-214, 78], [-170, 60], [-140, 12]], (P, near, N) => { const H0 = near(4, 186)[0]; P.forEach((p, i) => { const d = ((i - H0) % N + N) % N; p.y = d < HU ? HTOP * ease(d / HU) : d < HU + HF ? HTOP : d < 2 * HU + HF ? HTOP * (1 - ease((d - HU - HF) / HU)) : 0; }); return { H0, HU, HF, START: near(20, 0)[0] }; }), { N, P, near, H0, START, side, corner } = T;
/* ── 지역: 0 풀밭, 1 사막, 2 눈 ── */
const biome = (x, z) => { const n = noise(x * .06, z * .06) * 16; return x + n > 122 ? 1 : z > 136 + n && x < 66 && x > -262 ? 2 : 0; };
const TOP = [[0x86cc62, 0x7dc459], [0xffc67c, 0xfabd70], [0xf6faff, 0xe8f1fb]], DIRT = [0x9c6e48, 0xd48f55, 0xa9bfd8], SAND = [0xf7dfa2, 0xf2d794];
{ const Q0 = Quads(R), D = 2, at2 = (i, s, y) => side(i, s, y).slice(0, 3);
  const band = (a, b, y, f) => { for (let i = 0; i < N; i += D) { const j = Math.min(N, i + D), c = f(i, P[i]); if (c === null) continue; Q0.q(at2(i, a, y), at2(j, a, y), at2(j, b, y), at2(i, b, y), c); } };
  const ground = (i, s) => { const p = side(i, s); return TOP[biome(p[0], p[2])][(i >> 3) & 1]; };
  band(-6.55, 6.55, .02, () => 0x4d525b); for (const s of [-1, 1]) { const o = (a, b) => s > 0 ? [a, b] : [-b, -a];
    band(...o(6.55, 6.85), .02, () => 0xf4f4ee); band(...o(6.85, 7.05), .02, () => 0x4d525b);
    band(...o(7.05, 8.1), .07, (i, a) => Math.abs(a.ks) > .0075 ? (i >> 1) & 1 ? 0xe8433a : 0xf6f6f0 : null); band(...o(7.05, 8.1), 0, i => ground(i, s * 10));
    band(...o(8.1, 18.8), 0, (i, a) => corner(a, s) > .5 ? SAND[(i >> 2) & 1] : ground(i, s * 13));
    for (let i = 0; i < N; i += D) { const j = Math.min(N, i + D), b = biome(P[i].x, P[i].z); Q0.q(at2(i, s * 18.8, 0), at2(j, s * 18.8, 0), at2(j, s * 18.8, -9), at2(i, s * 18.8, -9), DIRT[b]); } }
  for (let i = 0; i < N - 4; i += 9) if (Math.abs(i - START) > 4) Q0.q(at2(i, -.13, .035), at2(i + 4, -.13, .035), at2(i + 4, .13, .035), at2(i, .13, .035), 0xffd23f);
  Q0.mesh(twoM); }
/* ── 블록 땅과 바다 ── */
const C = 4, HM = new Map(), hk = (a, b) => a * 1000 + b, SEA = -3.3, hAt = (x, z) => HM.get(hk(Math.floor(x / C), Math.floor(z / C)));
{ const Q1 = Quads(R); for (let a = -106; a < 84; a++) for (let b = -30; b < 78; b++) { const x = (a + .5) * C, z = (b + .5) * C, [i, d] = near(x, z), L = 60 + fbm(x * .02, z * .02, 3) * 34; if (d < 15 || d > L) continue; let h = P[i].y * (1 - step(23, 66, d)) + (fbm(x * .035 + 9, z * .035, 3) - .46) * 17 * step(28, 46, d) * (1 - step(L - 16, L, d)); h = Math.floor(h + .001) - .3; if (h < -2.5) continue; const sand = h < -1.5 || d > L - 6; if (d > L - 6) h = Math.min(h, -1.3); HM.set(hk(a, b), { h, d, b: biome(x, z), sand }); }
  for (const [k, o] of HM) { const b = ((k % 1000) + 1500) % 1000 - 500, a = Math.round((k - b) / 1000), x = a * C, z = b * C, { h } = o, w = (a + b) & 1; Q1.q([x, h, z], [x, h, z + C], [x + C, h, z + C], [x + C, h, z], o.sand ? SAND[w] : TOP[o.b][w]);
    for (const [da, db, p, q] of [[1, 0, [x + C, z + C], [x + C, z]], [-1, 0, [x, z], [x, z + C]], [0, 1, [x, z + C], [x + C, z + C]], [0, -1, [x + C, z], [x, z]]]) { const n = HM.get(hk(a + da, b + db)), l = n ? n.h : -6; if (l >= h) continue; const m = o.sand ? h : Math.max(l, h - .8); const f = (y1, y0, c) => Q1.q([p[0], y1, p[1]], [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], c); if (!o.sand) f(h, m, new THREE.Color(TOP[o.b][0]).multiplyScalar(.9)); if (m > l) f(m, l, o.sand ? 0xdcb878 : DIRT[o.b]); } }
  if (GP) WR.terrain(R, T, HM, hk, C, biome); else Q1.mesh(oneM); const s = add(R, new THREE.PlaneGeometry(4000, 4000), GP ? WR.waterM() : mat(0x3fa9c9), 0, SEA, 0); s.rotation.x = -PI / 2; s.receiveShadow = true; }
fences(R, T);
/* 나무, 바위, 선인장, 눈사람 */
const keep = [[START + 6, 27, 30], [START + 72, 27, 26], [START + 6, -33, 34], [near(-306, 140)[0], -27, 24]].map(([i, s, r]) => { const p = side(i, s); return [p[0], p[2], r]; });
const G0 = {
  round: weld([B(.6, 1.8, .6, 0x8b5e3c, 0, .9), B(2.6, 1.8, 2.6, 0x4fae4a, 0, 2.6), B(1.7, 1, 1.7, 0x63c257, 0, 4), B(.9, .8, .9, 0x63c257, 1.4, 2.9, .5)]),
  pine: weld([B(.5, 1.2, .5, 0x7a5236, 0, .6), B(2.7, 1, 2.7, 0x2f8a56, 0, 1.6), B(2, 1, 2, 0x379a60, 0, 2.6), B(1.3, 1, 1.3, 0x41ab6b, 0, 3.6), B(.6, .8, .6, 0x4dbb78, 0, 4.5)]),
  snow: weld([B(.5, 1.2, .5, 0x7a5236, 0, .6), ...[[2.7, 1.5], [2, 2.6], [1.3, 3.7]].flatMap(([w, y]) => [B(w, .75, w, 0x3c8f78, 0, y), B(w + .06, .3, w + .06, 0xffffff, 0, y + .5)])]),
  cactus: weld([B(.7, 3, .7, 0x4f9f58, 0, 1.5), B(1.1, .5, .5, 0x458f4e, .75, 1.5), B(.5, 1.2, .5, 0x4f9f58, 1.15, 2.1), B(.9, .5, .5, 0x458f4e, -.7, 1.1), B(.5, .9, .5, 0x4f9f58, -1, 1.6), B(.3, .2, .3, 0xff6f91, 0, 3.1)]),
  rock: weld([B(1.6, .9, 1.4, 0x98a2ae, 0, .45), B(1, .6, .9, 0xadb7c2, .2, 1.1), B(.7, .6, .7, 0x8a949f, -.9, .3, .5)]),
  mesa: weld([B(9, 3, 8, 0xcf7c4d, 0, 1.5), B(7.6, 2.4, 6.6, 0xdb8a58, .3, 4.1), B(5.4, 1.8, 4.6, 0xe79a66, -.2, 6.1), B(3, 2, 3, 0xcf7c4d, 5, 1)]),
  man: weld([B(1.3, 1.1, 1.3, 0xffffff, 0, .55), B(1, .9, 1, 0xf3f8ff, 0, 1.5), B(.75, .7, .75, 0xffffff, 0, 2.25), B(.14, .14, .5, 0xff8a2a, 0, 2.25, .55), B(.12, .12, .1, 0x23272f, -.18, 2.4, .38), B(.12, .12, .1, 0x23272f, .18, 2.4, .38), B(.95, .12, .95, 0x33415c, 0, 2.62), B(.6, .5, .6, 0x33415c, 0, 2.9), B(1.1, .2, 1.1, 0xe8433a, 0, 1.92)]),
  bloom: weld([B(.12, .4, .12, 0x4fae4a, 0, .2), B(.36, .26, .36, 0xffffff, 0, .5), B(.12, .4, .12, 0x4fae4a, .7, .2, .4), B(.36, .26, .36, 0xffffff, .7, .5, .4)]),
  house: weld([B(6, 3.4, 5, 0xfdf3dc, 0, 1.7), B(7, .8, 6, 0xe0603f, 0, 3.8), B(5.2, .8, 4.4, 0xec7350, 0, 4.6), B(3.2, .8, 2.6, 0xe0603f, 0, 5.4), B(1.2, 2, .1, 0x8b5e3c, 0, 1, 2.52), B(1.1, 1.1, .1, 0x6db9e8, -1.9, 2, 2.52), B(1.1, 1.1, .1, 0x6db9e8, 1.9, 2, 2.52), B(.8, 1.6, .8, 0xb85a42, 1.8, 5.4, -1)]),
};
for (const k in G0) G0[k].userData.k = k;
{ const r = rng(33), L = {}, put = (k, o) => (L[k] ??= []).push(o), used = new Set(); let n = 0; for (let t = 0; t < 26000 && n < 950; t++) { const a = -106 + r() * 190 | 0, b = -30 + r() * 108 | 0, o = HM.get(hk(a, b)); if (!o || o.sand || o.d < 21.5 || used.has(hk(a, b))) continue; const x = (a + .5) * C + (r() - .5) * 1.4, z = (b + .5) * C + (r() - .5) * 1.4; if (keep.some(k => Math.hypot(x - k[0], z - k[1]) < k[2])) continue; const c = fbm(x * .03 + 5, z * .03, 2); if (r() > step(.3, .62, c) + .1) continue; const w = { x, y: o.h, z, h: (r() * 4 | 0) * PI / 2, s: .8 + r() * .5 }, q = r();
    if (o.b === 0) { if (q < .5) put('round', { ...w, c: [0xffffff, 0xeaffd8, 0xfff0c8][r() * 3 | 0] }); else if (q < .72) put('pine', w); else if (q < .8) put('rock', w); else if (q < .815 && o.d > 32) { put('house', { ...w, s: 1 }); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) used.add(hk(a + i, b + j)); } else put('bloom', { ...w, c: [0xffd23f, 0xff8fb0, 0xffffff][r() * 3 | 0] }); }
    else if (o.b === 1) { if (q < .62) put('cactus', w); else if (q < .92) put('rock', { ...w, c: 0xffcf9d }); else if (o.d > 36) { put('mesa', { ...w, y: o.h - .4 }); for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) used.add(hk(a + i, b + j)); } }
    else if (q < .78) put('snow', w); else if (q < .86) put('man', { ...w, h: r() * 6 }); else put('rock', { ...w, c: 0xe6f0ff }); used.add(hk(a, b)); n++; }
  for (const k in L) many(R, G0[k], L[k]); }

/* ── 관중석 ── */
const crowd = []; stand(R, T, crowd, START + 6, 1, 48, 5); stand(R, T, crowd, START + 72, 1, 38, 4); stand(R, T, crowd, near(-306, 140)[0], -1, 34, 4); many(R, crowdG, crowd, crowdM).castShadow = false;
/* 차고 건물 */
{ const [x, y, z, h] = side(START + 4, -31), L = [B(52, 3.4, 8, 0xf4f6f8, 0, 1.7), B(53, .6, 9, 0xe8433a, 0, 3.7)]; for (let i = 0; i < 8; i++) L.push(B(4.6, 2.4, .2, [0x4b8fe0, 0xffc933][i & 1], -22.4 + i * 6.4, 1.2, 4.05), B(4.6, .25, .24, 0x33415c, -22.4 + i * 6.4, 1.4, 4.06)); const o = add(R, weld(L), oneM, x, y - .3, z); o.rotation.y = h - PI / 2 + PI; o.castShadow = o.receiveShadow = true; }
const { lights, gate } = startLine(R, T, GP ? '스노우 레이싱' : '자동차 만들기 레이스'); boards(R, T, keep);
sign(R, T, H0 - 22, '급한 오르막', 1); for (const [x, z] of [[158, 1], [-262, 201], [40, 128]]) { const i = near(x, z)[0]; let k = 0; for (let j = 10; j < 70; j++) k += P[(i + j) % N].ks; sign(R, T, i, '급커브', k > 0 ? -1 : 1); }
arrows(R, T);
/* ── 풍차와 구름 ── */
const mills = []; { const r = rng(8); for (const [x0, z0] of [[-120, 60], [-30, 90], [-210, 130], [40, 60], [-90, -44]]) { const o = hAt(x0, z0); if (!o || o.d < 24) continue; const g = new THREE.Group(); g.position.set(x0, o.h, z0); g.rotation.y = -PI / 4; add(g, weld([B(3.4, 3, 3.4, 0xd8c3a0, 0, 1.5), B(2.8, 3, 2.8, 0xf6ead2, 0, 4.5), B(2.2, 2.4, 2.2, 0xfdf6e6, 0, 7.2), B(2.8, .8, 2.8, 0xe0603f, 0, 8.8), B(1.6, .7, 1.6, 0xec7350, 0, 9.5), B(1, 1.6, .2, 0x7a5236, 0, .8, 1.72)]), oneM).castShadow = true; const h = add(g, weld([B(.7, .7, .7, 0x7a5236), B(.3, 9, .16, 0x8b5e3c), B(9, .3, .16, 0x8b5e3c), B(1.1, 3, .1, 0xffffff, .6, 2.8), B(1.1, 3, .1, 0xffffff, -.6, -2.8), B(3, 1.1, .1, 0xffffff, 2.8, -.6), B(3, 1.1, .1, 0xffffff, -2.8, .6)]), oneM, 0, 7.6, 1.5); h.castShadow = true; mills.push(h); R.add(g); } }
const clouds = cloudy(R, -520, 1000, -330, 860);
return { ...T, g: R, lights, gate, clouds, sky: 0x9bd9f2, fog: [190, 520], sun: [0xfff3dc, 2.35], hemi: [0xe4f2ff, 0xb9b0c4, 1.75], dust: 0xb08a5c, tick(t, dt) { mills.forEach((m, i) => { m.rotation.z += dt * (.8 + i * .1); }); clouds.position.x = Math.sin(t * .01) * 40; } };
}
