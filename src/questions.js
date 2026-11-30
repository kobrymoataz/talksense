// Banco local: cinco preguntas de cada dificultad por categoría.
// Las pistas ayudan a estructurar una respuesta, no son respuestas modelo.
const bank = {
  general: [
    ['Háblame un poco de ti.', 'Presenta brevemente tu formación, experiencia e intereses.'],
    ['¿Por qué te interesa este puesto?', 'Explica qué te motiva y qué puedes aportar.'],
    ['Cuéntame una situación difícil que hayas resuelto.', 'Describe el problema, qué hiciste y cuál fue el resultado.'],
    ['¿Cuáles son tus principales fortalezas?', 'Intenta acompañar tu respuesta con un ejemplo.'],
    ['¿Qué esperas encontrar en tu próximo trabajo?', 'Relaciona tus intereses con lo que buscas aprender o aportar.'],
    ['Háblame de un error del que hayas aprendido.', 'Explica qué cambiaste después y cómo lo aplicas ahora.'],
    ['¿Cómo actuarías si recibieras instrucciones contradictorias?', 'Aclara prioridades y explica cómo confirmarías los objetivos.'],
    ['¿Qué harías durante tus primeras semanas en el puesto?', 'Describe cómo conocerías al equipo, las tareas y las expectativas.'],
    ['¿Cómo responderías si no estuvieras de acuerdo con tu responsable?', 'Expón cómo comunicarías tu opinión con respeto y argumentos.'],
    ['¿Cómo decidirías entre dos ofertas de trabajo?', 'Menciona criterios concretos y explica cómo los compararías.']
  ],
  first: [
    ['¿Por qué elegiste tu formación?', 'Cuenta qué te interesó y qué habilidades has adquirido.'],
    ['Describe un proyecto académico del que estés satisfecho.', 'Explica tu contribución concreta, no solo el resultado del grupo.'],
    ['¿Qué te gustaría aprender durante unas prácticas?', 'Identifica conocimientos y habilidades relacionados con el puesto.'],
    ['¿Cómo organizas tus estudios y tus tareas?', 'Describe un método que hayas utilizado en la práctica.'],
    ['¿Qué experiencia tienes trabajando en equipo?', 'Puedes usar ejemplos de clase, voluntariado o actividades personales.'],
    ['¿Cómo compensarías tu falta de experiencia profesional?', 'Da ejemplos de aprendizaje autónomo y habilidades transferibles.'],
    ['Cuéntame cómo aprendiste algo nuevo bajo presión.', 'Describe los recursos que utilizaste y cómo comprobaste tu avance.'],
    ['¿Cómo abordarías una tarea que nunca has realizado?', 'Explica cómo buscarías información y cuándo pedirías ayuda.'],
    ['¿Cómo reaccionarías ante una evaluación negativa de tu trabajo?', 'Distingue la reacción inicial del plan de mejora posterior.'],
    ['¿Qué harías si una práctica no se ajusta a lo que esperabas?', 'Explica cómo comunicarías la situación y buscarías alternativas.']
  ],
  technical: [
    ['Explica un proyecto técnico en el que hayas participado.', 'Resume el objetivo, las herramientas y tu aportación.'],
    ['¿Cómo buscas la causa de un error en un programa?', 'Explica cómo reproduces el problema y verificas la solución.'],
    ['¿Qué haces para que otra persona pueda entender tu código?', 'Habla de nombres, estructura y documentación.'],
    ['¿Cómo compruebas que una función se comporta correctamente?', 'Menciona casos normales, límites y errores esperados.'],
    ['¿Cómo utilizas el control de versiones en un proyecto?', 'Explica cómo guardas cambios y colaboras sin perder trabajo.'],
    ['¿Cómo decidirías entre dos soluciones técnicas válidas?', 'Compara mantenimiento, coste, rendimiento y requisitos.'],
    ['Un servicio empieza a fallar después de un cambio. ¿Cómo actuarías?', 'Describe cómo limitarías el impacto y localizarías el origen.'],
    ['¿Cómo gestionarías un requisito que cambia cerca de la entrega?', 'Evalúa impacto, comunica riesgos y acuerda prioridades.'],
    ['¿Cómo explicarías un problema técnico a alguien no especializado?', 'Usa un ejemplo sencillo y céntrate en sus consecuencias.'],
    ['¿Qué harías si encuentras datos personales expuestos en una aplicación?', 'Describe cómo limitarías el acceso y comunicarías el incidente.']
  ],
  skills: [
    ['Describe una ocasión en la que colaboraste con otras personas.', 'Explica tu papel y cómo os coordinasteis.'],
    ['¿Cómo organizas varias tareas con distintos plazos?', 'Explica cómo decides qué hacer primero.'],
    ['Cuéntame una ocasión en la que pediste ayuda.', 'Describe por qué la necesitabas y qué aprendiste.'],
    ['¿Cómo adaptas tu forma de comunicarte a otras personas?', 'Piensa en un ejemplo de trabajo o estudios.'],
    ['¿Qué haces para mantener un compromiso con el equipo?', 'Habla de planificación, comunicación y seguimiento.'],
    ['Describe un desacuerdo en un equipo y cómo lo gestionaste.', 'Explica las perspectivas y cómo se llegó a una solución.'],
    ['¿Cómo actuarías si un compañero no cumple una tarea importante?', 'Describe una conversación constructiva y los siguientes pasos.'],
    ['Cuéntame una decisión que tomaste con información incompleta.', 'Explica qué sabías, qué desconocías y cómo redujiste el riesgo.'],
    ['¿Cómo mantendrías la calidad cuando hay poco tiempo?', 'Identifica prioridades, límites y controles esenciales.'],
    ['¿Cómo liderarías una reunión en la que nadie participa?', 'Propón preguntas, turnos y una forma de cerrar acuerdos.']
  ]
};

export const categories = {
  general: 'Entrevista general', first: 'Primer empleo y prácticas',
  technical: 'Entrevista técnica', skills: 'Competencias profesionales'
};
export const difficulties = { basic: 'Inicial', advanced: 'Avanzado', mixed: 'Mixto' };
export const questionBank = Object.entries(bank).flatMap(([category, entries]) =>
  entries.map(([text, hint], index) => ({ id: `${category}-${index + 1}`, category,
    difficulty: index < 5 ? 'basic' : 'advanced', text, hint })));

export function allowedCounts(difficulty) {
  return difficulty === 'mixed' ? [3, 4, 5, 6, 8, 10] : [3, 4, 5];
}

export function selectQuestions(category, difficulty, count, random = Math.random) {
  if (!Object.hasOwn(categories, category) || !Object.hasOwn(difficulties, difficulty) ||
      !allowedCounts(difficulty).includes(count)) throw new RangeError('Configuración de entrevista no válida.');
  const shuffle = items => {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  };
  const pool = questionBank.filter(q => q.category === category);
  if (difficulty !== 'mixed') return shuffle(pool.filter(q => q.difficulty === difficulty)).slice(0, count);
  // En modo mixto, ambas dificultades siempre están representadas.
  return shuffle([...shuffle(pool.filter(q => q.difficulty === 'basic')).slice(0, Math.ceil(count / 2)),
    ...shuffle(pool.filter(q => q.difficulty === 'advanced')).slice(0, Math.floor(count / 2))]);
}
