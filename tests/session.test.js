import test from 'node:test';
import assert from 'node:assert/strict';
import { questions, createSession, completeQuestion, totalDuration, formatTime } from '../src/session.js';

test('la entrevista empieza en la primera pregunta', () => {
  const session = createSession(1000);
  assert.equal(session.index, 0);
  assert.equal(session.finished, false);
  assert.deepEqual(session.responses, []);
});

test('avanzar guarda el tiempo dedicado y mantiene el estado anterior', () => {
  const initial = createSession(1000);
  const session = completeQuestion(initial, 2500);
  assert.deepEqual(session.responses, [{ index: 0, durationMs: 1500 }]);
  assert.equal(session.index, 1);
  assert.equal(session.questionStart, 2500);
  assert.equal(initial.responses.length, 0);
});

test('la última pregunta finaliza la entrevista y calcula el total', () => {
  let session = createSession(0);
  for (let i = 1; i <= questions.length; i++) session = completeQuestion(session, i * 2000);
  assert.equal(session.finished, true);
  assert.equal(totalDuration(session), questions.length * 2000);
  assert.equal(completeQuestion(session, 100000), session);
});

test('el tiempo nunca es negativo', () => {
  assert.equal(completeQuestion(createSession(1000), 500).responses[0].durationMs, 0);
});

test('formato de minutos y segundos', () => {
  assert.equal(formatTime(0), '00:00');
  assert.equal(formatTime(65000), '01:05');
  assert.equal(formatTime(3601000), '60:01');
});
