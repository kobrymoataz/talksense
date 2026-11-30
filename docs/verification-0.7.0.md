# Verificación de TalkSense 0.7.0

Base: rama `feature/v0.6.0-interview-engine`, commit `952aaa7162bfd5aad87c3c043dd7576e0f1755ed`. Se verificó la huella Git de cada uno de los 45 archivos de la versión anterior frente al árbol del repositorio. En el momento de la comprobación inicial, esta rama todavía no estaba integrada en `main`. El cambio se prepara sobre la versión 0.6.0, no sobre 0.5.0. No se modifican los módulos de captura, cálculo acústico, reconocimiento, visión o registro de sesión.

## Pruebas ejecutadas

| Comprobación | Resultado |
| --- | --- |
| `npm test` con 0.6.0, Node.js 22.16.0 | 69/69 correctas |
| `npm test` con 0.7.0 | 83/83 correctas (69 anteriores y 14 nuevas) |
| Motor de observaciones | Ausencia de datos, mínimos de captura, pausas, expresiones, interrupciones, diferencias de ritmo, encuadre, ausencia de mutaciones |
| Comparaciones | Cero medido frente a dato parcial y ausente, escalas, exclusión de datos insuficientes, indicador desconocido |
| Interfaz en Chromium | 320, 375, 768, 1024, 1440 y 1920 px, en claro y oscuro; 12 combinaciones, sin desbordamiento horizontal ni errores JavaScript durante los escenarios ejecutados |
| Entrevista sin dispositivos | Flujo desde inicio y preparación, 3 preguntas, informe sin datos, revisión y reinicio |
| Informe con datos de prueba | Sesión sintética de 4 respuestas con medidas completas, parciales y ausentes; cuatro observaciones, selección de los tres gráficos, enlace a la revisión, visualización segura del texto y limpieza al reiniciar |
| Recursos y accesibilidad básica | Referencias de interfaz, etiquetas de selectores, reducción de movimiento, datos textuales junto a barras decorativas y foco al ir a la revisión |

Los datos de las capturas de pantalla proceden de una sesión sintética construida con las funciones de cálculo de la aplicación. No son resultados de entrevistas con personas. Las pruebas en Chromium se realizaron cargando HTML, estilos, imágenes y módulos encapsulados en el documento de prueba, sin cambiar las fuentes entregadas. El acceso a HTTP local y a HTTPS fue rechazado por las políticas del entorno (`ERR_BLOCKED_BY_ADMINISTRATOR`), incluso con respuestas de red interceptadas. No se ha comprobado el despliegue en GitHub Pages ni la captura con dispositivos reales, ni la precisión del servicio externo de reconocimiento y del modelo MediaPipe. No se ha publicado ni etiquetado esta versión.

## Verificación manual pendiente

1. Actualizar desde 0.6.0, servir por localhost o GitHub Pages y comprobar que el informe aparece al terminar una entrevista sin dispositivos.
2. Realizar varias respuestas con los dispositivos y modalidades elegidos, con suficientes muestras según los mínimos de la explicación en Insights. Comparar las observaciones con los valores originales. Probar también desactivar un dispositivo a mitad de respuesta.
3. Probar los tres indicadores, abrir la revisión de cada pregunta, utilizar teclado y verificar que la transcripción no se interpreta como HTML. Comprobar el reinicio, permisos y cierre de pistas.
4. Verificar los servicios externos, la legibilidad y el rendimiento en los navegadores y dispositivos del equipo. Revisar la utilidad de las recomendaciones con usuarios en la fase de evaluación.

Los mínimos y los umbrales de orientación son decisiones explícitas del prototipo para limitar recomendaciones sobre datos escasos. No se han validado con una población de usuarios, no describen una norma de comunicación ni sustituyen la evaluación de usabilidad. La comparación visual solo usa inclinación de hombros en la imagen; las otras medidas visuales siguen en los detalles de Insights. No se añaden notas ni inferencias de rasgos personales.
