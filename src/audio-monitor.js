import { rms, MAX_SAMPLE_GAP_MS } from './audio.js';

// El analizador no se conecta a los altavoces: evita reproducir el micrófono.
export function createAudioMonitor({ onSample, onGap, onStatus }, options = {}) {
  const AudioContext = options.AudioContext ?? globalThis.AudioContext ?? globalThis.webkitAudioContext;
  const now = options.now ?? (() => performance.now());
  const schedule = options.schedule ?? ((fn) => setInterval(fn, 100));
  const unschedule = options.unschedule ?? clearInterval;
  const visible = options.visible ?? (() => !document.hidden);
  let context = null;
  let source = null;
  let analyser = null;
  let stream = null;
  let timer = null;
  let previousTime = null;
  let status = '';

  function update(next) {
    if (status !== next) {
      status = next;
      onStatus(next);
    }
  }

  function breakSegment() {
    previousTime = null;
    onGap();
  }

  function stop() {
    if (timer !== null) unschedule(timer);
    timer = null;
    const old = context;
    context = null;
    source?.disconnect();
    analyser?.disconnect();
    source = analyser = stream = null;
    breakSegment();
    if (old && old.state !== 'closed') old.close().catch(() => {});
    update('off');
  }

  function resume() {
    const current = context;
    if (!current || current.state === 'running') return;
    current.resume().catch(() => {
      if (context === current) update('suspended');
    });
  }

  function start(input) {
    stop();
    if (!AudioContext) {
      update('unsupported');
      return;
    }
    try {
      context = new AudioContext();
      stream = input;
      source = context.createMediaStreamSource(stream);
      analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      const current = context;
      update(context.state === 'running' ? 'active' : 'suspended');
      timer = schedule(() => {
        if (context !== current) return;
        if (context.state !== 'running') {
          breakSegment();
          update('suspended');
          return;
        }
        if (!visible() || !stream.getAudioTracks().some(track => track.readyState === 'live' && track.enabled && !track.muted)) {
          breakSegment();
          update('waiting');
          return;
        }
        update('active');
        const time = now();
        if (previousTime !== null) {
          const elapsed = time - previousTime;
          if (elapsed > 0 && elapsed <= MAX_SAMPLE_GAP_MS) {
            analyser.getFloatTimeDomainData(samples);
            onSample(rms(samples), elapsed);
          } else {
            breakSegment();
          }
        }
        previousTime = time;
      });
      resume();
    } catch (error) {
      stop();
      update('error');
    }
  }

  return { start, stop, resume, breakSegment };
}
