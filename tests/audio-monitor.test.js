import test from 'node:test';
import assert from 'node:assert/strict';
import { createAudioMonitor } from '../src/audio-monitor.js';

function fixture(initialState = 'running') {
  let tick = null;
  let time = 0;
  let gaps = 0;
  let closed = 0;
  let disconnected = 0;
  let hidden = false;
  let level = 0.1;
  const states = [];
  const received = [];
  const track = { readyState: 'live', enabled: true, muted: false };
  const input = { getAudioTracks: () => [track] };
  class FakeContext {
    state = initialState;
    createMediaStreamSource(stream) {
      assert.equal(stream, input);
      return { connect() {}, disconnect() { disconnected++; } };
    }
    createAnalyser() {
      return { fftSize: 0, getFloatTimeDomainData(data) { data.fill(level); }, disconnect() { disconnected++; } };
    }
    async resume() { this.state = 'running'; }
    async close() { this.state = 'closed'; closed++; }
  }
  const monitor = createAudioMonitor({
    onSample: (rms, duration) => received.push({ rms, duration }),
    onGap: () => gaps++,
    onStatus: state => states.push(state)
  }, {
    AudioContext: FakeContext,
    now: () => time,
    schedule: fn => { tick = fn; return 1; },
    unschedule: () => { tick = null; },
    visible: () => !hidden
  });
  return {
    monitor, input, track, states, received,
    advance: (ms = 100) => { time += ms; tick?.(); },
    setHidden: value => { hidden = value; },
    setLevel: value => { level = value; },
    gaps: () => gaps, closed: () => closed, disconnected: () => disconnected
  };
}

test('el monitor toma muestras y mide el intervalo real', () => {
  const f = fixture();
  f.monitor.start(f.input);
  f.advance();
  f.advance(120);
  assert.equal(f.received.length, 1);
  assert.equal(f.received[0].duration, 120);
  assert.ok(Math.abs(f.received[0].rms - 0.1) < 1e-6);
  f.monitor.stop();
  assert.equal(f.closed(), 1);
  assert.equal(f.disconnected(), 2);
  f.advance();
  assert.equal(f.received.length, 1);
  assert.equal(f.states.at(-1), 'off');
});

test('se excluyen saltos, cambio de pregunta y tiempo con pestaña oculta', () => {
  const f = fixture();
  f.monitor.start(f.input);
  f.advance();
  f.advance(1000);
  assert.equal(f.received.length, 0);
  f.advance();
  assert.equal(f.received.length, 1);
  f.monitor.breakSegment();
  f.advance();
  assert.equal(f.received.length, 1);
  f.setHidden(true);
  f.advance();
  assert.equal(f.states.at(-1), 'waiting');
  f.setHidden(false);
  f.advance();
  assert.equal(f.received.length, 1);
  f.advance();
  assert.equal(f.received.length, 2);
  f.monitor.stop();
});

test('una pista silenciada o deshabilitada no se interpreta como una pausa', () => {
  const f = fixture();
  f.monitor.start(f.input);
  f.advance();
  f.track.muted = true;
  f.advance();
  f.track.muted = false;
  f.track.enabled = false;
  f.advance();
  assert.equal(f.received.length, 0);
  f.track.enabled = true;
  f.advance();
  f.advance();
  assert.equal(f.received.length, 1);
  f.monitor.stop();
});

test('el analizador se recupera de un contexto inicialmente suspendido', () => {
  const f = fixture('suspended');
  f.monitor.start(f.input);
  assert.equal(f.states.at(-1), 'suspended');
  f.advance();
  assert.equal(f.states.at(-1), 'active');
  f.advance();
  assert.equal(f.received.length, 1);
  f.monitor.stop();
});
