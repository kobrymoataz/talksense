# Verificación de TalkSense 0.6.0

Base: `main`, commit `01a62c8ecc426763f3500d2f499a7dccaef4551d` (integración de 0.5.0). Se reutilizan las fuentes y recursos de esa versión. Los módulos de captura, cálculo acústico, reconocimiento y visión no se han modificado.

## Pruebas ejecutadas

| Comprobación | Resultado |
| --- | --- |
| `npm test` antes de modificar 0.5.0 | 59/59 correctas |
| `npm test` con 0.6.0, Node.js 22.16.0 | 69/69 correctas (59 previas y 10 nuevas) |
| Banco de preguntas | 40 identificadores únicos; todas las combinaciones válidas de categoría, nivel y cantidad, sin repeticiones |
| Estado de sesión | Duración y límites de preguntas variables, registro conjunto de modalidades, marcas relativas de tiempo y exclusión del intervalo de cierre |
| Interfaz en Chromium | 320, 375, 768, 1024, 1440 y 1920 px, en claro y oscuro; flujo sin dispositivos y sin desbordamiento horizontal |
| Entrevista de 10 preguntas | 10 preguntas únicas, informe completo y reinicio |
| Preparación con medios simulados | Medidor de señal, previsualización, carga simulada del modelo sin inferencia previa, transcripción preparada sin reconocimiento previo, reutilización de las pistas |
| Prueba de micrófono previa sin captura posterior | La señal medida antes de comenzar no aparece en Insights |
| Modalidades simultáneas y datos parciales | Audio, voz y visión simulados; registros por pregunta, resultados tardíos descartados, desactivación independiente y datos ausentes diferenciados |
| Permisos, salida y avance | Cancelación de permiso pendiente, denegación, Escape, bloqueo de avance repetido, liberación de pistas y motor de visión |

Para los ensayos de interfaz se cargaron HTML, estilos, recursos y JavaScript en Chromium. Se simularon las pistas mediante una señal Web Audio y un vídeo de canvas, el servicio de reconocimiento de voz y el límite de inferencia MediaPipe. No son pruebas con personas. El navegador no permitió navegar a una URL HTTPS de prueba (`ERR_BLOCKED_BY_ADMINISTRATOR`), por lo que la carga desplegada y el acceso real a servicios externos no se verificaron. Los enlaces relativos y las referencias de interfaz se verifican en las pruebas de integridad; el flujo de navegador se ejecutó con los módulos concatenados para la prueba local. No se afirma que la publicación de 0.6.0 esté realizada.

## Comprobaciones pendientes en un ordenador real

1. Desde GitHub Pages o localhost, abrir una entrevista sin dispositivos y una entrevista con cámara y micrófono reales.
2. En la preparación, verificar el medidor, la previsualización y que la transcripción no comienza hasta pulsar «Comenzar entrevista». Probar permisos denegados y salir con un permiso pendiente.
3. Elegir 3 preguntas, activar cada modalidad y esperar la carga del modelo visual real. Comprobar que los resultados coinciden con la pregunta correspondiente y que la captura previa no se contabiliza.
4. Desactivar únicamente el análisis acústico, manteniendo el micrófono y la transcripción. Apagar cámara y micrófono durante otras respuestas; revisar los datos parciales y el cierre de recursos al salir.
5. Probar Chrome con acceso a los servicios de reconocimiento, MediaPipe y su modelo. Comprobar compatibilidad, errores de red y rendimiento en el equipo de destino. Repetir con un móvil si está disponible.

La cobertura de visión es un recuento de fotogramas, no un porcentaje temporal. No se añaden puntuaciones de calidad ni recomendaciones automáticas en esta versión. Los cálculos conservan las limitaciones de las versiones anteriores.
