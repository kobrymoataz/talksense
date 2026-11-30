# Plan de desarrollo

Propuesta de trabajo para revisar en equipo. Cada versión debe poder ejecutarse y superar las pruebas de las funciones incorporadas. No se publicará una versión como terminada hasta comprobarla.

| Versión | Objetivo | Criterio de aceptación |
| --- | --- | --- |
| 0.1.0 | Flujo básico | Completar una entrevista, consultar tiempos, cancelar y volver al inicio. |
| 0.2.0 | Cámara y micrófono | Previsualizar, manejar permisos denegados y detener todas las pistas al salir. |
| 0.3.0 | Audio | Medir nivel y detectar pausas aproximadas; comprobar con sonido y silencio. |
| 0.4.0 | Voz a texto | Obtener transcripción cuando esté disponible; estimar palabras por minuto y muletillas. Informar si no se puede medir. |
| 0.4.1 | Identidad visual y experiencia | Rediseñar inicio, Studio e Insights; conservar las funciones; probar temas, tamaños y navegación. |
| 0.5.0 | Visión | Medir inclinaciones y referencias geométricas de cabeza/hombros con MediaPipe; distinguir cobertura y datos no disponibles. Verificar con cámara real. |
| 0.6.0 | Integración | Preparar dispositivos, elegir categoría/nivel/cantidad, seleccionar preguntas únicas y reunir las modalidades con tiempos y cobertura por respuesta. |
| 0.7.0 | Informe | Mostrar recomendaciones explicables por respuesta, comparaciones interactivas y revisión individual; excluir capturas insuficientes y distinguir datos ausentes. |
| 0.8.0 | Síntesis y accesibilidad | Leer el informe mediante TTS, detener la lectura, utilizar teclado y adaptar la interfaz. |
| 0.9.0 | Evaluación | Probar con voluntarios, recoger problemas de uso y corregir errores. |
| 1.0.0 | Entrega | Documentación, pruebas, instrucciones de ejecución y demostración reproducible. |

## Relación con la asignatura

El planteamiento del proyecto recoge interacción multimodal (cámara, micrófono, texto y voz), interacción implícita con permiso explícito y retroalimentación al finalizar. La captura de voz, reconocimiento del habla y síntesis se relacionan con el trabajo de laboratorio de voz. Las herramientas concretas se elegirán tras comprobar sus límites y la compatibilidad con los navegadores.

## Organización propuesta

Abdelmouiz: flujo de entrevista, interfaz, reconocimiento y análisis de voz, informe. Pablo: acceso a dispositivos, visión por computador, integración multimedia. Los dos: revisión de cambios, pruebas con usuarios y documentación. Reparto sujeto a acuerdo del equipo.

Usar `main` para el estado estable. Crear ramas cortas `feature/...` o `fix/...` y abrir una pull request para que el compañero revise. Hacer commits cuando se realicen cambios reales. Etiquetar las versiones después de las pruebas, sin alterar fechas ni simular contribuciones.

## Tecnologías

La base usa HTML, CSS y JavaScript modular sin proceso de compilación. Se utilizan Web Audio API, SpeechRecognition y MediaPipe (carga externa bajo demanda); en las siguientes versiones se integrarán y se evaluará SpeechSynthesis. Si el reconocimiento del navegador no es suficiente, se estudiará un servicio STT con consentimiento y sin credenciales en el frontend. Se decidirá en equipo si hace falta un framework o un backend.
