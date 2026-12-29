/* 블록 레이싱의 진짜 같은 화면을 한데 묶어 게임(race/game.js)에 내어 줌 */
import * as T from 'three';
import { X, PI, V, clamp, damp, mix } from '/race/core.js';
import { Post, TIER, fit } from './post.js';
import { flakes, Trail, puffM } from './fx.js';
import { WH, ghostOn, blobK } from './cars.js';
import { lodTick } from './world.js';
const { U, SUNV, SUNC, SUNI } = X;
export function init(ren, R, sun, hemi) {
  ren.toneMapping = T.NoToneMapping; const env = X.makeEnv(ren), post = new Post(ren); R.environment = env; R.background = null; R.fog = new T.Fog(0xffffff, 1, 560);
  const sky = new T.Mesh(new T.SphereGeometry(1, 48, 32), X.skyBox()); sky.frustumCulled = false; sky.renderOrder = 2; R.add(sky); R.add(flakes); const stage = new T.Group(); R.add(stage);
  const trails = new Map(), hide = [flakes], pn = V(0, 1, 0), pp = V(0, 0, 0), pv0 = V(0, 0, 0), vel = V(0, 0, 0); let W = null, road = null, was = null, lastCam = 0, tm = 0, lad = 0;
  const light = () => { sun.color.copy(SUNC); sun.intensity = SUNI; hemi.intensity = .0; sun.shadow.radius = 1.6; sun.shadow.bias = -.0006; const c = sun.shadow.camera; c.near = 1; c.far = 420; const q = 52; c.left = c.bottom = -q; c.right = c.top = q; c.updateProjectionMatrix(); };
  const api = {
    env, post, TIER, stage, trails,
    track(w) { W = w; sky.material.uniforms.tS.value = X.bakeSky(ren, w.id, w.far, w.mid); road = w.g.children.find(o => o.userData.road); light(); R.fog.far = 560; R.fog.near = 1; R.fog.color.set(0xffffff); R.background = null; trails.forEach(t => t.forEach(q => q.clear())); hide.length = 0; hide.push(flakes); w.g.traverse(o => { if (o.userData.fx || o.userData.road) hide.push(o); }); const p = w.P[(w.START + (w.skip ? 0 : 118)) % w.N]; stage.position.set(p.x, p.y + .03, p.z); stage.rotation.y = p.h; stage.updateMatrixWorld(true); },
    hidden(o) { hide.push(o); (api.more ||= []).push(o); },
    /* 바큇자국과 물보라: 달리는 차마다 */
    drive(list, dt, puff) { if (!W) return; for (const q of list) { let t = trails.get(q.g); if (!t) { t = WH.slice(2).map(() => new Trail(R)); t.forEach(k => hide.push(k.o)); trails.set(q.g, t); } const g = q.g, sn = Math.sin(q.h), cs = Math.cos(q.h), n = V(cs, 0, -sn); WH.slice(2).forEach(([x, z], i) => { const px = g.position.x + cs * x + sn * z, pz = g.position.z - sn * x + cs * z, [j] = q.i !== undefined ? [q.i] : W.near(px, pz), P = W.P[((j % W.N) + W.N) % W.N], lat = (px - P.x) * P.tz - (pz - P.z) * P.tx, y = P.y + .055 + (Math.abs(lat) > 8.3 ? .05 : 0), up = g.position.y - P.y > .14; if (q.u > .4) t[i].add(px, y, pz, n.x, n.z, .135, up ? 0 : Math.abs(lat) > 8.1 ? .95 : .62); t[i].flush();
          q.g._e = (q.g._e || 0) + dt * clamp((q.u - 5) / 22) * (Math.abs(lat) > 7.6 ? 46 : 26); if (!up && q.u > 5) while (q.g._e > 1) { q.g._e -= 1; const k = clamp(q.u / 34), s = Math.sign(x), e = Math.random; puff(px - sn * .35 + (e() - .5) * .25, y + .08, pz - cs * .35 + (e() - .5) * .25, sn * q.u * .46 + cs * s * (.5 + e() * 1.7) + (e() - .5), .9 + e() * 2.6 * k + .4, cs * q.u * .46 - sn * s * (.5 + e() * 1.7) + (e() - .5), .16 + e() * .30 * (.5 + k), .45 + e() * .55, .30 + .5 * k); } }); } },
    head(g, h, on, pit = 0) { if (!g) { U.uHead.value.w = 0; return; } const p = g.position; U.uHead.value.set(p.x + Math.sin(h) * 1.9, p.y + .72, p.z + Math.cos(h) * 1.9, on); U.uHeadD.value.set(Math.sin(h), -.055 - Math.sin(pit) * .6, Math.cos(h), 0); },
    draw(scene, cam, o) { const { w, h, ladder } = o, z = ren.getPixelRatio(); lad = ladder; post.size(...fit(w * z, h * z, ladder), ladder); tm += o.dt; U.uT.value = tm; let q0, p0;
      if (scene !== R) { if (o.car && o.car.parent !== stage) stage.add(o.car); p0 = cam.position.clone(); q0 = cam.quaternion.clone(); cam.position.applyMatrix4(stage.matrixWorld); cam.quaternion.premultiply(stage.quaternion); cam.updateMatrixWorld(true); sunAt(stage.position.x, stage.position.y, stage.position.z); api.head(null); }
      sky.position.copy(cam.position); const jump = cam.position.distanceTo(pv0) > Math.max(6, 90 * o.dt); vel.lerp(V(0, 0, 0).subVectors(cam.position, pv0).multiplyScalar(1 / Math.max(o.dt, .004)), jump ? 0 : .5); if (jump) vel.set(0, 0, 0); pv0.copy(cam.position); flakes.material.uniforms.uV.value.copy(vel); flakes.geometry.instanceCount = 5200 * TIER[ladder].sn; flakes.visible = cam.near < 5;
      let plane = null; if (road && W && cam.near < 5) { const p = scene === R ? (o.focus || cam.position) : stage.position, [i] = W.near(p.x, p.z), a = W.P[i], s = a.s; const nx = -s * a.tx, nz = -s * a.tz, l = Math.hypot(nx, 1, nz); pn.set(nx / l, 1 / l, nz / l); pp.set(a.x, a.y + .045, a.z); if (!W.skip?.(i)) plane = { n: pn, p: pp }; }
      if (W) lodTick(W.g, cam.position, ladder > 2 ? .6 : 1); if (cam.far !== 760) { cam.far = 760; cam.updateProjectionMatrix(); }
      /* 가벼운 화질: 움직이지 않는 그림자는 다섯 번에 한 번만 다시 그림 */ const slow = ladder > 1 && scene === R; ghostOn(!slow); blobK(slow ? 1 : 0); const sm = ren.shadowMap; sm.autoUpdate = !slow; if (slow && (jump || !sm.map2 || (api.n = (api.n || 0) + 1) % 5 === 0)) { sm.needsUpdate = true; sm.map2 = 1; } if (!slow) sm.map2 = 0; post.draw(R, cam, { plane, hide, dt: o.dt, car: scene === R ? o.focusCar : null, cut: jump || o.cut, speed: o.speed, blur: scene === R ? 1 : 0 });
      if (scene !== R) { cam.position.copy(p0); cam.quaternion.copy(q0); cam.updateMatrixWorld(true); } },
    async warm(cam, w, h, ladder) { const z = ren.getPixelRatio(); post.size(...fit(w * z, h * z, ladder), ladder); R.updateMatrixWorld(true); ren.setRenderTarget(post.main); const p = ren.compileAsync(R, cam); ren.setRenderTarget(null); await p; },
    puffM,
  };
  /* 해 옮기기: 그림자 칸 단위로만 */ const LX = V(0, 1, 0).cross(SUNV).normalize(), LY = SUNV.clone().cross(LX).normalize(), LP = V(0, 0, 0);
  function sunAt(x, y, z) { const q = sun.shadow.camera.right, t = 2 * q / sun.shadow.mapSize.x, r = (v) => Math.round((x * v.x + y * v.y + z * v.z) / t) * t; LP.set(0, 0, 0).addScaledVector(LX, r(LX)).addScaledVector(LY, r(LY)).addScaledVector(SUNV, r(SUNV)); sun.shadow.normalBias = Math.max(.03, t * 1.6); sun.target.position.copy(LP); sun.position.copy(LP).addScaledVector(SUNV, 210); } api.sunAt = sunAt; light(); { const t = new Trail(R); t.o.name = 'warm'; } return api;
}
