import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = t => t * t * (3 - 2 * t);
const damp = (a, b, k, dt) => mix(a, b, 1 - Math.exp(-k * dt));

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
  gas: { n: '가솔린', acc: 10.5, top: 41, hill: 16.5, color: 0xff7a2e },
  die: { n: '디젤', acc: 7.4, top: 37.5, hill: 1.6, color: 0x1fa892 },
};

/* ═════════ 3D 기본 ═════════ */
const cv = $('#cv'), ren = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
ren.setPixelRatio(Math.min(devicePixelRatio, 1.75)); ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.02; ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
const env = new THREE.PMREMGenerator(ren).fromScene(new RoomEnvironment(), .04).texture;
const cam = new THREE.PerspectiveCamera(42, 1, .1, 1400), ctl = new OrbitControls(cam, cv); ctl.enablePan = false; ctl.enableDamping = true; ctl.minDistance = 1.6; ctl.maxDistance = 9; ctl.maxPolarAngle = PI * .49;
const mat = (c, m = 0, r = .6, o = {}) => new THREE.MeshStandardMaterial({ color: c, metalness: m, roughness: r, envMapIntensity: m > .3 ? 1.1 : .5, ...o });
const glow = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...o });
const add = (p, g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
const box = (p, w, h, d, m, x, y, z, r = 0) => add(p, r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d), m, x, y, z);
const cylZ = (p, r, l, m, x = 0, y = 0, z = 0, r2 = r, s = 28) => { const o = add(p, new THREE.CylinderGeometry(r, r2, l, s), m, x, y, z); o.rotation.x = PI / 2; return o; };
const cylX = (p, r, l, m, x = 0, y = 0, z = 0, r2 = r, s = 28) => { const o = add(p, new THREE.CylinderGeometry(r, r2, l, s), m, x, y, z); o.rotation.z = PI / 2; return o; };
const M = {
  steel: mat(0xc7d0dc, .85, .28), dark: mat(0x59657a, .7, .42), alu: mat(0xe3e8ee, .6, .35), gold: mat(0xe0a53a, .8, .32), red: mat(0xe5483a, .3, .4), blue: mat(0x3f8ff0, .3, .4), green: mat(0x37b36f, .3, .4),
  white: mat(0xf5f5f2, .05, .35), tyre: mat(0x17191d, 0, .85), rim: mat(0xd5dbe4, .85, .25), glass: mat(0x101a28, .4, .12), pipe: mat(0x9fb0c8, .2, .3, { transparent: true, opacity: .38, depthWrite: false }), block: mat(0xaec4e6, .1, .2, { transparent: true, opacity: .15, depthWrite: false }),
};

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
{ const S = new THREE.Scene(); S.environment = env; const l = new THREE.DirectionalLight(0xffffff, 2.2); l.position.set(2, 4, 3); S.add(l, new THREE.HemisphereLight(0xffffff, 0x556, .8)); const c = new THREE.PerspectiveCamera(24, 4 / 3, .01, 20), pr = ren.getPixelRatio();
  ren.setPixelRatio(1); ren.setSize(240, 180, false); ren.setClearColor(0, 0);
  for (const id in PART) { const g = cardModel(id); S.add(g); const b = new THREE.Box3().setFromObject(g).getBoundingSphere(new THREE.Sphere()); const side = id === 'crank' || id === 'shaft'; c.position.copy(b.center).add(V(side ? 1.2 : .55, .45, side ? .45 : 1).normalize().multiplyScalar(b.radius / Math.sin(12 * PI / 180) * (side ? .82 : .98))); c.lookAt(b.center); ren.render(S, c); THUMB[id] = cv.toDataURL(); S.remove(g); }
  ren.setPixelRatio(pr); }

/* ═════════ 자동차 ═════════ */
function carShell(color, mats) {
  const g = new THREE.Group(), paint = mat(color, .35, .28), glass = M.glass.clone(), black = mat(0x20252e, .2, .6), lamp = glow(0xfff6d8), tail = glow(0xff2a2a); mats && mats.push(paint, glass, black, lamp, tail);
  const ext = (pts, w, m, b = .06) => { const s = new THREE.Shape(); pts(s); const q = new THREE.ExtrudeGeometry(s, { depth: w - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 20 }); q.translate(0, 0, -w / 2 + b); q.rotateY(-PI / 2); return add(g, q, m); };   // 그리는 x → 차의 앞(z)
  ext(s => { s.moveTo(-2.02, .34); s.lineTo(-1.76, .3); s.absarc(-1.35, .33, .4, PI, 0, true); s.lineTo(.95, .28); s.absarc(1.35, .33, .4, PI, 0, true); s.lineTo(2.0, .32); s.quadraticCurveTo(2.14, .42, 2.08, .56); s.quadraticCurveTo(1.7, .76, .78, .84); s.lineTo(-1.45, .9); s.lineTo(-2.0, .87); s.quadraticCurveTo(-2.12, .6, -2.02, .34); }, 1.74, paint);
  ext(s => { s.moveTo(-1.5, .88); s.quadraticCurveTo(-1.1, 1.2, -.72, 1.25); s.lineTo(-.05, 1.25); s.quadraticCurveTo(.3, 1.18, .8, .84); }, 1.4, glass, .09);
  ext(s => { s.moveTo(-1.02, 1.21); s.quadraticCurveTo(-.8, 1.31, -.62, 1.31); s.lineTo(-.1, 1.31); s.quadraticCurveTo(.05, 1.3, .14, 1.23); s.lineTo(-1.02, 1.21); }, 1.36, paint, .035);
  for (const x of [-.6, .6]) { box(g, .34, .1, .06, lamp, x, .6, 2.07, .025); box(g, .4, .08, .05, tail, x, .73, -2.1, .02); }
  box(g, 1.5, .09, .1, black, 0, .36, 2.1, .03); box(g, 1.5, .12, .1, black, 0, .4, -2.09, .03);
  for (const x of [-.62, .62]) box(g, .05, .16, .07, black, x, .99, -1.92); box(g, 1.62, .035, .28, black, 0, 1.09, -1.96, .015);
  for (const x of [-.93, .93]) box(g, .14, .09, .09, paint, x, .93, .52, .03);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
function wheelG() { const g = new THREE.Group(), s = g.s = new THREE.Group(); g.add(s); const t = add(s, new THREE.TorusGeometry(.245, .085, 16, 44), M.tyre); t.rotation.y = PI / 2; t.scale.z = 1.25; cylX(s, .235, .17, M.dark); cylX(s, .2, .175, M.rim, 0, 0, 0, .2, 40); for (const e of [-1, 1]) { for (let i = 0; i < 5; i++) { const h = new THREE.Group(); h.rotation.x = i * 2 * PI / 5; s.add(h); box(h, .02, .19, .045, M.alu, e * .092, .1, 0, .008); } cylX(s, .045, .2, M.dark, e * .005); } g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }
const WH = [[.76, 1.35], [-.76, 1.35], [.76, -1.35], [-.76, -1.35]];
function rival(color) { const g = new THREE.Group(); g.body = carShell(color); g.add(g.body); g.w = WH.map(([x, z]) => { const w = wheelG(); w.position.set(x, .33, z); g.add(w); return w; }); return g; }

/* 플레이어 차: 속이 보이는 부품까지 */
const car = new THREE.Group(), inner = new THREE.Group(), shellM = []; let shell; car.add(inner);
const wheelM = new Map(), wheels = WH.map(([x, z]) => { const w = wheelG(); w.position.set(x, .33, z); car.add(w); w.traverse(o => { if (o.isMesh) { if (!wheelM.has(o.material)) wheelM.set(o.material, o.material.clone()); o.material = wheelM.get(o.material); } }); return w; });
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
function xray(dt) { wop = damp(wop, (mode === 'build' && hov === 9) || (mode === 'race' && fk === 'bear') ? .16 : 1, 6, dt); wheelM.forEach(m => { seeThrough(m, wop < .98); m.opacity = wop; m.depthWrite = wop > .7; });  xr = damp(xr, xrTo, 5, dt); const see = xr < .98; inner.visible = see; shellM.forEach(m => { seeThrough(m, see); m.opacity = see ? Math.max(.1, xr) : 1; m.depthWrite = !see || xr > .7; }); shell && shell.traverse(o => { if (o.isMesh) o.castShadow = !see; }); }

/* ═════════ 만들기 화면의 정비소 ═════════ */
const G = new THREE.Scene(); G.background = new THREE.Color(0x1a263c); G.environment = env; G.fog = new THREE.Fog(0x1a263c, 9, 24);
{ const l = new THREE.DirectionalLight(0xffffff, 2); l.position.set(3, 7, 4); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); Object.assign(l.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 }); G.add(l, new THREE.HemisphereLight(0xdfeaff, 0x33405c, .9));
  const f = add(G, new THREE.CircleGeometry(26, 60), mat(0x2b3a57, .1, .75)); f.rotation.x = -PI / 2; f.receiveShadow = true; const t = add(G, new THREE.CylinderGeometry(2.75, 2.85, .1, 80), mat(0x3a4c70, .3, .5), 0, -.05 + .02, 0); t.receiveShadow = true; const r = add(G, new THREE.TorusGeometry(2.78, .025, 10, 100), glow(0x4a6496), 0, .03, 0); r.rotation.x = PI / 2;
  const w = new THREE.Group(); G.add(w); for (let i = 0; i < 9; i++) { const a = -PI / 2 + (i - 4) * .27; const p = box(w, 2.6, 3.6, .15, mat(0x263551, .1, .8), Math.cos(a) * 9.5, 1.8, Math.sin(a) * 9.5); p.lookAt(0, 1.8, 0); const q = box(w, 2.1, .06, .1, glow(0x7fa6e0), Math.cos(a) * 9.35, 3.1, Math.sin(a) * 9.35); q.lookAt(0, 3.1, 0); } }

/* ═════════ 트랙 ═════════ */
const R = new THREE.Scene(); R.background = new THREE.Color(0x9fd0f5); R.fog = new THREE.Fog(0xb6dbf4, 160, 620); R.environment = env;
const sun = new THREE.DirectionalLight(0xfff3dc, 2.5); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 140 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; R.add(sun, sun.target, new THREE.HemisphereLight(0xe6f3ff, 0x6d8a55, 1.25));
const RW = 7, EDGE = 17, LAPS = 2, HTOP = 15;
const curve = new THREE.CatmullRomCurve3([[-70, 0], [20, 0], [120, 0], [196, 8], [236, 52], [222, 108], [168, 128], [128, 100], [84, 92], [44, 122], [10, 176], [-60, 204], [-150, 206], [-240, 200], [-304, 168], [-312, 108], [-270, 70], [-214, 78], [-170, 60], [-140, 12]].map(p => V(p[0], 0, p[1])), true, 'centripetal');
const LEN = curve.getLength(), N = Math.round(LEN), P = [];      // 약 1m 간격 점
{ const pts = curve.getSpacedPoints(N); for (let i = 0; i < N; i++) P.push({ x: pts[i].x, z: pts[i].z }); P.forEach((p, i) => { const a = P[(i + N - 2) % N], b = P[(i + 2) % N], l = Math.hypot(b.x - a.x, b.z - a.z); p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; p.h = Math.atan2(p.tx, p.tz); });
  P.forEach((p, i) => { let d = P[(i + 5) % N].h - P[(i + N - 5) % N].h; d = Math.atan2(Math.sin(d), Math.cos(d)); p.k = d / 10; }); }
const near = (x, z, from = -1, w = 45) => { let b = 0, bd = 1e9; for (let q = from < 0 ? 0 : -w; q < (from < 0 ? N : w); q++) { const i = from < 0 ? q : (from + q + N) % N, d = (P[i].x - x) ** 2 + (P[i].z - z) ** 2; if (d < bd) { bd = d; b = i; } } return [b, Math.sqrt(bd)]; };
const H0 = near(4, 186)[0], HU = 95, HF = 40;                    // 오르막 시작, 길이, 꼭대기 길이
const hill = i => { const d = ((i - H0) % N + N) % N; return d < HU ? HTOP * ease(d / HU) : d < HU + HF ? HTOP : d < 2 * HU + HF ? HTOP * (1 - ease((d - HU - HF) / HU)) : 0; };
P.forEach((p, i) => { p.y = hill(i); }); P.forEach((p, i) => { p.s = (P[(i + 1) % N].y - P[(i + N - 1) % N].y) / 2; });
const fall = d => 1 - ease(clamp((d - 22) / 40)), groundY = (x, z) => { const [i, d] = near(x, z); return P[i].y * fall(d); };
function ribbon(a, b, yo, m, col, i0 = 0, i1 = N, ya = 1, yb = 1) { const v = [], c = [], id = [], n = i1 - i0; for (let q = 0; q <= n; q++) { const p = P[(i0 + q) % N]; for (const [o, k] of [[a, ya], [b, yb]]) { v.push(p.x + p.tz * o, p.y * k + yo, p.z - p.tx * o); if (col) { const e = new THREE.Color(col(q)); c.push(e.r, e.g, e.b); } } if (q < n) id.push(q * 2, q * 2 + 2, q * 2 + 1, q * 2 + 1, q * 2 + 2, q * 2 + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(id); g.computeVertexNormals(); const o = add(R, g, m); o.receiveShadow = true; return o; }
const two = o => mat(0xffffff, 0, .9, { side: THREE.DoubleSide, ...o });
{ const cvs = document.createElement('canvas'); cvs.width = cvs.height = 256; const x = cvs.getContext('2d'); x.fillStyle = '#6fa053'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { x.fillStyle = ['#7bad5d', '#66964c', '#74a657', '#5f8f47'][i % 4]; x.fillRect(Math.random() * 256, Math.random() * 256, 3, 3); } const t = new THREE.CanvasTexture(cvs); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(130, 130);
  const g = add(R, new THREE.PlaneGeometry(1700, 1700), mat(0xffffff, 0, 1, { map: t }), 0, -.03, 90); g.rotation.x = -PI / 2; g.receiveShadow = true; }
{ const gr = two({ color: 0x6b9c50 }), h1 = H0 + 2 * HU + HF; for (const s of [-1, 1]) { const st = [RW + 1, 22, 30, 38, 46, 54, 62]; for (let i = 0; i < 6; i++) ribbon(s * st[i], s * st[i + 1], -.02, gr, null, H0, h1, fall(st[i]), fall(st[i + 1])); }
  ribbon(-RW, RW, .02, two({ vertexColors: true }), q => q % 26 < 13 ? 0x565c66 : 0x5a606b);
  for (const s of [-1, 1]) { ribbon(s * (RW - .55), s * (RW - .3), .035, two({ color: 0xf4f4f0 })); ribbon(s * RW, s * (RW + .95), .045, two({ vertexColors: true }), q => Math.abs(P[q % N].k) < .009 ? 0x7f8a72 : q % 6 < 3 ? 0xe23b34 : 0xf4f4f0); }
  for (let i = 0; i < N; i += 14) if (Math.abs(P[i].k) < .012) ribbon(-.09, .09, .034, two({ color: 0xe9e9e4 }), null, i, i + 5);
  for (const s of [-1, 1]) { const v = [], id = [], c = []; for (let q = 0; q <= N; q++) { const p = P[q % N], x = p.x + p.tz * s * (EDGE + 1), z = p.z - p.tx * s * (EDGE + 1), e = new THREE.Color((q / 9 | 0) % 2 ? 0xe8ecf2 : 0x3f7fd6); v.push(x, p.y - .3, z, x, p.y + .85, z); c.push(e.r, e.g, e.b, e.r, e.g, e.b); if (q < N) id.push(q * 2, q * 2 + 1, q * 2 + 2, q * 2 + 1, q * 2 + 3, q * 2 + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(id); g.computeVertexNormals(); add(R, g, two({ vertexColors: true })); } }
const START = near(20, 0)[0];
{ const p = P[START], g = new THREE.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = p.h; R.add(g);
  for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) { const b = add(g, new THREE.PlaneGeometry(1, 1), glow((i + j) % 2 ? 0x16181c : 0xffffff), -6.5 + i, .06, j - .5); b.rotation.x = -PI / 2; }
  for (const x of [-8.6, 8.6]) box(g, .5, 7, .5, mat(0x2b3a57, .4, .5), x, 3.5, 0); const cs = document.createElement('canvas'); cs.width = 1024; cs.height = 128; const x = cs.getContext('2d'); x.fillStyle = '#ffb020'; x.fillRect(0, 0, 1024, 128); for (let i = 0; i < 64; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#16181c' : '#fff'; x.fillRect(i * 16, j ? 116 : 0, 16, 12); } x.fillStyle = '#1b2436'; x.font = '900 72px "Malgun Gothic","Noto Sans KR",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('자동차 만들기 레이스', 512, 66); const t = new THREE.CanvasTexture(cs); t.colorSpace = THREE.SRGBColorSpace; const sg = box(g, 17.8, 2.1, .3, mat(0x2b3a57), 0, 6.6, 0); for (const s of [-1, 1]) { const f = add(g, new THREE.PlaneGeometry(17.4, 1.95), glow(0xffffff, { map: t }), 0, 6.6, s * .17); if (s < 0) f.rotation.y = PI; } sg.castShadow = true; }
{ // 나무, 산, 관중석, 구름, 오르막 안내판
  let sd = 5; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, T = []; while (T.length < 420) { const x = -400 + rnd() * 740, z = -110 + rnd() * 420, [i, d] = near(x, z); if (d > 24) T.push([x, P[i].y * fall(d), z, .8 + rnd() * .8, rnd()]); }
  const tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(.22, .34, 2.4, 7), mat(0x7a5637, 0, .95), T.length), l1 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.9, 3.6, 8), mat(0xffffff, 0, .95), T.length), l2 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.35, 3, 8), mat(0xffffff, 0, .95), T.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  T.forEach(([x, y, z, k, r], i) => { const s = V(k, k, k); tr.setMatrixAt(i, m.compose(V(x, y + 1.1 * k, z), q, s)); l1.setMatrixAt(i, m.compose(V(x, y + 3.4 * k, z), q, s)); l2.setMatrixAt(i, m.compose(V(x, y + 5.3 * k, z), q, s)); c.setHSL(.27 + r * .08, .42, .28 + r * .09); l1.setColorAt(i, c); l2.setColorAt(i, c.offsetHSL(0, 0, .04)); }); R.add(tr, l1, l2);
  for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI + rnd() * .1, d = 560 + rnd() * 90, h = 60 + rnd() * 90; const o = add(R, new THREE.ConeGeometry(70 + rnd() * 70, h, 6), mat(0x7f9fb8, 0, 1), -40 + Math.cos(a) * d, h / 2 - 8, 90 + Math.sin(a) * d); o.rotation.y = rnd() * 3; }
  for (let i = 0; i < 16; i++) { const g = new THREE.Group(); g.position.set(-420 + rnd() * 860, 95 + rnd() * 50, -260 + rnd() * 700); for (let j = 0; j < 4; j++) add(g, new THREE.SphereGeometry(9 + rnd() * 8, 12, 9), glow(0xffffff, { fog: false }), j * 12 - 18, rnd() * 4, rnd() * 8).scale.y = .55; R.add(g); }
  const st = new THREE.Group(); st.position.set(24, 0, 26); R.add(st); const pc = [0xe5483a, 0x3f8ff0, 0xffc531, 0xffffff, 0x37b36f], ppl = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.3, .55, 3, 8), mat(0xffffff, 0, .9), 6 * 44); let n = 0; for (let r = 0; r < 6; r++) { box(st, 62, .8 + r * .9, 1.6, mat(0x9aa7bb, 0, .9), 0, (.8 + r * .9) / 2, r * 1.6); for (let i = 0; i < 44; i++) { ppl.setMatrixAt(n, m.compose(V(-30 + i * 1.4 + rnd() * .3, 1.4 + r * .9, r * 1.6), q, V(1, 1, 1))); ppl.setColorAt(n++, c.setHex(pc[rnd() * 5 | 0])); } } st.add(ppl); box(st, 64, .3, 12, mat(0xe5483a), 0, 9.4, 5); for (const x of [-30, 0, 30]) box(st, .4, 9.4, .4, mat(0x59657a), x, 4.7, 9.6);
  const sign = (i, txt, side) => { const p = P[(i + N) % N], cs = document.createElement('canvas'); cs.width = 512; cs.height = 192; const x = cs.getContext('2d'); x.fillStyle = '#ffcf3a'; x.fillRect(0, 0, 512, 192); x.lineWidth = 14; x.strokeStyle = '#1b2436'; x.strokeRect(10, 10, 492, 172); x.fillStyle = '#1b2436'; x.font = '900 84px "Malgun Gothic","Noto Sans KR",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 256, 100); const t = new THREE.CanvasTexture(cs); t.colorSpace = THREE.SRGBColorSpace; const g = new THREE.Group(); g.position.set(p.x + p.tz * side * 11.5, p.y, p.z - p.tx * side * 11.5); g.rotation.y = p.h + PI; add(g, new THREE.PlaneGeometry(6, 2.25), glow(0xffffff, { map: t, side: THREE.DoubleSide }), 0, 3.6, 0); for (const e of [-2.3, 2.3]) box(g, .18, 3, .18, M.dark, e, 1.5, -.05); R.add(g); };
  sign(H0 - 22, '급한 오르막', 1); sign(near(150, 2)[0], '급커브 ↰', -1); sign(near(-262, 192)[0], '급커브 ↰', -1);
}
/* 연기 */
const puffT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const puffs = Array.from({ length: 70 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; R.add(s); return s; }); let pi = 0;
function puff(x, y, z, c, r = .5, life = .9) { const s = puffs[pi++ % puffs.length]; s.position.set(x, y, z); s.material.color.setHex(c); s.t = s.l = life; s.r = r; s.visible = true; }
/* 미끄러진 자국 */
const SKN = 500, skG = new THREE.InstancedMesh(new THREE.PlaneGeometry(.22, .85).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0x1b1d21, transparent: true, opacity: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), SKN); skG.frustumCulled = false; { const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < SKN; i++) skG.setMatrixAt(i, z); } R.add(skG); let ski = 0; const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
function skid(x, y, z, h, pit, l) { _e.set(pit, h, 0, 'YXZ'); skG.setMatrixAt(ski++ % SKN, _m.compose(V(x, y + .06, z), _q.setFromEuler(_e), V(1, 1, l))); skG.instanceMatrix.needsUpdate = true; }

/* ═════════ 상태 ═════════ */
let mode = 'menu', fuel = 'gas', put = Array(10).fill(null), sel = null, hov = -1, order = Object.keys(PART);
const key = {}, best = JSON.parse((() => { try { return localStorage.getItem('car-race-best') || '{}'; } catch { return '{}'; } })());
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
const show = m => { mode = m; $('#menu').hidden = m !== 'menu'; $('#build').hidden = m !== 'build'; $('#hud').hidden = m !== 'race'; $('#res').hidden = m !== 'result'; $('#fb').hidden = true; };
function setFuel(f) { fuel = f; if (shell) { car.remove(shell); shellM.length = 0; } shell = carShell(FUEL[f].color, shellM); car.add(shell); }
function openBuild(keep) {
  if (!keep) { put = Array(10).fill(null); order.sort(() => Math.random() - .5); }
  put.forEach((id, i) => mount(i, id)); show('build'); G.add(car); car.position.set(0, .03, 0); car.rotation.set(0, 0, 0); shell.position.set(0, 0, 0); shell.rotation.set(0, 0, 0); inner.rotation.set(0, 0, 0); wheels.forEach(w => { w.rotation.y = 0; }); xrTo = .13; ctl.enabled = true; sel = null; hov = -1; tgt.set(0, .5, 0); far = 1; cam.fov = 42;
  const b = $('#build'); b.className = fuel === 'gas' ? 'g' : 'd'; $('#tag').textContent = FUEL[fuel].n + ' 자동차'; draw(); viewGarage(true);
}
const tgt = V(0, .5, 0); let far = 1;
function viewGarage(now) { const d = cam.aspect < .8 ? 8.8 : 6.4; if (now) { cam.position.set(4.1, 2.35, 3.1).normalize().multiplyScalar(d); ctl.target.set(0, .5, 0); } }
function draw() {
  $('#tray').innerHTML = order.map(id => `<button class="card${sel === id ? ' sel' : ''}${put.includes(id) ? ' used' : ''}" data-id="${id}" ${put.includes(id) ? 'tabindex="-1"' : ''}><img src="${THUMB[id]}" alt="" draggable="false">${PART[id]}</button>`).join('');
  const n = put.filter(Boolean).length;
  $('#slots').innerHTML = SLOT.map((s, i) => `${s.g ? `<h3>${s.g}</h3>` : ''}<button class="slot${put[i] ? ' full' : ''}" data-i="${i}"><i>${i + 1}</i>${s.t}<span class="in">${put[i] ? PART[put[i]] : sel ? '여기에 놓기' : '비어 있음'}</span></button>`).join('') + `<button class="btn pri" id="go">달리러 가기 (${n}/10)</button>`;
  $('#slots').className = sel ? 'want' : ''; $('#go').onclick = startRace;
  $('#mks').innerHTML = SLOT.map((_, i) => `<div class="mk${put[i] ? ' full' : ''}" data-m="${i}">${i + 1}</div>`).join('');
}
function place(i, id) { put.forEach((p, j) => { if (p === id) { put[j] = null; mount(j, null); } }); put[i] = id; mount(i, id); if (inst[i]) slotG[i].t = 0; sel = null; beep(520, .07); draw(); focusSlot(i); }
function take(i) { put[i] = null; mount(i, null); beep(260, .07); draw(); }
function focusSlot(i) { hov = i; $$('.slot').forEach(e => e.classList.toggle('on', +e.dataset.i === i)); $$('.mk').forEach(e => e.classList.toggle('on', +e.dataset.m === i)); if (i < 0) { tgt.set(0, .5, 0); far = 1; } else { tgt.copy(POS[i]).multiplyScalar(.8); tgt.y = POS[i].y; far = .62; } }
let drag = null;
$('#tray').addEventListener('pointerdown', e => { const c = e.target.closest('.card'); if (!c || c.classList.contains('used')) return; drag = { id: c.dataset.id, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' }; });
addEventListener('pointermove', e => {
  if (!drag) return; if (!drag.g && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) { if (drag.touch && innerWidth <= 620 && Math.abs(e.clientX - drag.x) > Math.abs(e.clientY - drag.y)) { drag = null; return; } drag.g = document.createElement('div'); drag.g.id = 'ghost'; drag.g.className = 'card'; drag.g.innerHTML = `<img src="${THUMB[drag.id]}" alt="">${PART[drag.id]}`; document.body.append(drag.g); $('#slots').classList.add('want'); }
  if (drag.g) { drag.g.style.transform = `translate(${e.clientX - 55}px,${e.clientY - 50}px)`; const s = document.elementFromPoint(e.clientX, e.clientY)?.closest('.slot'); const i = s ? +s.dataset.i : -1; if (i !== hov) focusSlot(i); }
});
addEventListener('pointerup', e => {
  if (!drag) return; const d = drag; drag = null; if (d.g) { d.g.remove(); const s = document.elementFromPoint(e.clientX, e.clientY)?.closest('.slot'); if (s) place(+s.dataset.i, d.id); else draw(); } else { sel = sel === d.id ? null : d.id; draw(); }
});
addEventListener('pointercancel', () => { if (drag?.g) drag.g.remove(); drag = null; });
$('#tray').addEventListener('keydown', e => { const c = e.target.closest('.card'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); sel = sel === c.dataset.id ? null : c.dataset.id; draw(); $('.slot').focus(); } });
$('#slots').addEventListener('click', e => { const s = e.target.closest('.slot'); if (!s) return; const i = +s.dataset.i; if (sel) place(i, sel); else if (put[i]) take(i); else focusSlot(i); });
$('#slots').addEventListener('pointerover', e => { const s = e.target.closest('.slot'); if (s && e.pointerType !== 'touch' && !drag && +s.dataset.i !== hov) focusSlot(+s.dataset.i); });
$('#slots').addEventListener('pointerleave', () => { if (!drag) focusSlot(-1); });
$$('.fuel').forEach(b => { b.onclick = () => { setFuel(b.dataset.f); openBuild(false); }; });

/* ═════════ 경주 ═════════ */
const RV = [{ c: 0x2f6fe0, v: 34.5, a: 9.4, o: -2.6 }, { c: 0xf2c230, v: 32.6, a: 8.4, o: 2.6 }, { c: 0x8a55d8, v: 30.6, a: 8.2, o: 0 }].map(r => ({ ...r, g: rival(r.c) })); RV.forEach(r => R.add(r.g));
let S = null, fk = null;                                                     // 경주 상태
function startRace() {
  $('#hud').classList.remove('see'); fk = null;
  st = judge(); show('race'); R.add(car); ctl.enabled = false; xrTo = 1; focusClear(); const i = (START - 22 + N) % N, p = P[i];
  S = { x: p.x + p.tz * 2.6, z: p.z - p.tx * 2.6, y: 0, h: p.h, vx: 0, vz: 0, u: 0, w: 0, steer: 0, i, prog: -22, t: -3.6, lap: 1, slip: 0, spin: 0, heat: 0, jam: 0, said: {}, slipT: 0, slowT: 0, hillT: 0, hillN: 0, hillV: 0, t100: 0, lat: 0, off: false, end: false, pause: false, stuck: 0, pit: 0, roll: 0, rpm: 0, wrong: 0, trouble: {} };
  RV.forEach((r, k) => { r.s = [-6, -13, -22][k]; r.lat = [2.6, -2.6, -2.6][k]; r.u = 0; r.fin = 0; r.b = 0; }); $('#heat').hidden = true; $('#trb').innerHTML = ''; $('#msg').textContent = ''; camSet = false; last100 = false; for (const s of puffs) s.visible = false;
}
let last100 = false, camSet = false; const focusClear = () => { hov = -1; };
const msg = (t, s) => { const m = $('#msg'); if (m.textContent !== t) m.textContent = t; m.className = s ? 's' : ''; m.hidden = !t; };
/* 사람 대신 달려 보는 시험용 운전 */
function bot(k) { const L = 7 + S.u * .55, q = P[(S.i + Math.round(L)) % N], a = Math.atan2(q.x - S.x, q.z - S.z); let d = a - S.h; d = Math.atan2(Math.sin(d), Math.cos(d)); let lim = 99; for (let j = 4; j < 55; j += 3) { const c = Math.abs(P[(S.i + j) % N].k) + 1e-4, v = Math.sqrt(k / c + 2 * 11 * j * .75); lim = Math.min(lim, v); } return { left: d > .03, right: d < -.03, st: clamp(d * 2.6, -1, 1), up: S.u < lim, down: S.u > lim + 1.5 }; }
let auto = 0;
function drive(dt) {
  const F = FUEL[fuel], c = auto ? bot(auto) : key, miss = k => st.soft.includes(k), go = S.t >= 0 && !S.end;
  const p = P[S.i], dirS = Math.sign(Math.cos(S.h - p.h)) || 1, slope = p.s * Math.cos(S.h - p.h);
  let thr = go && c.up ? 1 : 0, brk = c.down ? 1 : 0; if (S.end) { thr = 0; brk = .5; }
  S.steer = damp(S.steer, c.st ?? ((c.left ? 1 : 0) - (c.right ? 1 : 0)), 7, dt);
  let acc = F.acc, top = F.top, grip = 9, yawK = 1, extra = 0;
  if (miss('dieMix')) { acc *= .5; top *= .62; acc *= .55 + .9 * Math.max(0, Math.sin(perfT * 17)); }
  if (miss('fly')) { acc *= Math.sin(perfT * 5.2) > .1 ? 1.35 : -.55; top *= .78; }
  if (miss('gear')) { acc *= .26 + .4 * clamp(S.u / 20); top *= .8; }
  if (miss('bear')) { const load = clamp(S.u / 17); S.heat = clamp(S.heat + (S.u > 3 ? .062 * load * load + .012 * thr : -.16) * dt - (thr ? 0 : .09 * dt)); if (S.heat >= 1) S.jam = 2.8; S.jam = Math.max(0, S.jam - dt); acc *= .8; top *= .56; extra += .6 + (S.jam ? 14 : 0); if (S.jam) thr = 0; }
  const off = Math.abs(S.lat) > RW + .6; S.off = off; if (off) { top *= .45; extra += S.u > 10 ? 7 : 1; grip = 5; }
  /* 앞으로 가는 힘 */
  let a = st.drive ? thr * acc * Math.max(0, 1 - (S.u / top) ** 2) * (acc < 0 ? 1 : 1) : 0; if (S.u > top) a -= (S.u - top) * .7;
  a -= slope * (st.drive ? miss('gear') ? F.hill + 9 : F.hill : 0) * 3.1; a -= .35 + S.u * .035 + extra; if (brk) a -= 17;
  if (slope > .02 && thr && st.drive && !S.jam) { const lo = (fuel === 'gas' ? 15 : 25) * (miss('gear') ? .2 : 1) * (miss('bear') ? .5 : 1) * (miss('dieMix') ? .5 : 1); if (S.u < lo) a = Math.max(a, (lo - S.u) * .9); }          // 느려져도 멈추지는 않고 올라감
  S.u += a * dt; if (S.u < 0) S.u = brk && !thr && go && st.drive ? Math.max(S.u, -4) : 0; if (brk && !thr && go && st.drive && S.u <= .2) S.u = Math.max(-4, S.u - 5 * dt + a * 0);
  /* 방향 바꾸기 */
  const turning = Math.abs(S.steer) > .22 && S.u > 8.5, noDiff = miss('diff') && turning;
  if (noDiff) { grip = .4; yawK = .6; S.u -= 7.5 * dt; if (S.u > 15) S.spin = damp(S.spin, Math.sign(S.steer) * Math.min(3.4, (S.u - 11) * .24), 3.2, dt); } else S.spin = damp(S.spin, 0, 3, dt);
  const yaw = S.steer * Math.min(1.75 * clamp(Math.abs(S.u) / 7), 17.5 / Math.max(6, S.u)) * Math.sign(S.u || 1) * yawK + S.spin * (.8 + .35 * Math.sin(perfT * 7));
  const wx = Math.sin(S.h) * S.u + Math.cos(S.h) * S.w, wz = Math.cos(S.h) * S.u - Math.sin(S.h) * S.w; S.h += yaw * dt;
  const sn = Math.sin(S.h), cs = Math.cos(S.h); let u = wx * sn + wz * cs, w = wx * cs - wz * sn; const w0 = w; w *= Math.exp(-grip * dt); if (!noDiff && S.u > 0) u += Math.abs(w0 - w) * .55; S.u = S.u < 0 ? -Math.hypot(u, 0) : u; S.w = w;
  S.slip = Math.abs(S.w); const slide = S.slip > 2.3 && S.u > 7;
  S.x += (sn * S.u + cs * S.w) * dt; S.z += (cs * S.u - sn * S.w) * dt;
  /* 트랙 위 위치 */
  const o = S.i; [S.i] = near(S.x, S.z, S.i); let di = S.i - o; if (di > N / 2) di -= N; if (di < -N / 2) di += N; S.prog += di; const q = P[S.i]; S.lat = (S.x - q.x) * q.tz - (S.z - q.z) * q.tx;
  if (Math.abs(S.lat) > EDGE - .9) { const e = Math.sign(S.lat) * (EDGE - .9); S.x += q.tz * (e - S.lat); S.z -= q.tx * (e - S.lat); S.lat = e; const into = S.u * Math.sin(S.h - q.h) * Math.sign(S.lat); if (into > 0) { S.u *= 1 - Math.min(.9, 3.2 * dt + into * .02); S.w *= .4; let d = q.h - S.h; d = Math.atan2(Math.sin(d), Math.cos(d)); S.h += clamp(d, -1, 1) * 2.2 * dt; } }
  S.wrong = Math.cos(S.h - q.h) < -.4 && S.u > 3 ? S.wrong + dt : 0;
  /* 상대 차와 부딪힘 */
  for (const r of RV) { const dx = S.x - r.g.position.x, dz = S.z - r.g.position.z, d = Math.hypot(dx, dz); if (d < 2.5 && d > .01 && S.t > 0) { const k = (2.5 - d) / d; S.x += dx * k * .7; S.z += dz * k * .7; const f = dx * sn + dz * cs; if (f < -.6 && S.u > r.u) S.u = mix(S.u, r.u * .9, .5); r.b = clamp(r.b - ((dx * q.tz - dz * q.tx) > 0 ? 1 : -1) * 3 * dt, -3, 3); } }
  /* 몸짓 */
  S.y = damp(S.y, q.y, 14, dt); S.pit = damp(S.pit, -Math.atan(q.s) * dirS, 9, dt); S.roll = damp(S.roll, yaw * S.u * .0035 + S.w * .01, 8, dt); S.rpm = damp(S.rpm, st.crank ? (st.drive ? 9 + Math.abs(S.u % 14) * 1.1 + thr * 7 : 10 + thr * 30) : 0, 5, dt);
  car.position.set(S.x, S.y + .03, S.z); car.rotation.set(0, S.h, 0, 'YXZ'); car.rotation.x = S.pit; const shake = (miss('dieMix') && st.drive ? .012 : 0) + (st.stop && thr && st.stop !== 'shaft' ? .008 : .0015); shell.position.set(0, Math.sin(perfT * 47) * shake, 0); shell.rotation.set(-(a / 17) * .035, 0, S.roll, 'YXZ'); inner.rotation.copy(shell.rotation);
  wheels[0].rotation.y = wheels[1].rotation.y = S.steer * .42; if (S.u > .3 || st.drive) parts(dt, st, S.rpm, S.u / .33, S.steer); else parts(dt, st, S.rpm, 0);
  /* 연기와 자국 */
  S.pf = (S.pf || 0) + dt; if (S.pf > .045) { S.pf = 0; if ((slide || noDiff) && S.u > 7) for (const e of [-.75, .75]) { const x = S.x - sn * 1.35 + cs * e, z = S.z - cs * 1.35 - sn * e; puff(x, S.y + .25, z, off ? 0xb79b6a : 0xf0f0f0, .55, .8); if (!off) skid(x, S.y, z, Math.atan2(sn * S.u + cs * S.w, cs * S.u - sn * S.w), S.pit, clamp(S.u * .056, .6, 3)); } else if (off && S.u > 6) puff(S.x - sn * 1.6, S.y + .2, S.z - cs * 1.6, 0xb79b6a, .5, .7); if (miss('bear') && S.heat > .35) for (const [x, z] of WH) if (Math.random() < S.heat * .5) puff(S.x + cs * x * 1.2 + sn * z, S.y + .4, S.z - sn * x * 1.2 + cs * z, S.heat > .8 ? 0x55504c : 0xcfcac4, .32, .8); if (miss('dieMix') && thr && st.drive) puff(S.x - sn * 2.2 + cs * .4, S.y + .35, S.z - cs * 2.2 - sn * .4, 0x3b3b3d, .4, .9); }
  tone(S.rpm, thr, slide || noDiff);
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
function rivals(dt) {
  for (const r of RV) {
    const i = ((START + Math.round(r.s)) % N + N) % N; let lim = r.v; for (let j = 2; j < 46; j += 4) lim = Math.min(lim, Math.sqrt(12.2 / (Math.abs(P[(i + j) % N].k) + 1e-4) + 2 * 9 * j * .7)); lim *= 1 - clamp(P[i].s * 1.1, 0, .22);
    if (S.t < 0) lim = 0; if (r.fin && r.fin < S.t - 4) lim *= .3; r.u += clamp(lim - r.u, -14 * dt, r.a * (1 - (r.u / (r.v * 1.18)) ** 2) * dt); r.s += r.u * dt; if (!r.fin && r.s >= LAPS * N) r.fin = S.t;
    if (S.t > 0) r.b = damp(r.b, 0, .5, dt); if (S.t > .8) for (const q of RV) if (q !== r && Math.abs(q.s - r.s) < 6 && Math.abs(q.lat - r.lat) < 2.4) r.b = clamp(r.b + (r.o >= q.o ? 1 : -1) * dt * 2, -3, 3); if (S.t > .8) r.lat = damp(r.lat, clamp(r.o + r.b, -5, 5), 1.4, dt);
    const s = START + r.s, i0 = ((Math.floor(s)) % N + N) % N, f = s - Math.floor(s), a = P[i0], b = P[(i0 + 1) % N], x = mix(a.x, b.x, f), z = mix(a.z, b.z, f); r.g.position.set(x + a.tz * r.lat, mix(a.y, b.y, f) + .03, z - a.tx * r.lat); let dh = b.h - a.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); r.g.rotation.set(-Math.atan(a.s), a.h + dh * f, 0, 'YXZ'); r.g.body.rotation.z = a.k * r.u * .06; r.g.w.forEach(w => { w.s.rotation.x += r.u / .33 * dt; });
  }
}
const rankNow = () => 1 + RV.filter(r => r.s > S.prog && !(S.end && !r.fin)).length;
const fmt = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
const mapC = $('#map').getContext('2d'), mb = P.reduce((b, p) => [Math.min(b[0], p.x), Math.max(b[1], p.x), Math.min(b[2], p.z), Math.max(b[3], p.z)], [1e9, -1e9, 1e9, -1e9]), mk = Math.min(320 / (mb[1] - mb[0]), 232 / (mb[3] - mb[2])), mp = (x, z) => [176 - (x - (mb[0] + mb[1]) / 2) * mk, 132 - (z - (mb[2] + mb[3]) / 2) * mk];
let hudT = 0;
function hud(dt) {
  hudT += dt; if (hudT < .06) return; hudT = 0;
  $('#rank').innerHTML = `순위<br><b>${rankNow()}</b> / 4`; $('#lap').innerHTML = `<span>${clamp(S.lap, 1, LAPS)} / ${LAPS} 바퀴</span><span>${fmt(Math.max(0, S.t))}</span>`; $('#spd b').textContent = Math.round(Math.abs(S.u) * 3.6);
  const c = mapC; c.clearRect(0, 0, 352, 264); c.lineJoin = 'round'; for (const [w, s] of [[13, '#fff'], [8, '#4a5160']]) { c.lineWidth = w; c.strokeStyle = s; c.beginPath(); for (let i = 0; i <= N; i += 6) c.lineTo(...mp(P[i % N].x, P[i % N].z)); c.closePath(); c.stroke(); } c.lineWidth = 8; c.strokeStyle = '#ffb020'; c.beginPath(); for (let i = H0; i <= H0 + HU; i += 5) c.lineTo(...mp(P[i % N].x, P[i % N].z)); c.stroke();
  const dot = (x, z, r, col) => { c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(...mp(x, z), r, 0, 7); c.fill(); c.stroke(); }; RV.forEach(r => dot(r.g.position.x, r.g.position.z, 7, '#' + r.c.toString(16).padStart(6, '0'))); dot(S.x, S.z, 11, '#ff3030');
  $('#heat').hidden = !st.soft.includes('bear') || !st.drive; $('#heat i').style.width = S.heat * 100 + '%';
  const t = Object.keys(S.said).filter(k => FB[k].tip).map(k => `<div>${FB[k].tip}</div>`).join(''); if ($('#trb').innerHTML !== t) $('#trb').innerHTML = t;
  if (S.t < 0) msg(S.t < -3 ? '' : String(Math.ceil(-S.t))); else if (S.t < .9) msg('출발!'); else if (S.jam > 0) msg('바퀴가 뜨거워서 멈췄어요. 식히는 중', 1); else if (S.wrong > .8) msg('거꾸로 가고 있어요', 1); else if (S.lap === LAPS && S.lapT && S.t - S.lapT < 2) msg('마지막 바퀴!'); else if (S.t < 6 && S.u < 1 && !key.up && !auto) msg(matchMedia('(pointer:coarse)').matches ? '▲ 버튼을 눌러 출발해요' : '↑ 키를 눌러 출발해요', 1); else msg('');
}
/* 피드백 */
function feedback(k) {
  if (S.said[k] || S.pause) return; S.said[k] = 1; S.pause = true; fk = k; const f = FB[k], i = f.at, w = put[i] && !good(i) ? `${i + 1}번 자리에 넣은 부품: ${PART[put[i]]}` : !put[i] ? `${i + 1}번 자리가 비어 있어요.` : `${i + 1}번 자리에 넣은 것: ${PART[put[i]]}`;
  $('#fb h2').textContent = f.h; $('#fb .why').innerHTML = f.w; $('#fb .an').innerHTML = `<b>비유하면</b> ${f.a}`; $('#fb .put').textContent = w; $('#fb2').hidden = !!f.stop;
  $('#chain').innerHTML = SLOT.map((s, j) => `<span class="${j === i ? 'n' : f.stop && j > i ? '' : good(j) && !st.soft.some(q => FB[q].at === j) ? 'y' : ''}">${s.c}</span>`).join('<i>→</i>');
  $('#fb').hidden = false; $('#hud').classList.add('see'); $('#here').textContent = SLOT[i].c + (f.stop || !good(i) ? ' 자리' : ''); xrTo = .1; tone(0, 0, 0); beep(190, .22); $(f.stop ? '#fb1' : '#fb2').blur?.(); for (const q in key) key[q] = false;
}
$('#fb1').onclick = $('#fix').onclick = () => { tone(0, 0, 0); openBuild(true); if (fk) focusSlot(FB[fk].at); fk = null; };
$('#fb2').onclick = () => { $('#fb').hidden = true; $('#hud').classList.remove('see'); S.pause = false; S.cb = 1.2; xrTo = 1; fk = null; };
$('#back').onclick = () => respawn();
function respawn() { if (!S || S.end || S.t < 0) return; const p = P[S.i]; S.x = p.x; S.z = p.z; S.h = p.h; S.u = S.w = S.spin = 0; }
/* 결과 */
function finish() {
  S.end = true; const rk = 1 + RV.filter(r => r.fin && r.fin <= S.t).length, ok = !st.soft.length, rec = { t: S.t, a: S.t100 || null, h: S.hillT ? S.hillV / S.hillT * 3.6 : null, ok }; if (!best[fuel] || S.t < best[fuel].t) best[fuel] = rec; try { localStorage.setItem('car-race-best', JSON.stringify(best)); } catch { }
  setTimeout(() => {
    if (mode !== 'race') return; tone(0, 0, 0); show('result'); const o = fuel === 'gas' ? 'die' : 'gas', b = best, c = (k, f, low) => { const x = b.gas?.[k], y = b.die?.[k], w = x && y ? (low ? x < y : x > y) ? 0 : 1 : -1; return [x, y].map((v, i) => `<td class="${w === i ? 'w' : ''}">${v ? f(v) : '아직 없음'}</td>`).join(''); };
    $('#res').innerHTML = `<h1>${rk}등으로 완주!</h1><p class="say">${ok ? '모든 부품이 제자리에서 일했어요.' : `빠진 부품: <b>${st.soft.map(k => k === 'dieMix' ? '알맞은 흡입 기체' : SLOT[FB[k].at].c).join(', ')}</b>. 이 부품까지 갖추면 훨씬 빨라져요.`}<br>${b[o] ? '초록색 칸이 더 뛰어난 쪽이에요. 가솔린은 <b>가속</b>, 디젤은 <b>오르막</b>에서 어떤가요?' : `이번에는 <b>${FUEL[o].n} 자동차</b>로 달려서 가속과 오르막을 비교해 보세요.`}</p>
    <table><thead><tr><th>가장 좋은 기록</th><th style="color:var(--gas)">가솔린</th><th style="color:var(--die)">디젤</th></tr></thead><tbody><tr><th>완주 시간</th>${c('t', fmt, 1)}</tr><tr><th>출발해서 시속 100km까지</th>${c('a', v => v.toFixed(1) + '초', 1)}</tr><tr><th>오르막 평균 속도</th>${c('h', v => Math.round(v) + ' km/h', 0)}</tr></tbody></table>
    <div class="bs"><button class="btn pri" id="r1">${FUEL[o].n}로 해 보기</button><button class="btn" id="r2">같은 차로 다시 달리기</button><button class="btn" id="r3">부품 바꾸러 가기</button></div>`;
    $('#r1').onclick = () => { setFuel(o); openBuild(false); }; $('#r2').onclick = startRace; $('#r3').onclick = () => openBuild(true);
  }, 2300);
  msg(rk === 1 ? '1등!' : '완주!');
}

/* ═════════ 소리 ═════════ */
let AC = null, on = false, osc, osc2, og, ng;
$('#snd').onclick = e => { on = !on; e.currentTarget.textContent = on ? '소리 끄기' : '소리 켜기'; if (on && !AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); og = AC.createGain(); og.gain.value = 0; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 620; osc = AC.createOscillator(); osc.type = 'sawtooth'; osc2 = AC.createOscillator(); osc2.type = 'square'; osc.connect(f); osc2.connect(f); f.connect(og); og.connect(AC.destination); osc.start(); osc2.start(); const b = AC.createBuffer(1, AC.sampleRate, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const n = AC.createBufferSource(); n.buffer = b; n.loop = true; const nf = AC.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 1500; nf.Q.value = 3; ng = AC.createGain(); ng.gain.value = 0; n.connect(nf); nf.connect(ng); ng.connect(AC.destination); n.start(); } if (!on && AC) { og.gain.value = 0; ng.gain.value = 0; } e.currentTarget.blur(); };
function tone(rpm, thr, sq) { if (!on || !AC) return; const t = AC.currentTime, f = (fuel === 'gas' ? 30 : 21) + rpm * (fuel === 'gas' ? 4.6 : 3.1); osc.frequency.setTargetAtTime(f, t, .05); osc2.frequency.setTargetAtTime(f * .5, t, .05); og.gain.setTargetAtTime(rpm > 1 ? .035 + thr * .035 : 0, t, .06); ng.gain.setTargetAtTime(sq ? .09 : 0, t, .05); }
function beep(f, l) { if (!on || !AC) return; const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.12, AC.currentTime); g.gain.exponentialRampToValueAtTime(.001, AC.currentTime + l); o.connect(g); g.connect(AC.destination); o.start(); o.stop(AC.currentTime + l); }

/* ═════════ 조작 ═════════ */
const KM = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
addEventListener('keydown', e => { if (mode !== 'race') return; if (KM[e.code]) { key[KM[e.code]] = true; e.preventDefault(); } if (e.code === 'KeyR') respawn(); });
addEventListener('keyup', e => { if (KM[e.code]) key[KM[e.code]] = false; }); addEventListener('blur', () => { for (const k in key) key[k] = false; });
$$('.p').forEach(b => { const k = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); key[k] = true; }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { key[k] = false; }); b.addEventListener('contextmenu', e => e.preventDefault()); });

/* ═════════ 매 순간 ═════════ */
let W = 0, H = 0; function size() { if (innerWidth === W && innerHeight === H) return; W = innerWidth; H = innerHeight; ren.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
const cp = V(0, 0, 0), ct = V(0, 0, 0), pv = V(0, 0, 0);
function offset(x, y) { cam.setViewOffset(W, H, x, y, W, H); }
function raceCam(dt) {
  if (S.pause) {                                                  // 차 속 들여다보기
    const i = FB[fk].at, a = perfT * .12, l = POS[i], sn = Math.sin(S.h), cs = Math.cos(S.h), x = l.x * .5, z = l.z * .85, side = i >= 8 ? -.75 : .35; ct.set(S.x + cs * x + sn * z, S.y + .5, S.z - sn * x + cs * z); const ang = S.h + 1.25 - side + Math.sin(a * 3) * .18; cp.set(ct.x + Math.sin(ang) * 3.1, S.y + 1.75, ct.z + Math.cos(ang) * 3.1); const k = 1 - Math.exp(-3.2 * dt); cam.position.lerp(cp, k); look.lerp(ct, k); cam.lookAt(look); cam.fov = damp(cam.fov, 42, 3, dt); if (W > 700) offset(W * .2, 0); else offset(0, H * .3); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); inner.updateWorldMatrix(true, false); pv.copy(POS[i]); if (i < 9) pv.y += .16; pv.applyMatrix4(inner.matrixWorld).project(cam); $('#here').style.transform = `translate(-50%,-100%) translate(${clamp((pv.x + 1) / 2 * W, 75, (W > 620 ? W - $('#fb').offsetWidth : W) - 85).toFixed(1)}px,${((1 - pv.y) / 2 * H - 14).toFixed(1)}px)`; RV.forEach(r => { r.g.visible = r.g.position.distanceTo(car.position) > 9; }); return;
  }
  if (!camSet) S.ch = S.h; let q = S.h - S.ch; q = Math.atan2(Math.sin(q), Math.cos(q)); S.ch += q * (1 - Math.exp(-5.5 * dt)); const vs = clamp(S.u / 40), dh = S.ch, sn = Math.sin(dh), cs = Math.cos(dh), d = 6.5 + vs * 1.5; cp.set(S.x - sn * d, S.y + 2.75 + vs * .3 + Math.max(0, S.pit) * 3, S.z - cs * d); ct.set(S.x + sn * 6, S.y + 1.05 - S.pit * 4.5, S.z + cs * 6);
  if (!camSet) { cam.position.copy(cp); look.copy(ct); camSet = true; } S.cb = Math.max(0, (S.cb ?? 0) - dt * 1.6); const k = S.cb > 0 ? 1 - Math.exp(-6 * dt) : 1; cam.position.lerp(cp, k); look.lerp(ct, k); cam.lookAt(look); cam.fov = damp(cam.fov, (cam.aspect < .8 ? 66 : 54) + vs * 14, 4, dt); cam.clearViewOffset(); cam.updateProjectionMatrix();
}
const look = V(0, 0, 0);
function tick(dt, drawIt = true) {
  size(); perfT += dt; xray(dt);
  if (mode === 'menu') { cam.position.set(Math.sin(perfT * .15 + .7) * 7.4, 2.3, Math.cos(perfT * .15 + .7) * 7.4); cam.lookAt(0, .5, 0); offset(0, H * .27); cam.fov = 42; cam.updateProjectionMatrix(); parts(dt, IDLE, 0, 0); if (drawIt) ren.render(G, cam); return; }
  if (mode === 'build') {
    st = judge(); parts(dt, st, st.piston ? 5 : 0, st.drive ? 3 : 0);
    slotG.forEach(g => { if (g.t !== undefined && g.t < 1) { g.t = Math.min(1, g.t + dt * 2.6); g.position.y = (1 - ease(g.t)) * .7; } });
    ctl.target.lerp(tgt, 1 - Math.exp(-4 * dt)); const d = (cam.aspect < .8 ? 8.8 : 6.2) * far, o = cam.position.clone().sub(ctl.target); if (!ctlUse) o.setLength(damp(o.length(), d, 4, dt)); cam.position.copy(ctl.target).add(o); ctl.update();
    if (W > 620) offset(W > 900 ? 196 : 160, H * (W > 900 ? .13 : .12)); else offset(0, H * .36); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    $$('.mk').forEach((e, i) => { pv.copy(MKP[i]).project(cam); e.style.transform = `translate(${((pv.x + 1) / 2 * W).toFixed(1)}px,${((1 - pv.y) / 2 * H).toFixed(1)}px)`; }); if (drawIt) ren.render(G, cam); return;
  }
  /* 경주 */
  if (!S.pause) { S.t += dt; const n = Math.max(1, Math.ceil(dt / .0125)); for (let i = 0; i < n && !S.pause; i++) { drive(dt / n); rivals(dt / n); } const l = clamp(Math.floor(S.prog / N) + 1, 1, 99); if (l > S.lap) { S.lap = l; S.lapT = S.t; if (S.prog >= LAPS * N && !S.end) finish(); } if (mode !== 'race' && mode !== 'result') return; if (!S.pause) hud(dt); }
  else parts(dt, st, st.piston || st.fire ? 5 : 0, st.drive ? 4 : 0, fk === 'diff' ? 0 : 0);
  for (const s of puffs) if (s.visible) { s.t -= dt; if (s.t <= 0) s.visible = false; else { const k = 1 - s.t / s.l; s.scale.setScalar(s.r * (1 + k * 3)); s.position.y += dt * .9; s.material.opacity = (1 - k) * .55; } }
  if (!S.pause) RV.forEach(r => { r.g.visible = true; }); raceCam(dt); sun.target.position.set(S.x, S.y, S.z); sun.position.set(S.x + 34, S.y + 58, S.z - 26); if (drawIt) ren.render(R, cam);
}
const IDLE = { fire: false, piston: false, crank: false, drive: false, spark: false }; let ctlUse = false; ctl.addEventListener('start', () => { ctlUse = true; }); ctl.addEventListener('end', () => { setTimeout(() => { ctlUse = false; }, 1500); }); cv.addEventListener('wheel', () => { ctlUse = true; });
setFuel('gas'); G.add(car); xrTo = xr = 1; show('menu'); let last = 0;
window.__ok = true; window.__g = { tick, startRace, openBuild, setFuel, place, feedback, set put(v) { put = v; put.forEach((id, i) => mount(i, id)); draw(); }, get S() { return S; }, get st() { return st; }, set auto(v) { auto = v; }, get mode() { return mode; }, info: ren.info, RV, N, H0, stop: () => ren.setAnimationLoop(null), run(sec, f = 60) { for (let i = 0; i < sec * f; i++) tick(1 / f, false); tick(1 / f); } };
ren.setAnimationLoop(t => { const dt = Math.min(.05, (t - last) / 1000); last = t; tick(dt); });
