/* 스포츠카 겉모습: 단면을 이어 붙인 매끈한 차체 */
import { THREE, PI, V, mix, clamp, ease, mat, glow, add, box, cylX, cylZ, canvas, text } from './core.js';

const cat = (keys, z) => { const n = keys.length; let i = 0; while (i < n - 2 && z > keys[i + 1][0]) i++; const a = keys[Math.max(0, i - 1)], b = keys[i], c = keys[i + 1], d = keys[Math.min(n - 1, i + 2)], h = c[0] - b[0], t = clamp((z - b[0]) / h), m1 = (c[1] - a[1]) / (c[0] - a[0] || 1) * h, m2 = (d[1] - b[1]) / (d[0] - b[0] || 1) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * c[1] + (t3 - t2) * m2; };
const spl = (pts, n) => new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], 0)), false, 'centripetal').getPoints(n);
function loft(zs, sec, n, closed) {                             // sec(z): 가운데 아래 → 옆 → 가운데 위 (오른쪽 반)
  const P = [], A = [], I = [], m = 2 * n + 1; zs.forEach(z => { const h = spl(sec(z), n); for (let i = 0; i < m; i++) { const q = i <= n ? h[i] : h[2 * n - i], s = i <= n ? 1 : -1; P.push(q.x * s, q.y, z); A.push((i <= n ? i : 2 * n - i) / n); } });
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < m - 1; i++) { const a = j * m + i, b = a + m; I.push(a, a + 1, b, a + 1, b + 1, b); }
  if (closed) for (const [j, f] of [[0, 1], [zs.length - 1, 0]]) { const c = P.length / 3; let y = 0; for (let i = 0; i < m; i++) y += P[(j * m + i) * 3 + 1] / m; P.push(0, y, zs[j]); A.push(.5); for (let i = 0; i < m - 1; i++) f ? I.push(c, j * m + i + 1, j * m + i) : I.push(c, j * m + i, j * m + i + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal; for (let j = 0; j < zs.length; j++) { const a = j * m, b = a + m - 1, x = 0, y = (N.getY(a) + N.getY(b)) / 2, z = (N.getZ(a) + N.getZ(b)) / 2, l = Math.hypot(y, z) || 1; if (closed) { N.setXYZ(a, x, y / l, z / l); N.setXYZ(b, x, y / l, z / l); } } return g;
}
const K = {
  w: [[-2.16, .5], [-2.1, .69], [-1.95, .8], [-1.4, .905], [-.9, .885], [0, .855], [.8, .87], [1.35, .9], [1.75, .855], [2.02, .7], [2.14, .5], [2.19, .3]],
  b: [[-2.16, .47], [-2.05, .33], [-1.8, .23], [-1.3, .18], [0, .165], [1.3, .175], [1.85, .2], [2.08, .25], [2.19, .36]],
  s: [[-2.16, .66], [-2.05, .8], [-1.8, .85], [-1.35, .865], [-.7, .775], [0, .735], [.7, .735], [1.3, .755], [1.7, .69], [1.98, .57], [2.12, .49], [2.19, .42]],
  t: [[-2.16, .69], [-2.06, .875], [-1.9, .92], [-1.5, .92], [-.8, .88], [0, .86], [.8, .845], [1.25, .8], [1.6, .735], [1.9, .625], [2.1, .51], [2.19, .43]],
};
const bodySec = z => { const w = cat(K.w, z), b = cat(K.b, z), s = cat(K.s, z), t = Math.max(s + .005, cat(K.t, z)); return [[0, b], [w * .55, b], [w * .9, b + .02], [w * .975, b + (s - b) * .2], [w * .955, b + (s - b) * .5], [w * 1.0, b + (s - b) * .8], [w * .965, s - .012], [w * .83, mix(s, t, .5)], [w * .45, mix(s, t, .9)], [0, t]]; };
const C = { t: [[-1.86, .86], [-1.5, 1.0], [-1.1, 1.135], [-.72, 1.225], [-.35, 1.258], [0, 1.235], [.35, 1.13], [.72, .965], [1.04, .8]], w: [[-1.86, .5], [-1.4, .64], [-.8, .735], [-.2, .745], [.4, .73], [.8, .65], [1.04, .55]] };
const cabSec = z => { const t = cat(C.t, z), w = cat(C.w, z), h = t - .7; return [[w, .7], [w * .965, .7 + h * .3], [w * .885, .7 + h * .66], [w * .8, .7 + h * .87], [w * .66, .7 + h * .97], [w * .35, t - .002], [0, t]]; };
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
const zb = [-2.16, -2.145, -2.12, -2.08, ...range(-2.03, 2.02, 58), 2.07, 2.11, 2.145, 2.17, 2.19];
export const bodyG = loft(zb, bodySec, 44, true), cabG = loft(range(-1.86, 1.04, 46), cabSec, 26, false);

/* 칠, 창문, 등, 틈새를 한 재질 안에서 그림 */
const HEAD = `varying vec3 vP; varying float vS; uniform float uBrake, uLamp; float bx(float v,float a,float b){float f=fwidth(v)*.9+.0008;return smoothstep(a-f,a+f,v)*(1.-smoothstep(b-f,b+f,v));}`;
function skin(color, cab) {
  const m = new THREE.MeshPhysicalMaterial({ color, metalness: .42, roughness: .34, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.15, side: cab ? THREE.DoubleSide : THREE.FrontSide }), u = m.userData.u = { uBrake: { value: 0 }, uLamp: { value: 1 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = 'attribute float aS; varying vec3 vP; varying float vS;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vS=aS;');
    s.fragmentShader = HEAD + '\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat ax=abs(vP.x),kD=0.,kR=0.;vec3 em=vec3(0.);' + (cab ? `
      float sideW=bx(vS,.1,.535)*bx(vP.z,-1.2,.74)*(1.-bx(vP.z,-.43,-.35));
      float wind=bx(vS,.6,2.)*bx(vP.z,.2,1.2); float rear=bx(vS,.6,2.)*bx(vP.z,-1.62,-.86);
      float gl=max(sideW,max(wind,rear)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.010,.014,.02),gl); kD=gl; kR=gl;` : `
      float d=min(distance(vP.yz,vec2(.33,1.35)),distance(vP.yz,vec2(.33,-1.35))); if(ax>.42&&d<.392)discard;
      float dk=0.; if(ax>.42)dk=1.-smoothstep(.405,.409,d);
      dk=max(dk,1.-smoothstep(.262,.268,vP.y));                                   // 아래쪽 검은 테두리
      float line=0.; if(ax>.5){line=max(bx(vP.z,.70,.709),bx(vP.z,-.545,-.536))*bx(vP.y,.27,.80); line=max(line,bx(vP.y,.605,.625)*bx(vP.z,-.45,-.27)*1.);}
      if(vP.y>.6){float hx=.5+(1.9-vP.z)*.09; line=max(line,bx(ax,hx,hx+.009)*bx(vP.z,.98,1.86)); line=max(line,bx(vP.z,-1.66,-1.652)*bx(ax,-1.,.62));}
      dk=max(dk,line*.92);
      float vent=bx(ax,.17,.34)*bx(vP.z,1.12,1.42)*step(.7,vP.y)*step(.45,fract(vP.z*22.)); dk=max(dk,vent);
      float fr=step(1.86,vP.z), gr=fr*bx(vP.y,.27,.43)*(1.-smoothstep(.50,.505,ax+(vP.y-.35)*.35)); dk=max(dk,gr*(.75+.25*step(.4,fract(vP.y*34.))));
      float si=fr*bx(vP.y,.29,.42)*bx(ax,.56,.72); dk=max(dk,si);
      float re=step(vP.z,-1.9), di=re*(1.-smoothstep(.43,.436,vP.y-.05*step(ax,.4))); dk=max(dk,di);
      float ty=re*bx(vP.y,.665,.765)*(1.-smoothstep(.70,.71,ax)); dk=max(dk,ty);
      float ly=.565+(ax-.45)*.13, hl=step(1.55,vP.z)*bx(vP.y,ly-.032,ly+.03)*bx(ax,.36,.78); dk=max(dk,hl);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.013,.016),clamp(dk,0.,1.)); kD=dk; kR=dk*.4;
      float led=step(1.55,vP.z)*bx(vP.y,ly-.028,ly-.016)*bx(ax,.38,.76)+step(1.55,vP.z)*(bx(length(vec2(ax-.50,(vP.y-ly-.007)*1.0)),-1.,.0155)+bx(length(vec2(ax-.60,(vP.y-ly-.007)*1.0)),-1.,.0155));
      em+=vec3(1.,.97,.9)*led*3.2*uLamp;
      float tb=re*bx(vP.y,.70,.722)*(1.-smoothstep(.67,.68,ax)); float tc=re*bx(vP.y,.683,.747)*bx(ax,.44,.665);
      em+=vec3(1.,.035,.02)*(tb*2.2+tc*(.5+uBrake*4.));`))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,mix(.55,.03,step(.7,kR)),clamp(kD,0.,1.));')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-clamp(kD,0.,1.);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=em;');
  };
  m.customProgramCacheKey = () => 'skin' + !!cab; return m;
}
const blackM = () => mat(0x15181d, .2, .55), chrome = () => mat(0xe8edf3, 1, .12);
export function carShell(color, mats, plate = '기술 1') {
  const g = new THREE.Group(), sb = skin(color, false), sc = skin(color, true), bk = blackM(), ch = chrome(), pt = sb.clone(); pt.onBeforeCompile = () => { }; pt.customProgramCacheKey = () => 'paint';
  g.skin = sb; const pl = new THREE.MeshStandardMaterial({ map: text(plate, 256, 72, '#f7f8fa', '#1a2333', 50, (x, w, h) => { x.strokeStyle = '#1a2333'; x.lineWidth = 6; x.strokeRect(5, 5, w - 10, h - 10); }), roughness: .5 });
  mats && mats.push(sb, sc, bk, ch, pt, pl);
  add(g, bodyG, sb); add(g, cabG, sc);
  for (const z of [1.35, -1.35]) for (const s of [-1, 1]) { const w = add(g, new THREE.CylinderGeometry(.392, .392, .3, 40, 1, true, -.15, PI + .3), bk, s * .69, .33, z); w.rotation.z = PI / 2; w.material.side = THREE.DoubleSide; }
  box(g, 1.3, .03, 3.9, bk, 0, .185, 0);
  /* 뒷날개, 사이드미러, 배기구, 번호판 */
  const wing = new THREE.Shape(); wing.moveTo(-.15, 0); wing.quadraticCurveTo(.02, .05, .15, .012); wing.quadraticCurveTo(.02, .008, -.15, 0); const wg = new THREE.ExtrudeGeometry(wing, { depth: 1.5, bevelEnabled: true, bevelSize: .006, bevelThickness: .01, bevelSegments: 2 }); wg.translate(0, 0, -.75); const w = add(g, wg, bk, 0, 1.12, -1.97); w.rotation.y = -PI / 2;
  for (const s of [-1, 1]) { box(g, .018, .13, .3, bk, s * .765, 1.105, -1.97, .008); const st = box(g, .035, .24, .1, bk, s * .42, 1.0, -1.93, .01); st.rotation.x = -.22; const mi = add(g, new THREE.SphereGeometry(.085, 24, 16), pt, s * .93, .9, .56); mi.scale.set(1.05, .72, .75); const ar = box(g, .16, .025, .05, bk, s * .83, .845, .57, .01); ar.rotation.z = s * .3; for (const e of [0, .1]) cylZ(g, .04, .12, ch, s * (.5 - e), .33, -2.1, .04, 24), cylZ(g, .032, .125, bk, s * (.5 - e), .33, -2.103, .032, 20); }
  box(g, .5, .14, .015, pl, 0, .53, -2.155); box(g, .44, .12, .015, pl, 0, .35, 2.185);
  box(g, 1.2, .018, .2, bk, 0, .215, 2.03, .008); for (const x of [-.36, -.18, 0, .18, .36]) box(g, .014, .1, .3, bk, x, .25, -2.02, .004);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.brake = v => { sb.userData.u.uBrake.value = v; }; return g;
}
/* 바퀴 */
const tyreG = (() => { const p = [[.225, -.095], [.262, -.112], [.3, -.112], [.322, -.1], [.33, -.075], [.33, -.03], [.324, -.026], [.324, -.018], [.33, -.014], [.33, .014], [.324, .018], [.324, .026], [.33, .03], [.33, .075], [.322, .1], [.3, .112], [.262, .112], [.225, .095]].map(q => new THREE.Vector2(...q)); const g = new THREE.LatheGeometry(p, 56); g.rotateZ(PI / 2); return g; })();
const rimG = (() => { const p = [[.2, -.09], [.238, -.1], [.244, -.09], [.232, -.075], [.222, -.05], [.215, .05], [.232, .08], [.244, .095], [.234, .104], [.222, .096], [.212, .07]].map(q => new THREE.Vector2(...q)); const g = new THREE.LatheGeometry(p, 56); g.rotateZ(-PI / 2); return g; })();
const spokeG = (() => { const s = new THREE.Shape(); s.moveTo(-.03, .03); s.lineTo(-.046, .222); s.lineTo(-.02, .226); s.lineTo(0, .1); s.lineTo(.02, .226); s.lineTo(.046, .222); s.lineTo(.03, .03); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: .022, bevelEnabled: true, bevelSize: .005, bevelThickness: .006, bevelSegments: 2 }); g.rotateY(PI / 2); return g; })();
const blurT = canvas(256, 256, (x, w) => { for (let i = 0; i < 3000; i++) { const r = 20 + Math.random() * 100, a = Math.random() * 7; x.strokeStyle = `rgba(${Math.random() < .5 ? '210,218,228' : '60,68,80'},.05)`; x.lineWidth = 1.5; x.beginPath(); x.arc(w / 2, w / 2, r, a, a + 1.6); x.stroke(); } });
export function wheelMats() { return { tyre: mat(0x16171a, 0, .82), rim: mat(0xbcc5d1, .95, .2), dark: mat(0x23272e, .6, .5), disc: mat(0xb5bcc6, .9, .35), cal: mat(0xe0352b, .3, .35), blur: new THREE.MeshStandardMaterial({ map: blurT, transparent: true, opacity: 0, metalness: .6, roughness: .4, depthWrite: false }) }; }
export function wheelG(side, m = wheelMats()) {                  // side: 바깥쪽이 +x면 1
  const g = new THREE.Group(), s = g.s = new THREE.Group(); g.add(s); g.m = m; add(s, tyreG, m.tyre); const r = add(s, rimG, m.rim); if (side < 0) r.rotation.y = PI; for (let i = 0; i < 5; i++) { const h = add(s, spokeG, m.rim, side > 0 ? .058 : -.08, 0, 0); h.rotation.x = i * 2 * PI / 5; } cylX(s, .038, .03, m.dark, side * .088); for (let i = 0; i < 5; i++) { const a = i * 2 * PI / 5 + .63; cylX(s, .008, .02, m.dark, side * .09, Math.sin(a) * .052, Math.cos(a) * .052, .008, 8); }
  cylX(g, .165, .018, m.disc, side * .012, 0, 0, .165, 48); cylX(g, .07, .05, m.dark, side * .012); const c = box(g, .06, .12, .07, m.cal, side * .012, .06, .13, .015); c.rotation.x = -1.1; const b = g.blur = add(g, new THREE.CircleGeometry(.215, 40), m.blur, side * .092, 0, 0); b.rotation.y = side * PI / 2;
  g.traverse(o => { if (o.isMesh && o !== b) o.castShadow = true; }); return g;
}
export const WH = [[.765, 1.35], [-.765, 1.35], [.765, -1.35], [-.765, -1.35]];
export function rival(color, plate) { const g = new THREE.Group(), m = wheelMats(); g.body = carShell(color, null, plate); g.add(g.body); g.w = WH.map(([x, z]) => { const w = wheelG(Math.sign(x), m); w.position.set(x, .33, z); g.add(w); return w; }); g.wm = m; return g; }
