export const questions = [
  { text: 'Háblame un poco de ti.', hint: 'Presenta brevemente tu formación, experiencia e intereses.' },
  { text: '¿Por qué te interesa este puesto?', hint: 'Explica qué te motiva y qué puedes aportar.' },
  { text: 'Cuéntame una situación difícil que hayas resuelto.', hint: 'Describe el problema, qué hiciste y cuál fue el resultado.' },
  { text: '¿Cuáles son tus principales fortalezas?', hint: 'Intenta acompañar tu respuesta con un ejemplo.' }
];

export function createSession(now) {
  return { index: 0, questionStart: now, responses: [], finished: false };
}

export function completeQuestion(session, now) {
  if (session.finished) return session;
  const durationMs = Math.max(0, now - session.questionStart);
  const responses = [...session.responses, { index: session.index, durationMs }];
  const finished = responses.length === questions.length;
  return {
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
