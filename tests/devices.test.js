import test from 'node:test';
import assert from 'node:assert/strict';
import { createDevice } from '../src/devices.js';

function fixture(kind = 'video') {
  const track = new EventTarget();
  track.kind = kind;
  track.readyState = 'live';
  track.stop = () => { track.readyState = 'ended'; };
  return { track, stream: { getTracks: () => [track] } };
}

test('la cámara se activa sin solicitar audio y se libera al desactivarla', async () => {
  const { track, stream } = fixture();
  const changes = [];
  const device = createDevice('video', { getUserMedia: async constraints => {
    assert.deepEqual(constraints, { video: true, audio: false });
    return stream;
  } }, change => changes.push(change));
  await device.start();
  assert.equal(changes.at(-1).state, 'on');
  assert.equal(changes.at(-1).stream, stream);
  device.stop();
  assert.equal(track.readyState, 'ended');
  assert.equal(changes.at(-1).state, 'off');
});

test('el micrófono solicita solamente audio', async () => {
  const { stream } = fixture('audio');
  const device = createDevice('audio', { getUserMedia: async constraints => {
    assert.deepEqual(constraints, { video: false, audio: true });
    return stream;
  } }, () => {});
  await device.start();
  device.stop();
});

test('un permiso denegado permite volver a intentar', async () => {
  let attempts = 0;
  const changes = [];
  const { stream } = fixture();
  const device = createDevice('video', { getUserMedia: async () => {
    if (++attempts === 1) throw { name: 'NotAllowedError' };
    return stream;
  } }, change => changes.push(change));
  await device.start();
  assert.equal(changes.at(-1).state, 'error');
  assert.match(changes.at(-1).message, /Permiso denegado/);
  await device.start();
  assert.equal(changes.at(-1).state, 'on');
  device.stop();
});

test('un dispositivo no disponible muestra un aviso', async () => {
  const changes = [];
  const device = createDevice('audio', { getUserMedia: async () => { throw { name: 'NotFoundError' }; } }, change => changes.push(change));
  await device.start();
  assert.match(changes.at(-1).message, /No se ha encontrado/);
});

test('el navegador sin API muestra un aviso sin lanzar una excepción', async () => {
  const changes = [];
  await createDevice('video', undefined, change => changes.push(change)).start();
  assert.equal(changes.at(-1).state, 'error');
});

test('cancelar una solicitud pendiente cierra la pista si llega tarde', async () => {
  const { track, stream } = fixture();
  let resolve;
  const changes = [];
  const device = createDevice('video', { getUserMedia: () => new Promise(done => { resolve = done; }) }, change => changes.push(change));
  const pending = device.start();
  device.stop();
  resolve(stream);
  await pending;
  assert.equal(track.readyState, 'ended');
  assert.equal(changes.at(-1).state, 'off');
});

test('una desconexión externa libera la captura y muestra un error', async () => {
  const { track, stream } = fixture();
  const changes = [];
  const device = createDevice('video', { getUserMedia: async () => stream }, change => changes.push(change));
  await device.start();
  track.dispatchEvent(new Event('ended'));
  assert.equal(track.readyState, 'ended');
  assert.equal(changes.at(-1).state, 'error');
  assert.equal(changes.at(-1).stream, null);
});

test('una pista que ya no está activa no se acepta', async () => {
  const { track, stream } = fixture();
  track.stop();
  const changes = [];
  const device = createDevice('video', { getUserMedia: async () => stream }, change => changes.push(change));
  await device.start();
  assert.equal(changes.at(-1).state, 'error');
});
