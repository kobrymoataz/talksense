import test from 'node:test';
import assert from 'node:assert/strict';
import { createAnswerAnalysis } from '../src/session-analysis.js';
import { addAudioSample } from '../src/audio.js';
import { addPoseSample } from '../src/pose.js';
import { buildInsights, summarizeAnswer, comparison } from '../src/insights.js';

function response(index, { duration = 30000, soundMs = 0, quietMs = 0, listeningMs = 0, text = '', interrupted = false, frames = 0, valid = frames, angle = 0 } = {}) {
  const analysis = createAnswerAnalysis();
  for (let ms = 0; ms < soundMs; ms += 100) addAudioSample(analysis.audio, ms < quietMs ? 0.001 : 0.1, 100);
  if (listeningMs || text || interrupted) analysis.speech.push({ text, listeningMs, interrupted });
  for (let i = 0; i < frames; i++) addPoseSample(analysis.pose, i < valid ? { shoulderTilt: angle } : null);
  return { index, durationMs: duration, analysis };
}
const words = n => Array(n).fill('trabajo').join(' ');

test('una sesión sin dispositivos no produce puntuaciones ni valores de cero inventados', () => {
  const data = buildInsights([response(0), response(1)]);
  assert.deepEqual(data.comparable, { audio: 0, speech: 0, pose: 0 });
  assert.ok(data.observations.every(item => item.type === 'data' && item.index === undefined));
  for (const key of ['pauses','rate','shoulders']) {
    const chart = comparison(data.rows, key);
    assert.equal(chart.available, false);
    assert.ok(chart.points.every(p => p.value === null && p.state === 'missing'));
  }
});

test('un cero medido se distingue de una captura parcial y de la ausencia de captura', () => {
  const data = buildInsights([response(0, { soundMs: 25000 }), response(1, { soundMs: 1000 }), response(2)]);
  const chart = comparison(data.rows, 'pauses');
  assert.deepEqual(chart.points.map(p => [p.state, p.value]), [['measured',0],['partial',null],['missing',null]]);
  assert.equal(chart.maximum, 100);
  assert.equal(data.observations.find(o => o.area === 'Audio').type, 'review');
});

test('la cobertura insuficiente no se convierte en una recomendación de rendimiento', () => {
  const data = buildInsights([response(0, { duration: 60000, soundMs: 35000, quietMs: 35000, listeningMs: 35000, text: words(60) })]);
  assert.deepEqual(data.comparable, { audio: 0, speech: 0, pose: 0 });
  assert.equal(comparison(data.rows, 'pauses').points[0].state,'partial');
  assert.equal(comparison(data.rows, 'rate').points[0].state,'partial');
});

test('el redondeo de cobertura no autoriza datos por debajo del mínimo', () => {
  const row = summarizeAnswer(response(0, { soundMs: 17900, listeningMs: 17900, text: words(60) }));
  assert.equal(row.audioCoverage,60);
  assert.equal(row.usable.audio,false);
  assert.equal(row.usable.speech,false);
});

test('se recomienda revisar una pausa estimada basada en datos, sin diagnosticar nervios', () => {
  const data = buildInsights([response(0, { soundMs: 20000, quietMs: 10000 }),response(1, { soundMs: 30000, quietMs: 1000 })]);
  const item = data.observations.find(o => o.area === 'Audio');
  assert.equal(item.type,'practice');
  assert.equal(item.index,0);
  assert.match(item.evidence,/50%/);
  assert.match(item.action,/micrófono/);
});

test('las expresiones reconocidas se revisan como posibles muletillas', () => {
  const data = buildInsights([response(0, { listeningMs: 25000, text: `eh eh bueno pues ${words(36)}` })]);
  const item = data.observations.find(o => o.area === 'Expresiones');
  assert.equal(item.type,'practice');
  assert.match(item.evidence,/4 posibles muletillas entre 40 palabras/);
  assert.match(item.action,/realmente innecesarias/);
});

test('una captura de voz interrumpida no entra en las comparaciones de ritmo ni muletillas', () => {
  const data = buildInsights([response(0, { listeningMs: 25000, text: words(60), interrupted: true })]);
  assert.equal(data.comparable.speech,0);
  assert.equal(comparison(data.rows,'rate').points[0].state,'partial');
  assert.match(comparison(data.rows,'rate').points[0].detail,/interrumpida/);
});

test('escuchar sin reconocer palabras es parcial, nunca cero palabras/min comparables', () => {
  const row = summarizeAnswer(response(0,{listeningMs:25000}));
  assert.equal(row.usable.speech,false);
  assert.equal(comparison([row],'rate').points[0].value,null);
  assert.equal(comparison([row],'rate').points[0].state,'partial');
});

test('el ritmo compara respuestas de la misma sesión, con escala en el máximo observado', () => {
  const data = buildInsights([response(0,{listeningMs:20000,text:words(40)}),response(1,{listeningMs:20000,text:words(60)})]);
  assert.equal(data.comparable.speech,2);
  const item = data.observations.find(o => o.area === 'Ritmo');
  assert.equal(item.type,'practice');
  assert.equal(item.index,1);
  assert.match(item.evidence,/120/);
  assert.match(item.evidence,/180/);
  const chart = comparison(data.rows,'rate');
  assert.equal(chart.maximum,180);
  assert.deepEqual(chart.points.map(p=>p.value),[120,180]);
});

test('no se compara ritmo con una sola respuesta elegible', () => {
  const data = buildInsights([response(0,{listeningMs:20000,text:words(40)}),response(1,{listeningMs:500,text:words(20)})]);
  assert.equal(data.comparable.speech,1);
  assert.ok(!data.observations.some(o=>o.area==='Ritmo'));
});

test('una medida visual de tres fotogramas sigue disponible en el informe original, pero no en las comparaciones', () => {
  const row = summarizeAnswer(response(0,{frames:3,angle:15}));
  assert.equal(row.pose.metrics.shoulderTilt.mean,15);
  assert.equal(row.usable.pose,false);
  assert.equal(comparison([row],'shoulders').points[0].state,'partial');
});

test('el encuadre se revisa solo cuando hay suficientes medidas de hombros', () => {
  const data = buildInsights([response(0,{frames:20,valid:12,angle:15}),response(1,{frames:40,valid:12,angle:35}),response(2,{frames:20,angle:0})]);
  assert.equal(data.comparable.pose,2);
  const item = data.observations.find(o=>o.area==='Visión');
  assert.equal(item.index,0);
  assert.match(item.evidence,/15° en 12 de 20/);
  assert.match(item.action,/perspectiva/);
  assert.deepEqual(comparison(data.rows,'shoulders').points.map(p=>p.value),[15,null,0]);
});

test('la comparación rechaza indicadores desconocidos y el motor no modifica las respuestas', () => {
  const input = [response(0,{soundMs:25000,quietMs:5000,frames:25,angle:12})];
  const copy = structuredClone(input);
  const data = buildInsights(input);
  assert.deepEqual(input, copy);
  assert.throws(()=>comparison(data.rows,'score'),RangeError);
});
