# Verificación de TalkSense 0.5.0

Base: `main`, commit `6f0954cb926fb0f9db116fb0b6ac051ec8ba6b02` (0.4.1). Se compararon las huellas Git de los archivos base modificados. Los módulos de audio, voz, captura y sesión no se cambiaron.

## Pruebas ejecutadas

- Node.js 22: 43/43 pruebas de la base; 59/59 con los cambios (16 nuevas pruebas de geometría, agregación, muestreo y ciclo de vida del modelo). Comando: `npm test`.
- Chromium en entorno local de prueba: se cargó el HTML, CSS y módulos de aplicación con recursos locales y se sustituyó el límite externo de MediaPipe por un modelo simulado. No se realizó inferencia real con MediaPipe.
- Se probaron seis anchos (320, 375, 768, 1024, 1440 y 1920 px), en ambos temas, sin desbordamiento horizontal en inicio, entrevista y resultados sin dispositivos.
- Práctica completa sin permisos ni carga no solicitada del SDK, activación independiente, fotogramas con y sin puntos válidos, resultados globales y por pregunta, informe oscuro en móvil, reinicio y limpieza.
- Permiso de cámara denegado, fallo de carga, cancelación durante carga pendiente, liberación del modelo tardío, desconexión de cámara, nueva sesión y cierre de recursos.
- Ejecución simultánea de audio sintético, reconocimiento simulado y puntos de pose simulados; los tres informes aparecieron y se cerraron las pistas y el modelo.

## Pendiente antes de publicar como versión validada

No se pudo resolver el host del CDN desde el entorno de ejecución; no se ha verificado la descarga efectiva del SDK/modelo, la inferencia sobre personas, la latencia o la compatibilidad con dispositivos reales, ni el despliegue HTTPS. Las capturas son de pruebas simuladas, no de entrevistas reales. El reconocimiento de voz real depende del navegador y su servicio. La librería y el modelo se sirven por Internet únicamente al activar la opción. No hay estimación validada de precisión de postura, mirada o giro de cabeza.

En Chrome o Edge actualizado, abre la aplicación mediante localhost o GitHub Pages; concede cámara, activa análisis visual y espera a que se cargue. Realiza una entrevista con buena iluminación y cabeza/hombros visibles. Comprueba que se obtienen fotogramas y medias, que los resultados reaccionan a cambios visibles de posición, que los recursos se cierran y que la entrevista funciona sin el SDK si falla la red. Repite con micrófono y transcripción si deseas probar todas las modalidades. No etiquetar la versión como validada en hardware hasta completar estas comprobaciones.
