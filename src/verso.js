// versos-ia · src/verso.js
// Responsabilidad: consultar al modelo de lenguaje (fetch) y devolver
// un verso literario corto que evoque el mundo (paso 2 del flujo).
const path = require('path');

const RAIZ = path.join(__dirname, '..');

// Mensaje de sistema (role: 'system'): pide exactamente lo que necesita
// el modelo de voz: un solo verso literario de 2 a 4 líneas, en el idioma
// de la voz (VERSO_IDIOMA del .env), corto (máx. 180 caracteres) y sin
// símbolos que la voz leería en voz alta.
function mensajeDeSistema(idioma) {
  return (
    'Eres un poeta que escribe versos para las pantallas de carga de un videojuego. ' +
    'Responde con UN solo verso literario de 2 a 4 líneas: poesía, no una explicación ' +
    'ni un cuento. ' +
    `Escríbelo en ${idioma}. ` +
    'Debe tener máximo 180 caracteres en total, contando espacios y saltos de línea. ' +
    'Debe evocar la situación y el mundo con imágenes y metáforas, y sugerir los 3 ' +
    'sentimientos del objeto con imágenes (no los nombres como una lista). ' +
    'Sin título, sin markdown, sin comillas, sin corchetes, sin emojis y sin notas ' +
    'aclaratorias: tu texto se leerá en voz alta tal cual.'
  );
}

// Convierte un estado HTTP en un mensaje claro en español (Parte 5).
function explicarErrorHttp(estado) {
  if (estado === 401 || estado === 403) {
    return 'La API key no es válida. Revisa tu archivo .env.';
  }
  if (estado === 402 || estado === 429) {
    return 'Superaste el límite gratuito. Espera un momento (revisa el encabezado retry-after si existe).';
  }
  if (estado === 404 || estado === 410) {
    return 'El modelo o la URL no existen. Revisa tu configuración.';
  }
  if (estado === 400) {
    return 'El servicio rechazó la petición. Revisa el modelo, la voz o que el verso no supere los 200 caracteres.';
  }
  return `El servicio respondió con el estado ${estado}. Revisa tu configuración.`;
}

// Paso 2: pide el verso al modelo de texto (función async).
async function escribirVerso(mundo) {
  const url = process.env.TEXTO_URL;
  const clave = process.env.TEXTO_API_KEY;
  const modelo = process.env.TEXTO_MODELO;
  const idioma = process.env.VERSO_IDIOMA || 'español';

  if (!url || !clave || !modelo) {
    throw new Error('Faltan TEXTO_URL, TEXTO_API_KEY o TEXTO_MODELO en el archivo .env.');
  }

  let respuesta;
  try {
    // Mismo formato compatible con OpenAI que en el Taller 2.
    respuesta = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${clave}`, // la clave nunca se imprime
      },
      body: JSON.stringify({
        model: modelo,
        messages: [
          { role: 'system', content: mensajeDeSistema(idioma) },
          // El mensaje del usuario es el contenido del JSON guardado.
          { role: 'user', content: JSON.stringify(mundo) },
        ],
      }),
      signal: AbortSignal.timeout(30000), // sesión 5: tiempo máximo 30 s
    });
  } catch (error) {
    // fetch lanza TypeError si no hay conexión o la URL está mal escrita.
    if (error.name === 'TimeoutError') {
      throw new Error('El servicio tardó demasiado en responder.');
    }
    throw new Error('No se pudo conectar. Revisa tu internet o la URL.');
  }

  if (!respuesta.ok) {
    throw new Error(explicarErrorHttp(respuesta.status));
  }

  const datos = await respuesta.json();
  const verso = datos?.choices?.[0]?.message?.content;

  // Validación: la respuesta no puede llegar vacía.
  if (!verso || verso.trim() === '') {
    throw new Error('El modelo de texto devolvió una respuesta vacía.');
  }

  let versoLimpio = verso.trim();

  // El servicio de voz admite hasta 200 caracteres: si el verso es más largo,
  // se recorta en el último salto de línea que quepa (o en 200) y se avisa.
  if (versoLimpio.length > 200) {
    const corte = versoLimpio.lastIndexOf('\n', 200);
    versoLimpio =
      corte === -1 ? versoLimpio.slice(0, 200) : versoLimpio.slice(0, corte);
    console.warn('Aviso: el verso superaba 200 caracteres y se recortó.');
  }

  return versoLimpio;
}

module.exports = { escribirVerso };
