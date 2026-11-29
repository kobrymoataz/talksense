import test from 'node:test';
import assert from 'node:assert/strict';
import { createSpeechRecognition } from '../src/speech-recognition.js';

function fixture() {
  let time = 0;
  let timer;
  const engines = [], statuses = [], segments = [];
  class Recognition {
    constructor() { engines.push(this); }
    start() { this.onstart(); }
    stop() { this.stopped = true; }
    abort() { this.aborted = true; this.onend(); }
    result(...texts) {
      this.onresult({ resultIndex: 0, results: texts.map(text => Object.assign([{ transcript: text }], { isFinal: true })) });
    }
  }
  const controller = createSpeechRecognition({
    onStatus: (state, message) => statuses.push({ state, message }),
    onSegment: segment => segments.push(segment)
  }, { Recognition, now: () => time, timeout: fn => { timer = fn; return 1; }, clear: () => { timer = null; } });
  return { controller, engines, statuses, segments, advance: ms => { time += ms; }, expire: () => timer?.() };
}

test('configura espanol y solo conserva resultados finales sin duplicados', async () => {
  const f = fixture();
  assert.equal(f.controller.start(), true);
  const engine = f.engines[0];
  assert.equal(engine.lang, 'es-ES');
  assert.equal(engine.continuous, true);
  engine.result('Hola');
  engine.result('Hola', 'buenos días');
  engine.onresult({ resultIndex: 2, results: [null, null, Object.assign([{ transcript: 'provisional' }], { isFinal: false })] });
  f.advance(3000);
  const finished = f.controller.finish();
  f.advance(1000);
  engine.result('Hola', 'buenos días', 'gracias');
  engine.onend();
  await finished;
  assert.deepEqual(f.segments, [{ text: 'Hola buenos días gracias', listeningMs: 3000, interrupted: false }]);
});
test('un resultado tardio no pasa a la captura siguiente', async () => {
  const f = fixture();
  f.controller.start();
  const first = f.engines[0];
  f.advance(2000); first.result('primera');
  const finished = f.controller.finish(); first.onend(); await finished;
  f.controller.start(); const second = f.engines[1];
  first.result('texto antiguo'); f.advance(2000); second.result('segunda');
  const next = f.controller.finish(); second.onend(); await next;
  assert.deepEqual(f.segments.map(s => s.text), ['primera', 'segunda']);
});
test('el limite de espera evita bloquear el avance', async () => {
  const f = fixture(); f.controller.start(); f.advance(2000);
  f.engines[0].result('hola'); const finished = f.controller.finish();
  f.advance(1500); f.expire(); await finished;
  assert.equal(f.engines[0].aborted, true);
  assert.equal(f.segments[0].listeningMs, 2000);
  assert.equal(f.segments[0].interrupted, true);
  assert.equal(f.controller.running, false);
});
test('si se desactiva se cierra la captura y se ignoran eventos tardios', () => {
  const f = fixture(); f.controller.start(); f.advance(1000);
  const e = f.engines[0]; e.result('hola'); f.controller.abort(); e.result('otra');
  assert.equal(e.aborted, true); assert.equal(f.segments[0].text, 'hola');
  assert.equal(f.statuses.at(-1).state, 'off');
});
test('un error conserva lo reconocido y permite reintentar', () => {
  const f = fixture(); f.controller.start(); f.advance(1500);
  f.engines[0].result('hola'); f.engines[0].onerror({ error: 'network' });
  assert.equal(f.segments[0].interrupted, true);
  assert.match(f.statuses.at(-1).message, /conexión/);
  assert.equal(f.controller.start(), true);
  f.controller.abort();
});
test('el fin espontaneo no reinicia ni mezcla la siguiente pregunta', () => {
  const f = fixture(); f.controller.start(); f.advance(1000);
  f.engines[0].onend();
  assert.equal(f.statuses.at(-1).state, 'ended');
  assert.equal(f.segments[0].interrupted, true);
  assert.equal(f.controller.running, false);
});
test('se excluye el tiempo posterior al final de captura', async () => {
  const f = fixture(); f.controller.start(); f.advance(2000);
  f.engines[0].onaudioend(); f.advance(1000);
  const finished = f.controller.finish(); f.engines[0].onend(); await finished;
  assert.equal(f.segments[0].listeningMs, 2000);
});
test('el navegador sin reconocimiento no impide continuar', () => {
  const states = [];
  const controller = createSpeechRecognition({ onStatus: s => states.push(s), onSegment: () => {} }, { Recognition: false });
  assert.equal(controller.supported, false);
  assert.equal(controller.start(), false);
  assert.equal(states[0], 'unsupported');
});
