/* 반 대회: 6명씩 조별 경기 → 조 1등끼리 결승. 선생님 화면이 심판이자 중계석 */
import { Net } from './net.js';
import { THREE, PI, V, mix, clamp, damp, step, canvas, FONT } from './core.js';
const COL = [0xf0480a, 0x1c6fe8, 0xf0b400, 0x18a05e, 0x8a42dc, 0xee4f9b], SIZE = 6, esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), hex = c => '#' + c.toString(16).padStart(6, '0'), clean = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 8);
const rid = () => Math.random().toString(36).slice(2, 9), store = (k, v) => { try { if (v === undefined) return JSON.parse(sessionStorage.getItem(k)); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
const fmt = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`, SLOT_S = [-6, -6, -14, -14, -22, -22], SLOT_L = [2.6, -2.6, 2.6, -2.6, 2.6, -2.6];
const BN = ['가람', '나래', '다온', '라온', '마루', '바다', '사랑', '아라', '자람', '차오름', '하늘', '한별', '새봄', '여울', '이든', '초롱', '보람', '슬기', '미르', '누리', '도담', '로운', '해솔', '윤슬', '예솔', '은결', '지음', '찬솔', '푸름', '단비'];

export function Live(A) {                                         // A: 게임이 내어 주는 기능
  const { $, $$, P, N, START, LAPS, R, CFG } = A, box = $('#live'), L = { on: false, host: false, racing: false, me: null, st: null };
  let net = null, code = '', tick = 0, rate = .24, rem = [];                    // rem: 원격 차들
  const ui = h => { if (ui.h !== h) { ui.h = h; box.innerHTML = h; } }, click = (s, f) => { const e = box.querySelector(s); if (e) e.onclick = f; };
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), r2 = (v, n = 100) => Math.round(v * n) / n;
  /* 이름표가 달린 차 */
  function tag(name, c) { const t = canvas(512, 128, (x, w, h) => { x.font = `900 74px ${FONT}`; const tw = Math.min(490, x.measureText(name).width + 50); x.fillStyle = 'rgba(13,20,34,.86)'; x.fillRect((w - tw) / 2, 8, tw, 100); x.fillStyle = c; x.fillRect((w - tw) / 2, 98, tw, 14); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name, w / 2, 56, 460); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false })); s.scale.set(6.4, 1.6, 1); s.position.y = 3.6; s.renderOrder = 30; return s; }
  function racer(p, k) { const r = A.rival(COL[k], p.n, p.f === 'die' ? 1 : 0), o = { id: p.id, k, n: p.n, c: COL[k], g: r, s: SLOT_S[k], lat: SLOT_L[k], u: 0, fin: 0, b: 0, pv: 0, tw: 0, hit: 0, ns: SLOT_S[k], nl: SLOT_L[k], nu: 0, nt: 0, age: 0, bot: p.bot, K: p.K || 1 }; o.tag = tag(p.n, hex(COL[k])); r.add(o.tag); A.seat(o); return o; }
  /* 받은 위치 사이를 부드럽게 이어 달리기 */
  function follow(r, dt) { r.age += dt; const T = r.ns + r.nu * Math.min(r.age + .16, 1.1), e = T - r.s; r.u = r.nu; if (Math.abs(e) > 30) r.s = T; else r.s += r.nu * dt * (r.age < 1.2 ? 1 : 0) + e * (1 - Math.exp(-4.5 * dt)); r.pv *= Math.exp(-4 * dt); r.lat = clamp(damp(r.lat + r.pv * dt, r.nl, 5, dt), -16, 16); r.tw = damp(r.tw, r.nt, 6, dt); }
  const take = (r, q) => { r.ns = q[1]; r.nl = q[2]; r.nu = q[3]; r.nt = q[4]; if (q[5] && !r.fin) r.fin = q[5]; r.age = 0; r.seen = Date.now(); };
  const spin = (r, dt) => { const a = A.seat(r); r.g.body.rotation.z = a.k * r.u * .06; r.g.w.forEach(w => { w.s.rotation.x += r.u / .33 * dt; }); };
  L.remote = dt => { const c = A.S().cam === 1; rem.forEach(r => { follow(r, dt); spin(r, dt); if (c) r.tag.scale.set(3, .75, 1); else r.tag.scale.set(6.4, 1.6, 1); r.tag.position.y = c ? 2.3 : 3.6; }); };
  L.col = () => COL[L.k];

  /* ═════════ 학생 ═════════ */
  const mine = () => L.st?.pl.find(p => p[0] === L.me.id);
  function enter(c0 = '') {                                       // 이름 넣고 들어가기
    A.show('live'); box.className = 'st'; const m = store('car-live') || {};
    ui(`<div class="pan"><h1>반 대회 참가</h1><label>대회 번호<input id="lc" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="선생님 화면의 숫자 4개" value="${esc(c0 || m.code || '')}"></label><label>학번 또는 이름<input id="ln" maxlength="8" autocomplete="off" placeholder="예: 2312" value="${esc(m.n || '')}"></label><p class="er" id="le"></p><button class="btn pri" id="lj">들어가기</button><button class="btn" id="lb">처음 화면으로</button></div>`);
    click('#lb', quit); const go = () => { const c = $('#lc').value.trim(), n = clean($('#ln').value); if (!/^\d{4}$/.test(c)) return $('#le').textContent = '대회 번호는 숫자 4개예요.'; if (!n) return $('#le').textContent = '학번이나 이름을 써 주세요.'; join(c, n); }; click('#lj', go); box.onkeydown = e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') go(); }; ($('#lc').value ? $('#ln') : $('#lc')).focus();
  }
  function join(c, n) {
    const m = store('car-live') || {}; L.me = { id: m.code === c && m.id ? m.id : rid(), n, f: m.code === c ? m.f || null : null }; store('car-live', { code: c, n, id: L.me.id, f: L.me.f }); L.on = true; L.host = false; L.st = null; code = c; net?.close(); net = Net(CFG.url, CFG.key, c); net.onstate = () => draw(); net.sub('down', got, hello); clearInterval(L.iv); L.tries = 0; L.iv = setInterval(() => { if (!mine()) { L.tries++; hello(); draw(); } }, 3500); draw();
  }
  const hello = () => net.post('up', { t: 'join', id: L.me.id, n: L.me.n, f: L.me.f });
  function got(m) {
    if (m.t === 'st') { const o = L.st; L.st = m; const me = mine(); if (me) { L.me.n = me[1]; if (!!me[3] !== !!L.me.f && L.me.f) hello(); } sync(o); draw(); }
    if (m.t === 'go') { const k = L.st?.rc?.indexOf(L.me.id) ?? -1; if (k >= 0 && A.S() && L.racing && A.S().wait) { const s = A.S(); s.wait = false; s.t = -m.in / 1000 + .08; A.release(); } }
  }
  function sync() {                                               // 내 차례가 되면 트랙으로, 끝나면 대기실로
    const s = L.st, k = s.rc ? s.rc.indexOf(L.me.id) : -1, key = s.ht + ':' + s.run, on = (s.sg === 'grid' || s.sg === 'race') && k >= 0;
    if (on && L.heat !== key && s.sg === 'grid') { L.heat = key; L.k = k; L.racing = true; tick = .5; const f = L.me.f || 'gas'; rem = s.rc.map((id, j) => j === k || !id ? null : racer(info(id), j)).filter(Boolean); net.sub('race', p => { if (!L.racing) return; p.forEach(q => { const r = rem.find(r => r.k === q[0]); if (r) take(r, q); }); }); net.sub('u' + k, () => { }); L.uk = k; A.startOnline(f, L.me.n, COL[k], rem, SLOT_S[k], SLOT_L[k]); A.show('race'); }
    else if (on && L.racing && s.sg === 'race' && A.S()?.wait) { A.S().wait = false; A.S().t = -2.2; }
    else if (!on && L.racing || on && L.heat !== key && L.racing) leave();
  }
  const info = id => { const p = L.st.pl.find(q => q[0] === id) || [id, '?', 0, 'gas']; return { id, n: p[1], f: p[3] }; };
  function leave() { L.racing = false; net?.unsub('race'); if (L.uk !== undefined) net?.unsub('u' + L.uk); A.leaveOnline(); rem = []; A.show('live'); ui.h = ''; }
  L.finish = () => { tick = 9; };
  L.build = f => { L.me.f = null; A.dress(f); A.openBuild(false); A.goLabel(); };
  L.ready = () => {                                               // 조립 검사: 다 맞아야 출전
    const j = A.judge(), bad = j.stop || j.soft[0]; if (bad) { const f = A.FB[bad]; $('#lvm').innerHTML = `<b>${f.at + 1}번 자리를 다시 봐요</b><span>${f.h}</span>`; $('#lvm').hidden = false; clearTimeout(L.tm); L.tm = setTimeout(() => { $('#lvm').hidden = true; }, 5200); A.focusSlot(f.at); return; }
    L.me.f = A.fuel(); store('car-live', { code, n: L.me.n, id: L.me.id, f: L.me.f }); hello(); A.leaveOnline(); A.show('live'); ui.h = ''; draw();
  };
  L.draw = () => { ui.h = ''; draw(); };
  function draw() {
    if (!L.on) return; if (L.host) return drawHost(); if (A.mode() === 'build' || L.racing) { return; } if (A.mode() !== 'live') A.show('live'); box.className = 'st'; const s = L.st, me = mine(), off = net.state !== 'on' ? '<p class="er">인터넷에 다시 연결하고 있어요</p>' : '';
    if (!me) return ui(`<div class="pan"><h1>들어가는 중이에요</h1><p>${L.tries > 2 ? `${esc(code)}번 대회를 찾지 못했어요. 선생님 화면이 켜져 있는지, 번호가 맞는지 확인해 주세요.` : '선생님 화면과 연결하고 있어요.'}</p>${off}<button class="btn" id="lb">번호 다시 쓰기</button></div>`), click('#lb', () => { stop(); enter(); });
    const g = me[2], fin = s.ht >= s.H, inNow = s.rc?.includes(L.me.id), res = s.rs?.find(r => r[0] === L.me.id), win = me[4]; let h = '', p = '';
    if (s.sg === 'champ') { const c = s.pl.find(q => q[0] === s.ch); h = s.ch === L.me.id ? '최종 우승!' : `우승: ${esc(c ? c[1] : '')}`; p = s.ch === L.me.id ? '우리 반 챔피언이에요. 축하해요!' : '모두 수고했어요!'; }
    else if (s.sg === 'result' && res) { const k = s.rs.indexOf(res) + 1; h = res[1] ? `${k}등` : '완주하지 못했어요'; p = k === 1 && res[1] ? (fin ? '최종 우승!' : s.H > 1 ? '결승에 나가요!' : '우승했어요!') : '멋진 경주였어요. 이제 친구들을 응원해 주세요.'; if (res[1]) p += `<br>기록 ${fmt(res[1])}`; }
    else if (!L.me.f && !me[3]) { h = '자동차를 만들어요'; p = '엔진을 고르고 부품 10개를 모두 맞춰야 경기에 나갈 수 있어요.'; }
    else if (s.sg === 'race' || s.sg === 'grid') { h = fin ? '결승 경기 중' : `${s.ht + 1}조 경기 중`; p = '선생님 화면을 보면서 응원해요!'; }
    else { h = '준비 끝!'; p = '선생님이 경기를 시작하면 화면이 저절로 바뀌어요.'; }
    const turn = win ? '결승 진출' : g < 0 ? '조를 기다리는 중' : `${g + 1}조`; ui(`<div class="pan${s.ch === L.me.id && s.sg === 'champ' ? ' win' : ''}"><div class="who"><b>${esc(me[1])}</b><i>${turn}</i>${me[3] ? `<i>${me[3] === 'gas' ? '가솔린' : '디젤'}</i>` : ''}</div><h1>${h}</h1><p>${p}</p>${off}${!me[3] && !inNow ? '<div class="two"><button class="btn gas" id="b1">가솔린 만들기</button><button class="btn die" id="b2">디젤 만들기</button></div>' : !inNow && s.sg !== 'champ' && (win || g >= s.ht) ? '<button class="btn" id="b3">자동차 다시 만들기</button>' : ''}<button class="btn sm" id="lb">대회에서 나가기</button></div>`);
    click('#b1', () => L.build('gas')); click('#b2', () => L.build('die')); click('#b3', () => { const f = me[3]; L.me.f = null; me[3] = 0; net.post('up', { t: 'join', id: L.me.id, n: L.me.n, f: null }); ui.h = ''; draw(); }); click('#lb', () => { if (L.sure || (L.sure = 1, setTimeout(() => { L.sure = 0; }, 3000), box.querySelector('#lb').textContent = '한 번 더 누르면 나가요', 0)) { net.post('up', { t: 'bye', id: L.me.id }); store('car-live', null); quit(); } });
  }
  function stop() { clearInterval(L.iv); net?.close(); net = null; if (L.racing) { L.racing = false; A.leaveOnline(); } rem = []; L.on = L.host = false; L.st = null; L.heat = null; ui.h = ''; $('#lvm').hidden = true; A.undress(); }
  function quit() { stop(); A.home(); }

  /* ═════════ 선생님 ═════════ */
  let H = null, hs = [], cam = { p: V(0, 60, 60), l: V(0, 0, 0), m: 0 }, clock = 0, stDue = 0, stLast = 0, qr = '';
  const save = () => store('car-host', { ...H, sg: H.sg === 'race' ? 'grid' : H.sg }), heats = () => Math.max(1, Math.ceil(H.pl.length / SIZE)), by = id => H.pl.find(p => p.id === id), isFinal = () => H.H > 1 && H.ht >= H.H, title = () => isFinal() ? '결승' : `${H.ht + 1}조`;
  const members = () => isFinal() ? H.win.map(by).filter(Boolean) : H.pl.filter(p => p.g === H.ht);
  function hostOpen() {
    const o = store('car-host'); H = o && o.pl ? o : { code: String(1000 + Math.random() * 9000 | 0), pl: [], sg: 'lobby', ht: 0, H: 0, run: 0, rc: null, rs: null, win: [], ch: null, log: [] }; code = H.code; L.on = L.host = true; net?.close(); net = Net(CFG.url, CFG.key, code); net.onstate = v => { if (v === 'on') hs.forEach(r => { r.seen = Date.now(); }); drawHost(); }; net.sub('up', hear); net.sub('down', () => { }, () => push()); net.sub('race', () => { }); for (let k = 0; k < SIZE; k++) net.sub('u' + k, q => { const r = hs.find(r => r.k === k); if (r && !r.bot && (H.sg === 'grid' || H.sg === 'race')) { if (!r.here) { r.here = true; drawHost(); } if (H.sg === 'race') take(r, q); } });
    A.show('live'); A.hostScene(true); box.className = 'ho'; makeQR(); clearInterval(L.iv); L.iv = setInterval(() => { if (Date.now() - stLast > 7000) push(true); drawHost(); }, 900); if (H.sg === 'grid') grid(); push(true); drawHost();
  }
  function hear(m) {
    if (m.t === 'join') { let p = by(m.id); const n = clean(m.n) || '이름 없음'; if (!p) { if (H.pl.length >= 36) return; let q = n, i = 2; while (H.pl.some(x => x.n === q)) q = `${n}(${i++})`; p = { id: m.id, n: q, g: -1 }; H.pl.push(p); if (H.sg === 'lobby') deal(false); else { p.g = seatLate(); if (p.g < 0 && !isFinal() && !H.ch && H.H < SIZE) p.g = H.H++; } } p.f = m.f === 'gas' || m.f === 'die' ? m.f : null; p.off = 0; push(); drawHost(); }
    if (m.t === 'bye') { const p = by(m.id); if (p && !H.rc?.includes(m.id)) { H.pl = H.pl.filter(q => q !== p); if (H.sg === 'lobby') deal(false); push(); drawHost(); } }
  }
  const seatLate = () => { for (let g = H.sg === 'result' || H.sg === 'race' ? H.ht + 1 : H.ht; g < H.H; g++) if (H.pl.filter(p => p.g === g).length < SIZE) return g; return -1; };   // 늦게 온 학생은 남은 조로
  function deal(mixup) { if (mixup) H.pl.sort(() => Math.random() - .5); const n = heats(); H.H = n; H.pl.forEach((p, i) => { p.g = i % n; }); if (!mixup) { const b = Math.floor(H.pl.length / n), x = H.pl.length % n; let i = 0; for (let g = 0; g < n; g++) for (let j = 0; j < b + (g < x ? 1 : 0); j++) H.pl[i++].g = g; } }
  function push(now) { save(); stDue = now ? 1 : Math.max(stDue, 1); if (now) flush(); else if (!push.t) push.t = setTimeout(() => { push.t = 0; if (stDue) flush(); }, Math.max(60, 1300 - (Date.now() - stLast))); }
  function flush() { stDue = 0; stLast = Date.now(); net.send('down', { t: 'st', sg: H.sg, ht: H.ht, H: H.H, run: H.run, rc: H.rc, rs: H.rs, ch: H.ch, pl: H.pl.map(p => [p.id, p.n, p.g, p.f || 0, H.win.includes(p.id) ? 1 : 0]) }); }
  function grid() { hs.forEach(r => R.remove(r.g)); const m = members().filter(p => p.f).slice(0, SIZE).sort(() => Math.random() - .5);   // 출발 자리는 매번 섞음
    H.rc = m.map(p => p.id); H.run++; H.rs = null; H.sg = 'grid'; hs = m.map((p, k) => racer(p, k)); hs.forEach(r => { R.add(r.g); if (r.bot) r.here = true; }); clock = -99; H.first = 0; A.calm(); push(true); drawHost(); }
  function go() { if (!hs.some(r => r.here)) return drawHost(); hs = hs.filter(r => { if (r.here) return true; R.remove(r.g); H.rc[r.k] = ''; return false; }); H.sg = 'race'; clock = -3.6; net.send('down', { t: 'go', in: 3600 }); hs.forEach(r => { r.seen = Date.now(); }); push(); drawHost(); }
  function end() { const o = [...hs].sort((a, b) => a.fin && b.fin ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.s - a.s); H.rs = o.map(r => [r.id, r.fin ? r2(r.fin) : 0]); const w = o[0]; if (isFinal() || H.H === 1) H.ch = w.id; else { H.win = H.win.filter(i => by(i)?.g !== H.ht); H.win.push(w.id); } H.log[H.ht] = H.rs; H.sg = 'result'; A.party(w.g.position); push(true); drawHost(); }
  function next() { if (H.ch) { H.sg = 'champ'; H.rc = null; hs.forEach(r => R.remove(r.g)); hs = []; A.party(V(P[START].x, 0, P[START].z)); push(true); return drawHost(); } H.ht++; H.rc = H.rs = null; while (H.ht < H.H && !H.pl.some(p => p.g === H.ht)) H.ht++; H.sg = 'lobby2'; hs.forEach(r => R.remove(r.g)); hs = []; A.calm(); push(true); drawHost(); }
  function again() { if (!isFinal()) H.win = H.win.filter(i => by(i)?.g !== H.ht); H.ch = null; grid(); }
  function bots(n) { const used = new Set(H.pl.map(p => p.n)), nm = BN.filter(x => !used.has(x)); for (let i = 0; i < n && H.pl.length < 36; i++) { let q = nm[i] || `로봇${H.pl.length + 1}`; H.pl.push({ id: 'b' + rid(), n: q, g: -1, f: Math.random() < .5 ? 'gas' : 'die', bot: 1, K: .84 + Math.random() * .16 }); } deal(false); push(); drawHost(); }
  function makeQR() { const u = `${location.origin}/race/?room=${code}`; const mk = () => { try { const q = window.qrcode(0, 'M'); q.addData(u); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; qr = `<svg class="qr" viewBox="-3 -3 ${n + 6} ${n + 6}" shape-rendering="crispEdges" role="img" aria-label="참가 QR"><path fill="#fff" d="M-3-3h${n + 6}v${n + 6}h-${n + 6}z"/><path fill="#0f1624" d="${d}"/></svg>`; ui.h = ''; drawHost(); } catch { } }; if (window.qrcode) return mk(); const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js'; s.onload = mk; document.head.append(s); }
  /* 가상 학생 운전 */
  function drive(r, dt) { const i = ((START + Math.round(r.s)) % N + N) % N; let lim = 36.5 * r.K; for (let j = 2; j < 46; j += 4) lim = Math.min(lim, Math.sqrt(12 * r.K * r.K / (Math.abs(P[(i + j) % N].k) + 1e-4) + 12.6 * j)); lim *= 1 - clamp(P[i].s * 1.1, 0, .22); if (clock < 0) lim = 0; if (r.fin && clock > r.fin + 3) lim *= .3; r.u += clamp(lim - r.u, -14 * dt, 9 * r.K * (1 - (r.u / 43) ** 2) * dt); r.s += r.u * dt; if (!r.fin && r.s >= LAPS * N) r.fin = clock; const line = clamp(P[(i + 6) % N].ks * 190, -4.2, 4.2); let b = 0; for (const q of hs) if (q !== r && q.s - r.s > -4 && q.s - r.s < 13 && Math.abs(q.lat - r.lat) < 2.6) b = r.lat >= q.lat ? 2.6 : -2.6; r.b = damp(r.b || 0, clock > .8 ? b : 0, 2, dt); r.pv *= Math.exp(-4 * dt); if (clock > .8) r.lat = damp(r.lat, clamp(line + r.b + ((r.k % 3) - 1) * .8, -5.4, 5.4), 1.5, dt); r.lat = clamp(r.lat + r.pv * dt, -15, 15); r.tw = damp(r.tw, 0, 5, dt); }
  L.hostTick = dt => {
    const run = H.sg === 'race'; if (run) { clock += dt; A.lamps(clock); } hs.forEach(r => { if (r.bot) drive(r, dt); else follow(r, dt); }); A.pairs(hs, clock); hs.forEach(r => spin(r, dt)); if (run) {
      tick += dt; rate = Math.max(1 / 6, (3 * hs.length + 1) / 76); if (tick > rate) { tick = 0; net.send('race', hs.map(r => r.bot ? [r.k, r2(r.s), r2(r.lat), r2(r.u, 10), r2(r.tw), r2(r.fin)] : [r.k, r2(r.ns + r.nu * r.age), r.nl, r.nu, r.nt, r2(r.fin)])); }
      const f = hs.filter(r => r.fin); if (f.length && !H.first) H.first = clock; const live = hs.filter(r => !r.fin && (r.bot || net.state !== 'on' || Date.now() - r.seen < (f.length ? 12000 : 40000))); if (clock > 8 && (!live.length && (f.length === hs.length ? clock > Math.max(...f.map(r => r.fin)) + 2.5 : true) || H.first && clock > H.first + 45 || clock > 300)) end();
    }
    /* 중계 카메라: 선두 무리를 비스듬히 따라감 */
    const o = [...hs].sort((a, b) => b.s - a.s), portrait = innerWidth < innerHeight; if (o.length && H.sg !== 'champ') { const lead = o.filter(r => !r.fin)[0] || o[0], near = o.filter(r => Math.abs(r.s - lead.s) < 46 && !(r.fin && lead !== r)), c = V(0, 0, 0); near.forEach(r => c.add(r.g.position)); c.divideScalar(near.length); let w = 9; near.forEach(r => { w = Math.max(w, r.g.position.distanceTo(c)); }); const d = clamp(48 + w * 4.4, 74, 230) * (portrait ? 1.5 : 1), k = 1 - Math.exp(-(cam.m === 0 ? 3 : 2) * dt); if (cam.l.distanceTo(c) > 120) cam.l.copy(c); cam.l.lerp(c, k); cam.d = damp(cam.d || d, d, 1.6, dt); cam.p.set(-1, 1.12, 1).normalize().multiplyScalar(cam.d).add(cam.l); A.view(cam.p, cam.l, 17, 8); } else { cam.a = (cam.a || 0) + dt * .05; const q = P[START]; cam.l.set(q.x, 4, q.z); cam.p.set(q.x + Math.sin(cam.a + 2.4) * 74, 34, q.z + Math.cos(cam.a + 2.4) * 74); A.view(cam.p, cam.l, 42, 1); }
    hudT += dt; if (hudT > .12) { hudT = 0; hud(); }
  };
  let hudT = 0;
  function hud() {
    const e = box.querySelector('#hr'); if (!e || H.sg !== 'race' && H.sg !== 'grid') return; const o = [...hs].sort((a, b) => a.fin && b.fin ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.s - a.s), t = o[0];
    const h = o.map((r, i) => { const gap = i ? (r.fin && t.fin ? r.fin - t.fin : (t.s - r.s) / Math.max(12, r.u)) : 0; return `<div style="--c:${hex(r.c)}"><b>${H.sg === 'race' ? i + 1 : r.k + 1}</b><i></i><span>${esc(r.n)}</span><em>${H.sg === 'grid' ? (r.here ? '준비됨' : '연결 중') : r.fin ? fmt(r.fin) : !r.bot && Date.now() - r.seen > 5000 ? '연결 끊김' : i ? '+' + gap.toFixed(1) + '초' : '선두'}</em></div>`; }).join(''); if (e.last !== h) { e.last = h; e.innerHTML = h; }
    const lp = box.querySelector('#hl'); if (lp) lp.textContent = H.sg === 'grid' ? '출발 준비' : clock < 0 ? `출발 ${Math.ceil(-clock)}` : `${clamp(Math.floor((t?.s || 0) / N) + 1, 1, LAPS)}/${LAPS}바퀴  ${fmt(clock)}`; const big = box.querySelector('#hb'); if (big) { const x = H.sg === 'race' && clock < 1 ? clock > -3 ? clock < 0 ? Math.ceil(-clock) : '출발!' : '' : ''; if (big.textContent !== String(x)) big.textContent = x; }
    const m = box.querySelector('#hm'); if (m) A.map(m, o.map(r => [r.g.position.x, r.g.position.z, hex(r.c), r.n]));
  }
  function drawHost() {
    if (!H || !L.host) return; const off = net.state !== 'on' ? '<p class="er">인터넷에 다시 연결하고 있어요</p>' : '', chip = p => `<span class="chip${p.f ? ' ok' : ''}${H.win.includes(p.id) ? ' w' : ''}" data-id="${p.id}">${esc(p.n)}</span>`, grp = () => { let s = ''; for (let g = 0; g < H.H; g++) { const m = H.pl.filter(p => p.g === g); s += `<div class="grp${g === H.ht && H.sg !== 'champ' ? ' now' : g < H.ht ? ' done' : ''}"><h3>${g + 1}조</h3>${m.map(chip).join('') || '<small>아직 없음</small>'}</div>`; } if (H.H > 1) s += `<div class="grp fin${isFinal() ? ' now' : ''}"><h3>결승</h3>${H.win.map(by).filter(Boolean).map(p => `<span class="chip ok w">${esc(p.n)}</span>`).join('') || '<small>각 조의 1등이 나가요</small>'}</div>`; return s; };
    const m = members(), rdy = m.filter(p => p.f).length, wait = H.pl.filter(p => p.g < 0);
    if (H.sg === 'lobby' || H.sg === 'lobby2') { const first = H.sg === 'lobby'; ui(`<div class="hpan"><div class="jn">${qr}<div><small>태블릿으로 QR을 찍거나 번호를 넣어요</small><b>${H.code}</b><small>${location.host}/race</small></div></div><div class="gr"><h1>${first ? `반 대회 <em>${H.pl.length}명 참가</em>` : `다음은 ${title()} 경기 <em>${rdy}/${m.length}명 준비</em>`}</h1>${off}<div class="grs">${H.pl.length ? grp() : '<p class="hint">학생이 들어오면 6명씩 조가 저절로 만들어져요.<br>초록색 이름은 자동차를 다 만든 학생이에요.</p>'}</div>${wait.length ? `<p class="er">조가 없는 학생: ${wait.map(p => esc(p.n)).join(', ')}</p>` : ''}<div class="bs"><button class="btn pri" id="hg" ${rdy ? '' : 'disabled'}>${title()} 경기 준비${rdy < m.length && rdy ? ` (${rdy}명만)` : ''}</button>${first ? '<button class="btn" id="hx">조 섞기</button><button class="btn" id="hv">가상 학생 넣기</button>' : ''}<button class="btn sm" id="hq">대회 끝내기</button></div></div></div>`); }
    else if (H.sg === 'grid' || H.sg === 'race') { const here = hs.filter(r => r.here).length; ui(`<div class="hrace"><div class="hd"><b>${title()}</b><span id="hl"></span></div><div id="hr"></div><canvas id="hm" width="620" height="430"></canvas><div id="hb"></div><div class="bs">${H.sg === 'grid' ? `<button class="btn pri" id="hs" ${here ? '' : 'disabled'}>출발! (${here}/${hs.length}명 준비됨)</button><button class="btn" id="hc">돌아가기</button>` : '<button class="btn" id="he">경기 끝내기</button>'}</div></div>`); hud(); }
    else if (H.sg === 'result') { const w = by(H.rs[0][0]); ui(`<div class="hres"><small>${title()} 1등</small><h1>${esc(w?.n || '')}</h1><p>${H.ch ? '최종 우승!' : '결승에 나가요!'}</p><table>${H.rs.map((r, i) => `<tr><th>${i + 1}</th><td>${esc(by(r[0])?.n || '')}</td><td>${r[1] ? fmt(r[1]) : '완주 못 함'}</td></tr>`).join('')}</table><div class="bs"><button class="btn pri" id="hn">${H.ch ? '시상식 보기' : H.ht + 1 < H.H ? `${H.ht + 2}조로 넘어가기` : '결승으로 넘어가기'}</button><button class="btn" id="hr2">이 조 다시 하기</button></div></div>`); }
    else if (H.sg === 'champ') { const o = (H.log[H.H > 1 ? H.H : 0] || []).slice(0, 3).map(r => by(r[0])?.n || ''); ui(`<div class="hres ch"><small>우리 반 챔피언</small><h1>${esc(by(H.ch)?.n || '')}</h1><div class="pod">${[1, 0, 2].map(i => o[i] ? `<div class="p${i}"><b>${esc(o[i])}</b><i>${i + 1}</i></div>` : '').join('')}</div><div class="bs"><button class="btn pri" id="hz">새 대회 열기</button><button class="btn sm" id="hq">대회 끝내기</button></div></div>`); }
    click('#hg', grid); click('#hx', () => { deal(true); push(); drawHost(); }); click('#hv', () => bots(5)); click('#hs', () => hs.every(r => r.here) ? go() : sure('#hs', go, `아직 ${hs.filter(r => !r.here).length}명이 연결 중이에요. 그래도 출발?`)); click('#hc', () => { H.sg = H.ht || H.run > 1 ? 'lobby2' : 'lobby'; H.rc = null; hs.forEach(r => R.remove(r.g)); hs = []; push(true); drawHost(); }); click('#he', () => sure('#he', end)); click('#hn', next); click('#hr2', again); click('#hz', () => { closeHost(); hostOpen(); }); click('#hq', () => sure('#hq', () => { closeHost(); A.home(); }));
    box.querySelectorAll('.chip[data-id]').forEach(e => { e.onclick = () => { if (H.sg !== 'lobby' && H.sg !== 'lobby2') return; const p = by(e.dataset.id); if (!p || p.g < H.ht || H.win.includes(p.id)) return; for (let i = 1; i <= H.H; i++) { const g = (p.g + i) % H.H; if (g >= H.ht && g !== p.g && H.pl.filter(q => q.g === g).length < SIZE) { p.g = g; break; } } push(); drawHost(); }; });
  }
  function sure(s, f, q = '한 번 더 누르면 끝나요') { const e = box.querySelector(s); if (e.dataset.y) return f(); e.dataset.y = 1; const t = e.textContent; e.textContent = q; setTimeout(() => { if (e.isConnected) { e.textContent = t; delete e.dataset.y; } }, 3000); }
  function closeHost() { store('car-host', null); hs.forEach(r => R.remove(r.g)); hs = []; A.hostScene(false); clearInterval(L.iv); clearTimeout(push.t); push.t = 0; net?.close(); net = null; L.on = L.host = false; H = null; ui.h = ''; }

  /* 경주 중 내 위치 보내기 */
  L.tick = dt => { if (!L.racing) return; const s = A.S(); tick += dt; const n = rem.length + 1, w = s.wait ? 1 : Math.max(1 / 6, (3 * n + 1) / 76); if (tick < w) return; tick = 0; const q = P[s.i]; net.send('u' + L.uk, [L.uk, r2(s.prog + (s.x - q.x) * q.tx + (s.z - q.z) * q.tz), r2(s.lat), r2(s.u, 10), r2(wrap(s.h - P[s.i].h)), s.end ? r2(s.fin) : 0]); };
  L.enter = enter; L.hostOpen = hostOpen; L.info = () => ({ H, hs, clock, st: L.st, net: net?.state, rem, code, kick: () => net?.kick() });
  L.boot = () => { const q = new URLSearchParams(location.search); if (q.has('host')) return hostOpen(), true; const r = q.get('room'), m = store('car-live'); if (m && m.id && (!r || r === m.code)) return join(m.code, m.n), true; if (r) return enter(r.replace(/\D/g, '').slice(0, 4)), true; if (store('car-host')) return hostOpen(), true; return false; };
  return L;
}
