import test from 'node:test';
import assert from 'node:assert/strict';
import { speechWords, summarizeSpeech } from '../src/speech.js';

const segment = (text, listeningMs, interrupted = false) => ({ text, listeningMs, interrupted });

test('las palabras con tildes y signos se cuentan correctamente', () => {
  assert.deepEqual(speechWords('¡Hola! Sí, soy técnico.'), ['hola', 'sí', 'soy', 'técnico']);
});
test('las posibles muletillas se cuentan sin buscar subcadenas', () => {
  const data = summarizeSpeech([segment('Eh, bueno, pues o sea, em mmm. Bueno buenas.', 30000)]);
  assert.equal(data.wordCount, 9);
  assert.equal(data.fillerCount, 7);
  assert.equal(data.counts.bueno, 2);
  assert.equal(data.counts['o sea'], 1);
  assert.equal(data.wordsPerMinute, 18);
});
test('la tasa global se calcula con el tiempo total de escucha', () => {
  const data = summarizeSpeech([segment('Uno dos tres', 1000), segment('Cuatro cinco', 4000, true)]);
  assert.equal(data.wordCount, 5);
  assert.equal(data.wordsPerMinute, 60);
  assert.equal(data.interrupted, true);
});
test('no se unen expresiones de dos capturas distintas', () => {
  const data = summarizeSpeech([segment('o', 1000), segment('sea', 1000)]);
  assert.equal(data.counts['o sea'], 0);
});
test('sin texto o con una captura demasiado breve no se estima la tasa', () => {
  assert.equal(summarizeSpeech([]).wordsPerMinute, null);
  assert.equal(summarizeSpeech([segment('', 2000)]).wordsPerMinute, null);
  assert.equal(summarizeSpeech([segment('hola', 500)]).wordsPerMinute, null);
});
