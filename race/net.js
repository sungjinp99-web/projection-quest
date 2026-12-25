/* 실시간 통신: Supabase Realtime에 바로 연결 (끊기면 스스로 다시 붙음) */
export function Net(url, key, code) {
  const T = x => `race-${code}:${x}`, W = url.replace(/^http/, 'ws') + `/realtime/v1/websocket?apikey=${key}&vsn=1.0.0`; let ws = null, ref = 1, beat = 0, dead = false, wait = 800, pend = 0; const subs = new Map();   // 이름 → { on, ok }
  const raw = (topic, event, payload, join_ref = null) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ topic, event, payload, ref: String(ref++), join_ref })); };
  const join = (t, s) => { s.ok = false; s.j = String(ref); raw('realtime:' + T(t), 'phx_join', { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false } }, s.j); };
  const net = {
    state: 'off', onstate: () => { },
    sub(t, on, up) { if (subs.has(t)) { subs.get(t).on = on; return; } const s = { on, up, ok: false, j: '' }; subs.set(t, s); join(t, s); },
    unsub(t) { const s = subs.get(t); if (!s) return; subs.delete(t); raw('realtime:' + T(t), 'phx_leave', {}, s.j); },
    ready: t => !!subs.get(t)?.ok,
    send(t, p) { const s = subs.get(t); if (s?.ok) raw('realtime:' + T(t), 'broadcast', { type: 'broadcast', event: 'm', payload: p }, s.j); },
    post: (t, p) => fetch(url + '/realtime/v1/api/broadcast', { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: [{ topic: T(t), event: 'm', payload: p }] }) }).then(r => r.ok, () => false),
    kick() { if (ws) lost(ws); },                                        // 시험용: 일부러 끊기
    close() { dead = true; clearInterval(beat); clearTimeout(pend); removeEventListener('offline', off); removeEventListener('online', back); ws?.close(); },
  };
  const set = s => { if (net.state !== s) { net.state = s; net.onstate(s); } };
  function open() {
    if (dead) return; clearTimeout(pend); set('wait'); const w = ws = new WebSocket(W); let last = Date.now();
    w.onopen = () => { wait = 800; set('on'); subs.forEach((s, t) => join(t, s)); clearInterval(beat); beat = setInterval(() => { if (Date.now() - last > 17000) return lost(w); raw('phoenix', 'heartbeat', {}); }, 8000); };
    w.onmessage = e => {
      last = Date.now(); const m = JSON.parse(e.data), t = m.topic.startsWith('realtime:' + T('')) ? m.topic.slice(('realtime:' + T('')).length) : null, s = t !== null && subs.get(t); if (!s) return;
      if (m.event === 'broadcast') s.on(m.payload.payload); else if (m.event === 'phx_reply' && m.ref === s.j) { if (m.payload.status === 'ok') { s.ok = true; s.up?.(); } else setTimeout(() => subs.get(t) === s && join(t, s), 2500); } else if (m.event === 'phx_close' || m.event === 'phx_error') { s.ok = false; setTimeout(() => subs.get(t) === s && !s.ok && join(t, s), 1200); }
    };
w.onclose = w.onerror = () => lost(w);
  }
  function lost(w) {                                              // 끊기면 기다리지 않고 바로 새로 연결
    if (ws !== w || dead) return; w.onopen = w.onmessage = w.onclose = w.onerror = null; try { w.close(); } catch { } ws = null; clearInterval(beat); subs.forEach(s => { s.ok = false; }); set('lost'); clearTimeout(pend); pend = setTimeout(open, wait); wait = Math.min(5000, wait * 1.7);
  }
  const off = () => ws && lost(ws), back = () => { if (!dead && !ws) { clearTimeout(pend); wait = 500; open(); } }; addEventListener('offline', off); addEventListener('online', back);
  open(); return net;
}
