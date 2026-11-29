import test from 'node:test';
import assert from 'node:assert/strict';
import { categories, difficulties, questionBank, allowedCounts, selectQuestions } from '../src/questions.js';

const deterministic = () => 0.3;

test('el banco contiene 40 preguntas distintas y pistas utilizables', () => {
  assert.equal(questionBank.length, 40);
  assert.equal(new Set(questionBank.map(q => q.id)).size, 40);
  assert.equal(new Set(questionBank.map(q => q.text)).size, 40);
  assert.ok(questionBank.every(q => q.hint.length > 10));
  for (const category of Object.keys(categories)) {
    assert.equal(questionBank.filter(q => q.category === category).length, 10);
    for (const level of ['basic', 'advanced']) assert.equal(questionBank.filter(q => q.category === category && q.difficulty === level).length, 5);
  }
});

test('todas las combinaciones válidas conservan categoría, nivel, cantidad y unicidad', () => {
  for (const category of Object.keys(categories)) for (const level of Object.keys(difficulties)) {
    for (const count of allowedCounts(level)) {
      const selected = selectQuestions(category, level, count, deterministic);
      assert.equal(selected.length, count);
      assert.equal(new Set(selected.map(q => q.id)).size, count);
      assert.ok(selected.every(q => q.category === category));
      if (level !== 'mixed') assert.ok(selected.every(q => q.difficulty === level));
      else {
        assert.equal(selected.filter(q => q.difficulty === 'basic').length, Math.ceil(count / 2));
        assert.equal(selected.filter(q => q.difficulty === 'advanced').length, Math.floor(count / 2));
      }
    }
  }
});

test('seleccionar no altera el banco y permite diferentes órdenes', () => {
  const before = questionBank.map(q => q.id);
  assert.notDeepEqual(selectQuestions('general', 'mixed', 4, () => 0), selectQuestions('general', 'mixed', 4, () => .99));
  assert.deepEqual(questionBank.map(q => q.id), before);
});

test('configuraciones inválidas no producen sesiones incompletas', () => {
  for (const args of [['other', 'basic', 4], ['general', 'other', 4], ['general', 'basic', 10], ['general', 'mixed', 0], ['general', 'mixed', '4']]) {
    assert.throws(() => selectQuestions(...args), RangeError);
  }
});
