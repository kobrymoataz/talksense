import { questions, createSession, completeQuestion, totalDuration, formatTime } from './session.js';

import { createDevice } from './devices.js';

const $ = id => document.getElementById(id);
const panels = ['welcome', 'interview', 'result'];
let session = null;
let clock = null;

function renderDevice(name, device, feminine) {
  const { state, stream, message } = device;
  const label = feminine ? 'cámara' : 'micrófono';
  const ending = feminine ? 'a' : 'o';
  const button = $(`${name}-toggle`);
  button.textContent = state === 'pending' ? `Cancelar solicitud de ${label}` :
    `${state === 'on' ? 'Desactivar' : 'Activar'} ${label}`;
  const status = $(`${name}-status`);
  status.textContent = message || ({
    off: `Desactivad${ending}`,
    pending: 'Esperando permiso del navegador…',
    on: `Activad${ending}`
  })[state];
  status.dataset.state = state;
  if (name === 'camera') {
    const video = $('camera-preview');
    video.srcObject = stream;
    video.hidden = state !== 'on';
    $('preview-placeholder').hidden = state === 'on';
    $('preview-placeholder').textContent = state === 'pending' ? 'Esperando permiso…' : 'Cámara desactivada';
  }
}

const camera = createDevice('video', navigator.mediaDevices, state => renderDevice('camera', state, true));
const microphone = createDevice('audio', navigator.mediaDevices, state => renderDevice('microphone', state, false));

function stopDevices() {
  camera.stop();
  microphone.stop();
}

function showPanel(name, heading) {
  panels.forEach(panel => { $(panel).hidden = panel !== name; });
  $(heading).focus();
}

function stopClock() {
  if (clock !== null) clearInterval(clock);
  clock = null;
}

function updateClock() {
  if (session && !session.finished) {
    $('timer').textContent = formatTime(performance.now() - session.questionStart);
  }
}

function showQuestion() {
  const question = questions[session.index];
  $('question').textContent = question.text;
  $('hint').textContent = question.hint;
  $('progress-label').textContent = `Pregunta ${session.index + 1} de ${questions.length}`;
  $('progress').max = questions.length;
  $('progress').value = session.index + 1;
  $('next').textContent = session.index === questions.length - 1 ? 'Finalizar entrevista' : 'Siguiente pregunta';
  showPanel('interview', 'question');
  updateClock();
}

function startInterview() {
  stopClock();
  session = createSession(performance.now());
  showQuestion();
  clock = setInterval(updateClock, 250);
}

function showResult() {
  stopClock();
  stopDevices();
  $('completed').textContent = `${session.responses.length} / ${questions.length}`;
  $('total').textContent = formatTime(totalDuration(session));
  const details = $('details');
  details.replaceChildren();
  for (const response of session.responses) {
    const item = document.createElement('li');
    const question = document.createElement('span');
    question.textContent = questions[response.index].text;
    const time = document.createElement('strong');
    time.textContent = formatTime(response.durationMs);
    item.append(question, time);
    details.append(item);
  }
  showPanel('result', 'result-title');
}

function nextQuestion() {
  if (!session || session.finished) return;
  session = completeQuestion(session, performance.now());
  if (session.finished) showResult();
  else showQuestion();
}

function goHome() {
  stopClock();
  stopDevices();
  session = null;
  showPanel('welcome', 'welcome-title');
}

$('camera-toggle').addEventListener('click', () => camera.toggle());
$('microphone-toggle').addEventListener('click', () => microphone.toggle());
$('start').addEventListener('click', startInterview);
$('next').addEventListener('click', nextQuestion);
$('cancel').addEventListener('click', () => {
  if (window.confirm('¿Quieres cancelar la entrevista? Se perderá el progreso.')) goHome();
});
$('restart').addEventListener('click', goHome);
window.addEventListener('pagehide', () => {
  stopClock();
  stopDevices();
});
window.addEventListener('pageshow', event => {
  if (event.persisted && session && !session.finished && clock === null) {
    updateClock();
    clock = setInterval(updateClock, 250);
  }
});
