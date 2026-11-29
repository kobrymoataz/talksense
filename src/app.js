import { questions, createSession, completeQuestion, totalDuration, formatTime } from './session.js';

import { createDevice } from './devices.js';
import { createAudioStats, addAudioSample, endAudioSegment, combineAudioStats, summarizeAudio } from './audio.js';
import { createAudioMonitor } from './audio-monitor.js';

const $ = id => document.getElementById(id);
const panels = ['welcome', 'interview', 'result'];
let session = null;
let clock = null;
let audioStats = createAudioStats();
let audioResponses = [];

const audioMonitor = createAudioMonitor({
  onSample: (level, duration) => {
    if (session && !session.finished) addAudioSample(audioStats, level, duration);
  },
  onGap: () => endAudioSegment(audioStats),
  onStatus: state => {
    $('audio-status').textContent = {
      off: 'Análisis de audio desactivado.',
      active: 'Análisis de audio activo. Los resultados se mostrarán al finalizar.',
      waiting: 'Análisis en espera: no hay señal disponible o la pestaña está oculta.',
      suspended: 'El navegador ha pausado el análisis de audio.',
      unsupported: 'Este navegador no admite el análisis de audio.',
      error: 'No se ha podido iniciar el análisis. Puedes desactivar y volver a activar el micrófono.'
    }[state];
    $('audio-resume').hidden = state !== 'suspended';
  }
});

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
const microphone = createDevice('audio', navigator.mediaDevices, state => {
  renderDevice('microphone', state, false);
  if (state.state === 'on' && session && !session.finished) audioMonitor.start(state.stream);
  else audioMonitor.stop();
});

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
  stopDevices();
  audioStats = createAudioStats();
  audioResponses = [];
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
  showAudioResult();
  showPanel('result', 'result-title');
}

function audioTime(ms) {
  return `${(ms / 1000).toLocaleString('es-ES', { maximumFractionDigits: 1 })} s`;
}

function audioLevel(db) {
  return db === -Infinity ? 'Sin señal' : `${db.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} dBFS`;
}

function showAudioResult() {
  const summary = summarizeAudio(combineAudioStats(audioResponses));
  $('audio-empty').hidden = Boolean(summary);
  $('audio-summary').hidden = !summary;
  const rows = $('audio-details');
  rows.replaceChildren();
  if (!summary) return;
  $('audio-measured').textContent = audioTime(summary.measuredMs);
  $('audio-mean').textContent = audioLevel(summary.meanDb);
  $('audio-pauses').textContent = summary.pauseCount;
  $('audio-quiet').textContent = audioTime(summary.pauseMs);
  for (const [index, stats] of audioResponses.entries()) {
    const data = summarizeAudio(stats);
    const row = document.createElement('li');
    const title = document.createElement('strong');
    title.textContent = `Pregunta ${index + 1}`;
    const detail = document.createElement('span');
    detail.textContent = data ? `${audioTime(data.measuredMs)} analizados · ${audioLevel(data.meanDb)} · ${data.pauseCount} ${data.pauseCount === 1 ? 'pausa estimada' : 'pausas estimadas'} (${audioTime(data.pauseMs)})` : 'Sin datos de audio';
    row.append(title, detail);
    rows.append(row);
  }
}

function nextQuestion() {
  if (!session || session.finished) return;
  audioMonitor.breakSegment();
  audioResponses.push(audioStats);
  audioStats = createAudioStats();
  session = completeQuestion(session, performance.now());
  if (session.finished) showResult();
  else showQuestion();
}

function goHome() {
  stopClock();
  stopDevices();
  session = null;
  audioStats = createAudioStats();
  audioResponses = [];
  showPanel('welcome', 'welcome-title');
}

$('camera-toggle').addEventListener('click', () => camera.toggle());
$('audio-resume').addEventListener('click', () => audioMonitor.resume());
document.addEventListener('visibilitychange', () => audioMonitor.breakSegment());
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
