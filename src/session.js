export const questions = [
  { text: 'Háblame un poco de ti.', hint: 'Presenta brevemente tu formación, experiencia e intereses.' },
  { text: '¿Por qué te interesa este puesto?', hint: 'Explica qué te motiva y qué puedes aportar.' },
  { text: 'Cuéntame una situación difícil que hayas resuelto.', hint: 'Describe el problema, qué hiciste y cuál fue el resultado.' },
  { text: '¿Cuáles son tus principales fortalezas?', hint: 'Intenta acompañar tu respuesta con un ejemplo.' }
];

export function createSession(now, questionList = questions, config = null) {
  if (!questionList.length) throw new RangeError('La entrevista necesita preguntas.');
  return { index: 0, startedAt: now, questionStart: now, questions: [...questionList],
    config, responses: [], finished: false };
}

export function completeQuestion(session, now, analysis) {
  if (session.finished) return session;
  const durationMs = Math.max(0, now - session.questionStart);
  const response = { index: session.index, durationMs };
  if (analysis !== undefined) {
    response.questionId = session.questions[session.index].id ?? String(session.index);
    response.startMs = Math.max(0, session.questionStart - session.startedAt);
    response.endMs = response.startMs + durationMs;
    response.analysis = analysis;
  }
  const responses = [...session.responses, response];
  const finished = responses.length === session.questions.length;
  return {
    ...session,
    index: finished ? session.index : session.index + 1,
    questionStart: now,
    responses,
    finished
  };
}

export function totalDuration(session) {
  return session.responses.reduce((total, response) => total + response.durationMs, 0);
}

export function formatTime(ms) {
  const seconds = Math.floor(Math.max(0, ms) / 1000);
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}
