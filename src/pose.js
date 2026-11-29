// Las medidas describen la proyeccion en la imagen, no la postura clinica.
const names = ['shoulderTilt', 'headTilt', 'headOffset', 'faceOffset'];
const minimumVisibility = 0.6;

function point(landmarks, index, width, height) {
  const p = landmarks?.[index];
  if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y) ||
      p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1 ||
      !Number.isFinite(p.visibility) || p.visibility < minimumVisibility ||
      (p.presence !== undefined && (!Number.isFinite(p.presence) || p.presence < minimumVisibility))) return null;
  return { x: p.x * width, y: p.y * height };
}

function angle(a, b) {
  return Math.atan2(Math.abs(a.y - b.y), Math.abs(a.x - b.x)) * 180 / Math.PI;
}

function separation(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function measurePose(landmarks, width, height) {
  const metrics = Object.fromEntries(names.map(name => [name, null]));
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return metrics;
  const [nose, leftEye, rightEye, leftEar, rightEar, leftShoulder, rightShoulder] =
    [0, 2, 5, 7, 8, 11, 12].map(i => point(landmarks, i, width, height));
  const scale = Math.min(width, height);
  if (leftShoulder && rightShoulder) {
    const span = separation(leftShoulder, rightShoulder);
    if (span >= scale * 0.08) {
      metrics.shoulderTilt = angle(leftShoulder, rightShoulder);
      if (nose) metrics.headOffset = 100 * Math.abs(nose.x - (leftShoulder.x + rightShoulder.x) / 2) / span;
    }
  }
  if (leftEye && rightEye && separation(leftEye, rightEye) >= scale * 0.015) {
    metrics.headTilt = angle(leftEye, rightEye);
  }
  // El desplazamiento entre orejas es solo una referencia 2D; no es un angulo de giro ni la mirada.
  if (nose && leftEar && rightEar && Math.abs(leftEar.x - rightEar.x) >= scale * 0.025) {
    metrics.faceOffset = 100 * Math.abs(nose.x - (leftEar.x + rightEar.x) / 2) / Math.abs(leftEar.x - rightEar.x);
  }
  return metrics;
}

export function createPoseStats() {
  return { frames: 0, usable: 0, metrics: Object.fromEntries(names.map(name => [name, { sum: 0, count: 0 }])) };
}

export function addPoseSample(stats, sample) {
  stats.frames++;
  let usable = false;
  for (const name of names) {
    const value = sample?.[name];
    if (!Number.isFinite(value) || value < 0) continue;
    stats.metrics[name].sum += value;
    stats.metrics[name].count++;
    usable = true;
  }
  if (usable) stats.usable++;
}

export function combinePoseStats(responses) {
  const total = createPoseStats();
  for (const stats of responses) {
    total.frames += stats.frames;
    total.usable += stats.usable;
    for (const name of names) {
      total.metrics[name].sum += stats.metrics[name].sum;
      total.metrics[name].count += stats.metrics[name].count;
    }
  }
  return total;
}

export function summarizePose(stats) {
  if (!stats.frames) return null;
  const metrics = {};
  for (const name of names) {
    const { sum, count } = stats.metrics[name];
    metrics[name] = { count, mean: count >= 3 ? sum / count : null };
  }
  return { frames: stats.frames, usable: stats.usable, coverage: Math.round(stats.usable / stats.frames * 100), metrics };
}
