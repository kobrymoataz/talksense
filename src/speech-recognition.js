export function speechError(code) {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed': return 'Permiso o servicio de reconocimiento no disponible.';
    case 'audio-capture': return 'No se ha podido acceder al audio.';
    case 'network': return 'El servicio de reconocimiento no tiene conexión.';
    case 'no-speech': return 'No se ha reconocido voz. Puedes volver a intentarlo.';
    case 'language-not-supported': return 'El reconocimiento en español no está disponible.';
    default: return 'Se ha interrumpido el reconocimiento. Puedes volver a intentarlo.';
  }
}

// Una captura por pregunta (o por reanudación). No mezclamos resultados tardíos.
export function createSpeechRecognition({ onStatus, onSegment }, options = {}) {
  const Recognition = options.Recognition ?? globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition;
  const now = options.now ?? (() => performance.now());
  const timeout = options.timeout ?? setTimeout;
  const clear = options.clear ?? clearTimeout;
  let current = null;

  function closeListening(run) {
    if (run.startedAt !== null) {
      run.listeningMs += Math.max(0, now() - run.startedAt);
      run.startedAt = null;
    }
  }

  function settle(run, state, message = '') {
    if (current !== run) return;
    current = null;
    if (run.timer !== null) clear(run.timer);
    closeListening(run);
    const text = [...run.results.entries()].sort((a, b) => a[0] - b[0]).map(entry => entry[1]).join(' ');
    if (run.listeningMs > 0 || text || state === 'error') {
      onSegment({ text, listeningMs: run.listeningMs, interrupted: run.interrupted || state === 'error' });
    }
    onStatus(state, message);
    run.resolve();
  }

  function abort() {
    const run = current;
    if (!run) return;
    run.interrupted = true;
    settle(run, 'off');
    try { run.engine.abort(); } catch { /* La captura ya estaba cerrada. */ }
  }

  function start() {
    if (current) return false;
    if (!Recognition) {
      onStatus('unsupported', 'Este navegador no admite el reconocimiento de voz.');
      return false;
    }
    let engine;
    try { engine = new Recognition(); } catch {
      onStatus('error', 'No se ha podido crear el reconocedor.');
      return false;
    }
    const run = { engine, results: new Map(), startedAt: null, listeningMs: 0,
      timer: null, finishing: false, interrupted: false, error: '', resolve: null, done: null };
    run.done = new Promise(resolve => { run.resolve = resolve; });
    current = run;
    engine.lang = 'es-ES';
    engine.continuous = true;
    engine.interimResults = false;
    engine.maxAlternatives = 1;
    engine.onstart = () => {
      if (current !== run || run.finishing) return;
      run.startedAt = now();
      onStatus('active', 'Reconocimiento activo. El texto se mostrará al finalizar.');
    };
    engine.onaudioend = () => { if (current === run) closeListening(run); };
    engine.onresult = event => {
      if (current !== run) return;
      for (let i = event.resultIndex ?? 0; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal && result[0]?.transcript) run.results.set(i, result[0].transcript.trim());
      }
    };
    engine.onerror = event => {
      if (current !== run) return;
      run.interrupted = true;
      run.error = speechError(event.error);
      closeListening(run);
      settle(run, 'error', run.error);
      try { engine.abort(); } catch { /* El servicio ya ha terminado. */ }
    };
    engine.onend = () => {
      if (current !== run) return;
      if (!run.finishing) run.interrupted = true;
      settle(run, run.finishing ? 'off' : 'ended', run.finishing ? '' : 'La captura ha terminado. Puedes reanudarla.');
    };
    onStatus('starting', 'Iniciando reconocimiento de voz…');
    try { engine.start(); } catch {
      run.interrupted = true;
      settle(run, 'error', 'No se ha podido iniciar el reconocimiento de voz.');
      return false;
    }
    return true;
  }

  function finish() {
    const run = current;
    if (!run) return Promise.resolve();
    if (run.finishing) return run.done;
    run.finishing = true;
    closeListening(run);
    onStatus('finishing', 'Terminando el reconocimiento…');
    // stop intenta devolver el último resultado; el límite evita bloquear el avance.
    run.timer = timeout(() => {
      run.interrupted = true;
      settle(run, 'off');
      try { run.engine.abort(); } catch { /* El servicio ya ha terminado. */ }
    }, 1500);
    try { run.engine.stop(); } catch { abort(); }
    return run.done;
  }

  return { supported: Boolean(Recognition), start, finish, abort, get running() { return current !== null; } };
}
