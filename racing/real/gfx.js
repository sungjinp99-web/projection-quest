/* 블록 레이싱의 빛과 재질: 노을 하늘, 안개, 부드러운 그림자, 눈 쌓이는 PBR 재질. 경주 전용 게임에서만 불러옴 */
import * as T from 'three';
const PI = Math.PI, A = '/racing/assets/';
/* 해: 낮게 뜬 노을 해 */
const EL = 13 * PI / 180; export const SUNV = new T.Vector3(.86, 0, -.50).normalize().multiplyScalar(Math.cos(EL)).setY(Math.sin(EL)).normalize();
const v3 = v => `vec3(${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)})`, SH = new T.Vector3(SUNV.x, 0, SUNV.z).normalize();
export const SUNC = new T.Color(1, .47, .24), SUNI = 4.1;
/* ── 하늘 색: 하늘, 안개, 주변 빛이 모두 같은 식을 씀 ── */
export const SKY = `
const vec3 SUND=${v3(SUNV)};const vec3 SUNH=${v3(SH)};
vec3 skyBase(vec3 d){float y=max(d.y,0.),m=clamp(dot(normalize(vec3(d.x,0.,d.z)+1e-4),SUNH)*.5+.5,0.,1.);
vec3 zen=mix(vec3(.036,.066,.190),vec3(.115,.085,.235),m),mid=mix(vec3(.190,.165,.390),vec3(.640,.235,.420),m*m),hor=mix(vec3(.400,.270,.480),vec3(1.18,.430,.290),pow(m,2.2));
vec3 c=mix(hor,mid,smoothstep(.0,.20,y));c=mix(c,zen,smoothstep(.10,.68,y));float s=max(dot(d,SUND),0.);
return c+vec3(1.5,.52,.20)*pow(s,18.)*.27+vec3(2.6,1.15,.46)*pow(s,260.)*1.1;}
`;
/* ── 안개: 멀어질수록 그 방향의 지평선 색으로 ── */
const C = T.ShaderChunk;
C.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogV;\n#endif'; C.fog_vertex = '#ifdef USE_FOG\nvFogV=mvPosition.xyz;\n#endif';
C.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor;uniform float fogNear;uniform float fogFar;varying vec3 vFogV;\n#ifndef SKYF\n#define SKYF\n' + SKY + '\n#endif\n#endif';
C.fog_fragment = `#ifdef USE_FOG
{float d=max(length(vFogV)-14.,0.);vec3 r=normalize((vec4(vFogV,0.)*viewMatrix).xyz);float h=max(cameraPosition.y+r.y*d*.5,0.);float f=1.-exp(-pow(d/fogFar*1.35,1.35)*exp(-h*.012));
gl_FragColor.rgb=mix(gl_FragColor.rgb,skyBase(normalize(vec3(r.x,max(r.y,.0)*.6+.035,r.z))),clamp(f,0.,1.)*fogColor.g);}
#endif`;
/* ── 부드러운 그림자: 물체에서 멀어질수록 흐려짐 ── */
{ const k = C.shadowmap_pars_fragment, i = k.indexOf('float getShadow('), j = k.indexOf('vec2 cubeToUV'); C.shadowmap_pars_fragment = k.slice(0, i) + `
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec2 vogel(int i,int n,float a){float r=sqrt((float(i)+.5)/float(n)),t=float(i)*2.39996323+a;return vec2(cos(t),sin(t))*r;}
float getShadow(sampler2D shadowMap,vec2 mapSize,float bias,float radius,vec4 c){
c.xyz/=c.w;c.z+=bias;if(c.x<0.||c.x>1.||c.y<0.||c.y>1.||c.z>1.)return 1.;
float a=ign(gl_FragCoord.xy)*6.2831853,W=radius/mapSize.x,b=0.,n=0.;
for(int i=0;i<6;i++){float z=unpackRGBAToDepth(texture2D(shadowMap,c.xy+vogel(i,6,a)*W*5.));if(z<c.z){b+=z;n+=1.;}}
if(n<.5)return 1.;float p=clamp((c.z-b/n)*26.,.22,1.)*W*6.,s=0.;
for(int i=0;i<10;i++)s+=step(c.z,unpackRGBAToDepth(texture2D(shadowMap,c.xy+vogel(i,10,a)*p)));s/=10.;
vec2 e=abs(c.xy-.5)*2.;return mix(s,1.,smoothstep(.80,.98,max(e.x,e.y)));}
` + k.slice(j < 0 ? k.lastIndexOf('#endif') : k.lastIndexOf('\n', j)); }
/* 해를 등진 면은 그림자를 셈하지 않음 */
C.lights_fragment_begin = C.lights_fragment_begin.replace('directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap', 'directLight.color *= ( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0. ) ? getShadow( directionalShadowMap'); if (!C.lights_fragment_begin.includes('directLight.direction ) > 0. ) ? getShadow( directionalShadowMap')) console.warn('그림자 줄 못 찾음');
/* ── 그림 재료 ── */
const L = new T.TextureLoader(), wait = []; export const tex = (n, srgb, wrap = T.RepeatWrapping) => { let ok; wait.push(new Promise(r => { ok = r; })); const t = L.load(A + n, () => ok(), undefined, () => ok()); t.wrapS = t.wrapT = wrap; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; };
export const TX = { grit: tex('grit.webp'), snow: tex('snow.webp'), noise: tex('noise.webp'), asp: tex('asphalt.webp'), water: tex('water.webp') }, ready = () => Promise.all(wait);
export const U = { uT: { value: 0 }, uGrit: { value: TX.grit }, uSnowT: { value: TX.snow }, uNoise: { value: TX.noise }, uAsp: { value: TX.asp }, uWater: { value: TX.water }, uRefl: { value: null }, uReflM: { value: new T.Matrix4() }, uReflP: { value: new T.Vector4(0, 1, 0, 0) }, uReflOn: { value: 0 }, uWet: { value: 1 }, uSunC: { value: new T.Vector3(SUNC.r, SUNC.g, SUNC.b).multiplyScalar(SUNI) }, uLampK: { value: 1 }, uHead: { value: new T.Vector4(0, 0, 0, 0) }, uHeadD: { value: new T.Vector4(0, 0, 1, 0) } };
const PV = '\n#include <common>\nvarying vec3 vWP;varying vec3 vWN;\n', PV2 = `
#include <project_vertex>
{vec4 q=vec4(transformed,1.);vec3 n=normal;
#ifdef USE_INSTANCING
q=instanceMatrix*q;n=mat3(instanceMatrix)*n;
#endif
vWP=(modelMatrix*q).xyz;vWN=mat3(modelMatrix)*n;}
`;
export const NOISE = `uniform sampler2D uNoise;float n1(vec2 p){return texture2D(uNoise,p).r;}float nf(vec2 p){return texture2D(uNoise,p).g*.62+texture2D(uNoise,p*3.7+.31).b*.38;}`;
/* 눈: 노이즈로 쌓인 정도를 정하고, 빛이 눈 속으로 스며들어 그늘 쪽까지 은은하게 번지게 함(SSS) */
const SNOWF = `uniform sampler2D uSnowT,uGrit;uniform vec3 uSunC;uniform float uT;varying vec3 vWP;varying vec3 vWN;
float gSnow=0.,gThin=0.;vec3 gNW=vec3(0.,1.,0.);
vec3 bumpY(vec3 n,vec2 g){return normalize(n+vec3(g.x,0.,g.y));}
vec3 snowSSS(vec3 N,vec3 V,float sh){vec3 L=SUND;float w=clamp((dot(N,L)+.62)/1.62,0.,1.);w*=w;float back=pow(clamp(dot(V,-normalize(L+N*.35)),0.,1.),3.);
return uSunC*(vec3(.95,.48,.46)*(w-max(dot(N,L),0.)*.5)*.135+vec3(1.,.55,.5)*back*.16)*(.35+.65*sh)+vec3(.045,.05,.12)*(1.-w);}
float glint(vec2 p,vec3 V){vec2 q=p*62.;vec2 i=floor(q);vec3 r=fract(sin(vec3(dot(i,vec2(127.1,311.7)),dot(i,vec2(269.5,183.3)),dot(i,vec2(419.2,371.9))))*43758.5);float s=smoothstep(.5,.1,length(fract(q)-.5));vec3 h=normalize(r-.5+vec3(0.,.8,0.));return s*pow(max(dot(h,normalize(V+SUND)),0.),220.)*step(.72,r.x);}
`;
const TINT = `{vec3 aN=abs(gNW);vec2 uv=aN.y>.6?vWP.xz:aN.x>aN.z?vWP.zy:vWP.xy;vec2 uX=dFdx(uv),uY=dFdy(uv);bool nr=distance(vWP,cameraPosition)<70.;vec4 g=texture2D(uGrit,uv*.23),g2=vec4(.5);if(nr)g2=textureGrad(uGrit,uv*1.7+.37,uX*1.7,uY*1.7);`;
/* 블록 세상의 모든 단색 재질을 PBR로. 윗면에는 눈이 쌓이고, 유리는 하늘을 비춤 */
const worldFrag = s => s.replace('#include <common>', '#include <common>\n#ifndef SKYF\n#define SKYF\n' + SKY + '\n#endif\n' + NOISE + SNOWF)
  .replace('#include <color_fragment>', `#include <color_fragment>
gNW=normalize(vWN)*(gl_FrontFacing?1.:-1.);${TINT}
float wash=n1(uv*.035)*.5+g.b*.5;diffuseColor.rgb*=mix(.68,1.12,wash);
float gl=0.;
#ifdef USE_COLOR
{vec3 c=vColor.rgb;gl=smoothstep(.02,.09,c.b-c.r)*smoothstep(.36,.14,c.r)*step(c.r,c.g+.02)*step(aN.y,.5);}
#endif
gThin=gl;
#ifndef NOSNOW
{float cov=n1(vWP.xz*.021)*.55+texture2D(uNoise,vWP.xz*.13).g*.45;gSnow=smoothstep(.38,.72,gNW.y+(cov-.5)*.55)*smoothstep(.20,.36,cov+gNW.y*.12);
float side=smoothstep(.60,.80,g2.b*.45+g.b*.6)*step(aN.y,.4)*.30*smoothstep(3.,0.,vWP.y);gSnow=max(gSnow,side);}
#endif
diffuseColor.rgb=mix(mix(diffuseColor.rgb,vec3(.42,.46,.56),gl),vec3(.80,.84,.92)*(.93+.1*g2.b),gSnow);
vec2 gn=(g.rg*2.-1.)*.55+(g2.rg*2.-1.)*.5;gn*=1.-gl;vec3 n3=aN.y>.6?vec3(gn.x,0.,gn.y):aN.x>aN.z?vec3(0.,gn.y,gn.x):vec3(gn.x,gn.y,0.);
vec2 sn=vec2(0.),dX=dFdx(vWP.xz),dY=dFdy(vWP.xz);if(nr&&gSnow>.02)sn=(textureGrad(uSnowT,vWP.xz*.11,dX*.11,dY*.11).rg*2.-1.)*.9+(textureGrad(uSnowT,vWP.xz*.9,dX*.9,dY*.9).rg*2.-1.)*.35;
gNW=normalize(gNW+mix(n3*.55,vec3(sn.x,0.,sn.y)*.8,gSnow));gWash=g2.b;}`)
  .replace('float gSnow=0.', 'float gWash=.5;float gSnow=0.')
  .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor*mix(.75,1.05,gWash),.07,gThin),.82,gSnow);')
  .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.92,gThin*(1.-gSnow));')
  .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize((viewMatrix*vec4(gNW,0.)).xyz);')
  .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
if(gSnow>.01){vec3 V=normalize(cameraPosition-vWP);float lum=clamp(dot(reflectedLight.directDiffuse,vec3(.5)),0.,1.);reflectedLight.indirectDiffuse+=gSnow*(snowSSS(gNW,V,lum)+uSunC*glint(vWP.xz,V)*lum*1.6);}`);
let uid = 0;
/* 원래 코드가 onBeforeCompile을 따로 넣어도 함께 동작하게 엮음 */
export function wire(m, frag, key, un = {}) {
  let user = null, uk = null; Object.defineProperty(m, 'onBeforeCompile', { get: () => q => { Object.assign(q.uniforms, U, un); user && user(q); q.vertexShader = q.vertexShader.replace('#include <color_vertex>', '#ifdef WEAR\nvColor=color.r>.95&&color.b>.95?instanceColor:color;\n#else\n#include <color_vertex>\n#endif').replace('#include <common>', PV).replace('#include <project_vertex>', PV2); q.fragmentShader = frag(q.fragmentShader); }, set: f => { user = f; }, configurable: true });
  Object.defineProperty(m, 'customProgramCacheKey', { get: () => () => key + '|' + (uk ? uk() : ''), set: f => { uk = f; }, configurable: true }); return m;
}
export class World extends T.MeshStandardMaterial { constructor(o = {}) { const { wear, snow = true, roughness = .86, metalness = 0, ...p } = o; delete p.emissiveMap; super({ ...p, roughness, metalness }); if (o.emissiveMap) this.emissiveMap = o.emissiveMap; if (!snow) this.defines.NOSNOW = 1; if (o.wear) this.defines.WEAR = 1; wire(this, worldFrag, 'W' + (o.wear ? 'w' : '') + (snow ? 1 : 0)); } }
/* 스스로 빛나는 것: 창문 불빛은 따뜻한 색으로 저마다 다르게 */
export class Glow extends T.MeshBasicMaterial { constructor(o = {}) { super(o); if (o.fog === false && !o.vertexColors) return; const hot = !!o.vertexColors;
  wire(this, s => s.replace('#include <common>', '#include <common>\nvarying vec3 vWP;varying vec3 vWN;').replace('#include <color_fragment>', '#include <color_fragment>\n' + (hot ? `{vec3 c=floor(vWP*vec3(.34,.31,.34)+.01);float h=fract(sin(dot(c,vec3(12.9,78.2,37.7)))*43758.5);vec3 w=mix(vec3(1.,.56,.24),vec3(1.,.80,.55),h);float cool=step(.10,diffuseColor.b-diffuseColor.r);diffuseColor.rgb=mix(diffuseColor.rgb*1.35,w*(.42+1.15*h*h)*(.62+.6*smoothstep(0.,1.,fract(vWP.y*.31+.2)))*(.8+.3*step(.5,fract(vWP.x*.9+vWP.z*.9))),cool);}` : 'diffuseColor.rgb*=1.15;')), 'G' + (hot ? 1 : 0)); } }
/* ── 하늘 돔: 구름은 겹친 노이즈, 아래쪽이 노을빛을 받음 ── */
const skyF = `varying vec3 vD;uniform float uT,uEnv;${NOISE}${SKY}
float cl(vec2 p){float a=0.,w=.5;for(int i=0;i<5;i++){a+=texture2D(uNoise,p).r*w;p=p*2.13+vec2(.17,.41);w*=.52;}return a/.97;}
void main(){vec3 d=normalize(vD);vec3 c=skyBase(vec3(d.x,max(d.y,.004),d.z));float s=max(dot(d,SUND),0.);
float t=uT*.0006;vec2 p=d.xz/(max(d.y,.0)+.16);vec2 q=p*vec2(.040,.062)+t;float w=cl(q*1.7+3.);float k=cl(q+w*.085);float den=smoothstep(.43,.66,k)*smoothstep(.01,.12,d.y);
float k2=cl(q+w*.085+SUNH.xz*.016);float lit=clamp((k-k2)*7.+.45,0.,1.);float m=clamp(dot(normalize(d.xz+1e-4),SUNH.xz)*.5+.5,0.,1.);
vec3 hot=mix(vec3(.66,.28,.46),vec3(1.75,.58,.30),pow(m,1.8)),dk=mix(vec3(.13,.11,.27),vec3(.30,.15,.31),m);vec3 cc=mix(dk,hot,lit*(.35+.65*smoothstep(.7,.05,d.y)));cc+=vec3(3.2,1.3,.5)*pow(s,10.)*lit*.35;
c=mix(c,cc,den*.88);float st=step(.9975,fract(sin(dot(floor(d.xz/(d.y+.3)*190.),vec2(12.9898,78.233)))*43758.5));c+=st*smoothstep(.35,.8,d.y)*(1.-den)*.35;
float disk=smoothstep(.99955,.99985,s);c+=vec3(26.,9.,3.)*disk*(1.-den*.6);
if(uEnv>.5&&d.y<0.)c=mix(c,vec3(.34,.24,.37),smoothstep(0.,-.12,d.y));gl_FragColor=vec4(c,1.);}`;
export const skyM = env => new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: { uT: U.uT, uNoise: U.uNoise, uEnv: { value: env } }, vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}', fragmentShader: skyF });
export function makeEnv(ren) { const s = new T.Scene(); s.add(new T.Mesh(new T.SphereGeometry(50, 48, 32), skyM(1))); const p = new T.PMREMGenerator(ren), e = p.fromScene(s, 0, .1, 100).texture; p.dispose(); return e; }
/* THREE 대신 건네줄 묶음: 이름이 같은 재질만 바꿔치기 */
/* 구름까지 그린 하늘을 여섯 면 그림으로 구워 둠: 매 순간 다시 계산하지 않아 가벼움 */
const skyRT = {}; export function bakeSky(ren, id, far, c) { if (!skyRT[id]) { const rt = skyRT[id] = new T.WebGLCubeRenderTarget(1280, { type: T.HalfFloatType, generateMipmaps: false, minFilter: T.LinearFilter }), s = new T.Scene(), dome = new T.Mesh(new T.SphereGeometry(50, 48, 32), skyM(0)); dome.position.copy(c); dome.renderOrder = -1; s.add(dome); far && s.add(far); const q = new T.CubeCamera(.5, 5000, rt); q.position.copy(c); q.update(ren, s); } return skyRT[id].texture; }
export function skyBox() { return new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: true, fog: false, uniforms: { tS: { value: null } }, vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}', fragmentShader: 'varying vec3 vD;uniform samplerCube tS;void main(){gl_FragColor=vec4(textureCube(tS,vD).rgb,1.);}' }); }
export const SWAP = { ...T, MeshLambertMaterial: World, MeshBasicMaterial: Glow };
