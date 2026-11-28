// versos-ia · src/voz.js
// Responsabilidad: consultar al modelo de texto a voz (fetch) y devolver
// los bytes del audio WAV (paso 3 del flujo).
const path = require('path');

const RAIZ = path.join(__dirname, '..');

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

// Paso 3: envía el verso al modelo de voz (función async) y devuelve un
// Buffer con los bytes del audio WAV.
async function generarVoz(verso) {
  const url = process.env.VOZ_URL;
  const clave = process.env.VOZ_API_KEY;
  const voz = process.env.VOZ_NOMBRE || 'aquila';

  if (!url || !clave) {
    throw new Error('Faltan VOZ_URL o VOZ_API_KEY en el archivo .env.');
  }
  // El modelo aura-2-es va dentro de la URL de Cloudflare; si VOZ_URL
  // todavía tiene el placeholder, el error lo explicará el propio fetch.
  if (url.includes('TU_ACCOUNT_ID')) {
    throw new Error(
      'Reemplaza TU_ACCOUNT_ID en VOZ_URL del .env por el Account ID de tu cuenta de Cloudflare.'
    );
  }

  let respuesta;
  try {
    // Cloudflare Workers AI: el modelo va en la URL, no en el cuerpo.
    respuesta = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${clave}`, // la clave nunca se imprime
      },
      body: JSON.stringify({
        text: verso,
        speaker: voz,
        encoding: 'linear16',
        container: 'wav',
      }),
      signal: AbortSignal.timeout(60000), // generar audio puede tardar más que el texto
    });
  } catch (error) {
    if (error.name === 'TimeoutError') {
      throw new Error('El servicio tardó demasiado en responder.');
    }
    throw new Error('No se pudo conectar. Revisa tu internet o la URL.');
  }

  if (!respuesta.ok) {
    throw new Error(explicarErrorHttp(respuesta.status));
  }

  // Diagnóstico la primera vez: si llega application/json no son los bytes
  // del audio, sino un JSON con el audio en base64 (o un mensaje de error).
  const tipo = respuesta.headers.get('content-type') || '';
  if (tipo.startsWith('application/json')) {
    const texto = await respuesta.text();
    console.warn('Aviso: la API de voz respondió JSON en lugar de bytes de audio.');
    console.warn(texto); // se imprime completo para ver dónde viene el audio
    throw new Error('La API de voz respondió JSON: revisa la respuesta impresa arriba.');
  }

  // Caso habitual: la API responde directamente con los bytes del audio.
  const bytes = Buffer.from(await respuesta.arrayBuffer());

  // Validación: los bytes no pueden llegar vacíos ni ser un texto de error.
  // Todo archivo WAV empieza con la marca RIFF en sus 4 primeros bytes.
  if (bytes.length === 0) {
    throw new Error('La API de voz devolvió un audio vacío.');
  }
  if (bytes.toString('ascii', 0, 4) !== 'RIFF') {
    throw new Error(
      'La respuesta no parece un archivo WAV (sin la marca RIFF). Revisa tu configuración.'
    );
  }

  return bytes;
}

module.exports = { generarVoz };
