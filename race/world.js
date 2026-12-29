/* 트랙 고르기: 처음 고를 때 만들고, 만든 것은 기억해 둠 */
import { S0, sun, hemi, crowdT, WR } from './base.js';
import { X } from './core.js';
import island from './island.js';
import hwajeong from './hwajeong.js';
export { S0 as R, sun, hemi, SUN, RW, aimSun } from './base.js';
export const TRACKS = { isl: '섬 트랙', hwj: '지도중 ↔ 화정역' }; const MAKE = { isl: island, hwj: hwajeong }, made = {}; let cur = null;
export const okTrack = id => Object.hasOwn(TRACKS, id) ? id : 'isl', hasTrack = id => !!made[id];
export function useTrack(id) { id = okTrack(id); const w = made[id] || (made[id] = MAKE[id](), WR?.dress(made[id], id, made[id].g), made[id]); if (cur) S0.remove(cur.g); cur = w; S0.add(w.g); if (WR) return w; S0.background.set(w.sky); S0.fog.color.set(w.fogC ?? w.sky); [S0.fog.near, S0.fog.far] = w.fog; sun.color.set(w.sun[0]); sun.intensity = w.sun[1]; hemi.color.set(w.hemi[0]); hemi.groundColor.set(w.hemi[1]); hemi.intensity = w.hemi[2]; const c = sun.shadow.camera, q = w.shadow || 46; c.left = c.bottom = -q; c.right = c.top = q; c.updateProjectionMatrix(); return w; }
export function worldTick(t, dt, cars) { crowdT.value = t; cur?.tick(t, dt, cars); }
export const ready = () => X?.ready();
