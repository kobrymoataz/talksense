import { measurePose } from './pose.js';

// Se carga unicamente al solicitar el analisis. Version y modelo fijados.
const base = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21';
const modelUrl = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

export async function loadPoseModel() {
  const { FilesetResolver, PoseLandmarker } = await import(`${base}/vision_bundle.mjs`);
  const vision = await FilesetResolver.forVisionTasks(`${base}/wasm`);
  return PoseLandmarker.createFromOptions(vision, {
    baseOptions: { modelAssetPath: modelUrl, delegate: 'CPU' },
    runningMode: 'VIDEO', numPoses: 1,
    minPoseDetectionConfidence: 0.6, minPosePresenceConfidence: 0.6,
    minTrackingConfidence: 0.6, outputSegmentationMasks: false
  });
}

export function createPoseMonitor({ onSample, onStatus, shouldSample = () => true,
  loadModel = loadPoseModel, schedule = setTimeout, cancel = clearTimeout,
  now = () => performance.now(), interval = 333 } = {}) {
  let model = null;
  let video = null;
  let loading = false;
  let timer = null;
  let state = 'off';
  let lastVideoTime = -1;

  function update(next) {
    if (state !== next) { state = next; onStatus?.(state); }
  }

  function release(engine) {
    try { engine?.close(); } catch { /* No bloquear la salida si falla la liberacion. */ }
  }

  function stop(next = 'off') {
    video = null;
    if (timer !== null) cancel(timer);
    timer = null;
    release(model);
    model = null;
    lastVideoTime = -1;
    update(next);
  }

  function tick() {
    timer = null;
    if (!model || !video) return;
    const tracks = video.srcObject?.getVideoTracks?.() || [];
    const ready = video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0 &&
      tracks.some(track => track.readyState === 'live' && !track.muted && track.enabled !== false);
    if (!shouldSample() || !ready || video.currentTime === lastVideoTime) {
      update('waiting');
    } else {
      lastVideoTime = video.currentTime;
      try {
        const result = model.detectForVideo(video, now());
        onSample?.(measurePose(result.landmarks?.[0], video.videoWidth, video.videoHeight));
        update('active');
      } catch {
        stop('error');
        return;
      }
    }
    if (model && video) timer = schedule(tick, interval);
  }

  async function start(element) {
    if (video) return;
    video = element;
    lastVideoTime = -1;
    update('loading');
    // Si se cancela y se vuelve a activar durante la descarga, se reutiliza la misma carga.
    if (loading) return;
    loading = true;
    try {
      const received = await loadModel();
      if (!video) { release(received); return; }
      model = received;
      tick();
    } catch {
      if (video) stop('error');
    } finally { loading = false; }
  }

  return { start, stop, get enabled() { return Boolean(video); } };
}
