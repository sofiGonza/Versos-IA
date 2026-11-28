// versos-ia · src/index.js
// Responsabilidad: orquestar los 3 pasos del programa (sesión 1: módulos).
//   Paso 1: guardar el mundo en data/mundo_<id>.json
//   Paso 2: pedir el verso al modelo de texto      -> versos/mundo_<id>.txt
//   Paso 3: pedir el audio al modelo de voz        -> audios/mundo_<id>.wav

const path = require('path'); // sesión 4: rutas construidas desde el archivo
const fs = require('fs');
const { crearMundo, guardarMundo, leerMundo } = require('./mundo');
const { escribirVerso } = require('./verso');
const { generarVoz } = require('./voz');

// Carpeta base del proyecto: desde aquí se construyen todas las rutas.
const RAIZ = path.join(__dirname, '..');
const CARPETA_VERSOS = path.join(RAIZ, 'versos');
const CARPETA_AUDIOS = path.join(RAIZ, 'audios');

// Cargar las variables del .env (sesión 5). Si el .env no existe,
// se sigue adelante: las APIs fallarán con un mensaje claro.
try {
  process.loadEnvFile(path.join(RAIZ, '.env'));
} catch {
  // sin .env no hay claves; los errores se explican solos más adelante
}

// Muestra las rutas relativas al proyecto ("data/mundo_x.json"),
// como en el ejemplo de salida del taller.
function rutaMostrable(rutaAbsoluta) {
  return path.relative(RAIZ, rutaAbsoluta).split(path.sep).join('/');
}

// Orquestación: los 3 pasos en orden, dentro de async main() con try/catch.
async function main() {
  const args = process.argv.slice(2); // sesión 0: argumentos de consola

  // Parte 2: validar los argumentos y crear el objeto del mundo.
  const mundo = crearMundo(args);
  if (!mundo) return; // ya se mostró el error y process.exitCode = 1

  // Paso 1: guardar el objeto JSON en data/mundo_<id>.json.
  const rutaJson = guardarMundo(mundo); // crea data/ si no existe
  console.log(`Paso 1: mundo guardado en ${rutaMostrable(rutaJson)}`);

  // Paso 2: volver a LEER el JSON desde el archivo (no el objeto en memoria).
  const mundoGuardado = leerMundo(rutaJson);

  // Ahorro de cuota: si el .txt ya existe, no se llama al modelo de texto.
  const rutaVerso = path.join(CARPETA_VERSOS, `mundo_${mundo.id}.txt`);
  if (fs.existsSync(rutaVerso)) {
    console.log('Paso 2: el verso ya existía, no se llamó al modelo de texto.');
  } else {
    const verso = await escribirVerso(mundoGuardado);
    fs.mkdirSync(CARPETA_VERSOS, { recursive: true });
    fs.writeFileSync(rutaVerso, verso, 'utf-8');
    console.log(`Paso 2: verso guardado en ${rutaMostrable(rutaVerso)}`);
  }
  // El verso que se envía al modelo de voz se lee desde el .txt guardado.
  const versoGuardado = fs.readFileSync(rutaVerso, 'utf-8');

  // Ahorro de cuota: si el audio ya existe, no se llama al modelo de voz.
  const rutaAudio = path.join(CARPETA_AUDIOS, `mundo_${mundo.id}.wav`);
  if (fs.existsSync(rutaAudio)) {
    console.log('Paso 3: el audio ya existía, no se llamó al modelo de voz.');
  } else {
    const bytes = await generarVoz(versoGuardado); // Buffer con los bytes
    fs.mkdirSync(CARPETA_AUDIOS, { recursive: true });
    fs.writeFileSync(rutaAudio, bytes); // sin 'utf-8': son bytes binarios
    console.log(`Paso 3: audio guardado en ${rutaMostrable(rutaAudio)}`);
  }

  console.log('Listo. Escucha la carpeta audios/');
}

// Los errores de cualquier paso llegan aquí: mensaje claro en español
// y process.exitCode = 1. Los archivos de los pasos anteriores se conservan.
main().catch((error) => {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
});
