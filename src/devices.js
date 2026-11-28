function stopStream(stream) {
  stream?.getTracks().forEach(track => track.stop());
}

export function deviceError(error) {
  switch (error?.name) {
    case 'NotAllowedError':
    case 'SecurityError': return 'Permiso denegado. Revisa los permisos del navegador.';
    case 'NotFoundError': return 'No se ha encontrado el dispositivo.';
    case 'NotReadableError': return 'No se puede acceder al dispositivo. Comprueba si otra aplicación lo está utilizando.';
    case 'AbortError': return 'Se ha interrumpido el acceso al dispositivo. Inténtalo de nuevo.';
    default: return 'No se ha podido activar el dispositivo. Inténtalo de nuevo.';
  }
}

export function createDevice(kind, mediaDevices, onChange) {
  let stream = null;
  let state = 'off';
  let requestId = 0;

  function update(nextState, message = '') {
    state = nextState;
    onChange({ state, stream, message });
  }

  function stop() {
    requestId++;
    const previous = stream;
    stream = null;
    stopStream(previous);
    update('off');
  }

  async function start() {
    if (state === 'pending' || state === 'on') return;
    if (!mediaDevices?.getUserMedia) {
      update('error', 'El navegador no permite acceder a los dispositivos. Utiliza HTTPS o localhost.');
      return;
    }
    const id = ++requestId;
    update('pending');
    try {
      const received = await mediaDevices.getUserMedia({ video: kind === 'video', audio: kind === 'audio' });
      // Si se salió de la entrevista mientras se pedía permiso, cerrar la captura tardía.
      if (id !== requestId) {
        stopStream(received);
        return;
      }
      const tracks = received.getTracks();
      if (!tracks.some(track => track.kind === kind && track.readyState === 'live')) {
        stopStream(received);
        update('error', 'No se ha recibido una pista activa del dispositivo.');
        return;
      }
      stream = received;
      for (const track of tracks) {
        track.addEventListener('ended', () => {
          if (stream !== received) return;
          stop();
          update('error', 'El dispositivo se ha desconectado. Puedes intentar activarlo de nuevo.');
        });
      }
      update('on');
    } catch (error) {
      if (id === requestId) update('error', deviceError(error));
    }
  }

  function toggle() {
    if (state === 'on' || state === 'pending') stop();
    else return start();
  }

  return { start, stop, toggle };
}
