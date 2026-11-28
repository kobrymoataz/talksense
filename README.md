# TalkSense

Entrenador virtual de entrevistas de trabajo. Proyecto de Diseño de Sistemas Interactivos (DSSII), Escuela Superior de Informática de Ciudad Real, UCLM, curso 2026/2027.

**[Probar TalkSense en GitHub Pages](https://kobrymoataz.github.io/talksense/)**

La demo se actualiza al publicar cambios en la rama `main` si GitHub Pages está configurado desde esa rama.

## Equipo

- Abdelmouiz Kobry
- Pablo Florín Guzmán

## ¿Qué es TalkSense?

La falta de práctica puede dificultar la preparación de una entrevista laboral, especialmente antes del primer empleo. TalkSense propone simular una entrevista y, progresivamente, ofrecer información sobre aspectos observables de la comunicación verbal y no verbal, sin interrumpir las respuestas.

## Estado del proyecto

Versión **0.2.0**. El proyecto está en desarrollo.

- Cuatro preguntas, avance manual, temporizador, cancelación y resumen de tiempos (v0.1.0).
- Acceso opcional e independiente a cámara y micrófono, con vista previa local de vídeo y estado de cada dispositivo (v0.2.0).
- Gestión de permisos, dispositivos no disponibles y desconexiones. Se cierran las pistas al terminar o cancelar.
- La entrevista sigue funcionando si el usuario no concede permisos.

Por ahora no hay análisis de audio, transcripción, detección de postura ni recomendaciones automáticas. Tampoco se graban las respuestas.

## Tecnologías

HTML, CSS y JavaScript modular; MediaDevices API (`getUserMedia`) para acceder a la cámara y al micrófono. No hay dependencias externas ni servidor de aplicación en esta versión. Más adelante se evaluarán Web Audio API, reconocimiento del habla, MediaPipe y síntesis de voz.

## Ejecutar en local

Con Python 3 instalado, desde la raíz del proyecto:

```bash
python -m http.server 8000
```

En macOS/Linux, si es necesario, utiliza `python3` en lugar de `python`. Abre [http://localhost:8000](http://localhost:8000) y pulsa «Empezar entrevista». Para probar los dispositivos, pulsa sus botones y acepta los permisos del navegador. Se necesita HTTPS o localhost para acceder a ellos.

Para detener el servidor, pulsa Ctrl+C.

## Pruebas

Con Node.js 20 o posterior:

```bash
npm test
```

Prueba manual: completa las cuatro preguntas y comprueba el resumen. Activa y desactiva cada dispositivo por separado, deniega un permiso, cancela una entrevista y comprueba que la cámara y el micrófono se detienen al finalizar. También prueba sin dispositivos y en una pantalla pequeña.

## Organización

```text
index.html             Pantallas de la aplicación
src/app.js             Interacción y flujo de entrevista
src/session.js         Preguntas y estado de la sesión
src/devices.js         Acceso a los dispositivos y gestión de pistas
src/styles.css         Estilos y diseño adaptable
tests/                 Pruebas de lógica y dispositivos
docs/plan.md           Plan de desarrollo
```

## Próximos pasos

La siguiente versión (0.3.0) incorporará el análisis de nivel de audio y pausas. El plan completo está en [docs/plan.md](docs/plan.md).

## Alcance y privacidad

La aplicación está pensada para practicar, no para seleccionar candidatos ni inferir emociones o personalidad. En esta versión el audio y el vídeo permanecen en el navegador; no se graban, no se envían y no se guardan. La cámara y el micrófono solo se solicitan al pulsar sus botones. No deben subirse grabaciones, credenciales ni datos de participantes al repositorio.
