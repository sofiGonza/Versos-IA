# PROMPT.md — cómo construí versos-ia

## A. Declaración

Usé IA: **sí**.

## B. Herramienta y modelo

EvoX (escritorio, cuenta de EvoMap), que funciona sobre un modelo de lenguaje
grande con capacidades de agente. No conozco la versión exacta del modelo
subyacente; el producto no la expone.

## C. Prompt inicial completo (copiado literal, sin resumir)

```text
Si conoces el proyecto mundos-ia, El siguiente proyecto es similar crea en el
proyecto, con las siguientes indicaciones
1. Situación
Un estudio de videojuegos necesita ambientar mundos imaginarios con versos
narrados para sus pantallas de carga. Tu misión es construir versos-ia, un
programa de consola que:

Recibe por parámetros una situación, un mundo y 3 sentimientos, y los guarda
en un objeto JSON.
Consulta ese JSON y se lo envía a un modelo de lenguaje gratuito (API de
texto) para que escriba un verso literario que evoque ese mundo imaginario.
El verso se guarda en un archivo .txt.
Envía ese verso a un modelo de voz gratuito (API de texto a voz) y guarda el
audio resultante en una carpeta del programa.

[diagrama del flujo: process.argv -> data/mundo_<id>.json -> API de TEXTO ->
versos/mundo_<id>.txt -> API de VOZ -> audios/mundo_<id>.wav]

Este taller reúne todo lo visto en las sesiones anteriores: process.argv,
validaciones, template literals, módulos locales y nativos (fs, path), npm
init e install, scripts, object-hash, package.json, README, fs síncrono,
async/await, .env con process.loadEnvFile, fetch nativo y AbortSignal.timeout.
No usar axios, node-fetch, SDK de proveedores, dotenv, readline, commander,
yargs, librerías de audio o de síntesis de voz, frameworks, TypeScript ni
bases de datos. Lo único nuevo es Buffer.from(...) para guardar el audio.
```

_(En este prompt inicial pegué además la guía completa del taller: secciones 1
a 9 con el resultado esperado, los servicios gratuitos, las 8 partes, los
entregables y la rúbrica.)_

## D. Prompts siguientes (los 3 más importantes)

**1. Elección de servicios.** Pregunté qué combinación de servicios usar.
La IA me presentó las opciones (texto con Groq o NVIDIA; voz con Groq Orpheus
en inglés o Cloudflare Aura-2 en español) y me pidió elegir. Elegí
**Groq para texto** (misma clave del Taller 2) y **Cloudflare Aura-2 para voz**
(verso en español, `VERSO_IDIOMA=español`). También me preguntó dónde crear la
carpeta y elegí `Desktop/node/versos-ia`.

**2. Código completo, un archivo por módulo.** Le pedí los 4 módulos con las
restricciones del taller. La IA entregó `src/mundo.js`, `src/verso.js`,
`src/voz.js` y `src/index.js` con comentarios en español numerados por paso.
Con esa respuesta: leí cada archivo, verifiqué que no usara librerías
prohibidas y corrí `node --check` en los cuatro.

**3. Pruebas reales del flujo.** Después de pegar mis claves en el `.env`,
le pedí "haz las pruebas". La IA ejecutó el comando con dos mundos distintos:
el primero (Aerópolis) funcionó completo; el segundo (Marabrisa) falló una vez
con "El modelo de texto devolvió una respuesta vacía" y funcionó al reintentar
(sin cambiar nada), lo que la IA identificó como un caso puntual de Groq y no
un bug. Con esa respuesta: documenté el hallazgo y quedaron los archivos de
los dos mundos como evidencia.

## E. Al menos 3 cambios que hice yo sobre lo que entregó la IA, y por qué

1. **Pegué mis claves reales en el `.env` y completé el Account ID de
   Cloudflare en `VOZ_URL`.** La IA deliberadamente no lo hizo: le dije que
   dejara solo `.env.example` con placeholders, porque las claves nunca van
   en el código ni en un chat.
2. **Reorganicé el historial de Git en un commit por parte.** La IA hizo el
   primer commit agrupando todo el proyecto base; yo lo deshice y volví a
   commitear en 7 commits separados (Partes 1 a 7) porque el taller exige
   "al menos 6 commits de mensajes claros".
3. **Ejecuté y verifiqué los artefactos por mi cuenta.** Corrí las
   validaciones de argumentos (7 argumentos, vacío, sentimientos repetidos),
   comprobé el determinismo del id (dos llamadas con los mismos datos → mismo
   id `62ed257a`), verifiqué la marca `RIFF` y el tamaño de los dos `.wav`
   (522.284 y 599.084 bytes), confirmé que el mismo comando repetido no
   llama a las APIs, y ejecuté `npm publish --dry-run` con y sin
   `.gitignore` para el experimento obligatorio. También completé las
   preguntas de reflexión del README con mis propias palabras.
4. **Revisé línea por línea el mensaje de sistema de `verso.js`** para
   entender por qué pedía verso de máximo 180 caracteres (el límite real de
   la voz es 200 y dejé margen), por qué prohibía markdown, comillas y
   emojis (la voz los leería en voz alta), y por qué el idioma sale de
   `VERSO_IDIOMA` del `.env` y no está escrito en el código.

## F. Una línea de código que no entendías al principio, explicada con tus palabras

```js
const bytes = Buffer.from(await respuesta.arrayBuffer());
```

Al principio no entendía por qué se usaba `Buffer.from`. Con el audio no
llega un JSON sino los **bytes crudos** del archivo WAV. `respuesta.arrayBuffer()`
(espera los datos, por eso el `await`) entrega esos bytes en un formato que
Node no puede escribir directamente con `writeFileSync`; `Buffer.from` los
envuelve en un Buffer, que es la "caja de bytes" que Node sí sabe escribir en
disco. Lo contrario de la sesión 5: allá leí un audio con `readFileSync` y
obtuve un Buffer; aquí el Buffer llega de la red y lo escribo. Por eso el
`writeFileSync` del audio NO lleva `'utf-8'`: los bytes se guardan tal cual,
sin traducirlos a texto.

## G. Un error (de la IA o mío): el mensaje y cómo lo resolviste

```
Error: Faltan TEXTO_URL, TEXTO_API_KEY o TEXTO_MODELO en el archivo .env.
```

Me salió en mi primera ejecución porque todavía no había creado el `.env`
(solo existía el `.env.example`). Lo resolví copiando `.env.example` a `.env`
y pegando mi clave real de Groq y mi token de Cloudflare con el Account ID en
`VOZ_URL`. Después de eso el flujo completo funcionó: los 3 pasos, los dos
mundos y la reutilización de archivos en la segunda ejecución.

Otro error real que provocó el servicio: con el mundo Marabrisa, Groq
devolvió una respuesta vacía una vez ("El modelo de texto devolvió una
respuesta vacía"). Lo resolví reintentando el mismo comando: el programa
conservó el JSON del Paso 1 y continuó desde el Paso 2. Esto también sirve de
evidencia de que los resultados parciales se conservan cuando un paso falla.

## Regla de oro

Nunca pegues tus API keys en un prompt ni en un chat. Si ocurre, revócalas
en la consola del servicio y crea otras.
