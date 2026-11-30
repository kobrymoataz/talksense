import { createSession, completeQuestion, totalDuration, formatTime } from './session.js';
import { categories, difficulties, allowedCounts, selectQuestions } from './questions.js';
import { createAnswerAnalysis, answerOverview } from './session-analysis.js';
import { initInsights, showInsights, clearInsights } from './insights-view.js';

import { createDevice } from './devices.js';
import { addAudioSample, endAudioSegment, combineAudioStats, summarizeAudio } from './audio.js';
import { createAudioMonitor } from './audio-monitor.js';
import { summarizeSpeech } from './speech.js';
import { createSpeechRecognition } from './speech-recognition.js';
import { addPoseSample, combinePoseStats, summarizePose } from './pose.js';
import { createPoseMonitor } from './pose-monitor.js';

const $ = id => document.getElementById(id);
const panels = ['welcome', 'setup', 'interview', 'result'];
const root = document.documentElement;
const cancelDialog = $('cancel-dialog');
let themeTimer;
let session = null;
let clock = null;
let answerAnalysis = createAnswerAnalysis();
let preparing = false;
let micStream = null;
let audioInput = null;
let audioState = 'off';
let micOn = false;
let cameraOn = false;
let poseState = 'off';
let speechEnabled = false;
let speechState = 'off';
let speechMessage = '';
let advancing = false;
let sessionId = 0;

function renderSpeechControls() {
  const button = $('speech-toggle');
  button.disabled = !speech.supported || !micOn || advancing;
  button.setAttribute('aria-pressed', String(speechEnabled));
  button.textContent = speechEnabled ? 'Desactivar transcripción' : 'Activar transcripción';
  $('speech-status').textContent = !speech.supported ? 'Este navegador no admite el reconocimiento de voz.' :
    !micOn ? 'Activa el micrófono para habilitar esta opción.' : speechMessage || 'Transcripción desactivada.';
  $('speech-status').dataset.state = speechState === 'active' ? 'on' : speechState;
}

const speech = createSpeechRecognition({
  onStatus: (state, message) => {
    speechState = state;
    speechMessage = message;
    if (['error', 'ended', 'unsupported'].includes(state)) speechEnabled = false;
    renderSpeechControls();
  },
  onSegment: segment => {
    if (session && !session.finished) answerAnalysis.speech.push(segment);
  }
});

function disableSpeech() {
  speechEnabled = false;
  speech.abort();
  speechState = 'off';
  speechMessage = '';
  renderSpeechControls();
}

function enableSpeech() {
  if (!micOn || advancing || document.hidden || !speech.supported) return;
  if (!preparing && (!session || session.finished)) return;
  speechEnabled = true;
  if (preparing) {
    speechState = 'armed';
    speechMessage = 'Transcripción preparada. Se iniciará al comenzar la entrevista.';
  } else if (!speech.start()) speechEnabled = false;
  renderSpeechControls();
}

function renderAudioStatus() {
  const enabled = $('audio-enabled').checked;
  const messages = {
    off: 'Análisis de audio desactivado.',
    active: preparing ? 'Prueba de audio activa. No se incluye en el informe.' : 'Análisis de audio activo. Los resultados se mostrarán al finalizar.',
    waiting: 'Análisis en espera: no hay señal disponible o la pestaña está oculta.',
    suspended: 'El navegador ha pausado el análisis de audio.',
    unsupported: 'Este navegador no admite el análisis de audio.',
    error: 'No se ha podido iniciar el análisis. Puedes desactivar y volver a activar el micrófono.'
  };
  $('audio-status').textContent = !preparing && !enabled ? 'Análisis acústico desactivado por tu elección.' : messages[audioState];
  $('audio-status').dataset.state = audioState === 'active' ? 'on' : audioState;
  $('audio-resume').hidden = audioState !== 'suspended';
}

function clearMeter() {
  $('mic-level').value = -60;
  $('mic-test-status').textContent = micOn ? 'Esperando señal del micrófono.' : 'Activa el micrófono para comprobar la señal.';
}

const audioMonitor = createAudioMonitor({
  onSample: (level, duration) => {
    if (preparing) {
      const db = level > 0 ? 20 * Math.log10(level) : -Infinity;
      $('mic-level').value = Math.max(-60, Math.min(0, db));
      $('mic-test-status').textContent = `Señal digital: ${audioLevel(db)}`;
    } else if (session && !session.finished && !advancing && $('audio-enabled').checked) {
      addAudioSample(answerAnalysis.audio, level, duration);
    }
  },
  onGap: () => { endAudioSegment(answerAnalysis.audio); if (preparing) clearMeter(); },
  onStatus: state => { audioState = state; renderAudioStatus(); }
});

// La prueba previa usa el mismo analizador, sin almacenar muestras de práctica.
function syncAudioMonitor() {
  const wanted = micOn && (preparing || (session && !session.finished && $('audio-enabled').checked)) ? micStream : null;
  if (wanted !== audioInput) {
    audioInput = wanted;
    if (wanted) audioMonitor.start(wanted);
    else audioMonitor.stop();
  }
  renderAudioStatus();
}

function renderDevice(name, device, feminine) {
  const { state, stream, message } = device;
  const label = feminine ? 'cámara' : 'micrófono';
  const ending = feminine ? 'a' : 'o';
  const button = $(`${name}-toggle`);
  button.setAttribute('aria-pressed', String(state === 'on'));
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

function renderPoseControls() {
  const button = $('pose-toggle');
  button.disabled = !cameraOn || advancing;
  button.setAttribute('aria-pressed', String(poseMonitor.enabled));
  button.textContent = poseMonitor.enabled ? (poseState === 'loading' ? 'Cancelar carga del análisis' : 'Desactivar análisis visual') : 'Activar análisis visual';
  const status = $('pose-status');
  status.dataset.state = poseState === 'active' ? 'on' : poseState === 'loading' ? 'pending' : poseState;
  status.textContent = !cameraOn ? 'Activa la cámara para habilitar esta opción.' : ({
    off: 'Análisis visual desactivado.',
    loading: 'Cargando el modelo de MediaPipe…',
    active: 'Análisis visual activo. Los resultados se mostrarán al finalizar.',
    waiting: preparing ? 'Modelo preparado. El análisis comenzará con la entrevista.' : 'Análisis en espera: vídeo no disponible, pestaña oculta o cambio de pregunta.',
    error: 'No se ha podido realizar el análisis visual. Comprueba la conexión y vuelve a intentarlo.'
  })[poseState];
}

const poseMonitor = createPoseMonitor({
  shouldSample: () => Boolean(session && !session.finished && !advancing && !document.hidden && cameraOn),
  onSample: sample => addPoseSample(answerAnalysis.pose, sample),
  onStatus: state => { poseState = state; renderPoseControls(); }
});

const camera = createDevice('video', navigator.mediaDevices, state => {
  renderDevice('camera', state, true);
  cameraOn = state.state === 'on';
  if (!cameraOn) poseMonitor.stop();
  renderPoseControls();
});
const microphone = createDevice('audio', navigator.mediaDevices, state => {
  renderDevice('microphone', state, false);
  micOn = state.state === 'on';
  micStream = state.stream;
  syncAudioMonitor();
  if (!micOn) { clearMeter(); disableSpeech(); }
  renderSpeechControls();
});

function stopDevices() {
  poseMonitor.stop();
  camera.stop();
  microphone.stop();
}

function showPanel(name, heading) {
  panels.forEach(panel => { $(panel).hidden = panel !== name; });
  $('home-nav').hidden = name !== 'welcome';
  $('nav-start').hidden = name !== 'welcome';
  $('workspace-label').hidden = name === 'welcome';
  $('workspace-label').textContent = name === 'setup' ? 'Studio / Preparación' : name === 'interview' ? 'Studio / Entrevista' : 'Insights / Resultados';
  $(heading).focus({ preventScroll: true });
  if (name !== 'interview' || session?.index === 0) window.scrollTo(0, 0);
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
  const question = session.questions[session.index];
  $('question').classList.remove('question-enter');
  $('question').textContent = question.text;
  requestAnimationFrame(() => { if (session && !session.finished) $('question').classList.add('question-enter'); });
  $('hint').textContent = question.hint;
  $('progress-label').textContent = `Pregunta ${session.index + 1} de ${session.questions.length}`;
  $('progress').max = session.questions.length;
  $('progress').value = session.index + 1;
  $('next').textContent = session.index === session.questions.length - 1 ? 'Finalizar entrevista' : 'Siguiente pregunta';
  showPanel('interview', 'question');
  updateClock();
}

function refreshConfig() {
  const level = $('interview-level').value;
  const select = $('interview-count');
  const old = Number(select.value);
  const counts = allowedCounts(level);
  select.replaceChildren(...counts.map(count => new Option(String(count), String(count))));
  select.value = String(counts.includes(old) ? old : counts.at(-1));
  $('config-summary').textContent = `${select.value} preguntas · ${difficulties[level]} · Español (España)`;
}

function startSetup() {
  if ($('welcome').hidden) return;
  preparing = true;
  $('setup-devices').append($('device-panel'));
  $('mic-test').hidden = false;
  $('interview-category').value = 'general';
  $('interview-level').value = 'mixed';
  refreshConfig();
  $('interview-count').value = '4';
  refreshConfig();
  $('audio-enabled').checked = true;
  clearMeter();
  renderAudioStatus();
  renderPoseControls();
  renderSpeechControls();
  showPanel('setup', 'setup-title');
}

function startInterview() {
  if (!preparing) return;
  const config = { category: $('interview-category').value, difficulty: $('interview-level').value,
    count: Number($('interview-count').value) };
  const selected = selectQuestions(config.category, config.difficulty, config.count);
  const armed = speechEnabled;
  preparing = false;
  stopClock();
  audioMonitor.breakSegment();
  answerAnalysis = createAnswerAnalysis();
  advancing = false;
  sessionId++;
  $('next').disabled = false;
  $('studio-grid').append($('device-panel'));
  $('mic-test').hidden = true;
  $('studio-category').textContent = `${categories[config.category]} · ${difficulties[config.difficulty]}`;
  session = createSession(performance.now(), selected, config);
  syncAudioMonitor();
  showQuestion();
  if (cameraOn) $('camera-preview').play().catch(() => {});
  clock = setInterval(updateClock, 250);
  if (armed && micOn && !document.hidden) enableSpeech();
  renderPoseControls();
  renderSpeechControls();
}

function showResult() {
  stopClock();
  stopDevices();
  $('completed').textContent = `${session.responses.length} / ${session.questions.length}`;
  $('total').textContent = formatTime(totalDuration(session));
  $('result-config').textContent = `${categories[session.config.category]} · Nivel ${difficulties[session.config.difficulty].toLowerCase()} · ${session.questions.length} preguntas`;
  const details = $('details');
  details.replaceChildren();
  const longest = Math.max(0, ...session.responses.map(response => response.durationMs));
  for (const response of session.responses) {
    const item = document.createElement('li');
    const question = document.createElement('span');
    question.textContent = session.questions[response.index].text;
    const time = document.createElement('strong');
    time.textContent = formatTime(response.durationMs);
    const track = document.createElement('span');
    track.className = 'duration-track';
    track.setAttribute('aria-hidden', 'true');
    const bar = document.createElement('i');
    bar.style.width = `${longest ? response.durationMs / longest * 100 : 0}%`;
    track.append(bar);
    item.append(question, time, track);
    details.append(item);
  }
  showCoverage();
  showAudioResult();
  showSpeechResult();
  showPoseResult();
  showInsights(session);
  showPanel('result', 'result-title');
}

function showCoverage() {
  const rows = $('coverage-rows');
  rows.replaceChildren();
  const percentage = value => value === null ? 'Sin datos' : `${value}%`;
  for (const response of session.responses) {
    const data = answerOverview(response);
    const row = document.createElement('tr');
    const title = document.createElement('th');
    title.scope = 'row';
    title.textContent = `P${response.index + 1}`;
    row.append(title);
    const values = [percentage(data.audioCoverage),
      data.speechCoverage === null && !data.speechWords ? 'Sin datos' : `${percentage(data.speechCoverage)} · ${data.speechWords} palabras`,
      data.poseFrames ? `${data.poseUsable}/${data.poseFrames} fotogramas` : 'Sin datos'];
    if (data.speechInterrupted) values[1] += ' · Interrumpido';
    for (const value of values) {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.append(cell);
    }
    rows.append(row);
  }
}

function audioTime(ms) {
  return `${(ms / 1000).toLocaleString('es-ES', { maximumFractionDigits: 1 })} s`;
}

function audioLevel(db) {
  return db === -Infinity ? 'Sin señal' : `${db.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} dBFS`;
}

function showAudioResult() {
  const summary = summarizeAudio(combineAudioStats(session.responses.map(r => r.analysis.audio)));
  $('audio-empty').hidden = Boolean(summary);
  $('audio-summary').hidden = !summary;
  const rows = $('audio-details');
  rows.replaceChildren();
  if (!summary) return;
  $('audio-measured').textContent = audioTime(summary.measuredMs);
  $('audio-mean').textContent = audioLevel(summary.meanDb);
  $('audio-pauses').textContent = summary.pauseCount;
  $('audio-quiet').textContent = audioTime(summary.pauseMs);
  for (const [index, stats] of session.responses.map(r => r.analysis.audio).entries()) {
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

function showSpeechResult() {
  const data = summarizeSpeech(session.responses.flatMap(r => r.analysis.speech));
  const available = data.wordCount > 0 || data.listeningMs > 0;
  $('speech-empty').hidden = available;
  $('speech-summary').hidden = !available;
  const rows = $('speech-details');
  rows.replaceChildren();
  if (!available) return;
  $('speech-words').textContent = data.wordCount;
  $('speech-rate').textContent = data.wordsPerMinute ?? 'No disponible';
  $('speech-fillers').textContent = data.fillerCount;
  $('speech-time').textContent = audioTime(data.listeningMs);
  $('speech-filler-list').textContent = Object.entries(data.counts).filter(([, count]) => count > 0)
    .map(([word, count]) => `${word}: ${count}`).join(' · ') || 'No se han reconocido las expresiones buscadas.';
  for (const [index, segments] of session.responses.map(r => r.analysis.speech).entries()) {
    const result = summarizeSpeech(segments);
    const row = document.createElement('details');
    const title = document.createElement('summary');
    title.textContent = `Pregunta ${index + 1} · ${result.wordCount ? `${result.wordCount} palabras` : 'Sin transcripción'}`;
    const detail = document.createElement('p');
    detail.textContent = result.transcript || 'No se han reconocido palabras.';
    const info = document.createElement('p');
    info.className = 'device-help';
    const duration = session.responses[index].durationMs;
    const coverage = duration > 0 ? Math.min(100, Math.round(100 * result.listeningMs / duration)) : 0;
    info.textContent = result.wordCount ? `${result.wordsPerMinute ?? 'No disponible'} palabras/min de escucha · ${result.fillerCount} posibles muletillas · Escucha estimada: ${coverage}% del tiempo de respuesta${result.interrupted ? ' · Captura interrumpida' : ''}` :
      (result.listeningMs > 0 ? `Escucha estimada: ${coverage}% · Sin palabras reconocidas` : 'Sin datos de reconocimiento');
    row.append(title, info, detail);
    rows.append(row);
  }
}

const poseFields = [
  ['shoulderTilt', 'pose-shoulders', '°', 'Hombros'],
  ['headTilt', 'pose-head', '°', 'Cabeza'],
  ['headOffset', 'pose-offset', '%', 'Nariz respecto a hombros'],
  ['faceOffset', 'pose-face', '%', 'Nariz entre orejas']
];

function poseValue(metric, unit) {
  return metric.mean === null ? 'No disponible' : `${metric.mean.toLocaleString('es-ES', { maximumFractionDigits: 1 })}${unit}`;
}

function showPoseResult() {
  const data = summarizePose(combinePoseStats(session.responses.map(r => r.analysis.pose)));
  $('pose-empty').hidden = Boolean(data);
  $('pose-summary').hidden = !data;
  const rows = $('pose-details');
  rows.replaceChildren();
  if (!data) return;
  $('pose-frames').textContent = data.frames;
  $('pose-coverage').textContent = `${data.coverage}% (${data.usable}/${data.frames})`;
  for (const [name, id, unit] of poseFields) {
    const metric = data.metrics[name];
    $(id).textContent = poseValue(metric, unit);
    $(`${id}-count`).textContent = `${metric.count}/${data.frames} fotogramas válidos`;
  }
  for (const [index, stats] of session.responses.map(r => r.analysis.pose).entries()) {
    const summary = summarizePose(stats);
    const row = document.createElement('li');
    const title = document.createElement('strong');
    title.textContent = `Pregunta ${index + 1}`;
    const detail = document.createElement('span');
    detail.textContent = summary ? `${summary.usable}/${summary.frames} fotogramas con datos · ` +
      poseFields.map(([name, , unit, label]) => `${label}: ${poseValue(summary.metrics[name], unit)} (${summary.metrics[name].count}/${summary.frames})`).join(' · ') : 'Sin datos visuales';
    row.append(title, detail);
    rows.append(row);
  }
}

async function nextQuestion() {
  if (!session || session.finished || advancing) return;
  const id = sessionId;
  const endTime = performance.now();
  advancing = true;
  $('next').disabled = true;
  renderSpeechControls();
  renderPoseControls();
  stopClock();
  audioMonitor.breakSegment();
  // El tiempo de respuesta termina al pulsar el botón, no al recibir la transcripción.
  await speech.finish();
  if (id !== sessionId || !session) return;
  audioMonitor.breakSegment();
  session = completeQuestion(session, endTime, answerAnalysis);
  answerAnalysis = createAnswerAnalysis();
  advancing = false;
  $('next').disabled = false;
  renderSpeechControls();
  renderPoseControls();
  if (session.finished) showResult();
  else {
    session.questionStart = performance.now();
    audioMonitor.breakSegment();
    showQuestion();
    clock = setInterval(updateClock, 250);
    if (speechEnabled && micOn && !document.hidden) enableSpeech();
  }
}

function goHome() {
  sessionId++;
  preparing = false;
  stopClock();
  stopDevices();
  session = null;
  advancing = false;
  $('next').disabled = false;
  answerAnalysis = createAnswerAnalysis();
  for (const id of ['details', 'coverage-rows', 'result-config', 'audio-details', 'speech-details', 'speech-filler-list', 'completed', 'total', 'audio-measured', 'audio-mean', 'audio-pauses', 'audio-quiet', 'speech-words', 'speech-rate', 'speech-fillers', 'speech-time', 'pose-details', 'pose-frames', 'pose-coverage', 'pose-shoulders', 'pose-head', 'pose-offset', 'pose-face', 'pose-shoulders-count', 'pose-head-count', 'pose-offset-count', 'pose-face-count']) $(id).replaceChildren();
  clearInsights();
  $('speech-summary').hidden = true;
  $('audio-summary').hidden = true;
  $('pose-summary').hidden = true;
  showPanel('welcome', 'welcome-title');
}

$('pose-toggle').addEventListener('click', () => {
  if (!cameraOn || advancing || (!preparing && (!session || session.finished))) return;
  if (poseMonitor.enabled) poseMonitor.stop();
  else poseMonitor.start($('camera-preview'));
});
renderPoseControls();

$('speech-toggle').addEventListener('click', () => {
  if (speechEnabled) disableSpeech();
  else enableSpeech();
});
renderSpeechControls();
$('camera-toggle').setAttribute('aria-pressed', 'false');
$('microphone-toggle').setAttribute('aria-pressed', 'false');
$('camera-toggle').addEventListener('click', () => camera.toggle());
$('audio-resume').addEventListener('click', () => audioMonitor.resume());
document.addEventListener('visibilitychange', () => {
  root.classList.toggle('tab-hidden', document.hidden);
  audioMonitor.breakSegment();
  if (document.hidden) disableSpeech();
});
$('microphone-toggle').addEventListener('click', () => microphone.toggle());
function requestExit() {
  if (!preparing && (!session || session.finished)) { goHome(); return; }
  if (cancelDialog.open) return;
  $('cancel-title').textContent = preparing ? '¿Salir de la preparación?' : '¿Salir de la entrevista?';
  $('cancel-description').textContent = preparing ? 'Se descartará la configuración y se desactivarán los dispositivos.' : 'Se perderán los resultados de esta sesión. La cámara y el micrófono se desactivarán.';
  cancelDialog.returnValue = 'stay';
  cancelDialog.showModal();
}

cancelDialog.addEventListener('cancel', () => { cancelDialog.returnValue = 'stay'; });
cancelDialog.addEventListener('close', () => { if (cancelDialog.returnValue === 'leave') goHome(); });
$('home-link').addEventListener('click', event => {
  if (!$('welcome').hidden) return;
  event.preventDefault();
  requestExit();
});
$('nav-start').addEventListener('click', startSetup);
$('theme-select').value = root.dataset.theme || 'system';
$('theme-select').addEventListener('change', event => {
  const theme = event.target.value;
  root.classList.add('theme-transition');
  clearTimeout(themeTimer);
  themeTimer = setTimeout(() => root.classList.remove('theme-transition'), 200);
  if (theme === 'system') delete root.dataset.theme;
  else root.dataset.theme = theme;
  try { localStorage.setItem('talksense-theme', theme); } catch { /* El tema funciona sin almacenamiento. */ }
});
$('start').addEventListener('click', startSetup);
$('begin-interview').addEventListener('click', startInterview);
$('setup-back').addEventListener('click', requestExit);
$('interview-level').addEventListener('change', refreshConfig);
$('interview-count').addEventListener('change', refreshConfig);
$('audio-enabled').addEventListener('change', syncAudioMonitor);
$('next').addEventListener('click', nextQuestion);
$('cancel').addEventListener('click', requestExit);
$('restart').addEventListener('click', goHome);
initInsights();
window.addEventListener('beforeunload', event => {
  if (preparing || (session && !session.finished)) { event.preventDefault(); event.returnValue = ''; }
});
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
