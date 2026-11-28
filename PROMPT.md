# PROMPT.md — cómo construí versos-ia

> **Completa este archivo con TU proceso.** La plantilla tiene la estructura
> que pide el taller; reemplaza los ejemplos por lo que realmente hiciste.

## A. Declaración

Usé IA: **sí** _(o "no": si no la usaste, indica en qué te apoyaste — apuntes,
ejemplos de clase, documentación — y termina aquí)_.

## B. Herramienta y modelo

_(Por ejemplo: Claude (EvoX), ChatGPT, Copilot… y la versión, si la conoces.)_

## C. Prompt inicial completo (copiado literal, sin resumir)

```text
Actúa como un instructor de Node.js para principiantes del SENA.
Quiero construir un programa de consola llamado "versos-ia".

CONTEXTO: solo conozco estos temas: process.argv, módulos con require,
el módulo nativo fs (writeFileSync, readFileSync, existsSync, mkdirSync),
path, npm (init, install, scripts), el paquete object-hash, variables de
entorno con .env y process.loadEnvFile, async/await con try/catch y el fetch
nativo de Node.

OBJETIVO:
1. Recibir por parámetros una situación, un mundo y 3 sentimientos, y
   guardarlos en un objeto JSON en data/mundo_<id>.json.
2. Leer ese JSON y enviarlo con fetch a la API de un modelo de lenguaje para
   que escriba un verso literario corto (máximo 200 caracteres). Guardarlo en
   versos/mundo_<id>.txt.
3. Enviar ese verso con fetch a la API de un modelo de texto a voz y guardar
   el audio (bytes) en audios/mundo_<id>.wav.

RESTRICCIONES:
- No uses dotenv, axios, SDK de proveedores, librerías de audio, readline,
  commander ni frameworks.
- Código simple, con comentarios en español numerados ("paso 1", "paso 2"...).
- Las API keys se leen del archivo .env y nunca se escriben en el código.
- Si el .txt o el audio ya existen, no vuelvas a llamar a las APIs.
- Divide el código en src/index.js, src/mundo.js, src/verso.js y src/voz.js.

SERVICIOS: texto con Groq (openai/gpt-oss-20b, clave gsk_..., URL
https://api.groq.com/openai/v1/chat/completions), voz con Cloudflare
Workers AI Deepgram Aura-2 en español (@cf/deepgram/aura-2-es, token de
Cloudflare y Account ID en la URL, cuerpo { "text", "speaker", "encoding":
"linear16", "container": "wav" }, máx. 10.000 neuronas/día gratis).

FORMA DE RESPONDER: dame un archivo a la vez, explica cada bloque en 2 líneas
y no uses nada que no esté en el CONTEXTO.
```

_(Si tu prompt inicial real fue distinto, pega el que usaste de verdad.)_

## D. Prompts siguientes (mínimo los 3 más importantes)

_(Por cada uno: qué pediste, qué respondió la IA y qué hiciste con esa
respuesta. Ejemplos de temas que probablemente tocaste: el mensaje de sistema
del verso, cómo validar la marca RIFF, cómo manejar el error 400 de la voz.)_

## E. Al menos 3 cambios que hiciste tú sobre lo que entregó la IA, y por qué

1. _(Ejemplo: "quité la librería X porque no estaba permitida en el taller")_
2. _(Ejemplo: "cambié el recorte del verso para usar lastIndexOf('\n', 200)")_
3. _(Ejemplo: "traduje los mensajes de error al español y agregué el ejemplo de uso")_

## F. Una línea de código que no entendías al principio, explicada con tus palabras

```js
// Pega aquí la línea, por ejemplo:
const bytes = Buffer.from(await respuesta.arrayBuffer());
```

_(Explicación: …)_

## G. Un error (de la IA o tuyo): el mensaje y cómo lo resolviste

```
_(Pega el mensaje de error real, por ejemplo:
"Error: Faltan TEXTO_URL, TEXTO_API_KEY o TEXTO_MODELO en el archivo .env.")_
```

_(Explica cómo lo resolviste: …)_

## Regla de oro

Nunca pegues tus API keys en un prompt ni en un chat. Si ocurrió, revócalas
en la consola del servicio y crea otras.
