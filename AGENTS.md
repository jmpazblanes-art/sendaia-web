# sendaia-web — reglas de este repo

## 🔴 REGLA DURA: nada de ramas viviendo semanas fuera de main

**Origen (17-ago-2026):** `main` estuvo desactualizada desde el 22-may hasta el
12-ago (3 meses) mientras TODO el trabajo real —WhatsApp con contexto, Aria con
cerebro, vídeos optimizados, RGPD, SEO— vivía y se desplegaba directamente desde
`fix/auditoria-a`. El 11-ago alguien volvió a desplegar `main` (vieja) y pisó en
silencio la versión buena en producción. Pachi vio la web "rota": sin WhatsApp,
sin Aria, sin agente de voz. HTTP 200 todo el rato — por eso nadie lo notó antes.
Ver [[bug_sendaia_web_main_desincronizada_pisaba_produccion]] en el cerebro.

**Causa raíz: no fue una decisión de Pachi.** Fue que cada sesión que tocaba la
web seguía currando en `fix/auditoria-a` en vez de fusionar a `main` al terminar.

### A partir de ahora:
1. **Todo el trabajo se hace en `main` directamente**, o en una rama que se
   fusiona a `main` EL MISMO DÍA que se despliega a producción. Nunca dejar una
   rama con deploys de producción propios viviendo días/semanas sin fusionar.
2. **Antes de desplegar o dar por buena la web**, comprobar que `main` local
   está al día con lo último bueno:
   ```bash
   git fetch origin
   git log origin/main --oneline -1
   git log origin/fix/auditoria-a --oneline -1   # si esta rama sigue existiendo
   ```
   Si `main` va por detrás de la rama de trabajo → fusionar ANTES de tocar nada más.
3. **Antes de reportar "la web está bien"**: verificar en navegador real
   (WhatsApp, Aria, agente de voz, vídeos) — no basta con HTTP 200. Un deploy
   de código antiguo también da 200.
4. Ramas viejas sueltas que hay que limpiar o fusionar cuando se retomen:
   `feat/gsap-premium`, `feat/hero-3d`, `feat/logo-3d`, `feat/tracking-web`,
   `codex/sendaia-web-story-ads`. Si alguna de estas se llega a desplegar por
   error, puede repetir el mismo incidente.

## 🎬 Animaciones — GSAP
`package.json` usa `gsap` + `@gsap/react`. Al retomar `feat/gsap-premium` o
tocar cualquier animación (scroll, hero, transiciones), invocar las skills
globales `gsap-core`/`gsap-react`/`gsap-scrolltrigger` según el caso — no usar
solo `framer-motion` a mano cuando ya hay GSAP en el stack.

## Rediseño «Sistemas que trabajan» — bloque 1 en producción (05/10/2026)

Commit `3b6fc29` en `main`. Encargo de Pachi con prompt maestro: la web deja de ser un catálogo y pasa a ser un escaparate de los tres agentes (voz, WhatsApp, Aria).

**Qué hay**
- Identidad: azul profundo `#173A4A`, piedra `#E8E1D8`, blanco roto `#FAF8F5`, cobre `#B8734A`, grafito `#2A2A2A`. Tokens en `app/globals.css` (`--azul`, `--cobre`…) y clases `bg-azul`, `text-cobre`… Los botones usan `--cobre-boton` (`#A8633C`) por contraste. Textura de pared en toda la web: clases `.sobre-azul` / `.pared-azul` (grano claro) y `.lienzo` (grano oscuro).
- Logo en SVG: `app/components/Logo.tsx`, trazado sobre `public/images/logo.png` (misma molécula, texto Helvetica Bold en contornos). No rediseñar: solo cambia el color.
- Home nueva `app/page.tsx`: hero · agentes · demos por negocio + demo de facturas · escenario del sistema · caso de climatización (anónimo) · pasos · diagnóstico.
- `app/components/SistemaScroll.tsx`: sección fija que se dibuja con el scroll (sustituye al robot). Sin librerías.
- `app/components/HeroFondo.tsx`: pared con luz. **Las grietas de cobre se probaron y Pachi las descartó** («quedan mal»): no reintroducirlas.

**Lo que NO se toca (integraciones)**
- `app/components/AssistantDock.tsx` (voz Retell + chat Aria) y `ContactForm.tsx` son la lógica de la home anterior movida tal cual. Las tarjetas de la home los disparan con eventos de ventana: `sendaia:voz`, `sendaia:aria`; el dock avisa del estado con `sendaia:voz-estado`.
- En móvil el botón de voz marca `tel:+34858215026` (cambio de Gemini, commit `b72416a`).
- WhatsApp: `34627256996` es el número del AGENTE (Cloud API). Constantes exportadas en `app/WhatsAppButton.tsx`.
- La home anterior está entera en `app/_legacy/HomeLegacy.tsx` (no enrutada). De ahí salen calculadora, servicios, opiniones y desarrollo web. No borrar hasta reubicarlo.

**Previews**: una rama nueva necesita `RETELL_API_KEY` y `RETELL_AGENT_ID` en el entorno Preview de ESA rama (`vercel env add … preview <rama>`), o la voz da 500. `CRM_WEBHOOK_SECRET` solo está en Production: en preview el formulario no llega al CRM.

## Bloque 2 — páginas interiores (06/10/2026)

Rutas nuevas, todas estáticas y en el sitemap: `/agentes`, `/automatizaciones`, `/demos`, `/demos/facturas`, `/casos-reales`, `/sendaia`, `/soluciones`, `/calculadora`. Menú y pie apuntan a ellas (`NAVEGACION` en `SiteHeader.tsx`). Ninguna URL anterior desaparece (`/sectores/*`, legales y `/demo/facturas` siguen).

- **Armazón común**: `app/components/Pagina.tsx` (`PaginaInterior`, `Hero`, `Titular`, `CtaDiagnostico`). Cada página interior lleva su propio formulario (`id="contacto"`), así que su cabecera enlaza a `#contacto`; la home y los sectores usan `/#contacto`.
- **Contenido compartido**: `app/components/datos.ts` (pasos, demos, casos, pilares, sectores, helper `meta()` para título/canónica/OG). Los casos están **en anónimo** y sin cifras nuevas; «cómo funciona» sale de lo ya publicado. No inventar métricas.
- **Opiniones** (Google + opinión directa) y **calculadora** se han reubicado desde `app/_legacy/HomeLegacy.tsx` (`Opiniones.tsx`, `Calculadora.tsx`). Misma lógica y misma cuenta (75 %, 4,3 semanas/mes); se rotula como estimación.
- **Demo de facturas**: `/demos/facturas` incrusta la app existente (`demo-pedidos-legumbre-espino.vercel.app`, datos simulados). `/demo/facturas` (redirect de `next.config.ts`) sigue funcionando.
- **Desarrollo web** vive en `/soluciones` (complemento, no centro). No está en el menú.
- **Tarjeta social** `app/opengraph-image.tsx`: azul + cobre, con el logo desde `Logo.tsx` (que exporta sus datos). Las páginas heredan esa imagen.
- **Tracking**: `HomeEfectos seccion=…` manda `page_view` por página y cuenta cualquier `data-cta`. Eventos de demos: `demo_video` (+ `demo`), `voz_probar`, `aria_hablar`, `whatsapp_abrir`, `demo_facturas*`, `casos_*`, `calculadora_roi`.

### Efecto pared (decisión de Pachi, 06/10)
Textura mineral tipo estuco / microcemento fino, **muy sutil: «más que se sienta que se vea»**, sin patrón repetido, con variaciones mínimas de tono y profundidad; aire de consultora premium con dirección de arte arquitectónica. Es **opt-in**: clases `.pared` (sobre piedra / blanco roto) y `.pared-azul` (sobre azul) en `globals.css`, pensadas para cabeceras, zonas editoriales y pie. **Las zonas con agentes, demos, formularios, calculadora y el escenario del sistema van limpias.** No volver a la versión marcada del 05/10 (estuco con relieve) ni a las grietas de cobre.

## Bloque 3 — contraste, tarjetas por página, sector y legales (06/10/2026)

- **Contraste AA (medido con Lighthouse)**. Tokens: `--cobre-texto` `#905330` para TEXTO pequeño sobre claro (el cobre de marca `#B8734A` solo daba 2,9 sobre piedra y 3,5 sobre blanco roto: queda para formas e iconos) y `--cobre-boton` `#A25F39` para botones con texto claro (4,68). `.eyebrow` ya usa `--cobre-texto`; sobre azul va `--cobre-claro`. Regla: sobre azul, texto `roto` nunca por debajo de `/65`.
- **Tarjeta social por página**: `app/components/og.tsx` (`tarjeta()`), y un `opengraph-image.tsx` mínimo en cada ruta; el de `sectores/[slug]` lee `getSector(slug)`. Al añadir una página nueva, copiar uno de esos ficheros.
- **Sectores y legales** usan ya `PaginaInterior` / `SiteHeader` / `SiteFooter`. Los títulos de sector no llevan «— SendaIA» (la plantilla del sitio ya añade « · SendaIA»; antes salía duplicado).
- **Migas de pan**: `PaginaInterior` acepta `migas` y emite `BreadcrumbList`. El JSON-LD se escapa con `ldJson()` (`<` → `\u003c`).
- **Borrado**: la home antigua (`app/_legacy`) y `public/frames-robot` (73 fotogramas, 4,1 MB). Quedan ~25 MB de imágenes y vídeos de `public/` sin uso (ver `git log`), conservados por si algo externo los enlaza.
- **Rendimiento (móvil, Lighthouse + medición propia con CPU x4 y 4G lenta)**: el LCP real de la home es ~1,2 s con y sin la textura; los 3,9 s que da Lighthouse son su simulación. La textura NO cuesta rendimiento medible.
- **Cifras de los sectores («hasta un 25 %», «12–19 % de no-show», «60 valoraciones»…)**: NO son inventadas. Las investigaron 3 agentes el 08/07/2026 («cifras reales del sector España 2026 con fuente») y se decidió presentarlas como «estimaciones honestas, marcadas como ejemplo», nunca como casos de clientes. Lo que falta es que **las fuentes no quedaron guardadas ni se ven en la web**. Si Pachi lo pide, buscarlas de nuevo y ponerlas en pie de página; mientras tanto no tocarlas ni darlas por «sin fuente» (error mío del 06/10, medido después).
- **Search Console YA está dado de alta y verificado** (Pachi, 08/07/2026) y hay ficha de Google Business. El sitemap está declarado en `robots.txt`. No pedirle a Pachi que lo haga otra vez (ver nota del cerebro `reference_sendaia_web_seo_indexacion`).

## Fotos (06/10/2026, generadas por ChatGPT; las encarga Pachi)
8 fotos en `public/images/fotos/*.webp` (≈760 px de ancho, 15–51 KB cada una; los originales en `~/Downloads/sendaia-web-fotos-separadas/`). Mapa y textos alternativos en `FOTOS` / `FOTO_SECTOR` de `app/components/datos.ts`. **Se usan a media columna en la cabecera interior (`Hero foto={…}`), NUNCA a ancho completo: a 1440 px saldrían borrosas.** Para el hero grande harían falta fotos de 1536×1024 sueltas, no láminas. Son imágenes generadas (personas inexistentes): no presentarlas como clientes ni como equipo; llevan «Imagen ilustrativa, generada con IA» debajo. Van con `unoptimized` (ya están en WebP): no gastan transformaciones de imagen de Vercel. La home NO lleva fotos (Pachi aprobó su hero tal cual).

## Para cualquier otro agente (Gemini, ChatGPT, Codex…)
Punto de entrada: la página de Notion **«LEER PRIMERO — Estado actual de la web y guía para cualquier agente»** (https://app.notion.com/p/3f1dd7d0aa6181af9a36f88e0c2e7e25), dentro de `🌐 sendaia-web`. Trae el estado verificado el 06/10/2026, dónde está cada cosa, las reglas que no se tocan, las integraciones, cómo probar sin ensuciar y un prompt listo para pegar. Esta carpeta `AGENTS.md` es la fuente viva del repo; Notion es el resumen para leer sin clonar. Comprobar el estado: `scripts/qa/LEEME.md`.

## Si la voz da 500 (causa real del 05/10/2026)
`/api/voice` solo llama a Retell. El 05/10 dio 56 errores entre las 20:02 y las 20:24 (hora de Madrid) porque **Retell devolvió «Credit balance exhausted, please top up to continue»** (saldo agotado); se recuperó al recargar. El teléfono 858 215 026 va por el mismo agente, así que tampoco sonaba. Cómo comprobarlo en un minuto: `get_runtime_errors` de Vercel (projectId `prj_qyJJXOj1aeOsONdagvhItvz1ESjO`, team `team_UwEjgMLUqfQecOLCpBZXj5wX`) devuelve el mensaje de Retell tal cual. **Primero mirar el saldo de Retell; no tocar el código.**

## Reseñas de Google
El botón «Valorar en Google» (`app/components/Opiniones.tsx`, visible en `/sendaia`) apunta a `https://g.page/r/CQs5z82aMfGgEBM/review`, el enlace de reseña REAL de la ficha «SendaIA · Granada» (verificada; lo sacó Pachi de «Pedir una reseña» en su Perfil de Empresa el 06/10/2026). **No volver a una búsqueda de Maps**: la ficha es de zona de servicio y Google la «corrige» a «ZendaYA Granada» (tablaos de flamenco). La ficha se gestiona en `business.google.com/locations` desde el perfil de Chrome «sendaia.es».

## Sin promesas de plazo (decisión de Pachi, 06/10/2026: «quita plazos claramente»)
La web NO promete cuánto se tarda en poner nada en marcha: ni «en días», ni «primera semana», ni «7 a 10 días laborables», ni «listo en X». Esto incluye los **datos estructurados de `layout.tsx` (FAQPage), que leen Google y los asistentes de IA**. El agente de WhatsApp/Aria ya lo cumple (`lib/prompt.ts`: «No prometes plazos de entrega concretos»). Se mantienen, a propósito, el compromiso de respuesta del formulario («en menos de 24 h laborables»), la duración del diagnóstico (30 min) y la velocidad del agente («en menos de 60 segundos»): son compromisos de atención y de producto, no plazos de entrega.

**Pendiente**
- Rediseñar a fondo el contenido (no solo la maqueta) de los sectores cuando haya fotos reales (las encarga Pachi a ChatGPT).
- Aircontec: caso en anónimo y sin capturas hasta autorización expresa.
- `vercel.json` lleva un `ignoreCommand` (06/10/2026) que compara contra `VERCEL_GIT_PREVIOUS_SHA` (el último deploy real) y NO contra `HEAD^`, que cancelaba deploys buenos con dos commits seguidos (nota `bug_vercel_ignorecommand_head_caret_cancelaba_deploys_15sep`). Ignora solo `*.md`, `memoria/`, `docs/`, `.claude/`, `*.sql`, `scripts/`, `tests/` y `.github/`. Tras cada push a `main`: `npx vercel ls`, un commit de solo docs sale como «Canceled» A PROPÓSITO.


<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Diagnóstico por pasos — `/diagnostico` (04/12/2026, en producción)
- `app/components/Diagnostico.tsx` + `app/diagnostico/page.tsx`: cuatro preguntas de pulsar (sector, qué quita tiempo, volumen, herramientas) y los datos al final. Envía por `/api/contact` (la misma puerta que `ContactForm`), con las respuestas en `message`; el lead llega al CRM como `source=web` con el bloque «DIAGNÓSTICO DE LA WEB» en las notas. Probado en producción el 04/12 con un contacto de prueba (creado, visto en la BD y borrado).
- Enlazado en el pie y en el sitemap. El botón «Solicitar diagnóstico» de la cabecera sigue yendo a `#contacto` (cambiarlo es decisión de Pachi).
- Las casillas van sobre blanco: usan la clase `casilla-clara` porque la regla global de `globals.css` pinta en claro el texto de todos los `input`.
- Al acabar recomienda páginas según lo marcado (`ENCAJA`): solo nombra lo que ya ofrecemos, sin cifras.
- En el móvil el aviso de Aria y el botón de voz tapan parte de la pantalla de «Recibido» (son el `AssistantDock`, que no se toca).
- CI: no hay (el runner del Mac solo está dado de alta en el CRM y Aircontec); tipos los pasa el pre-push.
