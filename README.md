# TalkSense

![TalkSense](assets/brand/talksense-logo-light.png)

Entrenador virtual de entrevistas de trabajo. Proyecto de Diseño de Sistemas Interactivos (DSSII), Escuela Superior de Informática de Ciudad Real, UCLM, curso 2026/2027.

**[Probar TalkSense en GitHub Pages](https://kobrymoataz.github.io/talksense/)**

La demo se actualiza al publicar cambios en la rama `main` si GitHub Pages está configurado desde esa rama.

## Equipo

- Abdelmouiz Kobry
- Pablo Florín Guzmán

## ¿Qué es TalkSense?

La falta de práctica puede dificultar la preparación de una entrevista laboral, especialmente antes del primer empleo. TalkSense propone simular una entrevista y, progresivamente, ofrecer información sobre aspectos observables de la comunicación verbal y no verbal, sin interrumpir las respuestas.

## Estado del proyecto

Versión **0.7.0**. El proyecto está en desarrollo.

- Cuatro preguntas, avance manual, temporizador, cancelación y resumen de tiempos (v0.1.0).
- Acceso opcional e independiente a cámara y micrófono, con vista previa local de vídeo y estado de cada dispositivo (v0.2.0).
- Gestión de permisos, dispositivos no disponibles y desconexiones. Se cierran las pistas al terminar o cancelar.
- La entrevista sigue funcionando si el usuario no concede permisos.
- Análisis local del nivel de audio y de pausas estimadas, con resumen global y por pregunta (v0.3.0).

- Reconocimiento de voz opcional en español, transcripción por pregunta, estimación de palabras por minuto de escucha y recuento de posibles muletillas (v0.4.0).
- Identidad visual, inicio, Studio, Insights, temas claro/oscuro, movimiento accesible y confirmación de salida (v0.4.1).

- Análisis visual opcional con MediaPipe: inclinación proyectada de hombros y cabeza, desplazamientos relativos y cobertura por fotograma y pregunta (v0.5.0).

- Preparación previa con categoría, nivel, cantidad de preguntas y prueba opcional de cámara y señal del micrófono. Banco de 40 preguntas, sin repetición dentro de una sesión (v0.6.0).
- Análisis acústico independiente de la transcripción; activación explícita de cada dispositivo y modalidad. Las pruebas previas no se incluyen en el informe.
- Un registro por pregunta con los tres tipos de análisis, tiempos relativos y tabla de cobertura en Insights.

- Recomendaciones de práctica basadas en las mediciones de cada respuesta, con evidencia y ejercicios, y sin puntuaciones (v0.7.0).
- Gráficos comparativos interactivos de pausas estimadas, palabras por minuto de escucha e inclinación de hombros; diferenciación de datos medidos, insuficientes y ausentes.
- Revisión individual de preguntas y transcripciones; explicación de los criterios de comparación.

Consulta el [sistema de diseño](docs/design-system.md), el [registro de cambios](CHANGELOG.md) y las [pruebas de esta versión](docs/verification-0.7.0.md). Las recomendaciones se generan mediante reglas locales orientativas. TalkSense no guarda grabaciones.

## Tecnologías

HTML, CSS y JavaScript modular; MediaDevices API (`getUserMedia`) para acceder a la cámara y al micrófono. Web Audio API (`AudioContext` y `AnalyserNode`) para analizar la señal. Web Speech API (`SpeechRecognition` o `webkitSpeechRecognition`) para la transcripción. MediaPipe Tasks Vision 0.10.21 (Pose Landmarker Lite) para el análisis visual: se descarga al activar esta opción. No requiere instalar paquetes npm para ejecutar la aplicación ni un servidor de aplicación. Más adelante se incorporará la síntesis de voz.

## Ejecutar en local

Con Python 3 instalado, desde la raíz del proyecto:

```bash
python -m http.server 8000
```

En macOS/Linux, si es necesario, utiliza `python3` en lugar de `python`. Abre [http://localhost:8000](http://localhost:8000) y pulsa «Iniciar entrevista». Configura la práctica y prueba los dispositivos si deseas utilizarlos. Pulsa «Comenzar entrevista» para iniciar el tiempo. Se necesita HTTPS o localhost para acceder a ellos.

Para detener el servidor, pulsa Ctrl+C.

## Pruebas

Con Node.js 20 o posterior:

```bash
npm test
```

Prueba manual: elige una categoría, nivel y cantidad de preguntas; completa la entrevista y comprueba el resumen. Prueba los modos de 3 y 10 preguntas y verifica que no se repiten. Comprueba que las mediciones previas no aparecen en los resultados. Activa y desactiva cada dispositivo por separado, deniega un permiso, cancela una entrevista y comprueba que la cámara y el micrófono se detienen al finalizar. Prueba también sin dispositivos y en una pantalla pequeña.

Para el audio: habla durante unos segundos, guarda silencio al menos un segundo y vuelve a hablar. Cambia de pregunta y desactiva el micrófono durante otra respuesta. Comprueba el informe por pregunta y que los intervalos sin micrófono no se contabilizan como pausas. Repite la entrevista sin micrófono para comprobar el mensaje de datos no disponibles.

Para la transcripción: usa un navegador compatible (por ejemplo, prueba Chrome con conexión a Internet). Activa el micrófono, lee el aviso y pulsa «Activar transcripción». Habla en español, cambia de pregunta y comprueba el informe. Prueba también la desactivación, el rechazo de permisos, una pérdida de conexión y una entrevista sin transcripción. Si el servicio se interrumpe, el botón permite reanudarlo. Los resultados tardíos de una pregunta no deben aparecer en otra.

Para la visión: activa primero la cámara, encuadra la cabeza y los hombros y acepta el procesamiento pulsando «Activar análisis visual». Espera la carga del modelo. Practica varios segundos con los hombros nivelados, después inclina ligeramente la cabeza o los hombros y cambia de pregunta. Comprueba las medias y los recuentos en Insights. Repite con cámara apagada, sin persona visible, con permiso denegado, y con la red desactivada durante la carga. Al salir, verifica que se libera la cámara. La primera descarga requiere conexión y el navegador debe admitir WebAssembly.

Para Insights: termina una sesión con y sin dispositivos, cambia el indicador del gráfico, selecciona una respuesta y revisa la transcripción. Comprueba que las recomendaciones muestran sus datos de origen y que los valores insuficientes no aparecen como cero. Al volver al inicio se elimina la información del informe.

## Organización

```text
index.html             Pantallas de la aplicación
src/app.js             Interacción y flujo de entrevista
src/questions.js       Banco y selección de preguntas
src/session.js         Estado y tiempos de la sesión
src/session-analysis.js  Registro de modalidades y cobertura por respuesta
src/insights.js        Reglas de retroalimentación y comparación
src/insights-view.js   Interfaz de recomendaciones y revisión
src/devices.js         Acceso a los dispositivos y gestión de pistas
src/audio.js           Cálculo de nivel RMS y pausas
src/audio-monitor.js   Captura de muestras con Web Audio API
src/speech.js          Recuento de palabras y posibles muletillas
src/speech-recognition.js  Gestión del servicio de reconocimiento
src/pose.js            Geometría 2D y agregación por fotogramas
src/pose-monitor.js    Carga de MediaPipe, muestreo y liberación
src/styles.css         Tokens, componentes, temas, movimiento y diseño adaptable
assets/brand/           Marca e iconos derivados del logotipo aprobado
assets/graphics/        Gráfica decorativa Sense Signature
manifest.webmanifest   Metadatos e iconos para navegadores compatibles
tests/                 Pruebas de lógica y dispositivos
docs/plan.md           Plan de desarrollo
```

## Preparación y sincronización de la sesión

Se ofrecen cuatro categorías de diez preguntas cada una: entrevista general, primer empleo y prácticas, entrevista técnica (informática) y competencias profesionales. Cada categoría contiene cinco preguntas iniciales y cinco avanzadas. La selección aleatoria no repite preguntas dentro de la sesión; el nivel mixto combina ambas dificultades. Se pueden elegir 3, 4 o 5 preguntas en nivel inicial/avanzado y hasta 10 en modo mixto. La práctica y el reconocedor utilizan español de España.

La preparación permite comprobar la imagen y la señal digital del micrófono. El medidor previo utiliza el RMS de la entrada convertido a dBFS y se limita visualmente al intervalo de -60 a 0 dBFS. No es una medición acústica calibrada. Los dispositivos solo se solicitan cuando se pulsan sus controles. Se reutilizan las pistas ya autorizadas al entrar en Studio, sin volver a solicitarlas. Si se prepara la transcripción, esta no empieza hasta iniciar la entrevista; el modelo visual puede cargarse previamente, pero no se realiza inferencia durante la preparación. El análisis acústico se puede desactivar sin apagar el micrófono ni la transcripción.

Cada respuesta contiene su identificador de pregunta, tiempos de inicio y fin relativos al comienzo de la sesión y un conjunto de estadísticas de audio, transcripción y postura. La transición de pregunta excluye el tiempo de cierre del reconocedor; las capturas tardías se descartan con los controles de sesión existentes. La tabla de cobertura presenta el tiempo acústico y de escucha como porcentajes aproximados del tiempo de respuesta, y la visión como recuento de fotogramas válidos/analizados. «Sin datos» no equivale a cero. La configuración, métricas y transcripciones no se almacenan de forma persistente.

## Cómo se analiza el audio

Cada 100 ms aproximadamente se obtiene una ventana de señal del micrófono con `AnalyserNode` y se calcula su RMS (raíz cuadrática media). El nivel global se calcula ponderando la energía por el tiempo analizado y se expresa en dBFS. No equivale al volumen acústico medido por un sonómetro.

Un tramo continuo de nivel RMS inferior a 0,02 (aprox. -34 dBFS) durante al menos 1 segundo se contabiliza como una pausa estimada. El umbral es inicial y depende del micrófono, la ganancia y el ruido de fondo: no es un detector de voz ni un indicador de nerviosismo. Las pausas se cuentan por pregunta. Los intervalos sin captura, las pestañas ocultas y las interrupciones del muestreo no cuentan como silencio.

## Cómo se analiza el habla

Se utiliza el reconocimiento del navegador en español (`es-ES`) con resultados finales. Se inicia de forma opcional después de activar el micrófono. Al cambiar de pregunta se cierra la captura anterior, esperando como máximo 1,5 segundos para recibir su último resultado. Si sigue activado, se inicia una nueva captura para la pregunta siguiente. Si el servicio se interrumpe, hay que activarlo de nuevo. El reconocimiento se detiene al desactivar el micrófono, ocultar la pestaña, cancelar o terminar la entrevista.

Las palabras por minuto se estiman dividiendo las palabras reconocidas por el tiempo de escucha estimado. No equivalen a la velocidad real del habla: incluyen silencios dentro de la escucha y pueden faltar fragmentos. Si no hay texto reconocido, no se presenta una velocidad de cero. Se cuentan apariciones de «eh», «em», «mmm», «pues», «bueno» y «o sea» como **posibles muletillas**, sin interpretar el contexto. El motor puede omitirlas. La transcripción y la cobertura estimada por pregunta permiten interpretar los datos parciales.

## Cómo se analiza la postura

Se utiliza [MediaPipe Pose Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker/web_js) en modo vídeo, con un único cuerpo y ejecución CPU. El SDK fijado a 0.10.21 se carga desde jsDelivr y el modelo Lite float16/1 desde Google. No se descargan hasta solicitar el análisis visual. Se intenta procesar un nuevo fotograma cada 333 ms, además del tiempo que tarda la inferencia, sin muestrear cuando la pestaña está oculta, cambia la pregunta, falta señal o la cámara está desactivada. No se conservan fotogramas ni coordenadas: solo sumas y contadores temporales.

Se usan los puntos 0 (nariz), 2 y 5 (ojos), 7 y 8 (orejas), 11 y 12 (hombros). Se descartan puntos fuera de imagen, visibilidad inferior a 0,6, presencia insuficiente cuando se ofrece y pares casi coincidentes. Las coordenadas normalizadas se convierten a píxeles para respetar la relación de aspecto. Las medias requieren tres fotogramas válidos para cada indicador:

- Inclinación de hombros: ángulo absoluto de la línea entre ambos hombros respecto a la horizontal.
- Inclinación de cabeza: ángulo absoluto de la línea entre los ojos.
- Desplazamiento de nariz respecto a hombros: distancia horizontal al punto medio de los hombros, dividida por la separación proyectada de los hombros y expresada en porcentaje.
- Descentrado de nariz entre orejas: distancia horizontal al punto medio de las orejas, dividida por la separación horizontal de ambas orejas y expresada en porcentaje. Es una referencia geométrica, no un ángulo de giro ni contacto visual.

Las medias globales se ponderan por el número de fotogramas válidos para cada indicador. La cobertura indica cuántos fotogramas analizados tienen alguna medida válida; no es cobertura temporal ni una puntuación. Un cero medido se distingue de una medida no disponible. El encuadre, perspectiva, iluminación y oclusión pueden alterar estas aproximaciones. No se estima emoción, personalidad, calidad de postura ni idoneidad laboral. La captura se detiene al desactivar la cámara, salir, terminar o abandonar la página; el modelo se libera y las descargas pendientes se descartan al finalizar si ya no se necesitan.

## Retroalimentación e interpretación (0.7.0)

Insights genera observaciones de práctica en español, sin llamadas a un modelo generativo, a partir de los datos ya recogidos durante la entrevista. No evalúa la corrección del contenido de las respuestas, ni las emociones, ni la aptitud para el empleo. No introduce almacenamiento persistente.

| Modalidad | Mínimo por respuesta para comparar |
| --- | --- |
| Audio | 10 s medidos y 60% de cobertura estimada del tiempo de respuesta |
| Voz | 30 palabras reconocidas, 15 s de escucha, 60% de cobertura estimada y sin captura interrumpida |
| Hombros | 12 medidas válidas y 60% de fotogramas analizados con medidas de hombros |

Se muestra una observación para revisar la señal baja cuando ocupa al menos el 25% del audio medido; expresiones repetidas si se reconocen al menos 3 posibles muletillas y 5 por cada 100 palabras; diferencia de ritmo cuando dos respuestas comparables difieren en al menos 40 palabras/min de escucha; encuadre cuando la inclinación media de hombros alcanza 10 grados. Estos valores son decisiones de diseño del prototipo y no normas validadas de rendimiento. Las sugerencias pueden ser de práctica, de revisión de la evidencia o de disponibilidad de datos. No se asignan puntuaciones de calidad ni se deducen rasgos personales. El gráfico excluye capturas insuficientes; los datos parciales siguen disponibles en las secciones de detalle. La cobertura visual no mide el tiempo de captura.

## Próximos pasos

La siguiente versión (0.8.0) incorporará síntesis de voz y mejoras de accesibilidad para la lectura de preguntas y resultados. El plan completo está en [docs/plan.md](docs/plan.md).

## Alcance y privacidad

La aplicación está pensada para practicar, no para seleccionar candidatos ni inferir emociones o personalidad. El análisis acústico, la vista previa de la cámara y la inferencia visual se realizan localmente. MediaPipe requiere descargar el SDK y el modelo desde servicios externos. La [documentación de MediaPipe](https://github.com/google-ai-edge/mediapipe/blob/master/mediapipe/tasks/web/vision/README.md#privacy-notice) indica que las entradas (imágenes y vídeo) se procesan en el dispositivo y que el SDK puede comunicar métricas de rendimiento y uso a Google. Esta función es opcional; el resto de la entrevista no depende de ella. La transcripción es una función separada y requiere una acción explícita: según el navegador, el servicio de reconocimiento puede enviar el audio a sus servidores y aplicar sus propias condiciones de privacidad. Consulta el aviso antes de activarla. TalkSense no almacena ni envía grabaciones a un servidor propio. Las métricas y el texto reconocido se conservan en memoria hasta volver al inicio o cerrar la página. Evita usar información personal o confidencial en las respuestas. La cámara y el micrófono solo se solicitan al pulsar sus botones. No deben subirse grabaciones, credenciales ni datos de participantes al repositorio.

La única preferencia que se conserva localmente es el tema visual (`talksense-theme`). No se almacena el contenido de la entrevista en el navegador de forma persistente.
