// El umbral es orientativo: el nivel del micrófono depende del equipo y del ruido.
export const QUIET_THRESHOLD = 0.02;
export const MIN_PAUSE_MS = 1000;
export const MAX_SAMPLE_GAP_MS = 350;

export function rms(samples) {
  if (!samples.length) return 0;
  let sum = 0;
  for (const sample of samples) sum += sample * sample;
  return Math.sqrt(sum / samples.length);
}

export function createAudioStats() {
  return { measuredMs: 0, energy: 0, quietRunMs: 0, pauseCount: 0, pauseMs: 0 };
}

export function endAudioSegment(stats) {
  stats.quietRunMs = 0;
}

export function addAudioSample(stats, level, durationMs) {
  if (!Number.isFinite(level) || level < 0 || !Number.isFinite(durationMs) ||
      durationMs <= 0 || durationMs > MAX_SAMPLE_GAP_MS) {
    endAudioSegment(stats);
    return;
  }
  stats.measuredMs += durationMs;
  stats.energy += level * level * durationMs;
  if (level >= QUIET_THRESHOLD) {
    endAudioSegment(stats);
    return;
  }
  const previous = stats.quietRunMs;
  stats.quietRunMs += durationMs;
  if (previous < MIN_PAUSE_MS && stats.quietRunMs >= MIN_PAUSE_MS) {
    stats.pauseCount++;
    stats.pauseMs += stats.quietRunMs;
  } else if (previous >= MIN_PAUSE_MS) {
    stats.pauseMs += durationMs;
  }
}

export function combineAudioStats(items) {
  const total = createAudioStats();
  for (const item of items) {
    total.measuredMs += item.measuredMs;
    total.energy += item.energy;
    total.pauseCount += item.pauseCount;
    total.pauseMs += item.pauseMs;
  }
  return total;
}

export function summarizeAudio(stats) {
  if (!stats.measuredMs) return null;
  const meanRms = Math.sqrt(stats.energy / stats.measuredMs);
  return {
    measuredMs: stats.measuredMs,
    // dBFS relativos a la señal digital, no decibelios acústicos calibrados.
    meanDb: meanRms === 0 ? -Infinity : 20 * Math.log10(meanRms),
    pauseCount: stats.pauseCount,
    pauseMs: stats.pauseMs
  };
}
