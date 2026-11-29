import test from 'node:test';
import assert from 'node:assert/strict';
import { createPoseMonitor } from '../src/pose-monitor.js';

function fixture(options = {}) {
  const track = { readyState: 'live', muted: false, enabled: true };
  const video = { readyState: 2, videoWidth: 640, videoHeight: 480, currentTime: 1, srcObject: { getVideoTracks: () => [track] } };
  let calls = 0, closed = 0, serial = 0, allowed = true, time = 0;
  const pending = new Map(), states = [], samples = [];
  const engine = { detectForVideo: () => { calls++; return { landmarks: [] }; }, close: () => { closed++; } };
  const monitor = createPoseMonitor({ onStatus: s => states.push(s), onSample: s => samples.push(s),
    shouldSample: () => allowed, loadModel: options.loadModel || (async () => engine),
    schedule: fn => { pending.set(++serial, fn); return serial; }, cancel: id => pending.delete(id), now: () => ++time });
  return { track, video, engine, monitor, states, samples, pending,
    get calls() { return calls; }, get closed() { return closed; }, set allowed(v) { allowed = v; },
    tick() { const [id, fn] = pending.entries().next().value; pending.delete(id); fn(); } };
}

test('carga explicita y muestreo de fotogramas distintos', async () => {
  const f = fixture(); assert.equal(f.calls,0); assert.equal(f.monitor.enabled,false);
  await f.monitor.start(f.video); assert.deepEqual(f.states,['loading','active']); assert.equal(f.calls,1);
  f.tick(); assert.equal(f.calls,1); assert.equal(f.states.at(-1),'waiting');
  f.video.currentTime++; f.tick(); assert.equal(f.calls,2); assert.equal(f.states.at(-1),'active');
  f.monitor.stop(); assert.equal(f.closed,1); assert.equal(f.pending.size,0);
});
test('no analiza durante transiciones o pestaña oculta', async () => {
  const f=fixture(); f.allowed=false; await f.monitor.start(f.video); assert.equal(f.calls,0);
  f.video.currentTime++; f.allowed=true; f.tick(); assert.equal(f.calls,1);
  f.allowed=false; f.video.currentTime++; f.tick(); assert.equal(f.calls,1); f.monitor.stop();
});
test('no analiza una pista silenciada, acabada o un video sin fotograma', async () => {
  const f=fixture(); f.track.muted=true; await f.monitor.start(f.video); assert.equal(f.calls,0);
  f.track.muted=false; f.track.readyState='ended'; f.tick(); assert.equal(f.calls,0);
  f.track.readyState='live'; f.video.readyState=1; f.tick(); assert.equal(f.calls,0);
  f.video.readyState=2; f.tick(); assert.equal(f.calls,1); f.monitor.stop();
});
test('cancelar durante la descarga libera el modelo tardio', async () => {
  let resolve; const f=fixture({loadModel:()=>new Promise(r=>resolve=r)});
  const p=f.monitor.start(f.video); f.monitor.stop(); resolve(f.engine); await p;
  assert.equal(f.closed,1); assert.equal(f.calls,0); assert.equal(f.pending.size,0); assert.equal(f.states.at(-1),'off');
});
test('reactivar durante una descarga comparte la misma carga y evita duplicados', async () => {
  let resolve, loads=0; const f=fixture({loadModel:()=>{loads++;return new Promise(r=>resolve=r);}});
  const p=f.monitor.start(f.video); f.monitor.stop(); await f.monitor.start(f.video); resolve(f.engine); await p;
  assert.equal(loads,1); assert.equal(f.calls,1); assert.equal(f.pending.size,1); f.monitor.stop(); assert.equal(f.closed,1);
});
test('fallo de descarga deja la funcion disponible para reintentar', async () => {
  let attempts=0; const f=fixture({loadModel:async()=>{if(++attempts===1) throw Error('red');return f.engine;}});
  await f.monitor.start(f.video); assert.equal(f.states.at(-1),'error'); assert.equal(f.monitor.enabled,false);
  await f.monitor.start(f.video); assert.equal(f.calls,1); f.monitor.stop();
});
test('fallo de inferencia libera recursos sin seguir muestreando', async () => {
  const f=fixture(); f.engine.detectForVideo=()=>{throw Error('wasm');}; await f.monitor.start(f.video);
  assert.equal(f.closed,1); assert.equal(f.pending.size,0); assert.equal(f.states.at(-1),'error'); assert.equal(f.monitor.enabled,false);
});
