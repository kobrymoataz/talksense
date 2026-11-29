import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession, completeQuestion, totalDuration } from '../src/session.js';
import { selectQuestions } from '../src/questions.js';
import { createAnswerAnalysis, answerOverview, coverage } from '../src/session-analysis.js';
import { addAudioSample } from '../src/audio.js';
import { addPoseSample } from '../src/pose.js';

test('la sesión termina con la cantidad seleccionada y conserva las preguntas originales', () => {
  for (const count of [3, 5, 6, 8, 10]) {
    const selected = selectQuestions('technical', 'mixed', count);
    const config = { category: 'technical', difficulty: 'mixed', count };
    let session = createSession(100, selected, config);
    for (let i = 0; i < count; i++) {
      session = completeQuestion(session, 100 + 1000 * (i + 1), createAnswerAnalysis());
      assert.equal(session.finished, i === count - 1);
      assert.equal(session.responses[i].questionId, selected[i].id);
    }
    assert.deepEqual(session.config, config);
    assert.equal(totalDuration(session), count * 1000);
  }
});

test('no se crea una sesión vacía', () => assert.throws(() => createSession(0, []), RangeError));

test('las métricas de una respuesta no se mezclan con la siguiente', () => {
  let session = createSession(1000, selectQuestions('general', 'basic', 3));
  const first = createAnswerAnalysis();
  addAudioSample(first.audio, 0.2, 200);
  first.speech.push({ text: 'Hola', listeningMs: 200, interrupted: false });
  addPoseSample(first.pose, { headTilt: 0 });
  session = completeQuestion(session, 1500, first);
  // El cierre del reconocedor tarda 300 ms; no forma parte de la siguiente respuesta.
  session.questionStart = 1800;
  const second = createAnswerAnalysis();
  addAudioSample(second.audio, 0.1, 100);
  session = completeQuestion(session, 2200, second);
  assert.equal(session.responses[0].startMs, 0);
  assert.equal(session.responses[0].endMs, 500);
  assert.equal(session.responses[1].startMs, 800);
  assert.equal(session.responses[1].endMs, 1200);
  assert.equal(totalDuration(session), 900);
  assert.deepEqual(answerOverview(session.responses[0]), {audioCoverage:40,speechCoverage:40,speechWords:1,speechInterrupted:false,poseFrames:1,poseUsable:1});
  assert.deepEqual(answerOverview(session.responses[1]), {audioCoverage:25,speechCoverage:null,speechWords:0,speechInterrupted:false,poseFrames:0,poseUsable:0});
});

test('sin captura no se presenta una cobertura de cero medida', () => {
  for (const measured of [0, -1, null, undefined, NaN, Infinity]) assert.equal(coverage(measured, 1000), null);
  assert.equal(coverage(200, 0), null);
  assert.equal(coverage(1000, 900), 100);
  assert.equal(coverage(100, 300), 33);
});

test('escucha sin palabras, interrupciones y fotogramas inválidos permanecen diferenciados', () => {
  const analysis = createAnswerAnalysis();
  analysis.speech.push({ text: '', listeningMs: 1000, interrupted: true });
  addPoseSample(analysis.pose, null);
  assert.deepEqual(answerOverview({ durationMs:2000, analysis }), {audioCoverage:null,speechCoverage:50,speechWords:0,speechInterrupted:true,poseFrames:1,poseUsable:0});
});
