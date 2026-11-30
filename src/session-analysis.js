import { createAudioStats, summarizeAudio } from './audio.js';
import { createPoseStats, summarizePose } from './pose.js';
import { summarizeSpeech } from './speech.js';

// Cada respuesta conserva sus tres modalidades. Al avanzar, se crea otro conjunto.
export function createAnswerAnalysis() {
  return { audio: createAudioStats(), speech: [], pose: createPoseStats() };
}

export function coverage(measuredMs, durationMs) {
  if (!Number.isFinite(measuredMs) || measuredMs <= 0 || !Number.isFinite(durationMs) || durationMs <= 0) return null;
  return Math.round(100 * Math.min(1, measuredMs / durationMs));
}

export function answerOverview(response) {
  const analysis = response.analysis ?? createAnswerAnalysis();
  const audio = summarizeAudio(analysis.audio);
  const speech = summarizeSpeech(analysis.speech);
  const pose = summarizePose(analysis.pose);
  return {
    audioCoverage: coverage(audio?.measuredMs, response.durationMs),
    speechCoverage: coverage(speech.listeningMs, response.durationMs),
    speechWords: speech.wordCount,
    speechInterrupted: speech.interrupted,
    poseFrames: pose?.frames ?? 0,
    poseUsable: pose?.usable ?? 0
  };
}
