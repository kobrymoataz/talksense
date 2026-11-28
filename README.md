# TalkSense

Entrenador virtual de entrevistas de trabajo. Proyecto de Diseño de Sistemas Interactivos, UCLM, curso 2026/2027.

## Equipo

- Abdelmouiz Kobry
- Pablo Florín Guzmán

## Objetivo

Permitir que una persona practique una entrevista de trabajo y reciba información sobre aspectos observables de su comunicación verbal y no verbal. La idea es recoger los datos durante la sesión sin interrumpir al usuario y mostrar los resultados al terminar.

## Versión 0.1.0

Primera versión del flujo de entrevista: pantalla inicial, cuatro preguntas, avance manual, temporizador, cancelación y resumen de tiempos. Todavía no utiliza la cámara, el micrófono ni el reconocimiento de voz. No genera puntuaciones ni guarda las respuestas.

## Cómo ejecutar

No hay dependencias externas en esta versión. Se necesita Python 3 para servir los archivos y un navegador moderno.

Desde el directorio raíz:

```bash
python -m http.server 8000
```

En macOS/Linux, si el comando anterior no está disponible, utiliza `python3 -m http.server 8000`. Abre http://localhost:8000. Para detener el servidor, pulsa Ctrl+C.

## Pruebas

Con Node.js 20 o posterior:

```bash
npm test
```

Para una prueba manual: inicia la entrevista, completa las cuatro preguntas, comprueba los tiempos del resumen y vuelve al inicio. Comprueba también la cancelación (aceptar y rechazar) y el diseño en una pantalla pequeña.

## Organización

- `index.html`: estructura de las pantallas.
- `src/styles.css`: estilos y diseño adaptable.
- `src/app.js`: interacción con la interfaz.
- `src/session.js`: preguntas y estado de la sesión.
- `tests/`: pruebas de la lógica.
- `docs/plan.md`: plan de desarrollo propuesto.

## Alcance y privacidad

El sistema está pensado para la práctica personal, no para seleccionar candidatos. Se trabajará con indicadores observables y se evitará inferir emociones o personalidad a partir de la cara o la voz. La cámara y el micrófono serán opcionales y requerirán permiso explícito cuando se incorporen. No se deben subir grabaciones, credenciales ni datos de participantes al repositorio.
