# versos-ia

Programa de consola que ambienta mundos imaginarios con **versos narrados** para
las pantallas de carga de un videojuego: recibe una situación, un mundo y 3
sentimientos, los guarda en un objeto JSON, le pide un verso literario a un
modelo de lenguaje gratuito y lo convierte en audio con un modelo de texto a
voz gratuito.

## ¿Qué hace?

1. **Paso 1** — Valida los argumentos y guarda el objeto del mundo en
   `data/mundo_<id>.json`.
2. **Paso 2** — Lee ese JSON desde el archivo y lo envía al modelo de texto,
   que escribe un verso literario corto. El verso se guarda en
   `versos/mundo_<id>.txt`.
3. **Paso 3** — Lee el verso desde el `.txt` y lo envía al modelo de voz.
   El audio se guarda en `audios/mundo_<id>.wav`.

Si el verso o el audio ya existen, **no se vuelve a llamar a ninguna API**
(ahorra la cuota gratuita).

## Ejemplo de uso

```
npm start -- "Una tormenta eléctrica amenaza la ciudad flotante" "Aerópolis, un archipiélago de islas que flotan sobre las nubes" nostalgia miedo esperanza
```

Las comillas son necesarias: sin ellas, cada palabra de la situación o del
mundo llegaría como un argumento distinto.

Salida en consola:

```
Paso 1: mundo guardado en data/mundo_3f9a1c2e.json
Paso 2: verso guardado en versos/mundo_3f9a1c2e.txt
Paso 3: audio guardado en audios/mundo_3f9a1c2e.wav
Listo. Escucha la carpeta audios/
```

Segunda ejecución del mismo comando (reutiliza los archivos):

```
Paso 1: mundo guardado en data/mundo_3f9a1c2e.json
Paso 2: el verso ya existía, no se llamó al modelo de texto.
Paso 3: el audio ya existía, no se llamó al modelo de voz.
Listo. Escucha la carpeta audios/
```

## Servicios gratuitos elegidos

| Paso | Servicio | Modelo | Clave |
|------|----------|--------|-------|
| Texto | [Groq](https://console.groq.com) | `openai/gpt-oss-20b` | `gsk_...` (gratis: 30 peticiones/min, 1.000/día) |
| Voz | [Cloudflare Workers AI · Aura-2](https://developers.cloudflare.com/workers-ai/models/aura-2-es/) | `@cf/deepgram/aura-2-es` (español) | Token de Cloudflare + Account ID en la URL (10.000 neuronas/día) |

## Configuración

1. Copia `.env.example` a `.env`:

   ```
   cp .env.example .env
   ```

2. Pega tu clave de Groq en `TEXTO_API_KEY`.
3. Pega tu token de Cloudflare en `VOZ_API_KEY` y reemplaza `TU_ACCOUNT_ID`
   dentro de `VOZ_URL` por el Account ID de tu cuenta
   ([cómo encontrarlo](https://developers.cloudflare.com/fundamentals/setup/find-account-and-zone-ids/)).
4. Instala las dependencias y ejecuta:

   ```
   npm install
   npm start -- "<situación>" "<mundo>" <sentimiento1> <sentimiento2> <sentimiento3>
   ```

> **Regla de oro:** las claves viven solo en `.env`, que está en `.gitignore`.
> Nunca las pegues en un prompt, un chat, el código ni las capturas.

## Estructura del proyecto

```
versos-ia/
├── src/
│   ├── index.js     # orquesta los pasos 1 a 3
│   ├── mundo.js     # valida los argumentos, crea el objeto y lo guarda o lee (JSON)
│   ├── verso.js     # consulta al modelo de lenguaje (fetch) y devuelve el verso
│   └── voz.js       # consulta al modelo de voz (fetch) y devuelve los bytes del audio
├── data/            # mundo_<id>.json (se crea al ejecutar)
├── versos/          # mundo_<id>.txt (se crea al ejecutar)
├── audios/          # mundo_<id>.wav (se crea al ejecutar)
├── .env             # tus claves (NO va a Git)
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Preguntas de reflexión

**¿Por qué el id se calcula sin la fecha? ¿Qué pasaría si la incluyeras?**
El id se calcula solo sobre los datos (`situacion`, `mundo`, `sentimientos`)
para que los mismos datos produzcan siempre el mismo id. Si incluyera
`creadoEn`, el hash cambiaría en cada ejecución (la fecha es distinta cada
vez), el id nunca se repetiría, y el programa guardaría archivos nuevos en
cada corrida sin poder reutilizar el verso ni el audio ya generados: gastaría
cuota gratis en cada ejecución.

**¿Por qué el idioma del verso debe coincidir con el idioma de la voz?**
La voz (Aura-2) solo sabe leer en español. Si el verso llegara en otro idioma,
la voz lo pronunciaría "a la española": suenan letras sueltas, con acento
extraño o directamente ininteligible. Por eso el mensaje de sistema pide el
verso en el idioma de `VERSO_IDIOMA` del `.env`, que debe ser el mismo de la
voz elegida.

**¿Qué diferencia hay entre una respuesta JSON de texto y una respuesta con
los bytes de un audio? ¿Qué es base64?**
La respuesta de texto es un JSON: un texto estructurado que se recorre con
propiedades (`datos.choices[0].message.content`). La respuesta del audio son
**bytes binarios** directos (el contenido crudo del archivo WAV), que se
escriben tal cual con `writeFileSync` sin `'utf-8'`. Base64 es una forma de
codificar esos bytes como texto (64 caracteres seguros) para poder
transportarlos dentro de un JSON; se decodifican de vuelta a bytes con
`Buffer.from(texto, 'base64')`.

**¿Qué pasaría si guardas el audio con 'utf-8'? ¿Por qué?**
El archivo quedaría dañado y no se reproduciría (o sonaría como ruido).
`'utf-8'` es una codificación de texto: convertirá cada grupo de bytes en
caracteres según una tabla, inventando o perdiendo información, porque los
bytes del WAV no representan texto. Los bytes binarios se escriben tal cual,
sin codificación.

**¿Qué pasos consumen cuota gratuita y cómo evitaste repetirlos?**
El Paso 2 (modelo de texto) y el Paso 3 (modelo de voz) consumen cuota.
Antes de llamar a cada API el programa revisa con `fs.existsSync` si el
archivo ya existe: si el `.txt` ya está, usa su contenido; si el `.wav` ya
está, no llama al modelo de voz. El Paso 1 solo escribe archivos locales,
no gasta cuota.

**Si usaste IA: ¿qué fue lo más difícil de pedirle y qué parte tuviste que
corregir tú?**
Lo más difícil fue pedirle el mensaje de sistema exacto del verso: que fuera
poesía y no explicación, en el idioma de la voz, de máximo 180 caracteres y
sin ningún símbolo que la voz leería en voz alta (markdown, comillas,
corchetes, emojis). Las primeras versiones eran genéricas y las tuve que
ajustar. También corrigí el historial de Git: el primer commit agrupaba todo
el proyecto y lo rehíce en un commit por parte, como exige el taller. Lo más
valioso fue verificar por mi cuenta cada artefacto (validaciones, marca RIFF,
dry-run) en vez de confiar en lo que la IA decía que funcionaba.

## Experimento de npm publish (Parte 6)

Ejecuté `npm publish --dry-run` en dos ocasiones.

**Con `.gitignore`** (8 archivos, 9.3 kB de paquete): solo aparecieron
`.env.example`, `PROMPT.md`, `README.md`, `package.json` y los 4 de `src/`.
El `.env`, `data/`, `versos/` y `audios/` no aparecieron, porque npm ignora
lo que está en `.gitignore` cuando no existe un `.npmignore`.

**Sin `.gitignore`** (lo renombré temporalmente a `.gitignore.off`): el
paquete creció a 16 archivos y más de 1.1 MB, e incluyó:

```
835B    .env
65B     .gitignore.off
599.1kB audios/mundo_37aca36b.wav
522.3kB audios/mundo_62ed257a.wav
249B    data/mundo_37aca36b.json
283B    data/mundo_62ed257a.json
157B    versos/mundo_37aca36b.txt
153B    versos/mundo_62ed257a.txt
```

**Qué pasó y por qué es peligroso:** sin `.gitignore`, npm no tiene ninguna
lista de exclusión y empaqueta todo lo que encuentra, incluido el `.env` con
mis claves reales (835 bytes). Si publicara de verdad, cualquiera que instale
el paquete obtendría mis claves y podría gastar mi cuota o usar los servicios
en mi nombre. Después restauré el nombre del archivo (`.gitignore.off` →
`.gitignore`) y verifiqué con `git ls-files` que `.env` nunca estuvo
versionado. Las capturas de ambos dry-run están en `evidencias/`.
