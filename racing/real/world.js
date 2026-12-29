/* 블록 레이싱의 길과 풍경: 눈 쌓인 젖은 도로, 진짜 같은 나무, 바위, 집, 가로등, 먼 산 */
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { X, V, PI, rng, noise, fbm, clamp, step } from '/race/core.js';
const { U, TX, NOISE, SKY, World, wire, tex, SUNV } = X, M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler();
const COMMON = '#include <common>\n#ifndef SKYF\n#define SKYF\n' + SKY + '\n#endif\n' + NOISE;

/* ═════════ 도로 ═════════ */
const roadFrag = s => s.replace('#include <common>', COMMON + `
uniform sampler2D uSnowT,uGrit,uAsp,uWater,uRefl;uniform vec3 uSunC;uniform float uT,uReflOn,uWet;uniform mat4 uReflM;uniform vec4 uReflP,uHead,uHeadD,uLamp;
varying vec3 vWP;varying vec3 vWN;varying vec4 vR;varying vec4 vS;varying vec2 vS2;
float rSnow,rWet,rPud,rFilm;vec3 rN;vec2 rG;
float rutF(float a,float s,float o,float w){float x=mod(a+o,3.4)-1.7;return 1.-smoothstep(w*.55,w*1.35,abs(abs(x)-.80));}
vec3 snowSSS(vec3 N,vec3 V,float sh){vec3 L=SUND;float w=clamp((dot(N,L)+.62)/1.62,0.,1.);w*=w;float back=pow(clamp(dot(V,-normalize(L+N*.35)),0.,1.),3.);return uSunC*(vec3(.95,.48,.46)*(w-max(dot(N,L),0.)*.5)*.135+vec3(1.,.55,.5)*back*.16)*(.35+.65*sh)+vec3(.045,.05,.12)*(1.-w);}
float glint(vec2 p,vec3 V){vec2 q=p*62.;vec2 i=floor(q);vec3 r=fract(sin(vec3(dot(i,vec2(127.1,311.7)),dot(i,vec2(269.5,183.3)),dot(i,vec2(419.2,371.9))))*43758.5);float s=smoothstep(.5,.1,length(fract(q)-.5));vec3 h=normalize(r-.5+vec3(0.,.8,0.));return s*pow(max(dot(h,normalize(V+SUND)),0.),220.)*step(.72,r.x);}`)
  .replace('#include <color_fragment>', `
{float lat=vR.x,s=vR.y,a=abs(lat);vec2 w=vWP.xz;vec4 g=texture2D(uAsp,w*.42),g2=texture2D(uAsp,w*2.6+.2),sn=texture2D(uSnowT,w*.13),sm=texture2D(uSnowT,w*1.1);
float big=vS.x,wob=vS.y,wv=vS.z,ed=texture2D(uNoise,w*.32).g*.62+g.b*.38;
float rut=max(rutF(a,s,wob*sign(lat)+wv,.30+.12*ed),.85*rutF(a,s,-.55*wob+.5,.20+.1*ed)*step(.45,vS.w));
float cov=n1(vec2(lat*.055,s*.013)+.2)*.62+n1(vec2(lat*.33,s*.030))*.38,thr=mix(.55,.20,smoothstep(.40,.60,big));
float edge=smoothstep(5.0,7.0,a),grn=sm.b*.6+g2.b*.4,dust=smoothstep(thr-.04,thr+.24,cov+edge*.24-rut*(.13+.13*ed)*smoothstep(.30,.55,n1(vec2(s*.013,floor((lat+1.7)/3.4)*.37)))+(ed-.5)*.26+(grn-.5)*.16);
float out1=smoothstep(7.85,8.35,a+(ed-.5)*.7),kerb=step(7.05,a)*step(a,8.1)*vR.z;
rSnow=max(dust*(1.-kerb*.72),out1);rSnow=mix(rSnow,rSnow*smoothstep(.30,.62,grn*.55+rSnow*.62),.8*(1.-out1));
rWet=uWet*smoothstep(.30,.56,vS2.x*.7+rut*.24+.10)*(1.-out1);rPud=uWet*smoothstep(.50,.60,nf(w*.026+.13)+rut*.055-(g.b-.5)*.10)*(1.-smoothstep(.15,.5,rSnow));
vec3 asp=mix(vec3(.115,.112,.12),vec3(.17,.165,.17),g.b)*(.72+.5*g2.b)*(.86+.28*vS2.y);
if(vR.w>1.5)asp=mix(vec3(.30,.15,.10),vec3(.36,.19,.13),step(.5,fract(floor(s*2.)*.5+floor(lat*1.)*.37)))*(.7+.5*g.b);else if(vR.w>.5){vec2 c=vec2(lat*1.25,s*1.25);c.x+=.5*mod(floor(c.y),2.);vec2 f=abs(fract(c)-.5);asp=vec3(.26,.27,.29)*(.65+.5*fract(sin(dot(floor(c),vec2(12.9,78.2)))*437.))*smoothstep(.5,.44,max(f.x,f.y));}
float wear=smoothstep(.25,.55,g.b*.6+ed*.6),aa=fwidth(lat)+.01;
float ln=(1.-smoothstep(.07,.07+aa,abs(a-6.70)));ln=max(ln,(1.-smoothstep(.055,.055+aa,abs(a-3.40)))*step(mod(s,12.),5.));float yl=(1.-smoothstep(.065,.065+aa,abs(a-.14)));
asp=mix(asp,vec3(.72),ln*wear*.9);asp=mix(asp,vec3(.80,.47,.06),yl*wear*.95);
if(kerb>.5)asp=mix(vec3(.62,.05,.04),vec3(.74),step(.5,fract(s*.25)))*(.7+.4*g.b);
asp*=mix(1.,.50,max(rWet*.8,rPud));
vec3 slush=mix(vec3(.33,.325,.36),vec3(.80,.84,.92)*(.93+.1*sm.b),smoothstep(.12,.70,rSnow));slush=mix(slush,vec3(.44,.40,.42),rut*(1.-out1)*.55*smoothstep(.95,.3,rSnow));
diffuseColor.rgb=mix(asp,slush,smoothstep(.02,.34,rSnow));rFilm=(1.-smoothstep(.05,.5,rSnow))*mix(rWet*.75,1.,rPud);
vec3 n=normalize(vWN);vec2 an=((g.rg*2.-1.)*.55+(g2.rg*2.-1.)*.5)*(1.-rPud*.96)*(1.-rWet*.45),sN=(sn.rg*2.-1.)*1.05+(sm.rg*2.-1.)*.42;
rG=mix(an*.55,sN*.8,smoothstep(.1,.5,rSnow));
/* 눈 두께의 경사: 바큇자국 가장자리가 움푹 들어가 보이게 */
vec3 dx=dFdx(vWP),dy=dFdy(vWP);float hh=rSnow*.075,hx=dFdx(hh),hy=dFdy(hh);vec3 r1=cross(dy,n),r2=cross(n,dx);float det=dot(dx,r1);vec3 gr=sign(det)*(hx*r1+hy*r2);vec3 nb=normalize(abs(det)*n-gr*clamp(1.6-length(vWP-cameraPosition)*.016,0.,1.));
rN=normalize(nb+vec3(rG.x,0.,rG.y));}`)
  .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(mix(.82,.30,rWet),.035,rPud),.80,smoothstep(.05,.4,rSnow));')
  .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(rN,0.)).xyz);')
  .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor=mix(material.specularColor,vec3(.17),rFilm);')
  .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
if(uReflOn>.0&&rFilm>.02){vec4 q=uReflM*vec4(vWP,1.);vec2 uv=q.xy/q.w;float dd=length(vWP-cameraPosition),off=abs(dot(vWP,uReflP.xyz)-uReflP.w);
vec2 rp=(texture2D(uWater,vWP.xz*.21+uT*.011).rg+texture2D(uWater,vWP.xz*.37-uT*.013).rg-1.)*.35;vec2 j=(rN.xz*(1.-rPud*.85)+rp*.12)*vec2(.055,.10)/(1.+dd*.05);
float lod=(1.-rPud)*2.6+.2,hs=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))),st=(1.-rPud*.7)*.030;
vec3 c=textureLod(uRefl,uv+j+vec2(0.,(hs-.5)*st),lod).rgb*.5+textureLod(uRefl,uv+j+vec2(0.,(hs+.4)*st),lod+.6).rgb*.3+textureLod(uRefl,uv+j-vec2(0.,(hs+.2)*st),lod+.6).rgb*.2;
radiance=mix(radiance,c,uReflOn*smoothstep(.02,.45,rFilm)*smoothstep(1.1,.25,off)*smoothstep(150.,70.,dd));}`)
  .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{vec3 V=normalize(cameraPosition-vWP);float k=smoothstep(.1,.6,rSnow),lum=clamp(dot(reflectedLight.directDiffuse,vec3(.5)),0.,1.);if(k>.01)reflectedLight.indirectDiffuse+=k*(snowSSS(rN,V,lum)+uSunC*glint(vWP.xz,V)*lum*1.6);
if(uLamp.x>1.){float ds=mod(vR.y-uLamp.y+uLamp.x*.5,uLamp.x)-uLamp.x*.5,dl=abs(vR.x)-uLamp.z;reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.60,.29)*(exp(-(ds*ds)/46.-dl*dl/34.)*.95);}
vec3 l=vWP-uHead.xyz;float d=length(l);l/=d;float c=smoothstep(.885,.992,dot(l,uHeadD.xyz));reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.93,.80)*(uHead.w*c*smoothstep(1.,7.,d)/(1.+d*d*.006)*smoothstep(95.,30.,d)*(.35+.65*max(dot(rN,-l),0.)*3.));}`);
function road(G, W, id) {
  const { N, P, edge } = W, hw = id === 'hwj', E1 = hw ? 14.7 : 18.6, cols = [0, 2.2, 4.4, 6.4, 7.05, 8.1, 8.8, 9.8, 11, 12.4, E1 - .9, E1], L = [...cols.slice(1).reverse().map(v => -v), ...cols], n = L.length, p = [], r = [], ix = [];
  const zone = q => !hw ? 0 : q.x > -108 && q.x < -4 && q.z > 290 && q.z < 404 ? 2 : q.x > -56 && q.x < 52 && q.z > 12 && q.z < 82 ? 1 : 0;
  const berm = (a, x, z) => a < 8.1 ? 0 : step(8.1, 10.2, a) * (1 - .75 * step(E1 - 1.2, E1, a)) * (.03 + .20 * step(.35, .75, fbm(x * .19, z * .19, 3)));
  for (let i = 0; i <= N; i++) { const q = P[i % N], k = Math.abs(q.ks) > (hw ? .0095 : .0075) ? 1 : 0, z = zone(q); for (const l of L) { const x = q.x + q.tz * l, w = q.z - q.tx * l; p.push(x, q.y + .045 + berm(Math.abs(l), x, w), w); r.push(l, i, k, z); } }
  for (let i = 0; i < N; i++) { if (W.skip?.(i) || W.skip?.(i + 1)) continue; for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; ix.push(a, b, a + 1, a + 1, b, b + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aR', new T.Float32BufferAttribute(r, 4)); g.setIndex(ix); g.computeVertexNormals(); { const m = g.attributes.normal; let up = 0; for (let i = 0; i < m.count; i += 97) up += m.getY(i); if (up < 0) { for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.setIndex(ix); g.computeVertexNormals(); } }
  /* 처음과 끝 이음매의 법선 맞추기 */ { const m = g.attributes.normal; for (let j = 0; j < n; j++) m.setXYZ(N * n + j, m.getX(j), m.getY(j), m.getZ(j)); }
  const m = wire(new T.MeshStandardMaterial({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), roadFrag, 'road', { uLamp: { value: new T.Vector4(hw ? 30 : 36, 6, hw ? 10.6 : 11.6, 0) } });
  m.onBeforeCompile = q => { q.vertexShader = 'attribute vec4 aR;varying vec4 vR;varying vec4 vS;varying vec2 vS2;uniform sampler2D uNoise;float vn(vec2 p){return textureLod(uNoise,p,0.).r;}float vf(vec2 p){return textureLod(uNoise,p,0.).g*.62+textureLod(uNoise,p*3.7+.31,0.).b*.38;}\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=aR;{float s=aR.y;vS=vec4(vn(vec2(s*.0013,.37)),(vn(vec2(s*.0042,.11))-.5)*1.5,(vn(vec2(s*.03,.71))-.5)*.12,vn(vec2(s*.009,.9)));vec2 w=(modelMatrix*vec4(position,1.)).xz;vS2=vec2(vf(w*.012+.5),vf(w*.05));}'); }; m.customProgramCacheKey = () => 'r';
  /* 안 보이는 곳은 그리지 않도록 길을 토막 냄 */
  const seg = 160, out = new T.Group(); for (let s = 0; s < N; s += seg) { const h = new T.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); const I = ix.slice(0), part = []; for (let i = 0; i < ix.length; i += 3) { const row = Math.floor(Math.min(ix[i], ix[i + 1], ix[i + 2]) / n); if (row >= s && row < s + seg) part.push(ix[i], ix[i + 1], ix[i + 2]); } if (!part.length) continue; h.setIndex(part); const c = P[Math.min(N - 1, s + seg / 2)]; h.boundingSphere = new T.Sphere(V(c.x, c.y, c.z), seg * .62 + 20); const o = new T.Mesh(h, m); o.receiveShadow = true; o.renderOrder = -2; out.add(o); }
  out.userData.road = 1; G.add(out); return out;
}

/* ═════════ 나무 ═════════ */
const leafFrag = s => s.replace('#include <common>', COMMON + '\nuniform vec3 uSunC;varying vec3 vWP;varying vec3 vWN;')
  .replace('#include <alphatest_fragment>', 'diffuseColor.a=clamp((diffuseColor.a-.38)/max(fwidth(diffuseColor.a),.0001)+.5,0.,1.);if(diffuseColor.a<.3)discard;')
  .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize((viewMatrix*vec4(normalize(vWN),0.)).xyz);')
  .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{vec3 V=normalize(cameraPosition-vWP);float b=pow(clamp(dot(V,-SUND),0.,1.),2.5),lum=clamp(dot(reflectedLight.directDiffuse,vec3(.6)),0.,1.);reflectedLight.indirectDiffuse+=diffuseColor.rgb*uSunC*(b*.20+.028)*vec3(1.,.72,.62);}`);
const treeMat = t => { const m = wire(new T.MeshStandardMaterial({ map: t, roughness: .9, alphaTest: .4, side: T.DoubleSide, alphaToCoverage: true, vertexColors: true }), leafFrag, 'leaf'); return m; };
const clampTex = n => { const t = tex(n, true, T.ClampToEdgeWrapping); return t; }; let TM = null;
/* 가지 카드: 가운데가 휘어 처지는 네모. 법선은 나무 바깥을 향하게 해서 덩어리로 빛을 받음 */
function card(o, x, y, z, yaw, pitch, roll, w, l, droop, shade, cy) {
  const e = new T.Matrix4().compose(V(x, y, z), Q.setFromEuler(E.set(-pitch, yaw, 0, 'YXZ')), V(1, 1, 1)), rl = new T.Matrix4().makeRotationZ(roll), n0 = o.p.length / 3;
  for (let j = 0; j <= 3; j++) for (let i = 0; i <= 2; i++) { const u = i / 2, v = j / 3, q = V((u - .5) * w, 0, 0).applyMatrix4(rl); q.y -= Math.abs(u - .5) * w * .22 + droop * v * v * l; q.z += v * l; q.applyMatrix4(e); o.p.push(q.x, q.y, q.z); const nn = V(q.x, (q.y - cy) * .55 + .35, q.z).normalize().multiplyScalar(.65).add(V(0, .55, 0)).normalize(); o.n.push(nn.x, nn.y, nn.z); o.u.push(u, v); const k = shade * (.55 + .45 * v); o.c.push(k, k, k); }
  for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { const a = n0 + j * 3 + i; o.i.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
}
const withTrunk = (g, t) => { t = t.clone(); const n = t.attributes.position.count, u = new Float32Array(n * 2), c = t.attributes.color.array.map(v => v * 3.2); for (let i = 0; i < n; i++) { u[i * 2] = .5; u[i * 2 + 1] = .008; } t.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); t.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return mergeGeometries([g, t]); };
const geo = o => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(o.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(o.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(o.c, 3)); g.setIndex(o.i); return g; }, blank = () => ({ p: [], n: [], u: [], c: [], i: [] });
function pine(sd, H = 7.4) { const r = rng(sd), o = blank(), K = 12; for (let k = 0; k < K; k++) { const t = k / (K - 1), y = .7 + t * (H - 1.35), R = (2.15 * (1 - t) ** .82 + .42) * (.88 + r() * .24), n = k > K - 3 ? 4 : 6; for (let j = 0; j < n; j++) card(o, 0, y + (r() - .5) * .25, 0, j / n * PI * 2 + k * 1.1 + r() * .5, .12 - .42 * (1 - t) + t * .5, (r() - .5) * .7, R * .86, R * 1.06, .10, .52 + .48 * t, H * .3); } for (let j = 0; j < 3; j++) card(o, 0, H - 1.7, 0, j * 2.1, 1.42, 0, 1.0, 1.75, 0, 1, H * .3); return geo(o); }
function farTree(w, h, y0 = 0) { const o = blank(); for (const a of [0, PI / 2]) { const n0 = o.p.length / 3; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { o.p.push((u - .5) * w * Math.cos(a), y0 + v * h, (u - .5) * w * Math.sin(a)); o.n.push(.0, .85, .5); o.u.push(u, v); o.c.push(.55 + .4 * v, .55 + .4 * v, .55 + .4 * v); } o.i.push(n0, n0 + 1, n0 + 2, n0 + 1, n0 + 3, n0 + 2); } return geo(o); }
function bare(sd) { const r = rng(sd), o = blank(); for (let j = 0; j < 7; j++) card(o, 0, 1.5 + r() * .5, 0, j / 7 * PI * 2 + r() * .4, 1.02 + r() * .3, (r() - .5) * .5, 3.6 + r(), 4.1 + r() * 1.1, -.02, .92, 2); card(o, 0, 1.7, 0, r() * 6, 1.5, 0, 4.4, 5.4, 0, .95, 2); return geo(o); }
function shrub(sd) { const r = rng(sd), o = blank(); for (let j = 0; j < 8; j++) card(o, 0, .1, 0, j / 8 * PI * 2 + r() * .5, .5 + r() * .7, (r() - .5) * .6, .95, 1.05 + r() * .3, .15, .9, 0); return geo(o); }
const trunk = (r0, r1, h) => { const g = new T.CylinderGeometry(r1, r0, h, 7, 3); g.translate(0, h / 2, 0); const c = []; for (let i = 0; i < g.attributes.position.count; i++) c.push(.13, .095, .075); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; };
/* 울퉁불퉁한 바위 */
function rock(sd, sx, sy, sz, det = 3) { const g = new T.IcosahedronGeometry(1, det), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), a = v.clone(), n = fbm(a.x * 1.4 + sd, a.y * 1.4 + a.z * 1.7 + sd * 2, 4), q = Math.round(n * 7) / 7; v.multiplyScalar(.72 + q * .42 + n * .22); p.setXYZ(i, v.x * sx, Math.max(-.2, v.y * sy), v.z * sz); } g.computeVertexNormals(); const c = new Float32Array(p.count * 3).fill(.30); for (let i = 0; i < c.length; i += 3) { c[i] = .235; c[i + 1] = .215; c[i + 2] = .225; } g.setAttribute('color', new T.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g; }
const paint = (g, c) => { g = g.index ? g.toNonIndexed() : g; const k = new T.Color(c), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = k.r; a[i + 1] = k.g; a[i + 2] = k.b; } g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; }, tr = (g, x, y, z, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(1, 1, 1)));
const weldS = l => mergeGeometries(l);
const snowman = () => weldS([paint(tr(new T.SphereGeometry(.72, 24, 18), 0, .6, 0), 0xf4f7fc), paint(tr(new T.SphereGeometry(.52, 24, 18), 0, 1.55, 0), 0xf4f7fc), paint(tr(new T.SphereGeometry(.38, 24, 18), 0, 2.25, 0), 0xf4f7fc), paint(tr(new T.ConeGeometry(.07, .42, 10), 0, 2.25, .52, PI / 2), 0xe8641a), paint(tr(new T.SphereGeometry(.05, 8, 8), -.14, 2.38, .33), 0x111111), paint(tr(new T.SphereGeometry(.05, 8, 8), .14, 2.38, .33), 0x111111), paint(tr(new T.TorusGeometry(.4, .1, 10, 24), 0, 1.95, 0, PI / 2), 0xb3202a), paint(tr(new T.CylinderGeometry(.3, .34, .46, 20), 0, 2.76, 0), 0x20242c), paint(tr(new T.CylinderGeometry(.5, .5, .05, 20), 0, 2.55, 0), 0x20242c)]);
function cabin() { const w = 6, d = 5, h = 3, roof = new T.BufferGeometry(), y = h - .1, t = 5.3, a = w / 2 + .7, b = d / 2 + .8; const P = [[-a, y, b], [a, y, b], [a, t, 0], [-a, t, 0], [-a, y, -b], [a, y, -b]], F = [[0, 1, 2], [0, 2, 3], [5, 4, 3], [5, 3, 2], [0, 4, 1], [4, 5, 1]], ps = []; F.forEach(f => f.forEach(i => ps.push(...P[i]))); roof.setAttribute('position', new T.Float32BufferAttribute(ps, 3)); roof.computeVertexNormals(); const gab = new T.BufferGeometry(); gab.setAttribute('position', new T.Float32BufferAttribute([w / 2, h, d / 2, w / 2, h, -d / 2, w / 2, 5.1, 0, -w / 2, h, -d / 2, -w / 2, h, d / 2, -w / 2, 5.1, 0], 3)); gab.computeVertexNormals();
  const L = [paint(tr(new T.BoxGeometry(w, h, d), 0, h / 2, 0), 0x5a3a26), paint(roof, 0x3a3f4a), paint(gab, 0x5a3a26), paint(tr(new T.BoxGeometry(.8, 1.9, .8), 1.7, 5, -.9), 0x7a4a3c), paint(tr(new T.BoxGeometry(1.2, 2.1, .12), 0, 1.05, d / 2 + .02), 0x2c1c12)]; for (let k = 0; k < 8; k++) L.push(paint(tr(new T.BoxGeometry(w + .06, .05, d + .06), 0, .35 + k * .37, 0), 0x3c2618)); return weldS(L); }
const pane = () => { const L = []; for (const [x, y, z, a] of [[-1.9, 1.7, 2.6, 0], [1.9, 1.7, 2.6, 0], [3.06, 1.7, 0, PI / 2], [-3.06, 1.7, 0, -PI / 2], [-1.5, 1.7, -2.6, PI], [1.5, 1.7, -2.6, PI]]) L.push(tr(new T.PlaneGeometry(1.05, 1.05), x, y, z, 0, a)); const g = mergeGeometries(L); return paint(g, 0xbfdcec); };
/* 사람: 둥근 몸, 두꺼운 외투 */
export const people = () => weldS([...[-1, 1].map(k => paint(tr(new T.CylinderGeometry(.075, .065, .52, 5), k * .26, .80, 0, 0, 0, k * .16), 0xffffff)), paint(tr(new T.CylinderGeometry(.17, .21, .62, 7), 0, .78, 0), 0xffffff), paint(tr(new T.CylinderGeometry(.09, .19, .10, 7), 0, 1.13, 0), 0xffffff), ...[-1, 1].map(k => paint(tr(new T.CylinderGeometry(.08, .07, .5, 5), k * .10, .24, 0), 0x1c2030)), paint(tr(new T.IcosahedronGeometry(.155, 1), 0, 1.32, 0), 0xd9a27c), paint(tr(new T.ConeGeometry(.17, .22, 7), 0, 1.46, -.02), 0x8a1f2a)]);

/* 심어 달라고 넘어온 물건들을 진짜 모양으로 */
let KIT = null, SM = null;
function kit() { if (KIT) return KIT; TM = { pine: treeMat(clampTex('pine.webp')), bare: treeMat(clampTex('bare.webp')) }; SM = new World({ vertexColors: true }); const bark = SM, ro = SM, glowM = new X.Glow({ vertexColors: true });
  const P = [1, 5].map(s => withTrunk(pine(s * 13), trunk(.17, .05, 6.6))), B1 = [3].map(s => withTrunk(bare(s), trunk(.17, .10, 2.3))), fp = farTree(4.9, 7.7, .1), fb = farTree(6.4, 6.4, .9), sh = [shrub(4)], R1 = [rock(3, 1.1, .8, 1)], R2 = [rock(5, 6, 5.5, 5, 4), rock(9, 5, 7, 6, 4)];
  return KIT = { pine: { g: P, m: 'pine', far: fp }, bare: { g: B1, m: 'bare', far: fb }, bush: { g: sh, m: 'pine', sc: 1.1 }, rock: { g: R1, mat: ro }, crag: { g: R2, mat: ro }, man: { g: [snowman()], mat: ro }, house: { g: [cabin()], mat: ro, glow: pane(), glowM } }; }
const NAME = { round: 'bare', gold: 'pine', pine: 'pine', snow: 'pine', cactus: 'pine', bush: 'bush', bloom: 'bush', rock: 'rock', mesa: 'crag', man: 'man', house: 'house' }, lods = [];
export function plant(G, key, list) {
  const kd = key === 'round' ? null : NAME[key], K = kit(), by = new Map(), CH = 130; list.forEach((l, i) => { const k = kd || (i % 5 < 3 ? 'bare' : 'pine'), c = k + ',' + Math.floor(l.x / CH) + ',' + Math.floor(l.z / CH); by.has(c) ? by.get(c).push(l) : by.set(c, [l]); });
  const inst = (g, m, q, sh, sc = 1) => { const o = new T.InstancedMesh(g, m, q.length); q.forEach((l, i) => { const s = (l.s ?? 1) * sc * (l._v ||= .82 + ((l.x * 7.3 + l.z * 3.1) % 1 + 1) % 1 * .5); o.setMatrixAt(i, M4.compose(V(l.x, (G.userData.land ? groundAt(l.x, l.z, l.y) : l.y) - .06, l.z), Q.setFromEuler(E.set(0, (l.h || 0) + (l.x * 3.7 + l.z) % 6, 0)), V(s, s * (.92 + ((l.z * 5.3) % 1 + 1) % 1 * .2), s))); }); o.castShadow = sh; o.receiveShadow = true; o.computeBoundingSphere(); G.add(o); return o; };
  for (const [c, q] of by) { const k = K[c.split(',')[0]], tree = k.m, m = tree ? TM[k.m] : k.mat, L = []; k.g.forEach((g, v) => { const s = q.filter((_, i) => i % k.g.length === v); if (s.length) L.push(inst(g, m, s, true, k.sc || 1)); }); if (k.glow) inst(k.glow, k.glowM, q, false).receiveShadow = false; if (k.far) { const f = inst(k.far, m, q, false); f.visible = false; lods.push({ G, near: L, far: f, c: f.boundingSphere }); } }
  return new T.Object3D();
}
export function lodTick(G, cam, k = 1) { for (const l of lods) if (l.G === G) { const d = Math.hypot(l.c.center.x - cam.x, l.c.center.z - cam.z) - l.c.radius, far = d > (l.far.visible ? 62 : 74) * k; l.far.visible = far; l.near.forEach(o => { o.visible = !far; }); } }

/* ═════════ 섬의 땅: 네모 칸 높이를 이어 매끈한 눈 언덕으로 ═════════ */
let ground = null; export const groundAt = (x, z, y) => ground ? ground(x, z) ?? y : y;
const landFrag = s => s.replace('#include <common>', COMMON + `\nuniform sampler2D uSnowT,uGrit;uniform vec3 uSunC;uniform float uT;varying vec3 vWP;varying vec3 vWN;float gS;vec3 gN;
vec3 snowSSS(vec3 N,vec3 V,float sh){vec3 L=SUND;float w=clamp((dot(N,L)+.62)/1.62,0.,1.);w*=w;float back=pow(clamp(dot(V,-normalize(L+N*.35)),0.,1.),3.);return uSunC*(vec3(.95,.48,.46)*(w-max(dot(N,L),0.)*.5)*.135+vec3(1.,.55,.5)*back*.16)*(.35+.65*sh)+vec3(.045,.05,.12)*(1.-w);}`)
  .replace('#include <color_fragment>', `gN=normalize(vWN);{vec2 w=vWP.xz;vec4 g=texture2D(uGrit,w*.16),g2=texture2D(uGrit,w*1.1+.3),sn=texture2D(uSnowT,w*.085),sm=texture2D(uSnowT,w*.8);float c=nf(w*.017)*.6+nf(w*.09)*.4;gS=smoothstep(.62,.80,gN.y+(c-.5)*.32)*smoothstep(-2.6,-1.6,vWP.y+(c-.5)*2.);
vec3 soil=mix(vec3(.17,.125,.10),vec3(.25,.215,.20),g.b)*(.7+.6*g2.b);soil=mix(soil,vec3(.20,.17,.09),smoothstep(.55,.7,nf(w*.05+.4))*.5);soil*=mix(.45,1.,smoothstep(-3.2,-1.6,vWP.y));gS*=1.-.55*smoothstep(.60,.70,c)*smoothstep(.45,.62,g2.b);
diffuseColor.rgb=mix(soil,vec3(.80,.84,.92)*(.93+.1*sm.b),gS);vec2 a=(g.rg*2.-1.)*.9+(g2.rg*2.-1.)*.6,b=(sn.rg*2.-1.)*1.25+(sm.rg*2.-1.)*.35;vec2 q=mix(a,b*.8,gS);gN=normalize(gN+vec3(q.x,0.,q.y));}`)
  .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.35,.9,smoothstep(-3.1,-1.8,vWP.y)),.82,gS);').replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);')
  .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse+=gS*snowSSS(gN,normalize(cameraPosition-vWP),clamp(dot(reflectedLight.directDiffuse,vec3(.5)),0.,1.));');
export function terrain(G, W, HM, hk, C) {
  const A0 = -112, A1 = 90, B0 = -36, B1 = 84, nx = A1 - A0 + 1, nz = B1 - B0 + 1, cell = (a, b) => { const o = HM.get(hk(a, b)); if (o) return o.h; const [i, d] = W.near((a + .5) * C, (b + .5) * C); return d < 19 ? W.P[i].y - .35 : -7; }, cm = new Map(), cl = (a, b) => { const k = hk(a, b); let v = cm.get(k); if (v === undefined) cm.set(k, v = cell(a, b)); return v; };
  let H = new Float32Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = A0 + i, b = B0 + j; H[j * nx + i] = (cl(a, b) + cl(a - 1, b) + cl(a, b - 1) + cl(a - 1, b - 1)) / 4; }
  const fix = new Uint8Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const [q, d] = W.near((A0 + i) * C, (B0 + j) * C); if (d < 24) { fix[j * nx + i] = 1; if (d < 21) H[j * nx + i] = W.P[q].y - (d < 17 ? .5 : .12); } }
  for (let t = 0; t < 3; t++) { const K = H.slice(); for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i; if (!fix[k]) K[k] = H[k] * .4 + (H[k - 1] + H[k + 1] + H[k - nx] + H[k + nx]) * .15; } H = K; }
  const S = 2, at = (x, z) => { const u = clamp(x / C - A0, 0, nx - 1.001), v = clamp(z / C - B0, 0, nz - 1.001), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, q = j * nx + i, e = f * f * (3 - 2 * f), h = g * g * (3 - 2 * g); return (H[q] * (1 - e) + H[q + 1] * e) * (1 - h) + (H[q + nx] * (1 - e) + H[q + nx + 1] * e) * h; };
  ground = at; G.userData.land = 1; const m = wire(new T.MeshStandardMaterial({}), landFrag, 'land'), NX = (nx - 1) * S, NZ = (nz - 1) * S, TL = 34, hh = (x, z) => { const y = at(x, z); return y + (y > -2 ? (noise(x * .31, z * .31) - .5) * .5 * step(24, 34, W.near(x, z)[1]) : 0); };
  for (let q = 0; q < NZ; q += TL) for (let p = 0; p < NX; p += TL) { const pos = [], ix = [], w = Math.min(TL, NX - p), d = Math.min(TL, NZ - q); let top = -9; for (let j = 0; j <= d; j++) for (let i = 0; i <= w; i++) { const x = (A0 + (p + i) / S) * C, z = (B0 + (q + j) / S) * C, y = hh(x, z); top = Math.max(top, y); pos.push(x, y, z); } if (top < -5) continue; const nr = []; for (let k = 0; k < pos.length; k += 3) { const x = pos[k], z = pos[k + 2], n = V(at(x - 1.5, z) - at(x + 1.5, z), 3, at(x, z - 1.5) - at(x, z + 1.5)).normalize(); nr.push(n.x, n.y, n.z); }
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { const a = j * (w + 1) + i, b = a + w + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nr, 3)); g.setIndex(ix); const o = new T.Mesh(g, m); o.receiveShadow = o.castShadow = true; o.renderOrder = 1; G.add(o); }
}

/* ═════════ 가로등 ═════════ */
function lamps(G, W) { const L = []; for (let i = 6; i < W.N; i += 36) for (const s of [-1, 1]) { const [x, y, z, h] = W.side(i, s * 17.05); L.push({ x, y, z, h: h + (s > 0 ? -PI / 2 : PI / 2) }); }
  const pole = weldS([paint(tr(new T.CylinderGeometry(.07, .13, 8.2, 10), 0, 4.1, 0), 0x2a2e38), paint(tr(new T.TorusGeometry(2.6, .06, 8, 14, PI / 2), 0, 8.2, 2.6, 0, PI / 2, 0), 0x2a2e38), paint(tr(new T.CylinderGeometry(.06, .06, 2.7, 8), 0, 10.8 - .0, 3.95, PI / 2), 0x2a2e38), paint(tr(new T.BoxGeometry(.34, .13, 1.0), 0, 10.72, 5.35), 0x20242c)]);
  const inst = (g, m) => { const o = new T.InstancedMesh(g, m, L.length); L.forEach((l, i) => o.setMatrixAt(i, M4.compose(V(l.x, l.y - .2, l.z), Q.setFromEuler(E.set(0, l.h, 0)), V(1, 1, 1)))); G.add(o); o.computeBoundingSphere(); return o; }; inst(pole, kit() && SM).castShadow = true; const hm = new T.MeshBasicMaterial({ color: new T.Color(9, 5.4, 2.6) }); inst(tr(new T.PlaneGeometry(.28, .86), 0, 10.64, 5.35, PI / 2), hm); return L.map(l => V(l.x + Math.sin(l.h) * 5.35, l.y + 10.4, l.z + Math.cos(l.h) * 5.35)); }
/* 등불 둘레의 뽀얀 빛무리 */
function halos(G, L, size, col) { const g = new T.PlaneGeometry(1, 1), m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uC: { value: new T.Color(...col) }, uS: { value: size } }, vertexShader: 'varying vec2 vU;varying float vF;uniform float uS;void main(){vU=uv-.5;vec4 p=viewMatrix*modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float d=-p.z;vF=exp(-d*.006);p.xy+=position.xy*uS*(1.+d*.006);p.z+=.6;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 vU;varying float vF;uniform vec3 uC;void main(){float r=length(vU)*2.;float a=pow(max(1.-r,0.),3.)+.35*pow(max(1.-r,0.),12.);gl_FragColor=vec4(uC*a*vF,1.);}' }); const o = new T.InstancedMesh(g, m, L.length); L.forEach((p, i) => o.setMatrixAt(i, M4.makeTranslation(p.x, p.y, p.z))); o.frustumCulled = false; o.renderOrder = 8; o.userData.fx = 1; G.add(o); return o; }

/* ═════════ 먼 산과 바다 ═════════ */
function ranges(G, cx, cz) { [[1150, 150, 11, .50, 0], [1650, 290, 23, .30, 1], [2300, 470, 41, .16, 2]].forEach(([R, H, sd, k, z]) => { const n = 260, p = [], u = [], ix = []; for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, c = Math.cos(a), s = Math.sin(a), f = x => fbm(x * c + sd, x * s + sd * 1.7, 5), h = H * (.22 + 1.1 * Math.max(0, f(3.2) - .28) + .22 * f(17)); for (let j = 0; j <= 5; j++) { const t = j / 5; p.push(cx + c * (R + t * 90), -12 + h * t ** .9 + 0, cz + s * (R + t * 90)); u.push(t, a); } } for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const a = i * 6 + j; ix.push(a, a + 1, a + 6, a + 1, a + 7, a + 6); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals();
  const m = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uNoise: U.uNoise, uK: { value: k } }, vertexShader: 'varying vec3 vP;varying vec2 vU;varying vec3 vN;void main(){vP=(modelMatrix*vec4(position,1.)).xyz;vU=uv;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}', fragmentShader: `${NOISE}${SKY}varying vec3 vP;varying vec2 vU;varying vec3 vN;uniform float uK;void main(){vec3 d=normalize(vP-cameraPosition);vec3 fog=skyBase(normalize(vec3(d.x,max(d.y,0.)*.6+.035,d.z)));float r=nf(vec2(vU.y*4.,vU.x*.5));float sn=smoothstep(.40,.58,r+vU.x*.15);vec3 n=normalize(vN);n*=sign(dot(n,-d));float l=max(dot(n,SUND),0.);vec3 c=mix(vec3(.085,.075,.13),vec3(.40,.34,.52),sn)+vec3(.9,.38,.26)*l*sn*.8;gl_FragColor=vec4(mix(fog,c,uK*smoothstep(.02,.3,vU.x)),1.);}` }); const o = new T.Mesh(g, m); o.frustumCulled = false; G.add(o); }); return G; }
const waterFrag = s => s.replace('#include <common>', COMMON + '\nuniform sampler2D uWater;uniform float uT;varying vec3 vWP;varying vec3 vWN;').replace('#include <normal_fragment_maps>', 'float dw=length(vWP-cameraPosition);vec2 wn=(texture2D(uWater,vWP.xz*.031+uT*.010).rg+texture2D(uWater,vWP.xz*.083-uT*.017).rg+texture2D(uWater,vWP.xz*.23+uT*.03).rg*.6-1.3)*.34/(1.+dw*.004);normal=normalize((viewMatrix*vec4(normalize(vec3(wn.x,1.,wn.y)),0.)).xyz);');
export const waterM = () => wire(new T.MeshStandardMaterial({ color: 0x0b1a2a, roughness: .07, metalness: 0, envMapIntensity: 1.5 }), waterFrag, 'water');

/* 트랙 하나를 다 만든 다음 꾸미기 */
export function dress(W, id, G) {
  road(G, W, id); let L; if (id === 'isl') { L = lamps(G, W); } else { L = []; for (let i = 6; i < W.N; i += 30) for (const s of [-1, 1]) { if (W.skip?.(i)) continue; const [x, y, z, h] = W.side(i, s * 10.6); L.push(V(x, y + 5.9, z)); } }
  halos(G, L, 4.6, [1.25, .66, .28]); const c = W.P.reduce((a, p) => [a[0] + p.x / W.N, a[1] + p.z / W.N], [0, 0]); W.far = ranges(new T.Group(), ...c); W.mid = V(c[0], 12, c[1]); W.id = id;
}
