<p align="center">
  <img src="docs/brand/app-walkthrough-skill_logo_512.png" alt="El logo de app-walkthrough-skill: una ventana de navegador a franjas que también es globo de diálogo, con un ojo" width="140">
</p>

<h1 align="center">app-walkthrough-skill</h1>

<p align="center">
  <b>Una skill para agentes que filma tu app web y la explica.</b><br>
  Demos de producto, videos de capacitación y procesos mostrados rol por rol:<br>
  un navegador real, una voz local y subtítulos, desde un guion que se puede repetir.
</p>

<p align="center">
  <a href="CHANGELOG.md"><img alt="Version" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FCrisLottz%2Fapp-walkthrough-skill%2Fmain%2F.claude-plugin%2Fplugin.json&query=%24.version&prefix=v&label=versi%C3%B3n&style=flat-square&color=8C1D33"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/github/license/CrisLottz/app-walkthrough-skill?label=licencia&style=flat-square&color=8C1D33"></a>
  <img alt="funciona: sin conexión, gratis" src="https://img.shields.io/badge/funciona-sin%20conexi%C3%B3n%2C%20gratis-8C1D33?style=flat-square">
</p>

<p align="center">
  <a href="https://www.agensi.io/skills/web-app-demo-tutorial-video-maker"><img alt="Agensi: publicada" src="https://img.shields.io/badge/Agensi-publicada-8C1D33?style=flat-square"></a>
  <a href="https://www.skills.sh/crislottz/app-walkthrough-skill/walkthrough"><img alt="skills.sh: publicada" src="https://img.shields.io/badge/skills.sh-publicada-8C1D33?style=flat-square"></a>
  <a href="https://www.skillsdirectory.com/skills/crislottz-walkthrough"><img alt="Skills Directory: publicada" src="https://img.shields.io/badge/Skills%20Directory-publicada-8C1D33?style=flat-square"></a>
</p>

<p align="center">
  <a href="https://playwright.dev"><img alt="Playwright" src="https://img.shields.io/badge/Playwright-2A2E35?style=for-the-badge"></a>
  <img alt="Chrome" src="https://img.shields.io/badge/Chrome-2A2E35?style=for-the-badge&logo=googlechrome&logoColor=ECE7DC">
  <a href="https://huggingface.co/hexgrad/Kokoro-82M"><img alt="Kokoro TTS" src="https://img.shields.io/badge/Kokoro%20TTS-2A2E35?style=for-the-badge&logo=huggingface&logoColor=ECE7DC"></a>
  <a href="https://ffmpeg.org"><img alt="FFmpeg" src="https://img.shields.io/badge/FFmpeg-2A2E35?style=for-the-badge&logo=ffmpeg&logoColor=ECE7DC"></a>
  <br>
  <a href="https://nodejs.org"><img alt="Node.js" src="https://img.shields.io/badge/Node.js-2A2E35?style=for-the-badge&logo=nodedotjs&logoColor=ECE7DC"></a>
  <a href="https://www.python.org"><img alt="Python" src="https://img.shields.io/badge/Python-2A2E35?style=for-the-badge&logo=python&logoColor=ECE7DC"></a>
</p>

<p align="center">
  <a href="#instalación">Instalación</a> ·
  <a href="#uso">Uso</a> ·
  <a href="#cómo-funciona">Cómo funciona</a> ·
  <a href="#datos-y-privacidad">Datos y privacidad</a> ·
  <a href="CHANGELOG.md">Changelog (en inglés)</a>
</p>

<p align="center">
  <a href="README.md">English</a> · <b>Español</b>
</p>

Una skill para agentes que graba un **video narrado que recorre tu app web**: demos de producto, videos de capacitación y de inducción, o un proceso de negocio mostrado rol por rol. Tu agente escribe el guion, [Playwright](https://playwright.dev/) maneja un Chrome real escena por escena, [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) narra con una voz neuronal local y ffmpeg arma un MP4 con subtítulos.

Es gratis y funciona sin internet: no necesita claves de API, voces de pago ni un programa para grabar la pantalla. Y se puede repetir: el video es un guion, así que cuando la app cambia editas una frase y vuelves a renderizar en vez de grabar otra vez a mano.

<p align="center">
  <a href="https://github.com/CrisLottz/app-walkthrough-skill/releases/download/demo-v1/acme_expenses_walkthrough_es.mp4"><img src="docs/es/demo.gif" width="820" alt="Vista animada: el cursor crea un reporte de gastos y se resalta la revisión de la política"></a>
</p>
<p align="center">
  <img src="docs/es/step1.jpg" width="270" alt="Una empleada llena un reporte de gastos nuevo">
  <img src="docs/es/step2.jpg" width="270" alt="El gerente lo aprueba con un comentario">
  <img src="docs/es/step3.jpg" width="270" alt="El historial guarda cada paso">
</p>

<p align="center"><b><a href="https://github.com/CrisLottz/app-walkthrough-skill/releases/download/demo-v1/acme_expenses_walkthrough_es.mp4">▶ Ver el demo con sonido</a></b> (1:33, MP4)<br><sub>Grabado con <a href="skills/walkthrough/examples/acme-expenses/scenes.js"><code>examples/acme-expenses</code></a>, una app ficticia pequeña que viene en el repo. Voz <code>ef_dora</code>.</sub></p>

## Qué obtienes

- **La app real, grabada en vivo.** Chrome sin ventana a 1600×900 y a 25 cuadros por segundo constantes. Nada es simulado: encima de la página solo se dibujan el cursor, el destello del clic, el recuadro de resaltado y las tarjetas de título.
- **Un narrador sincronizado con la pantalla.** El guion es una lista de *beats*: una o dos frases y las acciones que pasan mientras se dicen. Cada acción empieza con su frase.
- **Video, subtítulos y revisiones.**
  - Un MP4 (H.264 y AAC con volumen normalizado) con una pista de subtítulos incrustada y un `.srt` al lado.
  - Una revisión de la toma: cada silencio de más de 0,8 s con su causa, y cada cuadro en blanco.
  - Hojas de contacto con un cuadro por beat.
- **Los idiomas que quieras.** Una toma por idioma, con las mismas acciones. Los textos de la interfaz salen de los diccionarios i18n de tu propia app, nunca de una traducción a mano.
- **Flujos con varios roles.** Cambia de usuario debajo de una tarjeta sin mostrar nunca una pantalla de inicio de sesión. Sigue un mismo registro (un pedido, un caso, un reporte) por cada rol que lo toca.

## Cómo funciona

```
scenes.js ──► record.js --dump ──► beats.json ──► Kokoro (TTS local) ──► un WAV por beat + su duración
                                                                                     │
restaurar los datos ──► record.js: Playwright corre cada beat lo que dura su frase ◄─┘
                        screencast de Chrome (CDP) ──► ffmpeg a 25 fps constantes ──► raw.mp4 + timeline.json
                                                                                     │
assemble.py: narración en el inicio real de cada beat + SRT + loudnorm + H.264 ◄─────┘
                                                                                     │
check.py (silencios, cuadros en blanco) + sheets.py (un cuadro por beat) ◄───────────┘
```

Un beat:

```js
{
  id: 'b04',
  say: 'Escribe el monto, cuatrocientos ochenta y seis dólares con veinte, y adjunta el recibo.',
  text: 'Escribe el monto, 486,20 dólares, y adjunta el recibo.',
  act: async (h) => {
    await h.type(h.page.getByLabel('Monto (USD)', { exact: true }), '486,20');
    await h.click(h.page.getByRole('button', { name: 'Adjuntar recibo', exact: true }));
    await h.spot(h.page.locator('.policy'), 2600);
  },
}
```

- **`say`** es lo que lee la voz, con los números y las siglas escritos con letras.
- **`text`** es el subtítulo.
- **`act`** es Playwright normal con un ayudante pequeño (`login`, `card`, `click`, `type`, `pick`, `spot`, `toast`…). Referencia completa (en inglés): [`reference/scenes.md`](skills/walkthrough/reference/scenes.md).

Cada beat dura lo que dura su frase. Si sus acciones tardan más, la frase siguiente empieza tarde y la revisión muestra el hueco y su causa. Entonces alargas la frase o recortas las acciones, y grabas otra vez. Kokoro solo vuelve a sintetizar las frases que cambiaron.

## Instalación

Requisitos:
- Python 3.10+, [Node.js](https://nodejs.org/) 18+ y Google Chrome.
- Probado en Windows 11. En Linux y macOS el código es el mismo, pero no se ha probado ahí.

**Como plugin de Claude Code:**

```
/plugin marketplace add CrisLottz/app-walkthrough-skill
/plugin install app-walkthrough@app-walkthrough-skill
```

**Con el [CLI de skills](https://skills.sh)**, para otros agentes que leen skills `SKILL.md`:

```
npx skills add CrisLottz/app-walkthrough-skill
```

**O a mano.** Clona el repo y enlaza `skills/walkthrough` en la carpeta de skills de tu agente, por ejemplo `~/.claude/skills/walkthrough` (en Windows, con una junction: `New-Item -ItemType Junction`).

**La primera vez se instala sola** (`walkthrough.py setup`, unos minutos). Todo va a `%LOCALAPPDATA%\app-walkthrough` (Windows) o a `~/.local/share/app-walkthrough`, nunca al repo.

### Qué instala, envía y descarga

- **Instala, una vez:**
  - un venv de Python con `kokoro-onnx` 0.6.1, `soundfile`, `imageio-ffmpeg` (trae su propio ffmpeg), `numpy` y `pillow`, desde PyPI;
  - `playwright-core` desde npm, con `npm ci`, así que exactamente la versión de [`engine/package-lock.json`](skills/walkthrough/engine/package-lock.json).
- **Descarga:** el modelo Kokoro v1.0 (~355 MB) de los [releases de kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0). Se verifica contra el SHA-256 que está en `walkthrough.py`.
- **Envía:** nada. La voz corre en tu CPU y el navegador solo abre la URL de la app que configures. No hay telemetría ni hacen falta claves de API ni cuentas.
- **Escribe:** las tomas en `<proyecto>/out/<idioma>/`.

## Uso

Pídele a tu agente un video que recorra tu app («haz un demo de 2 minutos del flujo de aprobación para el equipo de ventas», «un video tutorial del módulo de facturación en español»). Te va a preguntar:
- quién lo va a ver;
- qué flujo mostrar y qué roles participan;
- el idioma y la voz;
- cómo arrancar la app, cómo entrar como cada rol y cómo restaurar sus datos.

Luego escribe el guion y lo ensaya, graba la toma y corrige lo que encuentre la revisión.

También puedes manejarlo tú (`walkthrough.py` = `python skills/walkthrough/scripts/walkthrough.py`):

```bash
walkthrough.py new mi-demo --example        # copia el ejemplo de Acme Expenses
walkthrough.py rehearse mi-demo --probe     # ensayo sin audio; al final imprime el árbol de accesibilidad
walkthrough.py take mi-demo --lang en,es    # narra, graba, ensambla, revisa y hace las hojas de contacto
walkthrough.py samples es                   # escucha todas las voces en español
```

| Comando | Qué hace |
|---|---|
| `setup` | Venv, modelo Kokoro y grabador (una vez; los demás comandos lo corren en silencio). |
| `new <dir> [--example]` | Un proyecto desde la plantilla, o el ejemplo completo. |
| `samples <idioma>` | Una muestra por cada voz de un idioma. [Catálogo de voces](skills/walkthrough/reference/voices.md). |
| `rehearse <proyecto> [--from ID] [--until ID] [--at quien:ruta] [--probe]` | Corre beats sin audio en `rehearsal.mp4`, para corregir localizadores rápido. |
| `tts`, `record`, `assemble`, `check`, `sheets` | Los pasos de una toma, uno por uno. |
| `take <proyecto> [--lang en,es]` | Todos los pasos, para cada idioma. |

Un proyecto es una carpeta con `walkthrough.config.js` y su guion. La configuración guarda la URL de la app, el tamaño, las voces, las sesiones por rol, el comando para restaurar los datos, el del servidor y los colores ([`reference/config.md`](skills/walkthrough/reference/config.md)).

## Datos y privacidad

- **Graba solo con datos ficticios:** una copia local o de pruebas preparada para el video, que se restaura antes de cada toma para que todas empiecen desde el mismo estado. Nunca grabes contra una base con personas reales.
- **Entra con sesiones creadas de antemano** (por ejemplo, el `force_login` de Django para cada usuario ficticio), así el video nunca muestra un campo de contraseña. El archivo de sesiones queda fuera de git.
- **Nada sale de tu máquina:** la voz es local y el navegador solo habla con tu app.

## Lecciones incorporadas

Esto salió de un proyecto real: dos recorridos de unos 8 minutos, en inglés y en español, de una app interna de negocio. Cada problema que apareció ahí se midió en los archivos finales y ahora está resuelto:

- **Cuadros en blanco en cada recarga.** La capa del cursor se instala apenas existe `<html>`, y las tomas se graban contra un build de producción, no contra el servidor de desarrollo.
- **Silencios de 7 a 9 s después de guardar.** Una espera con `[role=status]` coincidía con un elemento oculto, así que ahora se espera el aviso por su propia clase.
- **Cuadros solo cuando algo cambia.** El screencast solo manda cuadros cuando hay cambios, así que un temporizador repite el último cuadro para mantener 25 fps constantes, sincronizados con la narración.
- **La voz es más rápida que los clics.** La revisión nombra el beat y cuánto se pasó. Se alarga la frase; no se acelera la voz.
- **Localizadores que parecen correctos pero fallan** (botones con rol de radio, etiquetas repetidas en un diálogo y en la página de atrás). `--probe` imprime primero el árbol de accesibilidad real.

Más en [`reference/gotchas.md`](skills/walkthrough/reference/gotchas.md) (en inglés).

## Más proyectos

<table>
  <tr>
    <td width="33%" valign="top">
      <a href="https://github.com/CrisLottz/tiktok-video-skill"><img src="https://raw.githubusercontent.com/CrisLottz/tiktok-video-skill/main/docs/brand/tiktok-video-skill_social_preview.jpg" alt="TikTok Video Skill"></a><br>
      <a href="https://github.com/CrisLottz/tiktok-video-skill"><b>TikTok Video Skill</b></a><br>
      Tu agente de IA convierte una explicación en un video vertical con voz.
    </td>
    <td width="33%" valign="top">
      <a href="https://github.com/CrisLottz/wayfinder"><img src="https://raw.githubusercontent.com/CrisLottz/wayfinder/main/docs/brand/wayfinder_social_preview.jpg" alt="Wayfinder"></a><br>
      <a href="https://github.com/CrisLottz/wayfinder"><b>Wayfinder</b></a><br>
      Un agente de voz local para Windows: pregúntale dónde está algo y te lo muestra.
    </td>
    <td width="33%" valign="top">
      <a href="https://github.com/CrisLottz/vaultscapes"><img src="https://raw.githubusercontent.com/CrisLottz/vaultscapes/main/docs/brand/vaultscapes_social_preview.jpg" alt="Vaultscapes"></a><br>
      <a href="https://github.com/CrisLottz/vaultscapes"><b>Vaultscapes</b></a><br>
      Tu vault de Obsidian como galaxia, cerebro o cuadro sinóptico.
    </td>
  </tr>
</table>

## Licencia

MIT. Las piezas de terceros conservan sus licencias:
- Kokoro-82M: Apache-2.0.
- kokoro-onnx: MIT.
- Playwright: Apache-2.0.
- ffmpeg: a través de imageio-ffmpeg.

Acme Expenses y todas las personas que aparecen en ella son ficticias.
