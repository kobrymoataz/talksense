import test from 'node:test';
import assert from 'node:assert/strict';
import { rms, createAudioStats, addAudioSample, endAudioSegment, combineAudioStats, summarizeAudio } from '../src/audio.js';

function samples(stats, level, count) {
  for (let i = 0; i < count; i++) addAudioSample(stats, level, 100);
}

test('RMS calcula la amplitud eficaz de la señal', () => {
  assert.equal(rms([0.5, -0.5, 0.5, -0.5]), 0.5);
  assert.equal(rms([0, 0]), 0);
  assert.equal(rms([]), 0);
});

test('una señal constante tiene el nivel esperado en dBFS', () => {
  const stats = createAudioStats();
  samples(stats, 0.1, 10);
  assert.ok(Math.abs(summarizeAudio(stats).meanDb + 20) < 1e-8);
  assert.equal(stats.measuredMs, 1000);
});

test('el silencio inferior a un segundo no se considera pausa', () => {
  const stats = createAudioStats();
  samples(stats, 0, 9);
  samples(stats, 0.1, 2);
  assert.equal(stats.pauseCount, 0);
  assert.equal(stats.pauseMs, 0);
});

test('una pausa larga se cuenta una vez y conserva toda su duración', () => {
  const stats = createAudioStats();
  samples(stats, 0, 15);
  assert.equal(stats.pauseCount, 1);
  assert.equal(stats.pauseMs, 1500);
  samples(stats, 0.1, 3);
  samples(stats, 0, 12);
  assert.equal(stats.pauseCount, 2);
  assert.equal(stats.pauseMs, 2700);
});

test('una interrupción de captura no une dos tramos de silencio', () => {
  const stats = createAudioStats();
  samples(stats, 0, 6);
  endAudioSegment(stats);
  samples(stats, 0, 6);
  assert.equal(stats.pauseCount, 0);
  assert.equal(stats.measuredMs, 1200);
});

test('las muestras con saltos largos o valores inválidos no cuentan', () => {
  const stats = createAudioStats();
  samples(stats, 0, 9);
  addAudioSample(stats, 0, 1000);
  addAudioSample(stats, NaN, 100);
  addAudioSample(stats, 0, -100);
  samples(stats, 0, 9);
  assert.equal(stats.measuredMs, 1800);
  assert.equal(stats.pauseCount, 0);
});

test('las preguntas se combinan ponderando la energía y sumando pausas', () => {
  const first = createAudioStats();
  const second = createAudioStats();
  samples(first, 0.2, 10);
  samples(second, 0, 10);
  const result = summarizeAudio(combineAudioStats([first, second, createAudioStats()]));
  assert.equal(result.measuredMs, 2000);
  assert.ok(Math.abs(result.meanDb - 20 * Math.log10(Math.sqrt(0.02))) < 1e-8);
  assert.equal(result.pauseCount, 1);
  assert.equal(result.pauseMs, 1000);
});

test('no se confunde ausencia de datos con una señal de amplitud cero', () => {
  const stats = createAudioStats();
  assert.equal(summarizeAudio(stats), null);
  samples(stats, 0, 10);
  assert.equal(summarizeAudio(stats).meanDb, -Infinity);
});
