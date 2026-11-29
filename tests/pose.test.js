import test from 'node:test';
import assert from 'node:assert/strict';
import { measurePose, createPoseStats, addPoseSample, combinePoseStats, summarizePose } from '../src/pose.js';

function landmarks() {
  const points = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }));
  const positions = { 0: [.5,.3], 2: [.46,.27], 5: [.54,.27], 7: [.42,.3], 8: [.58,.3], 11: [.3,.55], 12: [.7,.55] };
  for (const [index, [x, y]] of Object.entries(positions)) points[index] = { x, y, visibility: .95 };
  return points;
}
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`);

test('una proyeccion horizontal y centrada da cero, no ausencia de datos', () => {
  assert.deepEqual(measurePose(landmarks(), 640, 480), { shoulderTilt: 0, headTilt: 0, headOffset: 0, faceOffset: 0 });
});
test('los angulos usan dimensiones reales de la imagen', () => {
  const p = landmarks();
  p[12].y = .75;
  p[5].y = .37;
  const data = measurePose(p, 640, 480);
  close(data.shoulderTilt, Math.atan2(96, 256) * 180 / Math.PI);
  close(data.headTilt, Math.atan2(48, 51.2) * 180 / Math.PI);
});
test('el descentrado se expresa respecto a la separacion proyectada', () => {
  const p = landmarks(); p[0].x = .54;
  const data = measurePose(p, 640, 480);
  close(data.headOffset, 10); close(data.faceOffset, 25);
});
test('la baja visibilidad y presencia no se convierten en medidas validas', () => {
  const p = landmarks(); p[11].visibility = .3; p[5].presence = .4;
  const data = measurePose(p, 640, 480);
  assert.equal(data.shoulderTilt, null); assert.equal(data.headOffset, null); assert.equal(data.headTilt, null); assert.equal(data.faceOffset, 0);
});
test('no inventar medidas con puntos ausentes, fuera de imagen o no finitos', () => {
  const p = landmarks(); p[0].x = Infinity; p[8].y = -1; p[11].visibility = undefined;
  const data = measurePose(p, 640, 480);
  assert.equal(data.shoulderTilt, null); assert.equal(data.headOffset, null); assert.equal(data.faceOffset, null);
  assert.deepEqual(measurePose(undefined, 640, 480), { shoulderTilt: null, headTilt: null, headOffset: null, faceOffset: null });
  assert.equal(measurePose(p, 0, 480).headTilt, null);
});
test('se excluyen pares casi coincidentes', () => {
  const p = landmarks(); p[12] = {...p[11]}; p[5] = {...p[2]}; p[8] = {...p[7]};
  assert.deepEqual(measurePose(p, 640, 480), { shoulderTilt: null, headTilt: null, headOffset: null, faceOffset: null });
});
test('sin fotogramas no hay resumen; sin landmarks hay cobertura cero', () => {
  const stats = createPoseStats(); assert.equal(summarizePose(stats), null);
  addPoseSample(stats, {}); const summary = summarizePose(stats);
  assert.equal(summary.frames, 1); assert.equal(summary.coverage, 0); assert.equal(summary.metrics.headTilt.mean, null);
});
test('se necesitan tres muestras por indicador y cero es un dato valido', () => {
  const stats = createPoseStats();
  addPoseSample(stats, { shoulderTilt: 0, headTilt: 3 });
  addPoseSample(stats, { shoulderTilt: 0, headTilt: 6 });
  addPoseSample(stats, { shoulderTilt: 0 });
  const data = summarizePose(stats);
  assert.deepEqual(data.metrics.shoulderTilt, { count: 3, mean: 0 });
  assert.deepEqual(data.metrics.headTilt, { count: 2, mean: null });
});
test('combina medias ponderadas por fotogramas validos y no por preguntas', () => {
  const a = createPoseStats(), b = createPoseStats();
  for (let i=0;i<3;i++) addPoseSample(a,{ headTilt: 10 });
  for (let i=0;i<6;i++) addPoseSample(b,{ headTilt: 40 });
  addPoseSample(b, {}); addPoseSample(b, { headTilt: NaN });
  const summary = summarizePose(combinePoseStats([a,b]));
  assert.equal(summary.frames,11); assert.equal(summary.usable,9); assert.equal(summary.coverage,82);
  assert.equal(summary.metrics.headTilt.mean,30); assert.equal(a.frames,3);
});
