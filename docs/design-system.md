# TalkSense Design System · v0.4.1

La interfaz sigue siendo HTML, CSS y JavaScript modular. La identidad se aplica al inicio, TalkSense Studio y TalkSense Insights. No se añaden módulos ficticios ni nuevos servicios.

## Identidad y recursos

El equipo proporcionó el logotipo horizontal aprobado en PNG con transparencia. Se eliminaron píxeles aislados y márgenes transparentes sobrantes, sin redibujar el símbolo ni las letras. Los archivos `talksense-logo-dark.png` y `talksense-logo-light.png` son versiones para fondos oscuros y claros; en la segunda se recolorean los blancos neutros para mantener el contraste. `nav-dark.png` y `nav-light.png` son una composición del símbolo y el nombre originales, sin el eslogan. Se mantienen los archivos de símbolo y monocromo, iconos 32/180/192/512 y una imagen social 1200 × 630. No se dispone de un maestro vectorial del logotipo; no se presenta la imagen raster como SVG vectorial. `sense-signature.svg` es una gráfica decorativa original, no un gráfico de sonido real.

## Tokens

| Marca | Valor |
| --- | --- |
| Midnight | `#0B1628` |
| Sense Teal | `#00BFA6` |
| Atlantic Blue | `#183650` |
| Cloud White | `#F4F7FA` |
| Titanium Grey | `#8493A8` |
| Pure White | `#FFFFFF` |

`src/styles.css` contiene los tokens de superficie, texto, borde, foco, estados y acciones para ambos temas. Sobre fondos blancos se usa `#006E62` como acento de texto; sobre fondos oscuros, `#61E5D2`. Las acciones primarias tienen texto Midnight sobre Teal. No se utiliza solo el color para comunicar estados. El tema sigue al sistema de forma predeterminada y permite elegir claro u oscuro. Se guarda únicamente esa preferencia.

## Tipografía y composición

Source Sans 3 y IBM Plex Mono son las familias preferidas. Esta entrega no incluye archivos de fuente: se usan las fuentes instaladas si están disponibles y alternativas del sistema si no lo están. No se descargan fuentes de terceros durante la sesión. La familia monoespaciada se reserva para tiempos y mediciones. La escala tipográfica se adapta al ancho; 16 px es la base. Espaciado de 4/8 px, radios de 8 px, ancho máximo de 1240 px. Studio usa una composición aproximada 58/42; la pregunta es la primera en orden de lectura y en móviles.

## Componentes

- Inicio: navegación real por secciones y vista previa ilustrativa, sin solicitar permisos.
- Studio: controles independientes, estados textuales, vista de cámara estable, pregunta, orientación, progreso y acciones.
- Insights: cifras reales de sesión, barras de duración relativas a la respuesta más larga y detalles por pregunta. No hay puntuaciones de calidad ni de confianza. Los datos no disponibles no se convierten en valores cero.
- Botones: estados hover, focus, active y disabled; controles de dispositivo con `aria-pressed` y mensajes de estado. Confirmación modal de salida con Escape y retorno de foco.

## Movimiento

| Elemento | Duración |
| --- | --- |
| Aparición de marca | 520 ms |
| Transición de pantalla | 210 ms |
| Pregunta | 200 ms |
| Progreso y barras | 300 ms |
| Acciones | 150 ms |
| Tema | 180 ms |
| Sense Signature | 14 s |

Se animan principalmente opacidad y transformación. El SVG decorativo se oculta junto con el inicio y pausa su animación cuando la pestaña está oculta. `prefers-reduced-motion` elimina animaciones y transiciones. No se retrasa el temporizador ni se modifican las mediciones.

## Extensiones

La identidad puede reutilizarse en herramientas de comunicación futuras, pero esta versión no implementa Speak, Present ni visión por computador. Cualquier nueva función debe tener un propósito real, sus estados y pruebas.
