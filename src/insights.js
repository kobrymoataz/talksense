import { summarizeAudio } from './audio.js';
import { summarizeSpeech } from './speech.js';
import { summarizePose } from './pose.js';
import { createAnswerAnalysis, coverage } from './session-analysis.js';

// Criterios de práctica, no baremos clínicos ni de selección laboral.
export const minimum = Object.freeze({ coverage: 60, audioMs: 10000,
  listeningMs: 15000, words: 30, poseFrames: 12, poseCoverage: 60 });

const fmt = value => value.toLocaleString('es-ES', { maximumFractionDigits: 1 });
const question = row => `Pregunta ${row.index + 1}`;
const maxBy = (rows, value) => rows.reduce((best, row) => !best || value(row) > value(best) ? row : best, null);
const minBy = (rows, value) => rows.reduce((best, row) => !best || value(row) < value(best) ? row : best, null);

export const chartMetrics = {
  pauses: { label: 'Señal baja en pausas estimadas', option: 'Pausas estimadas', unit: '%', maximum: 100,
    description: 'Porcentaje del tiempo de audio medido en tramos de señal baja de al menos un segundo. No equivale al silencio real ni a nerviosismo.' },
  rate: { label: 'Palabras reconocidas por minuto de escucha', option: 'Palabras/min de escucha', unit: ' palabras/min', maximum: null,
    description: 'Estimación a partir de las palabras reconocidas y el tiempo de escucha. La escala termina en el máximo disponible de esta sesión; no es una velocidad objetivo.' },
  shoulders: { label: 'Inclinación media de hombros en la imagen', option: 'Inclinación de hombros', unit: '°', maximum: 90,
    description: 'Ángulo absoluto medio en la imagen (0 a 90 grados). Puede depender de la cámara, la perspectiva y el movimiento natural; no define una postura correcta.' }
};

export function summarizeAnswer(response) {
  const analysis = response.analysis ?? createAnswerAnalysis();
  const audio = summarizeAudio(analysis.audio);
  const speech = summarizeSpeech(analysis.speech);
  const pose = summarizePose(analysis.pose);
  const audioCoverage = coverage(audio?.measuredMs, response.durationMs);
  const speechCoverage = coverage(speech.listeningMs, response.durationMs);
  const shoulder = pose?.metrics.shoulderTilt;
  const shoulderCoverage = pose?.frames ? 100 * (shoulder?.count ?? 0) / pose.frames : 0;
  const usable = {
    audio: Boolean(audio && audio.measuredMs >= minimum.audioMs && response.durationMs > 0 && 100 * audio.measuredMs / response.durationMs >= minimum.coverage),
    speech: Boolean(!speech.interrupted && speech.wordsPerMinute !== null && speech.wordCount >= minimum.words &&
      speech.listeningMs >= minimum.listeningMs && response.durationMs > 0 && 100 * speech.listeningMs / response.durationMs >= minimum.coverage),
    pose: Boolean(shoulder && shoulder.mean !== null && shoulder.count >= minimum.poseFrames && shoulderCoverage >= minimum.poseCoverage)
  };
  return { index: response.index, durationMs: response.durationMs, audio, speech, pose, audioCoverage,
    speechCoverage, shoulderCoverage, usable,
    pauseShare: audio ? 100 * audio.pauseMs / audio.measuredMs : null,
    fillerRate: speech.wordCount ? 100 * speech.fillerCount / speech.wordCount : null };
}

// Cada observación describe sus datos y una acción concreta; no se asigna una nota.
export function buildInsights(responses) {
  const rows = responses.map(summarizeAnswer);
  const observations = [];
  const audio = rows.filter(row => row.usable.audio);
  const speech = rows.filter(row => row.usable.speech);
  const pose = rows.filter(row => row.usable.pose);

  const quiet = maxBy(audio, row => row.pauseShare);
  if (quiet && quiet.pauseShare >= 25) {
    observations.push({ area: 'Audio', type: 'practice', index: quiet.index,
      title: 'Revisa los intervalos de señal baja',
      evidence: `${question(quiet)}: ${fmt(quiet.pauseShare)}% del audio medido en pausas estimadas (${fmt(quiet.audio.pauseMs / 1000)} s de ${fmt(quiet.audio.measuredMs / 1000)} s).`,
      action: 'Comprueba la señal del micrófono y repite esa pregunta. Organiza tu respuesta en dos o tres ideas y utiliza pausas naturales. No hace falta eliminar todos los silencios.' });
  } else if (quiet) {
    observations.push({ area: 'Audio', type: 'review', index: quiet.index,
      title: 'Experimenta con pausas naturales',
      evidence: `${audio.length} de ${rows.length} respuestas tienen cobertura suficiente para esta comparación. El mayor porcentaje observado fue ${fmt(quiet.pauseShare)}% (${question(quiet).toLowerCase()}).`,
      action: 'Repite una respuesta a tu ritmo, dejando una pausa entre ideas. Compara los tiempos medidos sin intentar alcanzar un porcentaje ideal.' });
  } else {
    observations.push({ area: 'Audio', type: 'data', title: 'Sin audio suficiente para orientar la práctica',
      evidence: 'Ninguna respuesta cumple los mínimos de tiempo medido y cobertura.',
      action: 'Si quieres revisar las pausas, activa el análisis acústico y comprueba la señal antes de repetir una respuesta de al menos 10 segundos.' });
  }

  const fillers = maxBy(speech, row => row.fillerRate);
  if (fillers && fillers.speech.fillerCount >= 3 && fillers.fillerRate >= 5) {
    const terms = Object.entries(fillers.speech.counts).filter(([, n]) => n > 0).sort((a,b) => b[1] - a[1]);
    observations.push({ area: 'Expresiones', type: 'practice', index: fillers.index,
      title: 'Revisa las expresiones repetidas',
      evidence: `${question(fillers)}: ${fillers.speech.fillerCount} posibles muletillas entre ${fillers.speech.wordCount} palabras reconocidas (${terms.map(([word, n]) => `${word}: ${n}`).join(', ')}).`,
      action: 'Lee esa transcripción y decide qué expresiones eran realmente innecesarias. Repite la respuesta sustituyendo solo esas expresiones por una pausa breve.' });
  } else if (fillers) {
    observations.push({ area: 'Expresiones', type: 'review', index: fillers.index,
      title: 'Comprueba tu transcripción',
      evidence: `${question(fillers)}: ${fillers.speech.wordCount} palabras reconocidas y ${fillers.speech.fillerCount} posibles muletillas.`,
      action: 'Revisa el texto antes de sacar conclusiones. Comprueba si las ideas tienen un inicio, un ejemplo y un cierre; el reconocedor puede omitir palabras o interpretar expresiones normales como muletillas.' });
  } else {
    observations.push({ area: 'Voz', type: 'data', title: 'Sin transcripción suficiente para comparar',
      evidence: 'No hay una respuesta con suficientes palabras, tiempo de escucha, cobertura y captura no interrumpida.',
      action: 'Si deseas recibir observaciones de voz, activa la transcripción opcional y practica en un entorno tranquilo con una respuesta más extensa. También puedes seguir sin transcripción.' });
  }

  if (speech.length >= 2) {
    const fastest = maxBy(speech, row => row.speech.wordsPerMinute);
    const slowest = minBy(speech, row => row.speech.wordsPerMinute);
    const difference = fastest.speech.wordsPerMinute - slowest.speech.wordsPerMinute;
    if (difference >= 40) observations.push({ area: 'Ritmo', type: 'practice', index: fastest.index,
      title: 'Compara el ritmo entre respuestas',
      evidence: `${question(fastest)}: ${fastest.speech.wordsPerMinute} palabras/min de escucha; ${question(slowest).toLowerCase()}: ${slowest.speech.wordsPerMinute}. Diferencia: ${difference}.`,
      action: 'Vuelve a responder a ambas preguntas y comprueba si el ritmo te permite expresar las ideas con claridad. La diferencia puede deberse al contenido, a pausas o al reconocimiento.' });
    else observations.push({ area: 'Ritmo', type: 'review', index: fastest.index,
      title: 'Observa tu ritmo de respuesta',
      evidence: `${speech.length} respuestas comparables: entre ${slowest.speech.wordsPerMinute} y ${fastest.speech.wordsPerMinute} palabras/min de escucha.`,
      action: 'Prueba dos formas de explicar la misma idea, una más breve y otra con un ejemplo. Usa el gráfico como referencia personal, no como una velocidad ideal.' });
  }

  const tilted = maxBy(pose, row => row.pose.metrics.shoulderTilt.mean);
  if (tilted && tilted.pose.metrics.shoulderTilt.mean >= 10) {
    const metric = tilted.pose.metrics.shoulderTilt;
    observations.push({ area: 'Visión', type: 'practice', index: tilted.index,
      title: 'Comprueba el encuadre de la cámara',
      evidence: `${question(tilted)}: inclinación media de hombros de ${fmt(metric.mean)}° en ${metric.count} de ${tilted.pose.frames} fotogramas analizados.`,
      action: 'Coloca la cámara de forma estable, ajusta el encuadre y repite la pregunta en una posición cómoda. La inclinación puede depender de la perspectiva o del movimiento; no es una evaluación de tu postura.' });
  } else if (tilted) {
    observations.push({ area: 'Visión', type: 'review', index: tilted.index,
      title: 'Revisa tu encuadre y comodidad',
      evidence: `${pose.length} respuestas tienen suficientes medidas de hombros. En ${question(tilted).toLowerCase()} se observó una media de ${fmt(tilted.pose.metrics.shoulderTilt.mean)}°.`,
      action: 'Mantén la cámara estable y comprueba que la cabeza y los hombros siguen visibles al moverte de forma natural. No necesitas mantener una posición fija.' });
  } else {
    observations.push({ area: 'Visión', type: 'data', title: 'Sin datos visuales suficientes',
      evidence: 'No hay una respuesta con suficientes medidas válidas de hombros para esta comparación.',
      action: 'Si lo deseas, activa el análisis visual, mejora la iluminación y encuadra cabeza y hombros antes de repetir la práctica.' });
  }

  const priority = { practice: 0, review: 1, data: 2 };
  observations.sort((a, b) => priority[a.type] - priority[b.type]);
  return { rows, observations, comparable: { audio: audio.length, speech: speech.length, pose: pose.length } };
}

export function comparison(rows, key) {
  const definition = chartMetrics[key];
  if (!definition) throw new RangeError('Métrica no disponible');
  const points = rows.map(row => {
    let value = null, available = false, detail;
    if (key === 'pauses') {
      available = row.audio !== null;
      if (row.usable.audio) value = row.pauseShare;
      detail = available ? `${fmt(row.audio.measuredMs / 1000)} s medidos · cobertura ${row.audioCoverage ?? 'sin datos'}${row.audioCoverage === null ? '' : '%'}` : 'Sin captura de audio';
    } else if (key === 'rate') {
      available = row.speech.listeningMs > 0 || row.speech.wordCount > 0;
      if (row.usable.speech) value = row.speech.wordsPerMinute;
      detail = available ? `${row.speech.wordCount} ${row.speech.wordCount === 1 ? 'palabra' : 'palabras'} · ${fmt(row.speech.listeningMs / 1000)} s de escucha${row.speech.interrupted ? ' · interrumpida' : ''}` : 'Sin reconocimiento';
    } else {
      available = Boolean(row.pose?.frames);
      if (row.usable.pose) value = row.pose.metrics.shoulderTilt.mean;
      detail = available ? `${row.pose.metrics.shoulderTilt.count}/${row.pose.frames} fotogramas válidos para hombros` : 'Sin fotogramas analizados';
    }
    return { index: row.index, value, state: value !== null ? 'measured' : available ? 'partial' : 'missing', detail };
  });
  const max = definition.maximum ?? Math.max(1, ...points.filter(p => p.value !== null).map(p => p.value));
  return { ...definition, maximum: max, points, available: points.some(point => point.value !== null) };
}
