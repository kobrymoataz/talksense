import { buildInsights, comparison, chartMetrics } from './insights.js';

const $ = id => document.getElementById(id);
let report = null;
const fmt = value => value.toLocaleString('es-ES', { maximumFractionDigits: 1 });

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function renderComparison() {
  const list = $('comparison-rows');
  list.replaceChildren();
  if (!report) return;
  const data = comparison(report.rows, $('comparison-metric').value);
  $('comparison-caption').textContent = data.description;
  $('comparison-axis').textContent = data.available ? `Escala: 0 a ${fmt(data.maximum)}${data.unit}` : 'No hay respuestas comparables con los mínimos establecidos.';
  for (const point of data.points) {
    const row = node('li', 'comparison-row');
    const title = node('strong', 'comparison-label', `P${point.index + 1}`);
    const measured = point.state === 'measured';
    const value = node('span', `comparison-value ${point.state}`, measured ? `${fmt(point.value)}${data.unit}` : point.state === 'partial' ? 'Datos insuficientes' : 'Sin datos');
    const track = node('div', `comparison-track${measured ? '' : ' unavailable'}`);
    track.setAttribute('aria-hidden', 'true');
    if (measured) {
      const fill = node('i');
      fill.style.width = `${Math.max(0, Math.min(100, 100 * point.value / data.maximum))}%`;
      track.append(fill);
    }
    row.append(title, value, track, node('small', 'comparison-detail', point.detail));
    list.append(row);
  }
}

export function showInsights(session) {
  report = buildInsights(session.responses);
  $('feedback-coverage').textContent = `Respuestas comparables: audio ${report.comparable.audio}/${report.rows.length} · voz ${report.comparable.speech}/${report.rows.length} · hombros ${report.comparable.pose}/${report.rows.length}.`;
  const cards = $('feedback-list');
  cards.replaceChildren();
  for (const observation of report.observations) {
    const article = node('article', `feedback-card ${observation.type}`);
    const label = node('p', 'feedback-label', `${observation.area} / ${observation.type === 'practice' ? 'Para practicar' : observation.type === 'review' ? 'Para revisar' : 'Disponibilidad'}`);
    article.append(label, node('h3', '', observation.title), node('p', 'feedback-evidence', observation.evidence), node('p', 'feedback-action', observation.action));
    if (Number.isInteger(observation.index)) {
      const link = node('a', 'text-link', `Ver pregunta ${observation.index + 1}`);
      link.href = '#review-question';
      link.addEventListener('click', event => {
        event.preventDefault();
        $('review-question').value = String(observation.index);
        renderQuestion();
        $('review-question').focus();
      });
      article.append(link);
    }
    cards.append(article);
  }
  $('comparison-metric').replaceChildren(...Object.entries(chartMetrics).map(([key, data]) => new Option(data.option, key)));
  // Selección inicial: la primera modalidad con respuestas comparables.
  $('comparison-metric').value = report.comparable.audio ? 'pauses' : report.comparable.speech ? 'rate' : report.comparable.pose ? 'shoulders' : 'pauses';
  $('review-question').replaceChildren(...session.responses.map(response => new Option(`Pregunta ${response.index + 1}: ${session.questions[response.index].text}`, String(response.index))));
  renderComparison();
  renderQuestion();
}

function renderQuestion() {
  const root = $('question-review');
  root.replaceChildren();
  const row = report?.rows.find(item => item.index === Number($('review-question').value));
  if (!row) return;
  const questionText = $('review-question').selectedOptions[0]?.textContent || '';
  root.append(node('h3', '', questionText));
  const data = node('dl', 'question-metrics');
  const entries = [
    ['Tiempo de respuesta', `${fmt(row.durationMs / 1000)} s`],
    ['Audio', row.audio ? `${fmt(row.audio.measuredMs / 1000)} s medidos · ${row.audio.pauseCount} pausas estimadas` : 'Sin datos'],
    ['Reconocimiento', row.speech.listeningMs || row.speech.wordCount ? `${row.speech.wordCount} ${row.speech.wordCount === 1 ? 'palabra reconocida' : 'palabras reconocidas'}${row.speech.interrupted ? ' · captura interrumpida' : ''}` : 'Sin datos'],
    ['Visión', row.pose ? `${row.pose.usable}/${row.pose.frames} fotogramas con alguna medida` : 'Sin datos']
  ];
  for (const [label, value] of entries) data.append(node('dt', '', label), node('dd', '', value));
  root.append(data);
  if (row.speech.transcript) {
    const details = node('details', 'review-transcript');
    details.append(node('summary', '', 'Leer transcripción reconocida'), node('p', '', row.speech.transcript));
    root.append(details);
  }
  const specific = report.observations.filter(item => item.index === row.index);
  root.append(node('h4', '', 'Ejercicio de revisión'));
  if (specific.length) {
    const exercises = node('ul', 'review-actions');
    for (const item of specific) exercises.append(node('li', '', item.action));
    root.append(exercises);
  } else {
    root.append(node('p', '', 'Repite esta pregunta e intenta explicar una idea principal, un ejemplo concreto y una conclusión breve. Esta es una sugerencia general, no una valoración de lo que has dicho.'));
  }
}

export function clearInsights() {
  report = null;
  for (const id of ['feedback-list', 'feedback-coverage', 'comparison-caption', 'comparison-axis', 'comparison-rows', 'comparison-metric', 'review-question', 'question-review']) $(id).replaceChildren();
}

export function initInsights() {
  $('comparison-metric').addEventListener('change', renderComparison);
  $('review-question').addEventListener('change', renderQuestion);
}
