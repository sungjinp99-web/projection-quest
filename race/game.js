import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { THREE, PI, V, mix, clamp, ease, step, damp, mat, glow, add, box, cylX, cylY, cylZ, canvas, text, rng, weld, at, B, FONT, GP, GK } from './core.js';
import { carShell, wheelG, wheelMats, WH, rival, PAL, KIND, KINDS, PAT, okLook, fitLook, lookOf, lookCol } from './car.js';
import * as W3 from './world.js';
import { Live } from './live.js';
const { R, RW, sun, SUN } = W3;
/* 지금 트랙: 고른 것을 기억해 둠. 반 대회에서는 선생님이 고른 트랙을 씀 */
let trk = 'isl'; try { trk = W3.okTrack(localStorage.getItem(GK('car-track'))); } catch { }
let W0 = W3.useTrack(trk), { P, N, H0, HU, START, near, lights, gate, clouds, edge: EDGE, laps: LAPS } = W0;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

/* ═════════ 수업 내용: 부품, 자리, 피드백 ═════════ */
const PART = {
  mix: '혼합 기체', air: '순수 공기', plug: '점화 플러그', inj: '연료 분사기', piston: '피스톤', rod: '커넥팅 로드', crank: '크랭크축',
  fly: '플라이휠', gear: '변속기', shaft: '추진축', diff: '차동장치', bear: '볼베어링',
};
const SLOT = [
  { ok: ['mix', 'air'], g: '엔진', t: '실린더로 빨아들이는 것', c: '흡입' },
  { ok: ['plug', 'inj'], t: '실린더 위에서 폭발을 일으켜요', c: '폭발' },
  { ok: ['piston'], t: '폭발에 밀려 위아래로 움직여요', c: '피스톤' },
  { ok: ['rod'], t: '위아래 움직임을 회전으로 이어 줘요', c: '커넥팅 로드' },
  { ok: ['crank'], t: '엔진 맨 아래에서 빙글빙글 돌아요', c: '크랭크축' },
  { ok: ['fly'], g: '힘 전달', t: '무거운 원판, 회전을 고르게 해요', c: '플라이휠' },
  { ok: ['gear'], t: '출발할 땐 힘, 달릴 땐 속도로 바꿔요', c: '변속기' },
  { ok: ['shaft'], t: '회전을 차 뒤쪽까지 길게 전달해요', c: '추진축' },
  { ok: ['diff'], g: '바퀴', t: '커브에서 두 바퀴를 다르게 돌려요', c: '차동장치' },
  { ok: ['bear'], t: '바퀴와 축 사이의 마찰을 줄여요', c: '볼베어링' },
];
/* 피드백: at = 문제가 생긴 자리, stop = 출발조차 못 함 */
const FB = {
  noIntake: { at: 0, stop: 1, h: '시동이 안 걸려요', w: '실린더로 들어오는 것이 없어요. 폭발하려면 먼저 공기를 빨아들여야 해요.', a: '숨을 들이마시지 않고 촛불을 불 수는 없어요.' },
  gasAir: { at: 0, stop: 1, h: '불꽃은 튀는데 폭발하지 않아요', w: '가솔린 엔진에 <b>순수 공기</b>만 넣었어요. 점화 플러그가 불꽃을 튀겨도 실린더 안에 탈 연료가 없어요. 가솔린 엔진은 공기와 연료를 섞은 기체를 빨아들여야 해요.', a: '장작 없이 성냥만 켜는 것과 같아요.' },
  noIgn: { at: 1, stop: 1, h: '실린더가 조용해요', w: '실린더 위에 아무 장치가 없어요. 압축만 하고 폭발이 일어나지 않아서 힘이 생기지 않아요.', a: '초는 있는데 불을 붙여 줄 것이 없는 것과 같아요.' },
  gasInj: { at: 1, stop: 1, h: '불이 붙지 않아요', w: '가솔린 엔진의 혼합 기체는 스스로 불이 붙을 만큼 세게 압축하지 않아요. 알맞은 순간에 불꽃을 튀겨 줄 장치가 필요해요. 연료 분사기는 연료를 뿜을 뿐 불꽃을 만들지 못해요.', a: '가스레인지에서 가스만 나오고 "딱딱" 불꽃이 튀지 않는 것과 같아요.' },
  diePlug: { at: 1, stop: 1, h: '연료가 들어오지 않아요', w: '디젤 엔진은 공기를 아주 세게 압축해서 뜨겁게 만든 다음, 거기에 <b>연료를 뿜어</b> 스스로 불이 붙게 해요(자연 발화). 점화 플러그로는 연료를 넣을 수 없어요.', a: '뜨겁게 달군 프라이팬에 기름을 떨어뜨려야 불이 확 붙는 것과 같아요.' },
  dieMix: { at: 0, h: '엔진이 덜컹거려요', w: '디젤 엔진은 아주 세게 압축해요. 그런데 연료가 섞인 기체를 넣어서, 피스톤이 다 올라오기도 전에 저절로 폭발해 버려요. 힘이 엉뚱한 때에 생겨서 엔진이 덜컹거리고 약해요. 디젤 엔진은 <b>공기만</b> 빨아들여야 해요.', a: '그네가 아직 올라오고 있는데 반대로 밀어 버리는 것과 같아요.', tip: '엔진이 덜컹거려요: 힘이 약해요' },
  piston: { at: 2, stop: 1, h: '폭발은 하는데 힘이 새어 나가요', w: '폭발한 가스가 밀어 줄 <b>피스톤</b>이 없어요. 피스톤이 있어야 폭발의 힘이 위아래로 움직이는 힘으로 바뀌어요.', a: '주사기에서 밀대를 빼고 바람을 불어 넣는 것과 같아요.' },
  rod: { at: 3, stop: 1, h: '엔진은 움직이는데 차가 안 나가요', w: '피스톤은 위아래로 움직이지만, 그 움직임을 크랭크축에 이어 줄 <b>커넥팅 로드</b>가 없어요. 직선 운동이 회전 운동으로 바뀌지 않으니 바퀴를 돌릴 회전력이 없어요.', a: '무릎은 움직이는데 발이 자전거 페달에 닿지 않는 것과 같아요.' },
  crank: { at: 4, stop: 1, h: '회전하는 힘이 생기지 않아요', w: '피스톤과 커넥팅 로드가 밀어도 돌아갈 <b>크랭크축</b>이 없어요. 크랭크축이 있어야 엔진의 힘이 회전하는 힘으로 나와요.', a: '페달은 있는데 페달이 달린 축이 없는 자전거와 같아요.' },
  fly: { at: 5, h: '속도가 들쭉날쭉해요', w: '<b>플라이휠</b>이 없어서 폭발할 때만 확 나가고, 폭발과 폭발 사이에는 힘이 뚝 끊겨요. 무거운 플라이휠은 계속 돌려는 성질(관성)로 회전을 고르게 해 줘요.', a: '무거운 팽이는 오래 돌지만, 가벼운 종이 팽이는 금방 비틀거려요.', tip: '플라이휠 없음: 속도가 들쭉날쭉해요' },
  gear: { at: 6, h: '출발도 오르막도 너무 힘들어요', w: '<b>변속기</b>가 없어서 출발하거나 오르막을 오를 때 바퀴를 돌리는 힘을 키울 수 없어요. 변속기는 톱니바퀴로 회전은 느리게, 힘은 크게 바꿔 줘요.', a: '자전거를 가장 무거운 기어에 놓고 언덕을 오르는 것과 같아요.', tip: '변속기 없음: 출발과 오르막이 약해요' },
  shaft: { at: 7, stop: 1, h: '엔진만 부릉부릉, 바퀴는 그대로예요', w: '엔진은 잘 도는데 회전을 뒷바퀴까지 전달할 <b>추진축</b>이 없어요. 앞쪽 엔진의 힘이 뒤로 가지 못하고 끊겼어요.', a: '체인이 빠진 자전거 페달을 밟는 것과 같아요.' },
  diff: { at: 8, h: '커브에서 미끄러져요!', w: '커브를 돌 때는 바깥쪽 바퀴가 안쪽보다 더 먼 길을 가요. 그런데 <b>차동장치</b>가 없어서 두 바퀴가 똑같이만 돌아요. 그래서 바퀴 하나가 길 위에서 끌리며 미끄러져요.', a: '두 사람이 팔짱을 끼고 모퉁이를 돌 때, 똑같은 걸음 수로만 걸으려는 것과 같아요.', tip: '차동장치 없음: 커브에서 아주 천천히!' },
  bear: { at: 9, h: '바퀴가 뻑뻑하고 뜨거워요', w: '<b>볼베어링</b>이 없어서 바퀴와 축이 직접 문질러져요. 엔진의 힘이 마찰로 빠져나가 속도가 안 나고, 뜨거워지면 바퀴가 거의 멈춰 버려요.', a: '바퀴 없는 무거운 상자를 바닥에 질질 끄는 것과 같아요.', tip: '볼베어링 없음: 뜨거워지면 가속을 멈춰 식히기' },
};
/* 엔진별 성격 */
const FUEL = {
  gas: { n: '가솔린', acc: 9.8, top: 40, hill: 13, color: 0xf0480a },
  die: { n: '디젤', acc: 7.6, top: 39, hill: 2, color: 0x0a8f7a },
};

/* ═════════ 3D 기본과 화질 ═════════ */
const cv = $('#cv'), ren = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFShadowMap;
/* 경주 전용 게임의 진짜 같은 화면 */
const GX = GP ? (await import('/racing/real/real.js')).init(ren, R, sun, W3.hemi) : null; GX?.track(W0);
const cam = new THREE.PerspectiveCamera(42, 1, .12, 3200), ctl = new OrbitControls(cam, cv); ctl.enablePan = false; ctl.enableDamping = true; ctl.minDistance = 1.5; ctl.maxDistance = 9; ctl.maxPolarAngle = PI * .49;
const M = {
  steel: mat(0xd2dae4, .95, .22), dark: mat(0x8290a8, .75, .34), alu: mat(0xe9edf2, .75, .28), gold: mat(0xe8a93a, .9, .25), red: mat(0xe5402f, .35, .3), blue: mat(0x3a8df2, .35, .3), green: mat(0x2fb468, .35, .3),
  white: mat(0xf7f7f4, .05, .22), pipe: mat(0xa9c0e0, .2, .15, { transparent: true, opacity: .32, depthWrite: false }), block: mat(0xb4cbee, .1, .12, { transparent: true, opacity: .15, depthWrite: false }),
};
const TAB = matchMedia('(pointer:coarse)').matches || (navigator.maxTouchPoints > 1 && /iPad|Macintosh|Android|Tablet/i.test(navigator.userAgent)); let touch = TAB;   // 태블릿이면 늘 패드로 시작
 let qual = 2, qAuto = true; const QN = ['낮음', '보통', '높음'];
/* 화질 단계: [그림자 선명도, 해상도 배율] */
const LAD = GP ? [[2, 1.5], [2, 1.5], [1, 1.5], [1, 1.5], [1, 1.5], [0, 1.25]] : [[2, 2], [2, 1.25], [1, 1], [0, .8], [0, .6]], LADQ = GP ? [5, 2, 0] : [3, 2, 0]; let ladI = 0;
function setQ(q, k = LADQ[q]) {
  qual = q; ladI = k; const sz = GP ? [2048, 2048, 1536, 1024, 1024, 1024][k] : qAuto ? touch ? 1024 : 2048 : [512, 1024, 2048][q]; ren.setPixelRatio(Math.min(devicePixelRatio || 1, LAD[k][1]));
  if (sun.shadow.mapSize.x !== sz) { sun.shadow.mapSize.set(sz, sz); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  W = 0; $('#ql').textContent = '화질: ' + (qAuto ? '자동 (' + QN[q] + ')' : QN[q]);
}
const frT = []; let frSkip = 40, frPrev = 0, frStuck = 0;
/* 경주 전용 게임: 느리면 내리고, 넉넉하면 한 단계씩 다시 올림. 올렸다가 다시 느려진 단계는 그만 넘봄 */
/* 트랙마다 알맞던 단계를 기억해 다음에는 그 단계에서 시작 */
let gqL = {}; try { gqL = JSON.parse(localStorage.getItem('gp-lad')) || {}; } catch { } const gqKeep = () => { if (mode !== 'race') return; gqL[trk] = ladI; try { localStorage.setItem('gp-lad', JSON.stringify(gqL)); } catch { } }, gqStart = () => { const k = clamp(+gqL[trk] || 0, 0, LAD.length - 1); if (qAuto && k !== ladI) setQ(LAD[k][0], k); };
let gqBad = 0, gqGood = 0, gqCap = 0; const gqRest = () => { frT.length = 0; frSkip = 70; gqBad = gqGood = 0; };
function autoG(ms) {
  if (ms > 250 || document.hidden) return gqRest(); if (frSkip-- > 0) return; frT.push(ms); if (frT.length < 45) return; const a = [...frT].sort((x, y) => x - y), m = a[22], p = a[40]; frT.length = 0;
  if (m > 21.5 && ladI < LAD.length - 1) { gqGood = 0; if (++gqBad > 1 || m > 36) { gqBad = 0; gqCap = Math.max(gqCap, ladI + 1); setQ(LAD[ladI + 1][0], ladI + 1); gqKeep(); frSkip = 25; } } else { gqBad = 0; if (p < 17.4 && ladI > gqCap) { if (++gqGood > 3) { gqGood = 0; setQ(LAD[ladI - 1][0], ladI - 1); gqKeep(); frSkip = 25; } } else gqGood = 0; }
}
function autoQ(ms) { if (GP) return autoG(ms);                                              // 최근 프레임의 가운데 값이 느리면 한 단계 내림
  if (ms > 250 || document.hidden) { frT.length = 0; frSkip = 20; return; } if (frSkip-- > 0) return; frT.push(ms); if (frT.length < 45) return;
  const m = frT.sort((a, b) => a - b)[22]; frT.length = 0; if (frStuck > 1) return;
  if (frPrev && m > frPrev * .9) { if (++frStuck > 1) { setQ(2, touch ? 1 : 0); return; } } else frStuck = 0;          // 낮춰도 빨라지지 않으면 화질 탓이 아니므로 되돌림
  if (m < 21.5 || ladI >= LAD.length - 1) { frPrev = 0; frStuck = 0; return; } frPrev = m; frSkip = 20; setQ(LAD[ladI + 1][0], ladI + 1);
}
let W = 0, H = 0;
function draw3(scene) { if (W0.cut) W0.cut.value = cam.position.y > 22 ? 1 : 0; W0.lod?.(cam.position); if (GX) return GX.draw(scene, cam, { w: W, h: H, ladder: ladI, dt: tickDt, car, focus: mode === 'race' ? car.position : null, focusCar: mode === 'race' ? car : null, speed: mode === 'race' && S ? clamp(S.u / 40) : 0 }); ren.render(scene, cam); }
let tickDt = .016;

/* ═════════ 부품 모형 ═════════ (엔진: z축 방향으로 실린더 4개) */
const CZ = [1.66, 1.46, 1.26, 1.06], CY = .34, TH = .06, RL = .175, BORE = .068, FIRE = [0, PI, PI, 0];
function gearGeo(r, n, t, w) { const s = new THREE.Shape(); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, q = 2 * PI / n; for (const [f, k] of [[0, r], [.3, r], [.4, r + t], [.75, r + t], [.88, r]]) { const x = Math.cos(a + q * f) * k, y = Math.sin(a + q * f) * k; i || f ? s.lineTo(x, y) : s.moveTo(x, y); } } const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); return g; }
function pistonG() { const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(BORE - .004, BORE - .004, .066, 36), M.alu, 0, .012, 0); for (const y of [.034, .02, .006]) add(g, new THREE.CylinderGeometry(BORE - .002, BORE - .002, .005, 36), M.dark, 0, y, 0); cylX(g, .012, .11, M.steel, 0, -.006, 0); return g; }
function rodG() { const g = new THREE.Group(); const t = add(g, new THREE.TorusGeometry(.02, .009, 10, 26), M.red, 0, 0, 0); t.rotation.y = 0; const b = add(g, new THREE.TorusGeometry(.03, .012, 10, 30), M.red, 0, -RL, 0); b.rotation.y = 0; box(g, .024, RL - .055, .016, M.red, 0, -RL / 2 + .004, 0, .004); return g; }   // 위쪽 구멍이 원점
function crankG() { const g = new THREE.Group(); for (let i = 0; i <= 4; i++) cylZ(g, .024, .07, M.steel, 0, 0, i < 4 ? CZ[i] + .1 : CZ[3] - .1); CZ.forEach((z, i) => { const s = FIRE[i] ? -1 : 1; cylZ(g, .021, .07, M.steel, 0, s * TH, z); for (const e of [-1, 1]) box(g, .062, .15, .022, M.dark, 0, -s * .012, z + e * .05, .006); }); cylZ(g, .03, .12, M.steel, 0, 0, .93); return g; }
function flyG() { const g = new THREE.Group(); cylZ(g, .165, .05, M.dark, 0, 0, 0, .165, 60); add(g, gearGeo(.165, 44, .012, .026), M.steel); cylZ(g, .06, .06, M.steel); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; cylZ(g, .016, .054, M.gold, Math.cos(a) * .11, Math.sin(a) * .11, 0, .016, 6); } return g; }
function gearboxG() { const g = new THREE.Group(); box(g, .3, .3, .36, M.block, 0, -.03, 0, .03); const a = g.a = new THREE.Group(), b = g.b = new THREE.Group(); a.position.y = .03; b.position.y = -.09; g.add(a, b); cylZ(a, .015, .4, M.steel); cylZ(b, .015, .36, M.steel); [[.045, .075], [.062, .058], [.077, .043]].forEach(([p, q], i) => { add(a, gearGeo(p - .006, 14 + i * 5, .012, .05), [M.red, M.blue, M.gold][i], 0, 0, .11 - i * .11); add(b, gearGeo(q - .006, 24 - i * 5, .012, .05), M.steel, 0, 0, .11 - i * .11); }); return g; }
function shaftG(l = 1.52) { const g = new THREE.Group(); cylZ(g, .034, l - .16, M.steel); cylZ(g, .036, .05, M.gold, 0, 0, .3); for (const s of [-1, 1]) { const z = s * (l / 2 - .06); box(g, .085, .03, .05, M.dark, 0, 0, z, .006); box(g, .03, .085, .05, M.dark, 0, 0, z + s * .035, .006); } box(g, .008, .07, l - .3, M.red, 0, 0, 0); return g; }
function diffG() { const g = new THREE.Group(); const r = g.r = new THREE.Group(); g.add(r); const ring = add(r, gearGeo(.13, 32, .014, .03), M.dark, -.06, 0, 0); ring.rotation.y = PI / 2; const mk = (p, m, x, y, rz) => { const c = add(p, new THREE.CylinderGeometry(.03, .058, .042, 16), m, x, y, 0); c.rotation.z = rz; return c; }; mk(r, M.blue, -.052, 0, -PI / 2); mk(r, M.gold, .052, 0, PI / 2); mk(r, M.green, 0, .056, PI); mk(r, M.green, 0, -.056, 0); box(r, .02, .19, .03, M.steel, 0, 0, 0); for (const s of [-1, 1]) box(r, .15, .014, .05, M.dark, .005, s * .1, 0); const p = g.p = new THREE.Group(); p.position.z = .15; g.add(p); cylZ(p, .032, .05, M.red, 0, 0, 0, .05); cylZ(p, .018, .09, M.steel, 0, 0, .05); add(g, new THREE.SphereGeometry(.185, 28, 18), M.block); return g; }
function bearG(r = .1) { const g = new THREE.Group(), t = r * .42; const ring = (a, b, m) => { const s = new THREE.Shape(); s.absarc(0, 0, a, 0, 2 * PI); const h = new THREE.Path(); h.absarc(0, 0, b, 0, 2 * PI, true); s.holes.push(h); const q = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelSize: .002, bevelThickness: .002, bevelSegments: 2, curveSegments: 40 }); q.translate(0, 0, -t / 2); return add(g, q, m); }; ring(r, r * .8, M.blue); ring(r * .56, r * .38, M.gold); for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI; add(g, new THREE.SphereGeometry(r * .12, 18, 14), M.steel, Math.cos(a) * r * .68, Math.sin(a) * r * .68, 0); } return g; }
function plugG() { const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(.016, .02, .075, 20), M.white, 0, .062, 0); add(g, new THREE.CylinderGeometry(.007, .007, .03, 12), M.steel, 0, .11, 0); add(g, new THREE.CylinderGeometry(.028, .028, .026, 6), M.steel, 0, .014, 0); add(g, new THREE.CylinderGeometry(.017, .017, .04, 20), M.dark, 0, -.018, 0); add(g, new THREE.CylinderGeometry(.004, .004, .02, 8), M.steel, 0, -.045, 0); box(g, .004, .022, .006, M.steel, .015, -.046, 0); box(g, .018, .004, .006, M.steel, .008, -.058, 0); return g; }
function injG() { const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(.024, .024, .07, 20), M.green, 0, .055, 0); add(g, new THREE.CylinderGeometry(.013, .013, .04, 16), M.steel, 0, .105, 0); const c = box(g, .045, .028, .022, M.dark, .034, .07, 0, .004); c.rotation.z = .4; add(g, new THREE.CylinderGeometry(.017, .013, .045, 18), M.steel, 0, 0, 0); add(g, new THREE.CylinderGeometry(.009, .004, .03, 14), M.dark, 0, -.036, 0); return g; }
function dotsG(fuel, n, l) { const g = new THREE.Group(); g.d = []; const s = new THREE.SphereGeometry(.0125, 10, 8), a = glow(0x45b4ff), f = glow(0xffc531); for (let i = 0; i < n; i++) { const o = add(g, s, fuel && i % 3 === 1 ? f : a); o.k = [Math.sin(i * 7.1) * .03, Math.cos(i * 4.7) * .03, i / n]; g.d.push(o); } g.l = l; return g; }
function intakeG(fuel) { const g = new THREE.Group(); cylZ(g, .05, .84, M.pipe, .24, .05, 0); CZ.forEach(z => { const c = cylX(g, .026, .17, M.pipe, .14, .02, z - 1.36); c.rotation.z = PI / 2 - .25; }); const d = g.dots = dotsG(fuel, 34, .8); d.position.set(.24, .05, 0); g.add(d); d.d.forEach(o => o.position.set(o.k[0], o.k[1], (o.k[2] - .5) * d.l)); return g; }
function cardModel(id) {                                       // 부품함 그림용 (한 개만)
  const g = new THREE.Group();
  if (id === 'mix' || id === 'air') { const t = add(g, new THREE.SphereGeometry(.11, 30, 20), mat(0xbcd8ff, 0, .1, { transparent: true, opacity: .2, depthWrite: false })); const a = glow(0x45b4ff), f = glow(0xffc531); for (let i = 0; i < 26; i++) { const y = 1 - (i + .5) / 13, r = Math.sqrt(1 - y * y), q = i * 2.4, k = .045 + (i * 37 % 10) / 10 * .052; add(g, new THREE.SphereGeometry(.013, 12, 10), id === 'mix' && i % 3 === 1 ? f : a, Math.cos(q) * r * k, y * k, Math.sin(q) * r * k); } return g; }
  g.add({ plug: plugG, inj: injG, piston: pistonG, rod: rodG, fly: flyG, gear: gearboxG, diff: diffG, bear: bearG, crank: () => { const c = crankG(); c.position.z = -1.32; return c; }, shaft: () => shaftG(.8) }[id]()); return g;
}
/* 카드 그림을 한 번만 그려서 저장 */
const THUMB = {};
{ const S = new THREE.Scene(); const l = new THREE.DirectionalLight(0xffffff, 2.2); l.position.set(2, 4, 3); S.add(l, new THREE.HemisphereLight(0xffffff, 0x556, .8)); const c = new THREE.PerspectiveCamera(24, 4 / 3, .01, 20), pr = ren.getPixelRatio();
  ren.setPixelRatio(1); ren.setSize(288, 216, false); ren.setClearColor(0, 0);
  for (const id in PART) { const g = cardModel(id); S.add(g); const b = new THREE.Box3().setFromObject(g).getBoundingSphere(new THREE.Sphere()); const side = id === 'crank' || id === 'shaft'; c.position.copy(b.center).add(V(side ? 1.2 : .55, .45, side ? .45 : 1).normalize().multiplyScalar(b.radius / Math.sin(12 * PI / 180) * (side ? .82 : .98))); c.lookAt(b.center); ren.render(S, c); THUMB[id] = cv.toDataURL(); S.remove(g); }
  ren.setPixelRatio(pr); W = 0; }

/* 플레이어 차: 속이 보이는 부품까지 */
const car = new THREE.Group(), inner = new THREE.Group(), shellM = []; let shell; car.add(inner);
const wheelM = new Map(), pm = wheelMats(), wheels = WH.map(([x, z]) => { const w = wheelG(Math.sign(x), pm); w.position.set(x, GP ? .34 : .33, z); car.add(w); wheelM.set(pm.tyre, pm.tyre); return w; });
box(inner, .3, .2, .92, M.block, 0, .32, 1.36, .03); box(inner, .24, .16, .88, M.block, 0, .53, 1.36, .02);
CZ.forEach(z => { const c = add(inner, new THREE.CylinderGeometry(BORE + .004, BORE + .004, .2, 32, 1, true), mat(0xcfe0ff, .1, .15, { transparent: true, opacity: .28, side: THREE.DoubleSide, depthWrite: false }), 0, .55, z); });
for (const s of [-1, 1]) { cylX(inner, .024, .62, M.dark, s * .42, .33, -1.35); cylX(inner, .02, 1.2 / 2, M.dark, s * .36, .33, 1.35); }
for (const s of [-1, 1]) box(inner, .05, .07, 3.5, mat(0x3b4a66, .5, .5), s * .45, .24, 0, .01);
const flames = CZ.map(z => { const f = add(inner, new THREE.IcosahedronGeometry(.055, 2), glow(0xff9a2e, { transparent: true, opacity: .95 }), 0, .62, z); f.visible = false; return f; });
const sparks = CZ.map(z => { const f = add(inner, new THREE.OctahedronGeometry(.02, 0), glow(0xfff3a0), 0, .625, z); f.visible = false; return f; });
const POS = [V(.24, .62, 1.36), V(0, .74, 1.36), V(0, .55, 1.36), V(0, .45, 1.36), V(0, .34, 1.3), V(0, .34, .82), V(0, .36, .56), V(0, .33, -.42), V(0, .33, -1.35), V(.72, .33, -1.35)];
const MKP = [V(.32, .72, 1.02), V(0, .86, 1.6), V(0, .58, 1.78), V(0, .46, 1.3), V(0, .28, 1.62), V(0, .36, .82), V(0, .5, .5), V(0, .36, -.42), V(0, .4, -1.35), V(.76, .33, -1.35)];
const slotG = SLOT.map((_, i) => { const g = new THREE.Group(); inner.add(g); return g; }); let inst = {};
function mount(i, id) {                                          // i번 자리에 부품 모형 넣기
  const g = slotG[i]; g.clear(); delete inst[i]; if (!id) return;
  const o = inst[i] = { id, list: [] }, put = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); o.list.push(m); return m; };
  if (!SLOT[i].ok.includes(id)) { const m = cardModel(id), b = new THREE.Box3().setFromObject(m).getBoundingSphere(new THREE.Sphere()), k = Math.min(1, .16 / b.radius), h = new THREE.Group(); m.position.copy(b.center).negate(); h.add(m); h.scale.setScalar(k); h.position.copy(POS[i]); g.add(h); return; }
  if (i === 0) put(intakeG(id === 'mix'), 0, .57, 1.36);
  if (i === 1) CZ.forEach(z => put((id === 'plug' ? plugG : injG)(), 0, .67, z));
  if (i === 2) CZ.forEach(z => put(pistonG(), 0, .5, z));
  if (i === 3) CZ.forEach(z => put(rodG(), 0, .5, z));
  if (i === 4) put(crankG(), 0, CY, 0);
  if (i === 5) put(flyG(), 0, CY, .82);
  if (i === 6) put(gearboxG(), 0, CY, .56);
  if (i === 7) put(shaftG(), 0, .335, -.42);
  if (i === 8) put(diffG(), 0, .33, -1.35);
  if (i === 9) WH.forEach(([x, z]) => { put(bearG(.085), x * .84, .33, z).rotation.y = PI / 2; });
}
let eng = 0, wrot = [0, 0, 0, 0], drv = 0;
function parts(dt, st, rpm, vw, curve = 0) {                     // st: 어디까지 움직이는지 판정, vw: 바퀴 각속도
  eng += st.piston ? rpm * dt : 0;
  const has = (i, id) => inst[i] && inst[i].id === id, crank = st.crank ? eng : 0;
  CZ.forEach((z, i) => {
    const a = (st.crank || !st.fire ? crank : eng) + FIRE[i], y = CY + TH * Math.cos(a) + Math.sqrt(RL * RL - (TH * Math.sin(a)) ** 2), px = TH * Math.sin(a), py = CY + TH * Math.cos(a), free = st.piston && !st.crank;
    if (has(2, 'piston')) inst[2].list[i].position.y = y;
    if (has(3, 'rod')) { const r = inst[3].list[i]; r.position.y = y; r.rotation.z = free ? .0 : Math.atan2(px, y - py); r.visible = true; if (!has(2, 'piston')) { r.position.y = CY + RL + .02; r.rotation.z = 0; } }
    const cyc = ((eng + FIRE[i] + [0, 1, 0, 1][i] * 0) / (2 * PI) + [0, .5, 1.5, 1][i]) / 2 % 1, on = st.fire && cyc < .2; flames[i].visible = on && rpm > 0; flames[i].scale.setScalar(1 - cyc * 3.2); sparks[i].visible = st.spark && Math.sin(perfT * 9 + i * 1.6) > .6;
  });
  if (has(4, 'crank')) inst[4].list[0].rotation.z = -crank;
  if (has(5, 'fly')) inst[5].list[0].rotation.z = -crank;
  if (has(6, 'gear')) { inst[6].list[0].a.rotation.z = -crank; inst[6].list[0].b.rotation.z = crank * .6; }
  drv += (st.drive ? vw * 2.6 : 0) * dt; if (has(7, 'shaft')) inst[7].list[0].rotation.z = st.drive ? -drv : 0;
  if (has(8, 'diff')) { inst[8].list[0].p.rotation.z = -drv; inst[8].list[0].r.rotation.x = wrot[2]; }
  WH.forEach(([x], i) => { wrot[i] += vw * (1 - curve * Math.sign(x) * .25) * dt; wheels[i].s.rotation.x = wrot[i]; if (has(9, 'bear')) inst[9].list[i].rotation.x = wrot[i]; });
  if (has(0, 'mix') || has(0, 'air')) { const d = inst[0].list[0].dots; d.d.forEach(o => { o.position.z = ((o.k[2] + perfT * .25) % 1 - .5) * d.l; }); }
}
let xr = 1, xrTo = 1, perfT = 0;                               // 차체 투명도
let wop = 1; const seeThrough = (m, on) => { if (m.transparent !== on) { m.transparent = on; m.needsUpdate = true; } };
function xray(dt) { if (GP) { inner.visible = false; return; } wop = damp(wop, (mode === 'build' && hov === 9) || (mode === 'race' && fk === 'bear') ? .16 : 1, 6, dt); wheelM.forEach(m => { seeThrough(m, wop < .98); m.opacity = wop; m.depthWrite = wop > .7; });  xr = damp(xr, xrTo, 5, dt); const see = xr < .98; inner.visible = see; shellM.forEach(m => { seeThrough(m, see); m.opacity = see ? Math.max(.17, xr) : 1; }); shell && shell.traverse(o => { if (o.isMesh) o.castShadow = !see; }); }

/* ═════════ 연기, 불꽃, 자국 ═════════ */
/* 연기, 흙먼지, 불꽃은 모두 작은 블록 */
const PN = GP ? 700 : 320, pfM = new THREE.InstancedMesh(GP ? new THREE.PlaneGeometry(1, 1) : new THREE.BoxGeometry(1, 1, 1), GP ? GX.puffM : mat(0xffffff), PN), puffs = Array.from({ length: PN }, () => ({ t: 0, p: V(0, 0, 0), v: V(0, 0, 0) })); pfM.frustumCulled = false; pfM.castShadow = !GP; if (GP) pfM.renderOrder = 7; R.add(pfM); let pi = 0; const _c = new THREE.Color(); puffs.forEach((_, i) => pfM.setColorAt(i, _c.set(0xffffff)));
function cube(x, y, z, vx, vy, vz, c, r, l, g) { const i = pi++ % PN, q = puffs[i]; q.p.set(x, y, z); q.v.set(vx, vy, vz); q.t = q.l = l; q.r = r; q.g = g; q.y = y - .25; q.a = Math.random() * 6; pfM.setColorAt(i, _c.set(c)); pfM.instanceColor.needsUpdate = true; }
/* 모래 위를 달리면 흙먼지 */
function sandy(cs, dt) { if (W0.sand && !GP) for (const { g, h, u } of cs) if (u > 4 && Math.random() < dt * 22) { const x = g.position.x, z = g.position.z; if (W0.sand(x, z)) puff(x - Math.sin(h) * 1.9 + (Math.random() - .5) * 1.4, .3, z - Math.cos(h) * 1.9, 0xecd6ae, .4 + Math.min(.45, u * .02), .9); } }
function puff(x, y, z, c, r = .5, life = .9) { const e = () => (Math.random() - .5) * 1.6; cube(x + e() * .15, y, z + e() * .15, e(), 1 + Math.random() * 1.2, e(), c, r * (.55 + Math.random() * .4), life, 0); }
/* 바퀴에서 튀는 눈 */
function spray(x, y, z, vx, vy, vz, r, l, k) { const i = pi % PN; cube(x, y, z, vx, vy, vz, 0xffffff, r, l, 5.2); puffs[i].k = k; }
function spark(x, y, z, vx, vy, vz, n) { for (let i = 0; i < n; i++) { const e = () => (Math.random() - .5) * 8; cube(x, y, z, vx + e(), vy + Math.random() * 5, vz + e(), [0xffc933, 0xff8a2a, 0xffffff, 0x8a949f][i & 3], .16 + Math.random() * .2, .5 + Math.random() * .5, 16); } }
const CFN = 260, cfM = new THREE.InstancedMesh(new THREE.PlaneGeometry(.2, .12), glow(0xffffff, { side: THREE.DoubleSide }), CFN), cf = []; cfM.frustumCulled = false; cfM.visible = false; { const c = new THREE.Color(); for (let i = 0; i < CFN; i++) { cf.push({}); cfM.setColorAt(i, c.setHex([0xff5a4a, 0xffd23f, 0x4aa3ff, 0x4fd08a, 0xffffff][i % 5])); } } R.add(cfM);
const _cp = new THREE.Vector3();
function confetti() { cfM.visible = true; cf.forEach(q => { const a = Math.random() * 7, d = Math.random() * 6; q.p = V(Math.cos(a) * d, 1 + Math.random() * 9, Math.sin(a) * d); q.a = Math.random() * 6; q.s = 3 + Math.random() * 5; q.v = .9 + Math.random() * 1.1; }); }
const SKN = 900, skG = new THREE.InstancedMesh(new THREE.PlaneGeometry(.34, .34).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0x1c1712, transparent: true, opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), SKN); skG.frustumCulled = false; { const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < SKN; i++) skG.setMatrixAt(i, z); } if (!GP) R.add(skG); let ski = 0; const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
function skid(x, y, z, h, pit, l) { _e.set(pit, h, 0, 'YXZ'); skG.setMatrixAt(ski++ % SKN, _m.compose(V(x, y + .1, z), _q.setFromEuler(_e), V(1, 1, 1))); skG.instanceMatrix.needsUpdate = true; }
function fxTick(dt) {
  puffs.forEach((q, i) => { if (q.t > 0) { q.t -= dt; q.v.y -= q.g * dt; q.p.addScaledVector(q.v, dt); if (q.g && q.p.y < q.y - .3) { q.p.y = q.y - .3; q.v.y *= -.4; } const k = 1 - Math.max(0, q.t) / q.l, z = q.t <= 0 ? 0 : q.r * Math.min(1, k * 6 + .35) * (1 - k * k); if (GP) { const w = q.t <= 0 ? 0 : q.r * (.55 + k * (q.g > 9 ? .2 : 1.7)); pfM.setMatrixAt(i, _m.makeScale(w, w, w * (q.k ?? .8) * (1 - k) * Math.min(1, k * 9 + .2)).setPosition(q.p)); return; } _e.set(q.a + (q.g ? k * 9 : 0), q.a, 0); pfM.setMatrixAt(i, _m.compose(q.p, _q.setFromEuler(_e), _cp.set(z, z, z))); } else if (q.t !== -9) { q.t = -9; pfM.setMatrixAt(i, _m.makeScale(0, 0, 0)); } }); pfM.instanceMatrix.needsUpdate = true;
  if (cfM.visible) { cf.forEach((q, i) => { q.p.y -= q.v * dt * 1.6; q.a += q.s * dt; q.p.x += Math.sin(q.a) * dt * .7; if (q.p.y < 0) q.p.y += 10; _e.set(q.a, q.a * .7, q.a * .4); cfM.setMatrixAt(i, _m.compose(_cp.copy(q.p).add(car.position), _q.setFromEuler(_e), V(1, 1, 1))); }); cfM.instanceMatrix.needsUpdate = true; }
}
/* 힘의 흐름: 엔진에서 고장 난 자리까지 빛이 흘러감 */
const FP = [V(.24, .62, 1.62), V(0, .62, 1.36), V(0, .53, 1.36), V(0, .44, 1.36), V(0, .34, 1.36), V(0, .34, .82), V(0, .36, .56), V(0, .335, -.42), V(0, .33, -1.35), V(.68, .33, -1.35)], flow = new THREE.Group(), flowM = glow(0xffd23f, { depthTest: false, transparent: true }); flow.visible = false; car.add(flow); for (let i = 0; i < 34; i++) { const o = add(flow, new THREE.BoxGeometry(.036, .036, .036), flowM); o.renderOrder = 20; }
const FL = FP.map((p, i) => i ? p.distanceTo(FP[i - 1]) : 0).reduce((a, d) => { a.push((a.at(-1) ?? 0) + d); return a; }, []);
function flowTick(to, full) { const L = FL[to]; flow.children.forEach((o, i) => { const two = full && i % 2, d = (perfT * .85 + i / 34 * Math.max(L, .4)) % Math.max(L, .4); let k = 1; while (k < FP.length - 1 && FL[k] < d) k++; o.position.lerpVectors(FP[k - 1], FP[k], clamp((d - FL[k - 1]) / (FL[k] - FL[k - 1]))); if (two && k === 9) o.position.x *= -1; o.visible = L > .05; const e = Math.min(1, (L - d) * 6 + .25); o.scale.setScalar(.6 + .5 * e); }); }
/* 커브에서 두 바퀴가 가는 길 */
const arcs = new THREE.Group(); arcs.visible = false; car.add(arcs); const ARC = 8, arcG = (r, c, o) => { const g = new THREE.RingGeometry(r - .075, r + .075, 60, 1, -.34, .72); g.rotateX(-PI / 2); const m = add(o, g, glow(c, { transparent: true, opacity: .92, side: THREE.DoubleSide, depthWrite: false })); m.position.y = .06; return m; }; const arcL = new THREE.Group(); arcs.add(arcL); arcL.position.set(ARC, 0, -1.35); arcL.rotation.y = PI; arcG(ARC + .765, 0x4aa8ff, arcL); arcG(ARC - .765, 0xffd23f, arcL);

/* ═════════ 정비소 ═════════ */
const G = new THREE.Scene(); G.background = new THREE.Color(0x3d5a80);
{ const k = new THREE.DirectionalLight(0xfff3dc, 2.3); k.position.set(5, 9, 6); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); Object.assign(k.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 26 }); k.shadow.bias = -.001; k.shadow.normalBias = .01; G.add(k, new THREE.HemisphereLight(0xe8f2ff, 0xa9a6c0, 1.8)); const L = [];
  for (let i = -6; i < 6; i++) for (let j = -6; j < 6; j++) L.push(B(1.4, .4, 1.4, (i + j) & 1 ? 0x8fa6c4 : 0x9cb3d0, i * 1.4 + .7, -.52, j * 1.4 + .7)); L.push(B(16.8, 1.2, 16.8, 0x5b6f8f, 0, -1.3));
  L.push(B(3.3, .3, 5.6, 0x2b3a55, 0, -.17)); for (const s of [-1, 1]) for (let i = 0; i < 8; i++) L.push(B(.3, .32, .7, i & 1 ? 0xffc933 : 0x23272f, s * 1.72, -.165, i * .7 - 2.45));
  const tire = (x, z, n) => { for (let i = 0; i < n; i++) L.push(B(.9, .3, .9, 0x24262c, x + (i & 1) * .08, -.17 + i * .32, z), B(.4, .32, .4, 0xe3e8ee, x + (i & 1) * .08, -.17 + i * .32, z)); };
  const chest = (x, z, ry, c) => { const m = at(x, -.32, z, 1, 1, 1, ry), q = l => l.forEach(b => L.push([b[0], b[1], m.clone().multiply(b[2])])); q([B(2, 1.5, .9, c, 0, .75), ...[0, 1, 2, 3].flatMap(i => [B(1.84, .28, .06, 0xffffff, 0, .28 + i * .34, .46), B(.6, .07, .08, 0x33415c, 0, .28 + i * .34, .5)]), B(2.1, .1, 1, 0x33415c, 0, 1.55)]); };
  const crate = (x, z, w, c, y = 0) => L.push(B(w, w, w, c, x, -.32 + w / 2 + y, z), B(w + .04, w * .16, w + .04, 0x8b5e3c, x, -.32 + w / 2 + y, z)); const cone = (x, z) => L.push(B(.5, .08, .5, 0xff7a2a, x, -.28, z), B(.32, .26, .32, 0xff7a2a, x, -.12, z), B(.24, .16, .24, 0xffffff, x, .08, z), B(.16, .2, .16, 0xff7a2a, x, .26, z));
  chest(-5.4, -6.6, 0, 0xe8433a); chest(6.6, -4.6, -PI / 2, 0x4b8fe0); chest(-6.8, 4.2, PI / 2, 0x3fbf78); tire(-7.2, -4.2, 4); tire(-6.2, -3.8, 2); tire(6.9, 3.6, 5); tire(3.6, 7.2, 3); tire(-2.4, 7.3, 2);
  crate(2.2, -6.8, 1.2, 0xe0aa62); crate(3.5, -6.9, 1, 0xd49a50); crate(2.4, -6.8, .8, 0xf0c078, 1.2); crate(6.8, .4, 1.1, 0xe0aa62); crate(-7, .6, 1.2, 0xd49a50); for (const [x, z] of [[-3, 4], [3, 4], [3, -4], [-3, -4]]) cone(x, z);
  for (const [x, z, h] of [[-.8, -7.6, 3.4], [-7.6, -7.6, 3.4], [7.6, -7.6, 3.4]]) L.push(B(.5, h, .5, 0xf4f6f8, x, h / 2 - .32, z)); L.push(B(15.7, .7, .5, 0xe8433a, 0, 3.4, -7.6));
  const o = add(G, weld(L), mat(0xffffff, 0, 1, { vertexColors: true })); o.castShadow = o.receiveShadow = true; const s = add(G, new THREE.PlaneGeometry(5.6, .56), new THREE.MeshLambertMaterial({ map: text((document.documentElement.dataset.game === 'race' ? '스노우 정비소' : '기술 정비소'), 700, 70, '#e8433a', '#fff', 56) }), 0, 3.4, -7.34); }

/* ═════════ 상태 ═════════ */
let mode = 'menu', fuel = 'gas', put = Array(10).fill(null), sel = null, hov = -1, order = Object.keys(PART);
let level = 'n'; const LV = { e: { n: '쉬움', k: .91 }, n: { n: '보통', k: 1 }, h: { n: '어려움', k: 1.07 } };
const bests = () => trk === 'isl' ? best : (best[trk] ||= {}), key = {}, best = JSON.parse((() => { try { return localStorage.getItem(GK('car-race-best3')) || '{}'; } catch { return '{}'; } })());
const good = i => put[i] && SLOT[i].ok.includes(put[i]);
/* 어디까지 힘이 전달되는지 */
function judge() {
  const p = put, st = { fire: false, piston: false, crank: false, drive: false, spark: false, stop: null, soft: [] };
  const a = good(0) ? p[0] : null, b = good(1) ? p[1] : null; let f = null, knock = false;
  if (!a) f = 'noIntake'; else if (!b) f = 'noIgn';
  else if (fuel === 'gas') { if (a === 'air') f = b === 'plug' ? 'gasAir' : 'gasInj'; else if (b === 'inj') f = 'gasInj'; }
  else { if (b === 'plug') f = 'diePlug'; else if (a === 'mix') knock = true; }
  st.spark = b === 'plug'; st.fire = !f; st.stop = f;
  if (!f) { if (!good(2)) st.stop = 'piston'; else { st.piston = true; if (!good(3)) st.stop = 'rod'; else if (!good(4)) st.stop = 'crank'; else { st.crank = true; if (!good(7)) st.stop = 'shaft'; else st.drive = true; } } }
  if (knock) st.soft.push('dieMix'); for (const [i, k] of [[5, 'fly'], [6, 'gear'], [8, 'diff'], [9, 'bear']]) if (!good(i)) st.soft.push(k);
  return st;
}
let st = judge();

/* ═════════ 만들기 화면 ═════════ */
let live = null; const show = m => { mode = m; $('#menu').hidden = m !== 'menu'; $('#build').hidden = m !== 'build'; $('#hud').hidden = m !== 'race'; $('#res').hidden = m !== 'result'; $('#live').hidden = m !== 'live'; $('#paint').hidden = m !== 'paint'; $('#hud').classList.toggle('net', !!live?.on); $('#fb').hidden = $('#pause').hidden = true; if (m !== 'race' && S) S.hold = false; };
/* 내 차 꾸미기: 모양, 색, 무늬는 세 글자(예: '011'). 모양은 엔진마다 따로, 색과 무늬는 같이 기억, 번호판은 닉네임. 태블릿에 기억해 둠 */
const DEFL = { gas: '011', die: '151' }; let my = {}, skinKey = ''; try { const o = JSON.parse(localStorage.getItem(GK('car-look'))); if (o) my = { k: o.k || {}, c: '', p: '', n: String(o.n || '').slice(0, 8) }; if (okLook(o.l)) Object.assign(my, { c: o.l[1], p: o.l[2] }); if (/^[0-9ab]$/.test(o.c)) my.c = o.c; if (/^[0-3]$/.test(o.p)) my.p = o.p; if (GP && o.f === 'die') my.f = 'die'; } catch { } if (GP && !my.c) my.c = (Math.random() * 12 | 0).toString(12);   // 처음 온 사람은 색이 저마다 다르게
const myLook = (f = fuel) => { const d = DEFL[f] || DEFL.gas, k = my.k?.[f]; return (KINDS[f]?.includes(k) ? k : d[0]) + (my.c || d[1]) + (my.p || d[2]); }, keepLook = () => { try { localStorage.setItem(GK('car-look'), JSON.stringify(my)); } catch { } };
function skin(f, plain) {                                          // plain: 처음 화면에서는 가솔린과 디젤의 기본 모습
  if (GP) { plain = false; if (my.f !== f) { my.f = f; keepLook(); } }
  fuel = f; const l = plain ? DEFL[f] : myLook(f), n = plain ? FUEL[f].n : (live?.on ? live.plate() : my.n) || (GP ? KIND[+l[0]] : FUEL[f].n), key = l + n; if (shell && key === skinKey) return; skinKey = key;
  if (shell) { car.remove(shell); if (warm || perfT > 25) shell.free(); shellM.length = 0; } shell = carShell(l, shellM, n); car.add(shell); shell.traverse(o => { o.renderOrder = 5; });
}
const setFuel = f => skin(f, mode === 'menu');
let pdone = null, pback = null, pang = .7, pgo = null, pend = [];    // pgo: 카메라가 돌아갈 각도
const FRONT = .82, REAR = PI - .34;
/* 모양 단추의 작은 차 그림: 지금 고른 색과 무늬로 한 장씩 그림 */
const TB = (() => { const s = new THREE.Scene(), l = new THREE.DirectionalLight(0xfff3dc, 2.5); l.position.set(3, 6, 4); s.add(l, new THREE.HemisphereLight(0xf0f6ff, 0xb0adc4, 1.9)); if (GP) { s.environment = GX.env; s.environmentIntensity = 1; l.intensity = 1.6; } const c = new THREE.PerspectiveCamera(15.5, 1.7, .1, 40); c.position.set(9.6, 5.4, 9.6); c.lookAt(0, .78, 0); return { s, c, w: 204, h: 120, rt: null, buf: null, lut: Uint8ClampedArray.from({ length: 256 }, (_, i) => { const v = i / 255; return 255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055); }) }; })();
function thumb(cv2, l) {
  const { s, c, w, h } = TB; TB.rt ||= new THREE.WebGLRenderTarget(w, h, { samples: 4 }); TB.buf ||= new Uint8Array(w * h * 4); const r = rival(l, ''); if (GP) r.body.beams.visible = false; s.add(r); const a = ren.getClearAlpha(); ren.setClearAlpha(0); ren.setRenderTarget(TB.rt); ren.clear(); ren.render(s, c); ren.readRenderTargetPixels(TB.rt, 0, 0, w, h, TB.buf); ren.setRenderTarget(null); ren.setClearAlpha(a); s.remove(r); r.body.free(); r.w[0].m.tyre.dispose();
  const x = cv2.getContext('2d'), im = x.createImageData(w, h); for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const f = ((h - 1 - y) * w + i) * 4, t = (y * w + i) * 4, al = TB.buf[f + 3]; for (let k = 0; k < 3; k++) im.data[t + k] = TB.lut[al ? Math.min(255, TB.buf[f + k] * 255 / al) | 0 : 0]; im.data[t + 3] = al; } x.putImageData(im, 0, 0);
}
function openPaint(done, back, label) {
  pdone = done; pback = back; openBuild(true); show('paint'); ctl.enabled = false; xrTo = xr = 1; focusSlot(-1); pang = FRONT - .5; pgo = FRONT; $('#pk').innerHTML = ''; openPaint.on = 0; skin(fuel); const on = !!live?.on;
  $('#pn').value = on ? live.plate() : my.n || ''; $('#pn').disabled = on; $('#pnl').textContent = on ? '번호판 (대회 이름)' : '번호판에 넣을 닉네임'; $('#pfg').textContent = label || (GP ? '이 차로 달리기' : '다음: 부품 맞추기'); paintUI();
}
function paintUI() {
  const l = lookOf(myLook()), row = (id, arr, k, f) => { $(id).innerHTML = arr.map((x, i) => `<button type="button" data-${k}="${i}" aria-pressed="${l[k] === i}"${f(x, i)}</button>`).join(''); };
  const ks = GP ? [...KINDS.gas, ...KINDS.die] : KINDS[fuel]; if (!$('#pk').firstChild) $('#pk').innerHTML = ks.map(k => `<button type="button" data-k="${k}"><canvas width="${TB.w}" height="${TB.h}"></canvas>${KIND[k]}</button>`).join(''); $$('#pk button').forEach(b => b.setAttribute('aria-pressed', l.k === +b.dataset.k)); if (GP) $('#pw').innerHTML = [['가속', 92, 66], ['최고 속도', 85, 82], ['오르막', 52, 95]].map(([t, g, d]) => `<span class="bar">${t}<i style="--v:${fuel === 'gas' ? g : d}%"></i></span>`).join(''); else $('#pw').textContent = fuel === 'gas' ? '가솔린 엔진은 승용차와 스포츠카에 많이 써요.' : '디젤 엔진은 힘이 세서 크고 무거운 차에 많이 써요.';
  row('#pp', PAT, 'p', (x, i) => `><i class="pt${i}"></i>${x}`); row('#pc', PAL, 'c', x => ` style="--c:${hex(x[0])}" aria-label="${x[1]}" title="${x[1]}">`);
  const t = l.c.toString(12) + l.p; if ($('#pk').dataset.t !== t || !openPaint.on) { $('#pk').dataset.t = t; openPaint.on = 1; pend = ks.map((k, i) => [i, `${k}${t}`]); }
}
$('#paint').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; for (const k of ['k', 'c', 'p']) if (b.dataset[k] !== undefined) { const v = +b.dataset[k]; if (k === 'k') { if (GP) fuel = KINDS.gas.includes(v) ? 'gas' : 'die'; (my.k ||= {})[fuel] = v; } else my[k] = v.toString(12); keepLook(); skin(fuel); if (Math.cos(pang) < .2) pgo = FRONT; const f = b.dataset[k]; paintUI(); $(`#paint [data-${k}="${f}"]`)?.focus({ preventScroll: true }); beep(620, .05, .1, 'square'); return; } });
$('#pn').oninput = e => { my.n = e.target.value.replace(/\s+/g, ' ').trim().slice(0, 8); keepLook(); skin(fuel); pgo = REAR; }; $('#pn').onfocus = () => { pgo = REAR; }; $('#pn').onblur = () => { if (pgo === REAR) setTimeout(() => { if (pgo === REAR && document.activeElement !== $('#pn')) pgo = null; }, 2200); }; $('#pn').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
$('#pfg').onclick = () => { $('#pn').blur(); pdone(); }; $('#pfb').onclick = () => { $('#pn').blur(); pback(); };
function openBuild(keep) {
  if (!keep) { put = Array(10).fill(null); order.sort(() => Math.random() - .5); }
  put.forEach((id, i) => mount(i, id)); show('build'); G.add(car); car.position.set(0, .03, 0); car.rotation.set(0, 0, 0); shell.position.set(0, 0, 0); shell.rotation.set(0, 0, 0); inner.rotation.set(0, 0, 0); wheels.forEach(w => { w.rotation.y = 0; }); xrTo = .13; ctl.enabled = true; sel = null; hov = -1; tgt.set(0, .5, 0); far = 1; cam.fov = 42; flow.visible = arcs.visible = false; cfM.visible = false; cam.near = .12; pin.visible = false; prevId = null;
  const b = $('#build'); b.className = fuel === 'gas' ? 'g' : 'd'; $('#tag').textContent = FUEL[fuel].n + ' 자동차'; $('#bhead p').textContent = '부품을 골라 알맞은 자리에 끌어다 놓아요. 부품을 누른 다음 자리를 눌러도 돼요.'; draw(); viewGarage(true);
}
const tgt = V(0, .5, 0); let far = 1;
function viewGarage(now) { const d = cam.aspect < .8 ? 8.8 : 6.4; if (now) { cam.position.set(4.1, 2.35, 3.1).normalize().multiplyScalar(d); ctl.target.set(0, .5, 0); } }
function draw() {
  $('#tray').innerHTML = order.map(id => `<button class="card${sel === id ? ' sel' : ''}${put.includes(id) ? ' used' : ''}" data-id="${id}" ${put.includes(id) ? 'tabindex="-1"' : ''}><img src="${THUMB[id]}" alt="" draggable="false">${PART[id]}</button>`).join('');
  const n = put.filter(Boolean).length;
  $('#slots').innerHTML = SLOT.map((s, i) => `${s.g ? `<h3>${s.g}</h3>` : ''}<button class="slot${put[i] ? ' full' : ''}" data-i="${i}"><i>${i + 1}</i>${s.t}<span class="in">${put[i] ? `<img src="${THUMB[put[i]]}" alt="" draggable="false">${PART[put[i]]}` : sel ? '여기에 놓기' : '비어 있음'}</span></button>`).join('') + `<button class="btn pri" id="go">달리러 가기 (${n}/10)</button>`;
  $('#slots').className = sel ? 'want' : ''; $('#go').onclick = () => live?.on ? live.ready() : startRace(); if (live?.on) $('#go').textContent = `조립 끝! 출전 준비 (${n}/10)`;
  $('#mks').innerHTML = SLOT.map((_, i) => `<div class="mk${put[i] ? ' full' : ''}" data-m="${i}">${i + 1}</div>`).join('');
}
function place(i, id) { put.forEach((p, j) => { if (p === id) { put[j] = null; mount(j, null); } }); put[i] = id; mount(i, id); if (inst[i]) slotG[i].t = 0; sel = null; preview(null); clunk(); draw(); focusSlot(i); }
function take(i) { put[i] = null; mount(i, null); beep(260, .07); draw(); }
function focusSlot(i) { hov = i; $$('.slot').forEach(e => e.classList.toggle('on', +e.dataset.i === i)); $$('.mk').forEach(e => e.classList.toggle('on', +e.dataset.m === i)); if (i < 0) { tgt.set(0, .5, 0); far = 1; } else { tgt.copy(POS[i]).multiplyScalar(.8); tgt.y = POS[i].y; far = .62; } }
let drag = null, prevId = null; const PV = new THREE.Scene(), pvc = new THREE.PerspectiveCamera(26, 1, .01, 10); PV.background = new THREE.Color(0x3d5a80); { const l = new THREE.DirectionalLight(0xffffff, 2.4); l.position.set(2, 4, 3); PV.add(l); } let pvm = null;
function preview(id) { if (prevId === id) return; prevId = id; if (pvm) { PV.remove(pvm); pvm = null; } $('#prev').hidden = !id; if (!id) return; $('#prev b').textContent = PART[id]; const m = cardModel(id), b = new THREE.Box3().setFromObject(m).getBoundingSphere(new THREE.Sphere()); m.position.copy(b.center).negate(); pvm = new THREE.Group(); pvm.add(m); pvm.scale.setScalar(1 / b.radius); PV.add(pvm); }
$('#tray').addEventListener('pointerover', e => { const c = e.target.closest('.card'); if (c && e.pointerType !== 'touch') preview(c.dataset.id); }); $('#tray').addEventListener('pointerleave', () => { if (!sel) preview(null); });
$('#tray').addEventListener('pointerdown', e => { const c = e.target.closest('.card'); if (!c || c.classList.contains('used')) return; drag = { id: c.dataset.id, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' }; });
addEventListener('pointermove', e => {
  if (!drag) return; if (!drag.g && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) { if (drag.touch && innerWidth <= 620 && Math.abs(e.clientX - drag.x) > Math.abs(e.clientY - drag.y)) { drag = null; return; } drag.g = document.createElement('div'); drag.g.id = 'ghost'; drag.g.className = 'card'; drag.g.innerHTML = `<img src="${THUMB[drag.id]}" alt="">${PART[drag.id]}`; document.body.append(drag.g); $('#slots').classList.add('want'); }
  if (drag.g) { drag.g.style.transform = `translate(${e.clientX - 55}px,${e.clientY - 50}px)`; const s = document.elementFromPoint(e.clientX, e.clientY)?.closest('.slot'); const i = s ? +s.dataset.i : -1; if (i !== hov) focusSlot(i); }
});
addEventListener('pointerup', e => {
  if (!drag) return; const d = drag; drag = null; if (d.g) { d.g.remove(); const s = document.elementFromPoint(e.clientX, e.clientY)?.closest('.slot'); if (s) place(+s.dataset.i, d.id); else draw(); } else { sel = sel === d.id ? null : d.id; preview(sel); draw(); }
});
addEventListener('pointercancel', () => { if (drag?.g) drag.g.remove(); drag = null; });
$('#tray').addEventListener('keydown', e => { const c = e.target.closest('.card'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); sel = sel === c.dataset.id ? null : c.dataset.id; draw(); $('.slot').focus(); } });
$('#slots').addEventListener('click', e => { const s = e.target.closest('.slot'); if (!s) return; const i = +s.dataset.i; if (sel) place(i, sel); else if (put[i]) take(i); else focusSlot(i); });
$('#slots').addEventListener('pointermove', e => { if (!e.movementX && !e.movementY) return; const s = e.target.closest('.slot'); if (s && e.pointerType !== 'touch' && !drag && +s.dataset.i !== hov) focusSlot(+s.dataset.i); });
$('#slots').addEventListener('pointerleave', () => { if (!drag) focusSlot(-1); });
$$('.fuel').forEach(b => { b.onclick = () => { fuel = b.dataset.f; openPaint(() => openBuild(false), goMenu); }; b.onpointerenter = b.onfocus = () => { if (mode === 'menu') setFuel(b.dataset.f); }; });
/* 트랙 단추: 처음 고르면 만드는 데 잠깐 걸려서 안내를 먼저 띄움 */
const pickTrack = (id, keep, done) => { if (id === trk) { if (keep) setTrack(id, keep); return done?.(); } const w = !W3.hasTrack(id); if (w) $('#tkw').hidden = false; setTimeout(() => { setTrack(id, keep); $('#tkw').hidden = true; done?.(); }, w ? 60 : 0); };
$$('.tk').forEach(b => { b.onclick = () => pickTrack(b.dataset.t, true); });
$$('.lv').forEach(b => { b.onclick = () => { level = b.dataset.l; $$('.lv').forEach(q => q.setAttribute('aria-pressed', q === b)); }; });
$('#ql').onclick = e => { if (qAuto) { qAuto = false; setQ(2); } else if (qual > 0) setQ(qual - 1); else { qAuto = true; setQ(2); } e.currentTarget.blur(); };

/* ═════════ 경주 ═════════ */
let RV = [{ n: '번개', c: 0x1c5fe0, v: 34.6, a: 9.6, o: -1.6 }, { n: '태풍', c: 0xf0b400, v: 32.8, a: 8.6, o: 1.6 }, { n: '로켓', c: 0x7a38d0, v: 30.9, a: 8.2, o: 0 }].map(r => ({ ...r, g: rival({ 번개: '071', 태풍: '121', 로켓: '481' }[r.n], r.n) })); RV.forEach(r => R.add(r.g)); const BOTS = RV; const setRV = l => { RV.forEach(r => R.remove(r.g)); RV = l; l.forEach(r => R.add(r.g)); };
let S = null, fk = null;                                                     // 경주 상태
function startRace() {
  if (GP && !$('#tkw').hidden) return;                                     // 트랙을 짓는 동안에는 기다림
  if (GP) { gqRest(); put = FULL(fuel); put.forEach((id, i) => mount(i, id)); }
  if (!live?.on && RV !== BOTS) setRV(BOTS);
  $('#hud').classList.remove('see', 'done'); $('#hud').classList.add('intro'); fk = null;
  W0.reset?.(); st = judge(); show('race'); R.add(car); ctl.enabled = false; xrTo = 1; focusClear(); const i = (START - 22 + N) % N, p = P[i];
  S = { x: p.x + p.tz * 2.6, z: p.z - p.tx * 2.6, y: 0, h: p.h, vx: 0, vz: 0, u: 0, w: 0, steer: 0, i, prog: -22, t: -9.2, gear: 1, rk: 4, cam: GP ? S ? S.cam : 1 : touch ? +(padMode === 'keys') : S ? S.cam : 0, shake: 0, laps: [], lap: 1, slip: 0, spin: 0, heat: 0, jam: 0, said: {}, slipT: 0, slowT: 0, hillT: 0, hillN: 0, hillV: 0, t100: 0, lat: 0, off: false, end: false, pause: false, stuck: 0, pit: 0, roll: 0, rpm: 0, wrong: 0, trouble: {} };
  if (!live?.on) RV.forEach((r, k) => { r.s = [-6, -13, -22][k]; r.lat = [2.6, -2.6, -2.6][k]; r.u = 0; r.fin = 0; r.b = 0; r.pv = r.tw = r.hit = 0; seat(r); }); $('#heat').hidden = true; $('#trb').innerHTML = ''; $('#msg').textContent = ''; camSet = false; last100 = false; for (const q of puffs) q.t = 0; cfM.visible = flow.visible = arcs.visible = false; skG.count = 0; ski = 0; skG.count = SKN; { const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < SKN; i++) skG.setMatrixAt(i, z); skG.instanceMatrix.needsUpdate = true; } raceStartT = perfT; applyPad(); padHint();
}
let last100 = false, camSet = false, raceStartT = 0; const focusClear = () => { hov = -1; };
const msg = (t, s) => { const m = $('#msg'); if (m.textContent !== t) m.textContent = t; m.className = s ? 's' : ''; m.hidden = !t; };
/* 사람 대신 달려 보는 시험용 운전 */
function bot(k) { const L = 7 + S.u * .55, q = P[(S.i + Math.round(L)) % N], a = Math.atan2(q.x - S.x, q.z - S.z); let d = a - S.h; d = Math.atan2(Math.sin(d), Math.cos(d)); let lim = 99; for (let j = 4; j < 55; j += 3) { const c = Math.abs(P[(S.i + j) % N].k) + 1e-4, v = Math.sqrt(k / c + 2 * 11 * j * .75); lim = Math.min(lim, v); } return { left: d > .03, right: d < -.03, st: clamp(d * 2.6, -1, 1), up: S.u < lim, down: S.u > lim + 1.5 }; }
let auto = 0;
/* 가상 패드: 내려다보는 시점은 화면에서 민 방향으로, 뒤에서 보는 시점은 핸들처럼 */
const stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 };
function stickSteer() {
  const m = Math.hypot(stick.x, stick.y); if (m < .22) return 0; if (S.cam === 1) { const x = Math.abs(stick.x) < .12 ? 0 : stick.x; return clamp(-x * (.55 + .5 * Math.abs(x)), -1, 1); }
  const f = stick.y / .62; let d = Math.atan2(stick.x + f, stick.x - f) - S.h; d = Math.atan2(Math.sin(d), Math.cos(d)); return clamp(d * 2.4, -1, 1);
}
function drive(dt) {
  const F = FUEL[fuel], c = auto ? bot(auto) : stick.id !== null ? { ...key, st: stickSteer() } : key, miss = k => st.soft.includes(k), go = S.t >= 0 && !S.end;
  const p = P[S.i], dirS = Math.sign(Math.cos(S.h - p.h)) || 1, slope = p.s * Math.cos(S.h - p.h);
  let thr = go && c.up ? 1 : 0, brk = c.down ? 1 : 0; if (S.end) { thr = 0; brk = .5; }
  let inp = c.st ?? ((c.left ? 1 : 0) - (c.right ? 1 : 0)); const hk = auto || !go ? 0 : level === 'e' && !live?.on ? 1 : live?.on || level !== 'h' ? W0.help || 0 : 0; if (hk && go && !st.soft.length && S.u > 5 && Math.cos(S.h - p.h) > .5) { const q = P[(S.i + Math.round(7 + S.u * .5)) % N]; let d = Math.atan2(q.x - S.x, q.z - S.z) - S.h; d = Math.atan2(Math.sin(d), Math.cos(d)); const out = clamp((Math.abs(S.lat) - 3) / 5) * -Math.sign(S.lat) * .35; inp = clamp(inp + (clamp(d * 1.8, -.5, .5) + out * (W0.help ? 1 : 0)) * hk * (1 - Math.abs(inp) * .55), -1, 1); }   // 쉬움과 모퉁이가 많은 트랙: 길 쪽으로 핸들을 조금 도와줌
  S.steer = damp(S.steer, inp, 7, dt);
  let acc = F.acc, top = F.top, grip = 9, yawK = 1, extra = 0;
  if (miss('dieMix')) { acc *= .5; top *= .62; acc *= .55 + .9 * Math.max(0, Math.sin(perfT * 17)); }
  if (miss('fly')) { acc *= Math.sin(perfT * 5.2) > .1 ? 1.35 : -.55; top *= .78; }
  if (miss('gear')) { acc *= .26 + .4 * clamp(S.u / 20); top *= .8; }
  if (miss('bear')) { const load = clamp(S.u / 17); S.heat = clamp(S.heat + (S.u > 3 ? .036 * load * load + .012 * thr : -.16) * dt - (thr ? 0 : .09 * dt)); if (S.heat >= 1) S.jam = 2; S.jam = Math.max(0, S.jam - dt); acc *= .85; top *= .7; extra += .3 + (S.jam ? 14 : 0); if (S.jam) thr = 0; }
  const off = Math.abs(S.lat) > RW + 1.2; S.off = off; if (off) { if (W0.pave && !P[S.i].sand) { top *= .74; extra += S.u > 14 ? 3 : .5; grip = 7; } else { top *= .45; extra += S.u > 10 ? 7 : 1; grip = 5; } }
  /* 모퉁이 도우미: 너무 빠르게 들어가면 미리 살짝 늦춰 줌 (어려움에서는 없음) */
  if (W0.help && go && !auto && S.u > 12 && (live?.on || level !== 'h') && Math.cos(S.h - p.h) > .5) { let lim = 99; for (let j = 3; j < 34; j += 4) lim = Math.min(lim, Math.sqrt(17 / (Math.abs(P[(S.i + j) % N].k) + 1e-4) + 19 * j)); if (S.u > lim) extra += Math.min(11, (S.u - lim) * 2.2); }
  /* 앞으로 가는 힘 */
  let a = st.drive ? thr * acc * Math.max(0, 1 - (S.u / top) ** 2) * (acc < 0 ? 1 : 1) : 0; if (S.u > top) a -= (S.u - top) * .7;
  { const h = (st.drive ? miss('gear') ? F.hill + 9 : F.hill : 0) * 3.1; a -= slope * (slope < 0 ? Math.min(9.8, h) : h); } a -= .35 + S.u * .035 + extra + (thr || S.u < .5 || miss('bear') ? 0 : 1.9); if (brk) a -= 17;
  if (slope > .02 && thr && st.drive && !S.jam) { const lo = (fuel === 'gas' ? 15 : 25) * (miss('gear') ? .2 : 1) * (miss('bear') ? .5 : 1) * (miss('dieMix') ? .5 : 1); if (S.u < lo) a = Math.max(a, (lo - S.u) * .9); }          // 느려져도 멈추지는 않고 올라감
  S.u += a * dt; if (S.u < 0) S.u = brk && !thr && go && st.drive ? Math.max(S.u, -4) : 0; if (brk && !thr && go && st.drive && S.u <= .2) S.u = Math.max(-4, S.u - 5 * dt + a * 0);
  /* 방향 바꾸기 */
  const turning = Math.abs(S.steer) > .22 && S.u > 8.5, noDiff = miss('diff') && turning;
  if (noDiff) { grip = .8; yawK = .66; S.u -= 5.5 * dt; if (S.u > 15) S.spin = damp(S.spin, Math.sign(S.steer) * Math.min(2.5, (S.u - 11) * .2), 3.2, dt); } else S.spin = damp(S.spin, 0, 3, dt);
  const yaw = S.steer * Math.min(1.75 * clamp(Math.abs(S.u) / 7), 17.5 / Math.max(6, S.u)) * Math.sign(S.u || 1) * yawK + S.spin * (.8 + .35 * Math.sin(perfT * 7));
  const wx = Math.sin(S.h) * S.u + Math.cos(S.h) * S.w, wz = Math.cos(S.h) * S.u - Math.sin(S.h) * S.w; S.h += yaw * dt;
  const sn = Math.sin(S.h), cs = Math.cos(S.h); let u = wx * sn + wz * cs, w = wx * cs - wz * sn; const w0 = w; w *= Math.exp(-grip * dt); S.nb = Math.max(0, (S.nb || 0) - dt); if (!noDiff && S.u > 0 && !S.nb) u = Math.max(u, Math.min(u + Math.abs(w0 - w) * .55, Math.sqrt(Math.max(0, u * u + w0 * w0 - w * w))));   // 방향만 바뀔 뿐, 핸들을 돌린다고 빨라지지는 않음
  S.u = S.u < 0 ? -Math.hypot(u, 0) : u; S.w = w;
  S.slip = Math.abs(S.w); const slide = S.slip > 2.3 && S.u > 7;
  S.x += (sn * S.u + cs * S.w) * dt; S.z += (cs * S.u - sn * S.w) * dt;
  /* 트랙 위 위치 */
  const o = S.i; [S.i] = near(S.x, S.z, S.i); let di = S.i - o; if (di > N / 2) di -= N; if (di < -N / 2) di += N; S.prog += di; const q = P[S.i]; S.lat = (S.x - q.x) * q.tz - (S.z - q.z) * q.tx;
  const eg = (q.e ?? EDGE) - .9; if (Math.abs(S.lat) > eg) { const e = Math.sign(S.lat) * eg; S.x += q.tz * (e - S.lat); S.z -= q.tx * (e - S.lat); S.lat = e; const into = S.u * Math.sin(S.h - q.h) * Math.sign(S.lat); if (into > 0) { if (into > 2) { S.shake = Math.min(1, into * .07); if (!S.hit || S.t - S.hit > .5) { S.hit = S.t; thud(into); } spark(S.x + q.tz * Math.sign(e) * .9, S.y + .5, S.z - q.tx * Math.sign(e) * .9, sn * S.u * .5, 2, cs * S.u * .5, 3); } S.u *= 1 - Math.min(.9, (W0.pave ? 1.9 : 3.2) * dt + into * (W0.pave ? .012 : .02)); S.w *= .4; let d = q.h - S.h; d = Math.atan2(Math.sin(d), Math.cos(d)); S.h += clamp(d, -1, 1) * (W0.pave ? 3.4 : 2.2) * dt; } }
  S.wrong = go && Math.cos(S.h - q.h) < -.3 ? S.wrong + dt : 0;
  /* 몸짓 */
  if (W0.jump) {                                                    // 고가도로 꼭대기를 빠르게 넘으면 잠깐 떠오름
    const al = clamp((S.x - q.x) * q.tx + (S.z - q.z) * q.tz, -1, 1), gy = mix(q.y, P[(S.i + (al < 0 ? N - 1 : 1)) % N].y, Math.abs(al)), up = q.s * dirS * S.u; S.vy = (S.vy || 0) - 11.5 * dt; S.y += S.vy * dt; if (S.y <= gy + .004) { if (S.air > .22) { S.shake = Math.min(.9, .25 + S.air * .6); thud(3 + S.air * 5); for (const e of [-.8, .8]) puff(S.x + Math.cos(S.h) * e, gy + .25, S.z - Math.sin(S.h) * e, 0xd8dce2, .6, .8); } S.y = gy; S.vy = Math.max(up, Math.min(S.vy, 9)); S.air = 0; } else S.air = (S.air || 0) + dt;
    S.pit = damp(S.pit, S.air > .06 ? -Math.atan2(S.vy, Math.max(8, S.u)) * .7 : -Math.atan(q.s) * dirS, S.air > .06 ? 4 : 9, dt);
  } else { S.y = damp(S.y, q.y, 14, dt); S.pit = damp(S.pit, -Math.atan(q.s) * dirS, 9, dt); } S.roll = damp(S.roll, yaw * S.u * .0035 + S.w * .01, 8, dt); const GT = [.24, .42, .62, .82, 1.06], RL2 = fuel === 'gas' ? 7000 : 4500; if (!miss('gear')) { while (S.gear < 5 && S.u > GT[S.gear - 1] * F.top * .97) { S.gear++; shiftSnd(); S.sh = .16; } while (S.gear > 1 && S.u < GT[S.gear - 2] * F.top * .8) S.gear--; } else S.gear = 4; S.sh = Math.max(0, (S.sh || 0) - dt);
  S.rev = damp(S.rev || 0, !st.crank ? 0 : !st.drive || S.t < 0 ? 950 + (c.up && S.t > -4 ? RL2 * .62 : 0) : clamp(Math.abs(S.u) / (GT[S.gear - 1] * F.top), .16, 1.04) * RL2 * (thr ? 1 : .93) + 200, 9, dt); S.rpm = S.rev / 190;
  car.position.set(S.x, S.y + .03, S.z); car.rotation.set(0, S.h, 0, 'YXZ'); car.rotation.x = S.pit; const shake = (miss('dieMix') && st.drive ? .012 : 0) + (st.stop && thr && st.stop !== 'shaft' ? .008 : .0015); shell.position.set(0, Math.sin(perfT * 47) * shake, 0); shell.brake(brk && S.t > -4 ? 1 : 0); S.pv = damp(S.pv || 0, clamp(a, -17, 10), 7, dt); const rum = Math.abs(S.lat) > 6.9 && Math.abs(S.lat) < 8.2 && Math.abs(p.ks) > .0075 && S.u > 5; S.rum = rum; const jt = (Math.sin(perfT * 31) + Math.sin(perfT * 23.3)) * .0016 * clamp(S.u / 30) * (rum ? 5 : off ? 4 : 1); shell.position.y += jt; shell.rotation.set(-(S.pv / 17) * .034, 0, S.roll + jt * .6, 'YXZ'); inner.rotation.copy(shell.rotation);
  wheels[0].rotation.y = wheels[1].rotation.y = S.steer * .42; if (S.u > .3 || st.drive) parts(dt, st, S.rpm, S.u / .33, S.steer); else parts(dt, st, S.rpm, 0);
  /* 연기와 자국 */
  S.pf = (S.pf || 0) + dt; if (S.pf > .045) { S.pf = 0; if ((slide || noDiff) && S.u > 7) for (const e of [-.75, .75]) { const x = S.x - sn * 1.35 + cs * e, z = S.z - cs * 1.35 - sn * e; puff(x, S.y + .3, z, off ? W0.dust : 0xffffff, .75, 1.1); skid(x, S.y, z, Math.atan2(sn * S.u + cs * S.w, cs * S.u - sn * S.w), S.pit, clamp(S.u * .056, .6, 3)); } else if (off && S.u > 4) for (const e of [-.75, .75]) { const x = S.x - sn * 1.4 + cs * e, z = S.z - cs * 1.4 - sn * e; skid(x, S.y, z, S.h, S.pit, 1); if (Math.random() < .6) puff(x, S.y + .25, z, W0.dust, .55, .8); } if (miss('bear') && S.heat > .35) for (const [x, z] of WH) if (Math.random() < S.heat * .5) puff(S.x + cs * x * 1.2 + sn * z, S.y + .4, S.z - sn * x * 1.2 + cs * z, S.heat > .8 ? 0x55504c : 0xcfcac4, .32, .8); if (miss('dieMix') && thr && st.drive) puff(S.x - sn * 2.2 + cs * .4, S.y + .35, S.z - cs * 2.2 - sn * .4, 0x3b3b3d, .4, .9); }
  tone(S.rev, S.t < 0 ? (c.up ? 1 : 0) : S.sh ? 0 : thr, slide || noDiff, S.u, off || S.rum);
  /* 기록 */
  if (go) { if (!S.t100 && S.u * 3.6 >= 100) S.t100 = S.t; const d = ((S.i - H0) % N + N) % N; if (d > 12 && d < HU - 5 && S.u > .5) { S.hillV += S.u * dt; S.hillT += dt; } }
  /* 피드백을 띄울 때 */
  if (go && !S.end) {
    if (st.stop) { S.stuck += thr ? dt : 0; if (S.stuck > 1.7) feedback(st.stop); return; }
    if (noDiff) { S.slipT += dt; if (S.slipT > .55) feedback('diff'); }
    if (miss('bear') && S.heat > .5) feedback('bear');
    if (miss('fly') && S.t > 3.6) feedback('fly');
    if (miss('dieMix') && S.t > 3) feedback('dieMix');
    if (miss('gear') && (S.t > 5.5 || (slope > .05 && S.u < 8))) feedback('gear');
  }
}
/* 상대 차를 트랙 위 제자리에 놓기 */
function seat(r) { const s = START + r.s, i0 = ((Math.floor(s)) % N + N) % N, f = s - Math.floor(s), a = P[i0], b = P[(i0 + 1) % N], x = mix(a.x, b.x, f), z = mix(a.z, b.z, f); r.g.position.set(x + mix(a.tz, b.tz, f) * r.lat, mix(a.y, b.y, f) + .03, z - mix(a.tx, b.tx, f) * r.lat); let dh = b.h - a.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); r.h = a.h + dh * f + r.tw; r.p = a; r.g.rotation.set(-Math.atan(mix(a.s, b.s, f)), r.h, 0, 'YXZ'); return a; }
/* 충돌: 차를 직사각형으로 보고 가장 얕게 겹친 방향으로 밀어냄 */
const HL = 2.14, HWD = .98;
function hit(ax, az, ah, bx, bz, bh) {                            // 겹치면 [깊이, 밀어낼 방향 x, z] (b → a)
  const dx = ax - bx, dz = az - bz; if (dx * dx + dz * dz > 24) return null; const A = [Math.sin(ah), Math.cos(ah)], B2 = [Math.sin(bh), Math.cos(bh)]; let best = null;
  for (const [x, z] of [A, [A[1], -A[0]], B2, [B2[1], -B2[0]]]) { const d = dx * x + dz * z, e = [A, B2].reduce((q, f) => q + HL * Math.abs(f[0] * x + f[1] * z) + HWD * Math.abs(f[1] * x - f[0] * z), 0), o = e - Math.abs(d); if (o <= 0) return null; if (!best || o < best[0]) { const k = d < 0 ? -1 : 1; best = [o, x * k, z * k]; } } return best;
}
function bump(r, dx, dz, dvx, dvz) { const p = r.p; r.s += dx * p.tx + dz * p.tz; r.lat = clamp(r.lat + dx * p.tz - dz * p.tx, 2 - (p.e ?? EDGE), (p.e ?? EDGE) - 2); r.u = Math.max(0, r.u + dvx * p.tx + dvz * p.tz); r.pv = clamp(r.pv + dvx * p.tz - dvz * p.tx, -9, 9); seat(r); }
const crash = (x, z, v, vx, vz) => { thud(v); spark(x, S.y + .6, z, vx * .5, 2, vz * .5, Math.min(16, 4 + v | 0)); };
function collide() {
  for (let it = 0; it < 3; it++) {
    for (const r of RV) {                                         // 나와 상대 차
      const c = hit(S.x, S.z, S.h, r.g.position.x, r.g.position.z, r.h); if (!c) continue; const [o, nx, nz] = c, sn = Math.sin(S.h), cs = Math.cos(S.h), vx = sn * S.u + cs * S.w, vz = cs * S.u - sn * S.w, rx = r.p.tx * r.u + r.p.tz * r.pv, rz = r.p.tz * r.u - r.p.tx * r.pv, v = (vx - rx) * nx + (vz - rz) * nz, q = P[S.i], out = (nx * q.tz - nz * q.tx) * Math.sign(S.lat), me = Math.abs(S.lat) > EDGE - 1.6 && out > .3 ? 0 : .5;
      S.x += nx * o * me; S.z += nz * o * me; let jx = 0, jz = 0; if (v < 0) { const J = -v * .5 * 1.35; jx = nx * J; jz = nz * J; const ux = vx + jx, uz = vz + jz; S.nb = .4; S.u = ux * sn + uz * cs; S.w = ux * cs - uz * sn; const side = jx * cs - jz * sn; S.h += clamp(side * .012, -.05, .05); r.tw = clamp(r.tw - (jx * r.p.tz - jz * r.p.tx) * .03, -.3, .3); if (-v > 1.6 && (!S.hit || S.t - S.hit > .25)) { S.hit = S.t; S.shake = Math.max(S.shake, Math.min(.8, -v * .07)); crash((S.x + r.g.position.x) / 2, (S.z + r.g.position.z) / 2, -v, vx, vz); } }
      bump(r, -nx * o * (1 - me), -nz * o * (1 - me), -jx, -jz);
    }
    if (!live?.on) pairs(RV, S.t);
  }
  car.position.x = S.x; car.position.z = S.z; car.rotation.y = S.h;
}
function pairs(L, now) {                                            // 상대 차끼리
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j], c = hit(a.g.position.x, a.g.position.z, a.h, b.g.position.x, b.g.position.z, b.h); if (!c) continue; const [o, nx, nz] = c, vel = r => [r.p.tx * r.u + r.p.tz * r.pv, r.p.tz * r.u - r.p.tx * r.pv], [ax, az] = vel(a), [bx, bz] = vel(b), v = (ax - bx) * nx + (az - bz) * nz, J = v < 0 ? -v * .5 * 1.35 : 0;
      if (J > 1.2 && (!a.hit || now - a.hit > .4)) { a.hit = now; a.tw += .12 * (nx > 0 ? 1 : -1); b.tw -= .12 * (nx > 0 ? 1 : -1); spark((a.g.position.x + b.g.position.x) / 2, a.g.position.y + .6, (a.g.position.z + b.g.position.z) / 2, ax * .5, 2, az * .5, 6); }
      bump(a, nx * o * .5, nz * o * .5, nx * J, nz * J); bump(b, -nx * o * .5, -nz * o * .5, -nx * J, -nz * J);
    }
}
function rivals(dt) {
  if (live?.on) return live.remote(dt);
  for (const r of RV) {
    const i = ((START + Math.round(r.s)) % N + N) % N; const gap = r.s - S.prog, K = LV[level].k * (W0.bot ?? 1) * (st.soft.length || S.end ? 1 : level === 'e' ? 1 - clamp((gap - 45) * .004, 0, .2) : level === 'n' ? 1 - clamp((gap - 70) * .002, 0, .14) : 1); let lim = r.v * K; for (let j = 2; j < 46; j += 4) lim = Math.min(lim, Math.sqrt(12.2 * K * K / (Math.abs(P[(i + j) % N].k) + 1e-4) + 2 * 9 * j * .7)); lim *= 1 - clamp(P[i].s * 1.1, 0, .22);
    if (S.t < 0) lim = 0; if (r.fin && r.fin < S.t - 4) lim *= .3; r.u += clamp(lim - r.u, -14 * dt, r.a * K * (1 - (r.u / (r.v * K * 1.18)) ** 2) * dt); r.g.body.brake(r.u > lim + .8 ? 1 : 0); r.s += r.u * dt; if (!r.fin && r.s >= LAPS * N) r.fin = S.t;
    if (S.t > 0) r.b = damp(r.b, 0, .5, dt); if (S.t > .8) for (const q of RV) if (q !== r && Math.abs(q.s - r.s) < 6 && Math.abs(q.lat - r.lat) < 2.4) r.b = clamp(r.b + (r.o >= q.o ? 1 : -1) * dt * 2, -3, 3); if (S.t > .8) { const line = clamp(P[(i + 6) % N].ks * 190, -4.2, 4.2); let dodge = 0; const dg = S.prog - r.s; if (dg > 1 && dg < 13 && r.u > S.u - 1 && Math.abs(S.lat - r.lat) < 2.5) dodge = S.lat > 0 ? -3 : 3; r.dg = damp(r.dg || 0, dodge, 2, dt); r.lat = damp(r.lat, clamp(line + r.o * (1 - Math.abs(line) / 6) + r.b + r.dg, -5.4, 5.4), 1.5, dt); }
    r.pv *= Math.exp(-4 * dt); { const m = (P[i].e ?? EDGE) - 2; r.lat = clamp(r.lat + r.pv * dt, -m, m); } r.tw = damp(r.tw, 0, 5, dt); const a = seat(r); r.g.body.rotation.z = a.k * r.u * .06; r.g.w.forEach(w => { w.s.rotation.x += r.u / .33 * dt; });
  }
}
const fmt = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
const mapC = $('#map').getContext('2d'), hex = c => '#' + c.toString(16).padStart(6, '0'), mapBg = document.createElement('canvas'); mapBg.width = 380; mapBg.height = 260; let mb, mk, mr, mp;
/* 작은 지도: 세로로 긴 트랙은 눕혀서 크게 (왼쪽이 북쪽) */
function mapMake() {
  mb = P.reduce((b, p) => [Math.min(b[0], p.x), Math.max(b[1], p.x), Math.min(b[2], p.z), Math.max(b[3], p.z)], [1e9, -1e9, 1e9, -1e9]); const w = mb[1] - mb[0], h = mb[3] - mb[2], cx = (mb[0] + mb[1]) / 2, cz = (mb[2] + mb[3]) / 2; mr = h > w * 1.25; mk = mr ? Math.min(330 / h, 220 / w) : Math.min(330 / w, 220 / h); mp = mr ? (x, z) => [190 + (z - cz) * mk, 130 - (x - cx) * mk] : (x, z) => [190 + (x - cx) * mk, 130 + (z - cz) * mk];
  const c = mapBg.getContext('2d'); c.clearRect(0, 0, 380, 260); c.lineJoin = 'round'; for (const [w, s] of [[16, 'rgba(255,255,255,.95)'], [10, '#39414f']]) { c.lineWidth = w; c.strokeStyle = s; c.beginPath(); for (let i = 0; i < N; i += 5) c.lineTo(...mp(P[i].x, P[i].z)); c.closePath(); c.stroke(); } c.lineWidth = 10; c.strokeStyle = '#ffb020'; let up = false; for (let i = 0; i <= N; i += 3) { const p = P[i % N], q = mp(p.x, p.z), on = p.s > .03; if (on && !up) { c.beginPath(); c.moveTo(...q); } else if (on) c.lineTo(...q); else if (up) c.stroke(); up = on; } if (up) c.stroke();
  const p = P[START], q = mp(p.x, p.z), [ex, ey] = mp(p.x + p.tz * 12 / mk, p.z - p.tx * 12 / mk), [fx, fy] = mp(p.x - p.tz * 12 / mk, p.z + p.tx * 12 / mk); c.lineWidth = 6; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(ex, ey); c.lineTo(fx, fy); c.stroke();
}
/* 트랙마다 디젤 힘을 조금 달리해서 가솔린과 비슷하게 들어오게 함 */
const DIE0 = { ...FUEL.die }, tune = () => Object.assign(FUEL.die, DIE0, W0.die); tune();
mapMake();
/* 그림과 색칠 방법을 미리 그래픽 장치에 올려 두기: 달리다 멈칫하지 않게 */
function warmTrack() {
  const q = new THREE.PerspectiveCamera(80, 1, 1, 4000), t = new THREE.WebGLRenderTarget(32, 32), cx = (mb[0] + mb[1]) / 2, cz = (mb[2] + mb[3]) / 2, hid = []; W0.g.traverse(o => { if (!o.visible) { hid.push(o); o.visible = true; } if (o.material?.map) ren.initTexture(o.material.map); });
  if (GP) { ren.setRenderTarget(null); t.dispose(); hid.forEach(o => { o.visible = false; }); return; } ren.setRenderTarget(t); for (const [y, dz] of [[900, 1], [260, 200]]) { q.position.set(cx, y, cz + dz); q.lookAt(cx, 0, cz); ren.render(R, q); } ren.setRenderTarget(null); t.dispose(); hid.forEach(o => { o.visible = false; });
}
/* 트랙 바꾸기 */
function setTrack(id, keep) {
  id = W3.okTrack(id); if (keep) { mine0 = id; try { localStorage.setItem(GK('car-track'), id); } catch { } } if (id === trk) return; trk = id; W0 = W3.useTrack(id); GX?.track(W0); if (GP) { gqRest(); gqCap = 0; gqStart(); } ({ P, N, H0, HU, START, near, lights, gate, clouds, edge: EDGE, laps: LAPS } = W0); mapMake(); tune(); gateO = 1; camSet = false; live?.retrack(); trackUI(); warmTrack();
}
let mine0 = trk;                                                  // 혼자 하기에서 고른 트랙
const trackUI = () => { if (GP) $$('.tk').forEach(b => { const o = b.dataset.t === 'isl' ? best : best[b.dataset.t] || {}, t = Math.min(o.gas?.t || 1e9, o.die?.t || 1e9); b.querySelector('u').textContent = t < 1e8 ? '최고 ' + fmt(t) : '기록 없음'; }); $$('.tk').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === trk)); $('#tkc').hidden = trk !== 'hwj'; }; trackUI();
const dial = $('#dial').getContext('2d'); let hudT = 0;
let dialT = 1;
function drawDial() {
  const c = dial, w = 360, m = 180, max = fuel === 'gas' ? 8 : 5, red = fuel === 'gas' ? 6.6 : 4.2, a0 = PI * .75, a1 = PI * 2.25, A = v => mix(a0, a1, v / max), v = clamp((S.rev || 0) / 1000, 0, max); c.clearRect(0, 0, w, w); const bg = c.createRadialGradient(m, m, 30, m, m, 176); bg.addColorStop(0, 'rgba(18,26,42,.94)'); bg.addColorStop(1, 'rgba(8,12,22,.86)'); c.fillStyle = bg; c.beginPath(); c.arc(m, m, 174, 0, 7); c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.22)'; c.stroke();
  c.lineWidth = 13; c.strokeStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.arc(m, m, 152, a0, a1); c.stroke(); c.strokeStyle = 'rgba(255,60,50,.85)'; c.beginPath(); c.arc(m, m, 152, A(red), a1); c.stroke(); c.strokeStyle = v > red ? '#ff4b3a' : hex(fuel === 'gas' ? 0xff9a3d : 0x45d3ba); c.beginPath(); c.arc(m, m, 152, a0, A(v)); c.stroke();
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 21px ' + FONT; for (let i = 0; i <= max; i++) { const a = A(i); c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(m + Math.cos(a) * 141, m + Math.sin(a) * 141); c.lineTo(m + Math.cos(a) * 130, m + Math.sin(a) * 130); c.stroke(); c.fillStyle = i >= red ? '#ff8d84' : '#d5deee'; c.fillText(i, m + Math.cos(a) * 113, m + Math.sin(a) * 113); }
  c.fillStyle = '#fff'; c.font = '900 86px ' + FONT; c.fillText(Math.round(Math.abs(S.u) * 3.6), m, m + 6); c.font = '600 21px ' + FONT; c.fillStyle = '#a9b7ce'; c.fillText('km/h', m, m + 58); c.fillStyle = st.soft.includes('gear') ? '#ff6b60' : '#ffb020'; c.font = '900 42px ' + FONT; c.fillText(!st.drive || S.t < 0 ? 'N' : st.soft.includes('gear') ? '×' : S.gear, m, m + 112); c.font = '600 17px ' + FONT; c.fillStyle = '#8fa2c4'; c.fillText(st.soft.includes('gear') ? '변속기 없음' : '단', m, m + 146);
}
let toastT = 0; const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); };
function hud(dt) {
  if (S.t >= -3.75 && (dialT += dt) > .03) { dialT = 0; drawDial(); } hudT += dt; if (hudT < .07) return; hudT = 0; const intro = S.t < -3.7; $('#hud').classList.toggle('intro', intro); if (intro) return msg(touch ? '화면을 누르면 바로 출발선으로 가요' : '아무 키나 누르면 바로 출발선으로 가요', 1);
  const all = [{ n: '나', c: lookCol(myLook()), s: S.prog, me: 1, f: S.end ? S.fin : 0 }, ...RV.map(r => ({ n: r.n, c: r.c, s: r.s, f: r.fin }))].sort((a, b) => (a.f && b.f ? a.f - b.f : a.f ? -1 : b.f ? 1 : b.s - a.s)); if (S.t > 3) { const o = S.ord || []; for (let i = 0; i + 1 < all.length; i++) { const a = all[i], b = all[i + 1]; if (!a.f && !b.f && a.s - b.s < 1.8 && o.indexOf(b.n) >= 0 && o.indexOf(b.n) < o.indexOf(a.n)) { all[i] = b; all[i + 1] = a; i++; } } } S.ord = all.map(a => a.n); const k = all.findIndex(a => a.me) + 1;   // 나란히 달릴 때 순위가 깜빡깜빡 바뀌지 않게 함
 
  $('#rank').innerHTML = all.map((a, i) => { const d = (S.prog - a.s) / Math.max(12, S.u); return `<div class="${a.me ? 'me' : ''}"><b>${i + 1}</b><i style="background:${hex(a.c)}"></i><q>${a.n.replace(/[<&]/g, '')}</q><span>${a.me || S.t < 1 ? '' : a.f ? '완주' : (d > 0 ? '+' : '−') + Math.abs(d).toFixed(1) + '초'}</span></div>`; }).join('');
  if (S.t < 3) S.rk = k; else if (k === S.rk) S.rkW = 0; else { S.rkW = S.rkN === k ? S.rkW + .07 : 0; S.rkN = k; if (S.rkW > .9 && !S.end) { toast(k < S.rk ? `${k}등으로 올라섰어요!` : `${k}등으로 밀렸어요`); S.rk = k; S.rkW = 0; } }
  $('#lap').innerHTML = `<span>${LAPS > 1 ? `<small>바퀴</small> ${clamp(S.lap, 1, LAPS)}/${LAPS}` : `<small>남은 거리</small> ${(d => d >= 1000 ? (d / 1000).toFixed(1) + 'km' : Math.round(d / 10) * 10 + 'm')(clamp(LAPS * N - S.prog, 0, LAPS * N))}`}</span><span><small>시간</small> ${fmt(Math.max(0, S.t))}</span>${W0.spot ? `<span class="sp">${W0.spot(S.i)}</span>` : ''}`;
  const c = mapC; c.clearRect(0, 0, 380, 260); c.drawImage(mapBg, 0, 0); const dot = (x, z, r, col) => { c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(...mp(x, z), r, 0, 7); c.fill(); c.stroke(); }; RV.forEach(r => dot(r.g.position.x, r.g.position.z, 8, hex(r.c))); { const [x, y] = mp(S.x, S.z); c.save(); c.translate(x, y); c.rotate(mr ? PI / 2 - S.h : PI - S.h); c.fillStyle = hex(lookCol(myLook())); c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -17); c.lineTo(12, 13); c.lineTo(0, 6); c.lineTo(-12, 13); c.closePath(); c.stroke(); c.fill(); c.restore(); }
  S.trap = !S.end && S.t > 3 && st.drive && !S.jam && (S.u < 1 && (key.up || stick.id !== null) || S.off) ? (S.trap || 0) + .07 : 0; $('#back').classList.toggle('call', S.trap > 3);
  $('#heat').hidden = !st.soft.includes('bear') || !st.drive; $('#heat i').style.width = S.heat * 100 + '%';
  const t = Object.keys(S.said).filter(k => FB[k].tip).map(k => `<div>${FB[k].tip}</div>`).join(''); if ($('#trb').innerHTML !== t) $('#trb').innerHTML = t;
  $('#hud').classList.toggle('done', S.end);
  $('#uturn').hidden = S.end || S.t < 0 || S.wrong <= .4;
  if (S.end) return; if (S.wait) msg('곧 출발해요', 1); else if (S.t < 0) msg(S.t > -3 ? String(Math.ceil(-S.t)) : ''); else if (S.t < 1) msg('출발!'); else if (S.jam > 0) msg('바퀴가 뜨거워서 멈췄어요. 식히는 중', 1); else if (S.wrong > .4) msg(''); else if (S.lap === LAPS && S.lapT && S.t - S.lapT < 2) msg('마지막 바퀴!'); else if (S.t < 6 && S.u < 1 && !key.up && !auto) msg(touch ? '엑셀을 밟아 출발해요' : '↑ 키를 눌러 출발해요', 1); else msg('');
}
/* 피드백 */
function feedback(k) {
  if (S.said[k] || S.pause) return; S.said[k] = 1; S.pause = true; fk = k; const f = FB[k], i = f.at, w = put[i] && !good(i) ? `${i + 1}번 자리에 넣은 부품: ${PART[put[i]]}` : !put[i] ? `${i + 1}번 자리가 비어 있어요.` : `${i + 1}번 자리에 넣은 것: ${PART[put[i]]}`;
  $('#fb h2').textContent = f.h; $('#fb .why').innerHTML = f.w; $('#fb .an').innerHTML = `<b>비유하면</b> ${f.a}`; $('#fb .put').textContent = w; $('#fb2').hidden = !!f.stop;
  $('#chain').innerHTML = SLOT.map((s, j) => `<span class="${j === i ? 'n' : f.stop && j > i ? '' : good(j) && !st.soft.some(q => FB[q].at === j) ? 'y' : ''}">${s.c}</span>`).join('<i>→</i>');
  $('#fb').hidden = false; $('#hud').classList.add('see'); $('#here').textContent = SLOT[i].c + (f.stop || !good(i) ? ' 자리' : ''); xrTo = .1; arcs.visible = k === 'diff'; arcs.scale.x = S.steer >= 0 ? 1 : -1; $('#pa').hidden = $('#pb').hidden = k !== 'diff'; flow.visible = st.fire; tone(0, 0, 0, 0, 0); beep(190, .22); $(f.stop ? '#fb1' : '#fb2').blur?.(); for (const q in key) key[q] = false;
}
const garage = () => { tone(0, 0, 0, 0, 0); openPaint(startRace, goMenu); };
$('#fb1').onclick = $('#fix').onclick = () => { if (GP) return garage(); tone(0, 0, 0, 0, 0); openBuild(true); if (fk) focusSlot(FB[fk].at); fk = null; };
$('#fb2').onclick = () => { $('#fb').hidden = true; $('#hud').classList.remove('see'); S.pause = false; flow.visible = arcs.visible = false; S.cb = 1.2; xrTo = 1; fk = null; };
$('#back').onclick = e => { respawn(); e.currentTarget.blur(); };
function hold(v) { if (live?.on || mode !== 'race' || !S || S.pause || S.end || !!S.hold === v) return; S.hold = v; $('#pause').hidden = !v; if (v) { tone(0, 0, 0, 0, 0); for (const q in key) key[q] = false; stickEnd(); $('#go2').focus({ preventScroll: true }); } }
function goMenu() { if (live?.on && !live.host) { openBuild(true); ctl.enabled = false; xrTo = 1; show('live'); live.draw(); return; } if (trk !== mine0) setTrack(mine0); tone(0, 0, 0, 0, 0); openBuild(true); show('menu'); setFuel(fuel); ctl.enabled = false; xrTo = 1; focusSlot(-1); trackUI(); }
$('#halt').onclick = e => { e.currentTarget.blur(); hold(true); }; $('#go2').onclick = () => hold(false); $('#again').onclick = () => startRace(); $$('.home').forEach(b => { b.onclick = goMenu; });
const full = () => { const d = document, e = d.documentElement; if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else (e.requestFullscreen || e.webkitRequestFullscreen).call(e)?.catch?.(() => { }); }, canFull = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled); $$('.full').forEach(b => { b.hidden = !canFull; b.onclick = e => { full(); e.currentTarget.blur(); }; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { hold(true); AC?.suspend(); } else if (on && AC) AC.resume(); });
function respawn() { if (!S || S.end || S.t < 0 || S.pause || S.hold) return; const p = P[S.i]; S.x = p.x; S.z = p.z; S.h = p.h; S.u = S.w = S.spin = 0; }
/* 결과 */
function finish() {
  if (live?.on) { S.end = true; S.fin = S.t; S.endT = perfT; confetti(); fanfare(); $('#toast').className = ''; msg('완주!'); live.finish(S.t); return; }
  S.end = true; S.fin = S.t; S.endT = perfT; confetti(); fanfare(); $('#toast').className = ''; const rk = 1 + RV.filter(r => r.fin && r.fin <= S.t).length, ok = !st.soft.length, was = Math.min(...Object.values({ g: bests().gas?.t, d: bests().die?.t }).filter(Boolean), 1e9), rec = { t: S.t, a: S.t100 || null, h: S.hillT ? S.hillV / S.hillT * 3.6 : null, ok }; { const b = bests(); if (!b[fuel] || S.t < b[fuel].t) b[fuel] = rec; } try { localStorage.setItem(GK('car-race-best3'), JSON.stringify(best)); } catch { }
  const my = S; setTimeout(() => {
    if (mode !== 'race' || S !== my) return; tone(0, 0, 0, 0, 0); show('result'); if (GP) return podium(rk, was); const o = fuel === 'gas' ? 'die' : 'gas', b = bests(), c = (k, f, low) => { const x = b.gas?.[k], y = b.die?.[k], w = x && y ? (low ? x < y : x > y) ? 0 : 1 : -1; return [x, y].map((v, i) => `<td class="${w === i ? 'w' : ''}">${v ? f(v) : '아직 없음'}</td>`).join(''); };
    $('#res').innerHTML = `<div class="rk r${rk}">${rk}<small>등</small></div><h1>완주했어요!</h1><p class="say">${ok ? '모든 부품이 제자리에서 일했어요.' : `빠진 부품: <b>${st.soft.map(k => k === 'dieMix' ? '알맞은 흡입 기체' : SLOT[FB[k].at].c).join(', ')}</b>. 이 부품까지 갖추면 훨씬 빨라져요.`}<br>${b[o] ? '두 차는 완주 시간이 비슷해요. 대신 잘하는 곳이 달라요. 가솔린은 <b>가속</b>, 디젤은 <b>오르막</b>을 비교해 보세요.' : `이번에는 <b>${FUEL[o].n} 자동차</b>로 달려서 가속과 오르막을 비교해 보세요.`}</p>
    <table><thead><tr><th>가장 좋은 기록</th><th style="color:var(--gas)">가솔린</th><th style="color:var(--die)">디젤</th></tr></thead><tbody><tr class="now"><th>이번 기록 (${LV[level].n})</th><td colspan="2">${fmt(S.fin)}</td></tr><tr><th>완주 시간</th>${c('t', fmt, 1)}</tr><tr><th>출발해서 시속 100km까지</th>${c('a', v => v.toFixed(1) + '초', 1)}</tr><tr><th>오르막 평균 속도</th>${c('h', v => Math.round(v) + ' km/h', 0)}</tr></tbody></table>
    <div class="bs"><button class="btn pri" id="r1">${FUEL[o].n}로 해 보기</button><button class="btn" id="r2">같은 차로 다시 달리기</button><button class="btn" id="r3">부품 바꾸러 가기</button>${ok && rk > 2 && level !== 'e' ? '<button class="btn" id="r4">상대를 쉬움으로 바꿔 달리기</button>' : ''}</div>`; if ($('#r4')) $('#r4').onclick = () => { $('.lv[data-l=e]').click(); startRace(); };
    $('#r1').onclick = () => { setFuel(o); if (ok) { put[0] = put[1] = null; openBuild(true); $('#bhead p').textContent = `공통 부품은 그대로 두었어요. ${FUEL[o].n}에 맞는 1번과 2번만 골라요.`; } else openBuild(false); }; $('#r2').onclick = startRace; $('#r3').onclick = () => openBuild(true);
  }, 3600);
  msg(rk === 1 ? '1등!' : '완주!');
}

/* 경주 전용 게임의 결과: 순위표와 내 최고 기록 */
function podium(rk, was) {
  const all = [{ n: my.n || '나', t: S.fin, c: lookCol(myLook()), me: 1 }, ...RV.map(r => ({ n: r.n, t: r.fin, c: r.c, s: r.s }))].sort((a, b) => a.t && b.t ? a.t - b.t : a.t ? -1 : b.t ? 1 : b.s - a.s), nw = S.fin < was, esc = q => q.replace(/[<&]/g, '');
  $('#res').innerHTML = `<div class="rk r${rk}">${rk}<small>등</small></div><h1>${rk === 1 ? '우승이에요!' : '완주했어요!'}</h1><p class="say">${nw ? was < 1e8 ? `<b class="nw">새 기록!</b> ${(was - S.fin).toFixed(2)}초 빨라졌어요.` : '<b class="nw">첫 기록</b>을 세웠어요.' : `내 최고 기록 <b>${fmt(was)}</b>`}</p>
    <table><tbody>${all.map((a, i) => `<tr class="${a.me ? 'mine' : ''}"><th>${i + 1}</th><td><i style="background:${hex(a.c)}"></i>${esc(a.n)}</td><td>${a.t ? fmt(a.t) : '달리는 중'}</td></tr>`).join('')}</tbody></table>
    <div class="bs"><button class="btn pri" id="r1">다시 달리기</button><button class="btn" id="r2">차 바꾸기</button><button class="btn" id="r3">트랙 바꾸기</button>${rk > 2 && level !== 'e' ? '<button class="btn" id="r4">상대를 쉬움으로 바꿔 달리기</button>' : ''}</div>`;
  $('#r1').onclick = startRace; $('#r2').onclick = garage; $('#r3').onclick = goMenu; if ($('#r4')) $('#r4').onclick = () => { $('.lv[data-l=e]').click(); startRace(); };
}

/* ═════════ 소리 ═════════ */
let AC = null, on = true, A = {};
/* 브라우저는 첫 클릭이나 키 입력 뒤에만 소리를 허락하므로 그때 켬 */
const sndLabel = () => { $('#snd').textContent = on ? '🔊 소리 켜짐' : '🔇 소리 꺼짐'; $('#snd').classList.toggle('off', !on); $('#snd').setAttribute('aria-pressed', on); }; sndLabel();
function sndOn() { if (!AC) initAudio(); if (AC.state !== 'running') AC.resume(); A.out.gain.setTargetAtTime(on ? .8 : 0, AC.currentTime, .05); }
const chime = () => [659, 988].forEach((f, i) => setTimeout(() => beep(f, .25, .3, 'triangle'), 90 + i * 110));
for (const ev of ['click', 'keydown']) addEventListener(ev, e => { if (!on || e.target.closest?.('#snd') || (AC && AC.state === 'running')) return; const first = !AC; sndOn(); if (first) chime(); }, true);
$('#snd').onclick = e => { on = !on; sndLabel(); if (on) { sndOn(); chime(); } else if (AC) A.out.gain.setTargetAtTime(0, AC.currentTime, .05); e.currentTarget.blur(); };
function initAudio() {
  AC = new (window.AudioContext || window.webkitAudioContext)(); const gain = (v, to) => { const g = AC.createGain(); g.gain.value = v; g.connect(to); return g; }, out = A.out = gain(0, AC.destination), cmp = AC.createDynamicsCompressor(); cmp.connect(out);
  const ws = AC.createWaveShaper(), cu = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = i / 256 - 1; cu[i] = Math.tanh(x * 2.6); } ws.curve = cu; const lp = A.lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.4; A.eng = gain(0, cmp); ws.connect(lp); { const h = AC.createBiquadFilter(), p = AC.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = 110; p.type = 'peaking'; p.frequency.value = 520; p.Q.value = .8; p.gain.value = 9; lp.connect(h); h.connect(p); p.connect(A.eng); } A.o = [['sawtooth', 1, .5], ['square', .5, .34], ['sawtooth', 1.505, .16], ['triangle', .25, .4]].map(([t, k, v]) => { const o = AC.createOscillator(); o.type = t; o.connect(gain(v, ws)); o.start(); o.k = k; return o; });
  const b = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; A.noise = b; const ns = (type, f, q) => { const n = AC.createBufferSource(); n.buffer = b; n.loop = true; const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = gain(0, cmp); n.connect(fl); fl.connect(g); n.start(); g.f = fl; return g; }; A.skid = ns('bandpass', 1250, 5); A.wind = ns('lowpass', 520, .4); A.dirt = ns('lowpass', 190, 1); A.clat = ns('bandpass', 2300, 2); const lfo = AC.createOscillator(); lfo.type = 'square'; A.lfo = lfo; A.lg = gain(0, A.clat.gain); lfo.connect(A.lg); lfo.start();
}
function tone(rev, thr, sq, u, dirt) { if (!on || !AC) return; const t = AC.currentTime, f = Math.max(12, rev / 30), d = fuel === 'die'; A.o.forEach(o => o.frequency.setTargetAtTime(f * o.k, t, .03)); A.lp.frequency.setTargetAtTime((d ? 240 : 320) + rev * (d ? .22 : .3) * (.55 + thr * .7), t, .05); A.eng.gain.setTargetAtTime(rev > 80 ? .16 + thr * .17 : 0, t, .05); A.lfo.frequency.setTargetAtTime(f, t, .03); A.lg.gain.setTargetAtTime(d && rev > 80 ? .02 + thr * .02 : 0, t, .05); A.skid.gain.setTargetAtTime(sq ? .3 : 0, t, .05); A.wind.gain.setTargetAtTime(clamp(u / 42) ** 2 * .34, t, .1); A.dirt.gain.setTargetAtTime(dirt && u > 3 ? .7 : 0, t, .05); }
function beep(f, l, v = .16, ty = 'sine') { if (!on || !AC) return; const o = AC.createOscillator(), g = AC.createGain(); o.type = ty; o.frequency.value = f; g.gain.setValueAtTime(v, AC.currentTime); g.gain.exponentialRampToValueAtTime(.001, AC.currentTime + l); o.connect(g); g.connect(A.out); o.start(); o.stop(AC.currentTime + l); }
function hiss(f, l, v, ty = 'lowpass') { if (!on || !AC) return; const n = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain(); n.buffer = A.noise; fl.type = ty; fl.frequency.value = f; g.gain.setValueAtTime(v, AC.currentTime); g.gain.exponentialRampToValueAtTime(.001, AC.currentTime + l); n.connect(fl); fl.connect(g); g.connect(A.out); n.start(); n.stop(AC.currentTime + l); }
const thud = k => { hiss(300, .35, clamp(k * .09, .2, 1)); beep(70, .25, .5, 'triangle'); }, shiftSnd = () => hiss(900, .09, .14, 'bandpass'), clunk = () => { hiss(1500, .07, .4, 'bandpass'); beep(210, .12, .3, 'triangle'); beep(880, .16, .06); }, fanfare = () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, .5, .2, 'triangle'), i * 140));

/* ═════════ 조작 ═════════ */
const KM = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
addEventListener('keydown', e => { if (mode !== 'race' || S.hold) return; if (KM[e.code]) { key[KM[e.code]] = true; e.preventDefault(); } if (e.code === 'KeyR') respawn(); });
addEventListener('keyup', e => { if (KM[e.code]) key[KM[e.code]] = false; }); addEventListener('blur', () => { for (const k in key) key[k] = false; });
/* 태블릿: 가상 패드(밀기) 또는 좌우 단추, 가속과 브레이크 */
const CT = { kb: '키보드', stick: '가상 스틱', keys: '방향 버튼' }; let picked = false;          // picked: 직접 골랐으면 자동으로 바꾸지 않음
const setTouch = v => { touch = v; document.body.classList.toggle('touch', v); };
addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !touch && !picked) setCtl(mode === 'race' && S ? S.cam === 1 ? 'keys' : 'stick' : padMode); }, true); addEventListener('keydown', e => { if (KM[e.code] && touch && !picked) setCtl('kb'); }, true);
addEventListener('gesturestart', e => e.preventDefault()); $('#pad').addEventListener('contextmenu', e => e.preventDefault()); $('#pad').addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
const zone = $('#zone'), base = $('#stick'), knob = $('#stick i'); let padMode = 'stick', hinted = 0;
function padHint() { $('#hint').textContent = S && S.cam ? '좌우로 밀기' : '가고 싶은 쪽으로 밀기'; $('#hint').hidden = hinted > 2; }
/* 가상 스틱은 내려다보는 시점, 방향 버튼은 차 뒤에서 보는 시점과 짝 */
function applyPad() { const m = mode === 'race' && S ? S.cam === 1 ? 'keys' : 'stick' : padMode; if ($('#pad').className === m) return; $('#pad').className = m; key.left = key.right = false; stickEnd(); }
function setCtl(m) { setTouch(m !== 'kb'); if (m !== 'kb') { padMode = m; const c = +(m === 'keys'); if (mode === 'race' && S && S.cam !== c) { S.cam = c; S.cb = 0; camSet = false; } } applyPad(); $('#ctl').textContent = '조작: ' + CT[m]; $$('.ct').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === m)); for (const q in key) key[q] = false; stickEnd(); padHint(); }
const pick = m => { picked = true; try { localStorage.setItem(GK('car-race-ctl'), m); } catch { } setCtl(m); };
function stickEnd() { stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; base.style.transform = ''; base.classList.remove('on'); }
function stickMove(e) { const r = base.offsetWidth * .36; let x = e.clientX - stick.ox, y = e.clientY - stick.oy; const d = Math.hypot(x, y); if (d > r) { x *= r / d; y *= r / d; } stick.x = x / r; stick.y = -y / r; knob.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
zone.addEventListener('pointerdown', e => { if (stick.id !== null) return; e.preventDefault(); zone.setPointerCapture(e.pointerId); const b = base.getBoundingClientRect(); stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; base.style.transform = `translate(${(e.clientX - b.left - b.width / 2).toFixed(1)}px,${(e.clientY - b.top - b.height / 2).toFixed(1)}px)`; base.classList.add('on'); hinted++; });
zone.addEventListener('pointermove', e => { if (e.pointerId === stick.id) stickMove(e); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(t, e => { if (e.pointerId === stick.id) { stickEnd(); padHint(); } });
$('#ctl').onclick = e => { pick(!touch ? 'stick' : padMode === 'stick' ? 'keys' : 'kb'); e.currentTarget.blur(); }; $$('.ct').forEach(b => { b.onclick = () => pick(b.dataset.c); }); { let m = null; try { m = localStorage.getItem(GK('car-race-ctl')); } catch { } if (CT[m] && !TAB) pick(m); else setCtl(touch ? 'stick' : 'kb'); } addEventListener('blur', () => { stickEnd(); for (const q in key) key[q] = false; });
$$('.p').forEach(b => { const k = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); key[k] = true; b.classList.add('on'); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { key[k] = false; b.classList.remove('on'); }); b.addEventListener('contextmenu', e => e.preventDefault()); });

/* ═════════ 매 순간 ═════════ */
function size() { if (innerWidth === W && innerHeight === H) return; W = innerWidth; H = innerHeight; ren.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
const cp = V(0, 0, 0), ct = V(0, 0, 0), pv = V(0, 0, 0), look = V(0, 0, 0), up = V(0, 1, 0); let shotN = -1; const ISO = V(-1, 1.12, 1).normalize(), la = V(0, 0, 0);
function offset(x, y) { cam.setViewOffset(W, H, x, y, W, H); }
const place2 = (el, v) => { pv.copy(v).applyMatrix4(car.matrixWorld).project(cam); const lim = W > 620 ? W - $('#fb').offsetWidth : W; el.style.transform = `translate(-50%,-50%) translate(${clamp((pv.x + 1) / 2 * W, 80, lim - 90).toFixed(1)}px,${clamp((1 - pv.y) / 2 * H, 30, H - 30).toFixed(1)}px)`; };
/* 내려다볼 때 내 차 위에 뜨는 화살표 */
const pin = add(car, weld([B(.38, .62, .3, 0xffd23f, 0, .82), B(1.3, .2, .3, 0xffd23f, 0, .42), B(.96, .2, .3, 0xffd23f, 0, .22), B(.62, .2, .3, 0xffd23f, 0, .02), B(.28, .2, .3, 0xffd23f, 0, -.18)]), new THREE.MeshBasicMaterial({ vertexColors: true })); pin.visible = false;
let gateO = 1;
function raceCam(dt) {
  pin.visible = S.cam === 0 && !S.pause && !S.end && S.t > -3.7; if (pin.visible) { pin.position.y = 2.75 + Math.sin(perfT * 5) * .16; pin.rotation.y = -PI / 4 - S.h; }
  const gp = P[START], gd = Math.hypot(S.x - gp.x, S.z - gp.z); gateO = damp(gateO, S.cam === 0 && !S.pause && !S.end && S.t > -3.7 && gd < 24 ? .3 : 1, 7, dt); gate.forEach(m => { m.opacity = gateO; m.depthWrite = gateO > .9; });
  const sn0 = Math.sin(S.h), cs0 = Math.cos(S.h); cam.near = S.pause || S.end || S.cb > 0 ? clamp(cam.position.distanceTo(car.position) * .12, .12, 8) : S.cam || S.t < -3.7 ? .3 : 8; clouds.visible = S.cam === 1 && !S.pause && !S.end;
  if (S.pause) {                                                  // 차 속 들여다보기
    const i = FB[fk].at, a = perfT * .12, l = POS[i], x = l.x * .5, z = l.z * .85, dif = fk === 'diff', side = i >= 8 ? -.75 : .35; ct.set(S.x + cs0 * x + sn0 * z, S.y + (dif ? .15 : .5), S.z - sn0 * x + cs0 * z); const ang = dif ? S.h + PI - .5 * arcs.scale.x + Math.sin(a * 2) * .15 : S.h + 1.25 - side + Math.sin(a * 3) * .18, ds = dif ? 4.3 : 3.1; cp.set(ct.x + Math.sin(ang) * ds, S.y + (dif ? 3.1 : 1.75), ct.z + Math.cos(ang) * ds); const k = 1 - Math.exp(-3.2 * dt); cam.position.lerp(cp, k); look.lerp(ct, k); cam.lookAt(look); cam.fov = damp(cam.fov, 42, 3, dt); if (W > 620) offset($('#fb').offsetWidth / 2, 0); else offset(0, H * .3); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); car.updateMatrixWorld(true); flowTick(i, !FB[fk].stop);
    pv.copy(POS[i]); if (i < 9) pv.y += .16; pv.applyMatrix4(inner.matrixWorld).project(cam); $('#here').style.transform = `translate(-50%,-100%) translate(${clamp((pv.x + 1) / 2 * W, 75, (W > 620 ? W - $('#fb').offsetWidth : W) - 85).toFixed(1)}px,${((1 - pv.y) / 2 * H - 14).toFixed(1)}px)`; if (dif) { const e = arcs.scale.x, q = (r, th) => V(e * (ARC - r * Math.cos(th)), .1, -1.35 + r * Math.sin(th)); place2($('#pa'), q(ARC + 1.5, .2)); place2($('#pb'), q(ARC - 1.75, .24)); } RV.forEach(r => { r.g.visible = r.g.position.distanceTo(car.position) > 9; }); return;
  }
  if (S.t < -3.7) {                                               // 경주 전 소개
    const a = S.t + 9.2, n = a < 2.9 ? 0 : 1; if (n === 0) { const k = ease(clamp(a / 2.9)), f = START + 96 - k * 70, i = Math.floor(f), u = f - i, p = P[i % N], q2 = P[(i + 1) % N], w = mix(-14, -5, k); cam.position.set(mix(p.x + p.tz * w, q2.x + q2.tz * w, u), mix(17, 6.5, k), mix(p.z - p.tx * w, q2.z - q2.tx * w, u)); const q = P[START]; cam.lookAt(q.x, 2.2, q.z); cam.fov = 48; } else { const k = clamp((a - 2.9) / 2.6), th = S.h + mix(.75, -.55, ease(k)); cam.position.set(S.x + Math.sin(th) * 5.4, S.y + mix(.55, 1.25, k), S.z + Math.cos(th) * 5.4); cam.lookAt(S.x, S.y + .55, S.z); cam.fov = 40; } cam.clearViewOffset(); cam.updateProjectionMatrix(); camSet = false; return;
  }
  if (S.end) { const a = perfT - S.endT; if (a > 1.2) { const th = S.h + 1.5 - a * .16; cp.set(S.x + Math.sin(th) * 8, S.y + 2.6, S.z + Math.cos(th) * 8); ct.set(S.x, S.y + .55, S.z); const k = S.cut ? 1 - Math.exp(-6 * dt) : 1; if (!S.cut) { S.cut = 1; cam.fov = 42; } cam.position.lerp(cp, k); look.lerp(ct, k); cam.lookAt(look); if (mode === 'result' && W > 900) { S.ro = damp(S.ro || 0, W * .22, 3, dt); offset(S.ro, 0); } cam.updateProjectionMatrix(); return; } }
  if (S.cam === 0) {                                              // 블록 시점: 비스듬히 내려다보기
    const l = clamp(Math.abs(S.u) * .42, 0, 13) * clamp(cam.aspect * .62, .15, 1) * (touch ? .7 : 1); if (!camSet) la.set(sn0 * l, 0, cs0 * l); la.x = damp(la.x, sn0 * l, 2.2, dt); la.z = damp(la.z, cs0 * l, 2.2, dt); const dz = (cam.aspect < .8 ? 100 : 76) + S.u * .6; ct.set(S.x + la.x, S.y + .5, S.z + la.z); cp.copy(ISO).multiplyScalar(dz).add(ct); if (!camSet) { cam.position.copy(cp); look.copy(ct); camSet = true; cam.fov = 17; } S.cb = Math.max(0, (S.cb ?? 0) - dt); const k = S.cb > 0 ? 1 - Math.exp(-(4 + (1.2 - S.cb) * 45) * dt) : 1; cam.position.lerp(cp, k); look.lerp(ct, k); S.shake = Math.max(0, S.shake - dt * 2.2); const sh = S.shake * .5; cam.position.y += Math.sin(perfT * 70) * sh; cam.position.x += Math.sin(perfT * 57) * sh; cam.lookAt(look); cam.fov = damp(cam.fov, 17, 5, dt); cam.clearViewOffset(); cam.updateProjectionMatrix(); S.ch = S.h; return;
  }
  if (!camSet) S.ch = S.h; let q = S.h - S.ch; q = Math.atan2(Math.sin(q), Math.cos(q)); S.ch += q * (1 - Math.exp(-5.5 * dt)); const vs = clamp(S.u / 40), m = S.cam, dh = m === 2 ? S.h : S.ch, sn = Math.sin(dh), cs = Math.cos(dh), d = m === 2 ? -.35 : (m === 1 ? GP ? 6.1 : 8 : 6.3) + vs * 1.3, hh = m === 2 ? 1.12 : (m === 1 ? GP ? 2.0 : 3 : 2.45) + Math.max(0, S.pit) * 3;
  cp.set(S.x - sn * d, S.y + hh, S.z - cs * d); ct.set(S.x + sn * 7, S.y + (m === 2 ? .9 : 1.0) - S.pit * (m === 2 ? 7 : 5), S.z + cs * 7); shell.visible = m !== 2 || xr < .9;
  if (!camSet) { cam.position.copy(cp); look.copy(ct); camSet = true; cam.fov = (cam.aspect < .8 ? 68 : 55) + vs * 16; } S.cb = Math.max(0, (S.cb ?? 0) - dt); const k = S.cb > 0 ? 1 - Math.exp(-(5 + (1.2 - S.cb) * 45) * dt) : 1; cam.position.lerp(cp, k); look.lerp(ct, k); S.shake = Math.max(0, S.shake - dt * 2.2); const sh = S.shake * .16 + (S.rum ? .018 : S.off && S.u > 5 ? .02 : 0) + vs * vs * .006; cam.position.x += Math.sin(perfT * 61) * sh; cam.position.y += Math.sin(perfT * 73) * sh; up.set(Math.cos(S.ch) * -S.roll * .22, 1, Math.sin(S.ch) * S.roll * .22); cam.up.copy(up); cam.lookAt(look); cam.up.set(0, 1, 0); cam.fov = damp(cam.fov, (cam.aspect < .8 ? 68 : 55) + vs * 16, 4, dt); cam.clearViewOffset(); cam.updateProjectionMatrix();
}
let beepN = 9, pdist = 6.3, pdrag = false; cv.addEventListener('pointerdown', e => { if (mode !== 'paint') return; pdrag = true; pgo = null; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', e => { if (pdrag) pang -= e.movementX * .009; }); for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => { pdrag = false; });
function tick(dt, drawIt = true, real = 0) {
  size(); perfT += dt; tickDt = dt; xray(dt);
  if (qAuto && real) autoQ(real * 1000);
  if (mode === 'menu' || mode === 'live' && !live.host) { cam.near = .12; cam.position.set(Math.sin(perfT * .16 + .7) * 6.6, 1.55, Math.cos(perfT * .16 + .7) * 6.6); cam.lookAt(0, .5, 0); offset(0, H * (cam.aspect < .8 ? .3 : .2)); cam.fov = cam.aspect < .8 ? 58 : 40; cam.updateProjectionMatrix(); parts(dt, IDLE, 0, 0); if (drawIt) draw3(G); return; }
  if (mode === 'paint') {                                          // 꾸미기: 차가 천천히 돌고, 번호판을 쓸 때는 뒤를 보여 줌
    const wide = W > H, fw = wide ? W - $('#pform').offsetWidth : W, fh = wide ? H : H - $('#pform').offsetHeight; if (pgo !== null) { let e = pgo - pang; e = Math.atan2(Math.sin(e), Math.cos(e)); pang += e * (1 - Math.exp(-5 * dt)); if (pgo !== REAR && Math.abs(e) < .02) pgo = null; } else if (!pdrag) pang += dt * .3;
    if (pend.length && drawIt) { const [i, l] = pend.shift(), c = $$('#pk canvas')[i]; if (c) thumb(c, l); }
    /* 남은 자리에 차가 꽉 차게: 옆모습은 길고 뒷모습은 좁음 */
    const tan = Math.tan(17 * PI / 180), ln = Math.abs(Math.sin(pang)) * 4.7 + Math.abs(Math.cos(pang)) * 2.3, d = clamp(Math.max(ln / 2 / (tan * fw / H) * 1.12 + 1.75, 1.7 / (tan * fh / H) + 1.2), 4.2, 17); pdist = damp(pdist, d, 5, dt);
    cam.near = Math.max(.12, Math.min(pdist * .48, pdist - 2.9)); cam.fov = 34; cam.position.set(Math.sin(pang) * pdist, .75 + pdist * .27, Math.cos(pang) * pdist); cam.lookAt(0, .78, 0); offset(wide ? (W - fw) / 2 : 0, wide ? 0 : (H - fh) / 2); cam.updateProjectionMatrix(); parts(dt, IDLE, 0, 0); if (drawIt) draw3(G); return;
  }
  if (mode === 'build') {
    st = judge(); parts(dt, st, st.piston ? 5 : 0, st.drive ? 3 : 0);
    slotG.forEach(g => { if (g.t !== undefined && g.t < 1) { g.t = Math.min(1, g.t + dt * 2.6); g.position.y = (1 - ease(g.t)) * .7; } });
    ctl.target.lerp(tgt, 1 - Math.exp(-4 * dt)); const fit = W > 620 ? clamp(5.4 / (.768 * (W - $('#slots').offsetWidth) / H), 5.9, 9) : 8.8, d = (far < 1 ? 5.9 : fit) * far, o = cam.position.clone().sub(ctl.target); if (!ctlUse) o.setLength(damp(o.length(), d, 4, dt)); cam.position.copy(ctl.target).add(o); ctl.update();
    if (W > 620) offset(W > 900 ? 196 : 160, H * (W > 900 ? .13 : .12)); else offset(0, H * .36); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    $$('.mk').forEach((e, i) => { pv.copy(MKP[i]).project(cam); e.style.transform = `translate(${((pv.x + 1) / 2 * W).toFixed(1)}px,${((1 - pv.y) / 2 * H).toFixed(1)}px)`; });
    if (drawIt) { draw3(G); if (pvm) { pvm.rotation.y = perfT * .9; pvm.rotation.x = .3; const r = $('#prev i').getBoundingClientRect(); if (r.width) { pvc.aspect = r.width / r.height; pvc.position.set(0, .35, 4.35); pvc.lookAt(0, 0, 0); pvc.updateProjectionMatrix(); ren.setScissorTest(true); ren.setViewport(r.left, H - r.bottom, r.width, r.height); ren.setScissor(r.left, H - r.bottom, r.width, r.height); ren.render(PV, pvc); ren.setScissorTest(false); ren.setViewport(0, 0, W, H); } } } return;
  }
  if (mode === 'live') { live.hostTick(dt); W3.worldTick(perfT, dt, live.cars()); sandy(live.cars(), dt); fxTick(dt); GX?.drive(live.cars().map(r => ({ g: r.g, h: r.h || 0, u: r.u || 0 })), dt, spray); (GX?.sunAt || W3.aimSun)(HV.x, HV.y, HV.z); if (drawIt) draw3(R); return; }
  /* 경주 */
  if (S.hold) { if (drawIt) draw3(R); return; }
  if (!S.pause) {
    if (live?.on) live.tick(dt); if (S.wait) S.t = -3.65; else S.t += dt; const n = Math.max(1, Math.ceil(dt / .0125)); for (let i = 0; i < n && !S.pause; i++) { drive(dt / n); rivals(dt / n); collide(); } const l = clamp(Math.floor(S.prog / N) + 1, 1, 99); if (l > S.lap) { S.lap = l; S.lapT = S.t; if (S.prog >= LAPS * N && !S.end) finish(); else if (!S.end) toast(`${l - 1}바퀴 ${fmt(S.t)}`); }
    const lit = S.t < -3 || S.t >= 0 ? 0 : S.t < -2 ? 1 : S.t < -1 ? 3 : 5; lights.forEach((m, i) => { const g = S.t >= 0 && S.t < 4; m.emissive.setHex(g ? 0x19ff5a : 0xff1a10); m.emissiveIntensity = g || i < lit ? 5 : 0; }); if (lit !== beepN) { if (lit > 0) beep(440, .22, .25, 'square'); else if (S.t >= 0 && S.t < 1) beep(880, .7, .28, 'square'); beepN = lit; }
    if (!S.pause) hud(dt);
  } else parts(dt, st, st.piston || st.fire ? 5 : 0, st.drive ? 4 : 0);
  { const cs = S.pause ? [] : [{ g: car, h: S.h, u: S.u }, ...RV]; W3.worldTick(perfT, dt, cs); sandy(cs, dt); if (W0.coneHit && !S.pause) thud(1.6); } fxTick(dt); if (!S.pause) RV.forEach(r => { r.g.visible = true; }); raceCam(dt); if (S.cam !== 2 || S.pause || S.end) shell.visible = true;
  /* 뒤에 바짝 붙어 내 차를 가리는 상대는 그동안만 감춤 */
  if (GP && S.cam === 1 && !S.end && !S.pause && S.t > -3.7) { const sn = Math.sin(S.h), cs = Math.cos(S.h); RV.forEach(r => { const dx = r.g.position.x - S.x, dz = r.g.position.z - S.z, b = -(dx * sn + dz * cs), a = Math.abs(dx * cs - dz * sn), w = r.hid ? .35 : 0; r.hid = b > 3 - w && b < 10.6 + w && a < 1.75 + w; r.g.visible = !r.hid; }); }
  if (GX) { GX.drive(S.pause ? [] : [{ g: car, h: S.h, u: S.u, i: S.i }, ...RV], dt, spray); GX.head(car, S.h, 3.6, S.pit); }
  (GX?.sunAt || W3.aimSun)(S.x + Math.sin(S.h) * (GP ? 30 : 14), S.y, S.z + Math.cos(S.h) * (GP ? 30 : 14)); if (drawIt) draw3(R);
}
const IDLE = { fire: false, piston: false, crank: false, drive: false, spark: false }; let ctlUse = false; ctl.addEventListener('start', () => { ctlUse = true; }); ctl.addEventListener('end', () => { setTimeout(() => { ctlUse = false; }, 1500); }); cv.addEventListener('wheel', () => { ctlUse = true; });
const nextCam = () => { if (!S || S.pause || S.end || S.hold) return; S.cam = (S.cam + 1) % 2; S.cb = 0; camSet = false; frT.length = 0; frSkip = 30; if (touch) setCtl(S.cam === 1 ? 'keys' : 'stick'); else applyPad(); padHint(); }; const skip = () => { if (mode === 'race' && S && S.t > -8.7 && S.t < -3.7) S.t = -3.69; }; addEventListener('keydown', e => { if (mode !== 'race') return; if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) return hold(!S.hold); if (S.hold) return; skip(); if (e.code === 'KeyC' && !e.repeat) nextCam(); }); addEventListener('pointerdown', e => { if (!e.target.closest('.btn')) skip(); }); $('#view').onclick = e => { nextCam(); e.currentTarget.blur(); };
setQ(2, touch ? 1 : 0); if (GP) gqStart(); skin(GP ? my.f || 'gas' : 'gas', true); G.add(car); xrTo = xr = 1; show('menu'); let last = 0;
/* 셰이더를 미리 준비: 차고는 지금, 트랙은 메뉴와 조립 화면이 떠 있는 동안 */
ren.debug.checkShaderErrors = false;
const see2 = on => [...shellM, ...wheelM].forEach(m => seeThrough(m, on)); const pre = (o, scene) => { const p = [true, false].map(t => { see2(t); return ren.compileAsync(o, cam, scene); }); see2(xr < .98); return Promise.all(p); };
if (!GP) await pre(G, G); else { await W3.ready(); size(); GX.stage.add(car); await GX.warm(cam, W, H, ladI); }
/* 반 대회 (live.js)에 내어 주는 기능 */
const HV = V(0, 0, 0), FULL = f => [f === 'gas' ? 'mix' : 'air', f === 'gas' ? 'plug' : 'inj', 'piston', 'rod', 'crank', 'fly', 'gear', 'shaft', 'diff', 'bear'];
const lampSet = t => { const n = t < -3 || t >= 0 ? 0 : t < -2 ? 1 : t < -1 ? 3 : 5; lights.forEach((m, i) => { const g = t >= 0 && t < 4; m.emissive.setHex(g ? 0x19ff5a : 0xff1a10); m.emissiveIntensity = g || i < n ? 5 : 0; }); if (n !== beepN) { if (n > 0) beep(440, .22, .25, 'square'); else if (t >= 0 && t < 1) beep(880, .7, .28, 'square'); beepN = n; } };
live = Live({ spot: t => t && W0.spot ? W0.spot(((START + Math.round(t.s)) % N + N) % N) : '', reset: () => W0.reset?.(), $, $$, trackNow: () => ({ P, N, START, LAPS, EDGE }), trk: () => trk, TRACKS: W3.TRACKS, setTrack, pickTrack, R, CFG: window.PQ_CONFIG, FB, judge, rival, seat, pairs, focusSlot, openBuild, show, skin, fuel: () => fuel, mode: () => mode, S: () => S, home: () => { goMenu(); }, release: () => { }, goLabel: draw, lamps: lampSet,
  undress: () => skin(fuel || 'gas', true), paint: openPaint, look: f => myLook(f), okLook, fitLook, randLook: f => `${KINDS[f][Math.random() * 4 | 0]}${(Math.random() * 12 | 0).toString(12)}${Math.random() * 4 | 0}`, lookCol, setFuelName: f => { fuel = f; },
  startOnline(f, list, s0, l0) { skin(f); put = FULL(f); put.forEach((id, i) => mount(i, id)); setRV(list); startRace(); const i = (START + s0 + N) % N, p = P[i]; Object.assign(S, { x: p.x + p.tz * l0, z: p.z - p.tx * l0, h: p.h, i, prog: s0, lat: l0, t: -3.65, wait: true, rk: list.length + 1 }); $('#hud').classList.remove('intro'); },
  leaveOnline() { tone(0, 0, 0, 0, 0); cfM.visible = false; setRV(BOTS); G.add(car); car.position.set(0, .03, 0); car.rotation.set(0, 0, 0); shell.position.set(0, 0, 0); shell.rotation.set(0, 0, 0); inner.rotation.set(0, 0, 0); pin.visible = false; for (const q in key) key[q] = false; stickEnd(); xrTo = 1; ctl.enabled = false; },
  hostScene(v) { if (v) { setRV([]); G.add(car); pin.visible = false; } else { cfM.visible = false; setRV(BOTS); gate.forEach(m => { m.opacity = 1; m.depthWrite = true; }); } },
  view(p, l, fov, near) { cam.near = near; cam.fov = fov; cam.position.copy(p); cam.lookAt(l); cam.clearViewOffset(); cam.updateProjectionMatrix(); HV.copy(l); clouds.visible = near < 5; const o = near < 5 ? 1 : .35; gate.forEach(m => { m.opacity = o; m.depthWrite = o > .9; }); },
  party(p) { car.position.copy(p); confetti(); fanfare(); }, calm() { cfM.visible = false; },
  map(cv2, dots) { const c = cv2.getContext('2d'), k = cv2.width / 380; c.setTransform(k, 0, 0, k, 0, (cv2.height - 260 * k) / 2); c.clearRect(0, -40, 380, 340); c.drawImage(mapBg, 0, 0); c.textAlign = 'center'; c.font = '800 15px ' + FONT; [...dots].reverse().forEach(([x, z, col, n]) => { const [a, b] = mp(x, z); c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(a, b, 8, 0, 7); c.fill(); c.stroke(); }); const done = []; dots.forEach(([x, z, col, n]) => { const [a, b] = mp(x, z); if (done.some(q => Math.abs(q[0] - a) < 46 && Math.abs(q[1] - b) < 17)) return; done.push([a, b]); c.strokeStyle = 'rgba(10,15,26,.95)'; c.lineWidth = 4; c.strokeText(n, a, b - 13); c.fillStyle = '#fff'; c.fillText(n, a, b - 13); }); },
});
if (GP) { $('#gogo').onclick = startRace; $('#gocar').onclick = garage; }
$('#lvj').onclick = () => live.enter(); $('#lvh').onclick = () => live.hostOpen();
let warm = 0; (async () => { await new Promise(q => setTimeout(q, 300)); if (GP) { warm = 1; return; } await Promise.all([pre(R, R), pre(car, R)]); if (mode === 'race') return; const c = new THREE.PerspectiveCamera(75, 1, 1, 3200), t = new THREE.WebGLRenderTarget(32, 32); c.position.set(-40, 420, 420); c.lookAt(-40, 0, 90); ren.setRenderTarget(t); ren.render(R, c); ren.setRenderTarget(null); warm = 1; })();
window.__ok = true; $('#load').remove(); window.__g = { real: GX, FUEL, tick, startRace, openBuild, setFuel, place, feedback, setQ(q) { qAuto = false; setQ(q); }, set put(v) { put = v; put.forEach((id, i) => mount(i, id)); draw(); }, get S() { return S; }, get st() { return st; }, set auto(v) { auto = v; }, set level(v) { level = v; }, get mode() { return mode; }, get level() { return level; }, hold, get qual() { return qual; }, get lad() { return ladI; }, stick, key, BEST: best, get warm() { return warm; }, info: ren.info, cam, get PT() { return P; }, get trk() { return trk; }, setTrack, ren, get W() { return W0; }, scene: R, sunAt(l) { W3.aimSun(...l); sun.target.updateMatrixWorld(); sun.updateMatrixWorld(); }, hit, get RV() { return RV; }, live, get N() { return N; }, get H0() { return H0; }, paint: openPaint, get my() { return my; }, get car() { return car; }, stop: () => ren.setAnimationLoop(null), run(sec, f = 60) { for (let i = 0; i < sec * f; i++) tick(1 / f, false); tick(1 / f); } };
live.boot();
/* 새 버전이 올라오면 처음 화면에 있을 때 저절로 새로고침 (만들기, 경주, 대회 중에는 기다림) */
{ const F = ['index.html', 'game.js', 'live.js', 'car.js', 'world.js', 'base.js', 'island.js', 'hwajeong.js', 'hjmap.js', 'core.js', 'net.js', 'style.css', ...(GP ? ['../racing/index.html', ...['gfx', 'world', 'cars', 'cars2', 'fx', 'post', 'real'].map(f => '../racing/real/' + f + '.js')] : [])], sig = async () => { const t = await Promise.all(F.map(async f => { const r = await fetch('/race/' + f, { method: 'HEAD', cache: 'no-store' }); return r.ok ? r.headers.get('etag') : null; })); return t.every(Boolean) ? t.join() : null; };
  let v0 = null, due = false, last = 0; const idle = () => mode === 'menu' && !live.on;
  const check = async () => { if (Date.now() - last < 20000) return; last = Date.now(); try { const v = await sig(); if (!v) return; if (!v0) v0 = v; else if (v !== v0) due = true; } catch { } if (due && idle()) location.reload(); };
  check(); setInterval(() => { if (due && idle()) location.reload(); }, 1500); setInterval(check, 240000); document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); }); addEventListener('focus', check); }
ren.setAnimationLoop(t => { const r = (t - last) / 1000, dt = Math.min(.1, r); last = t; tick(dt, true, r); });
