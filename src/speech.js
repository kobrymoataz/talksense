// Contamos lo que devuelve el reconocedor, no palabras que no se han detectado.
const fillers = ['eh', 'em', 'mmm', 'pues', 'bueno', 'o sea'];

export function speechWords(text) {
  return text.toLocaleLowerCase('es-ES').match(/\p{L}+(?:['’-]\p{L}+)*/gu) || [];
}

export function summarizeSpeech(segments) {
  const transcript = segments.map(segment => segment.text).filter(Boolean).join(' ');
  const words = speechWords(transcript);
  const listeningMs = segments.reduce((sum, segment) => sum + segment.listeningMs, 0);
  const counts = Object.fromEntries(fillers.map(word => [word, 0]));
  // No unir expresiones que pertenecen a distintas capturas.
  for (const segment of segments) {
    const tokens = speechWords(segment.text);
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i] === 'o' && tokens[i + 1] === 'sea') {
        counts['o sea']++;
        i++;
      } else if (Object.hasOwn(counts, tokens[i])) counts[tokens[i]]++;
    }
  }
  return {
    transcript, wordCount: words.length, listeningMs, counts,
    fillerCount: Object.values(counts).reduce((sum, count) => sum + count, 0),
    wordsPerMinute: words.length && listeningMs >= 1000 ? Math.round(words.length * 60000 / listeningMs) : null,
    interrupted: segments.some(segment => segment.interrupted)
  };
}
