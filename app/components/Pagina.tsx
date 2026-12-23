import Image from 'next/image'
import SiteHeader from './SiteHeader'
import SiteFooter from './SiteFooter'
import AssistantDock from './AssistantDock'
import ContactForm from './ContactForm'
import HeroFondo from './HeroFondo'
import WhatsAppButton from '../WhatsAppButton'
import { HomeEfectos } from './HomeClient'
import type { Foto } from './datos'

// Armazón común de las páginas interiores (06-oct-2026): cabecera, voz y Aria,
// WhatsApp flotante y pie. Cada página pone solo su contenido.
// JSON-LD: se escapa `<` para que ningún texto pueda cerrar la etiqueta <script>.
const ldJson = (o: unknown) => JSON.stringify(o).replace(/</g, '\\u003c')

export type Miga = { nombre: string; ruta: string }

export function PaginaInterior({ seccion, extra, migas, children }: { seccion: string; extra?: Record<string, unknown>; migas?: Miga[]; children: React.ReactNode }) {
  return (
    <main className="lienzo">
      <HomeEfectos seccion={seccion} extra={extra} />
      {migas && migas.length > 0 && (
        // Ruta de navegación para buscadores: Inicio › … › esta página.
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: ldJson({
              '@context': 'https://schema.org',
              '@type': 'BreadcrumbList',
              itemListElement: [{ nombre: 'Inicio', ruta: '' }, ...migas].map((m, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                name: m.nombre,
                item: `https://sendaia.es${m.ruta}`,
              })),
            }),
          }}
        />
      )}
      <SiteHeader contacto="#contacto" />
      {children}
      <AssistantDock />
      <WhatsAppButton />
      <SiteFooter />
    </main>
  )
}

/** Cabecera azul de página interior. Con `foto`, la mitad derecha (vacía hasta ahora) lleva una imagen. */
export function Hero({ eyebrow, titulo, acento, lead, foto, children }: { eyebrow: string; titulo: string; acento?: string; lead: string; foto?: Foto; children?: React.ReactNode }) {
  return (
    <section className="sobre-azul pared-azul relative overflow-hidden bg-azul text-roto">
      <HeroFondo />
      <div
        className={`relative mx-auto max-w-7xl px-5 pb-16 pt-32 sm:px-8 sm:pb-20 sm:pt-40 ${
          foto ? 'lg:grid lg:grid-cols-[1.12fr_0.88fr] lg:items-center lg:gap-14' : ''
        }`}
      >
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h1 className={`mt-5 max-w-4xl text-[2.3rem] font-semibold leading-[1.06] ${foto ? 'sm:text-5xl xl:text-[3.4rem]' : 'sm:text-6xl'}`}>
            {titulo}
            {acento && <> <span className="text-cobre-claro">{acento}</span></>}
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-roto/80 sm:text-xl">{lead}</p>
          {children && <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">{children}</div>}
        </div>

        {foto && (
          <figure className="mt-12 lg:mt-0">
            <div className="relative overflow-hidden rounded-2xl border border-roto/15 shadow-[0_30px_80px_rgba(8,24,32,0.45)]">
              {/* `unoptimized`: ya están en WebP a su tamaño; así no gastan transformaciones de Vercel. */}
              <Image src={foto.src} alt={foto.alt} width={foto.ancho} height={foto.alto} unoptimized priority sizes="(min-width:1024px) 540px, 100vw" className="block h-auto w-full" />
              {/* Velo azul: funde la foto con la cabecera. */}
              <span aria-hidden className="pointer-events-none absolute inset-0 bg-azul/20 mix-blend-multiply" />
            </div>
            <figcaption className="mt-2 text-xs text-roto/65">Imagen ilustrativa, generada con IA.</figcaption>
          </figure>
        )}
      </div>
    </section>
  )
}

/** Título de sección: eyebrow + h2 + subtítulo opcional. */
export function Titular({ eyebrow, titulo, lead }: { eyebrow: string; titulo: string; lead?: string }) {
  return (
    <div className="aparece max-w-3xl">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-4 text-4xl font-semibold leading-[1.08] text-azul sm:text-5xl">{titulo}</h2>
      {lead && <p className="mt-5 text-xl opacity-80">{lead}</p>}
    </div>
  )
}

/** Cierre de página: diagnóstico con el formulario real. Lleva el id «contacto». */
export function CtaDiagnostico({ titulo = '¿Qué tarea sigue haciendo una persona que podría hacer un sistema?', texto = 'Cuéntanosla. Analizamos el proceso y te decimos qué tiene sentido automatizar y qué no.' }: { titulo?: string; texto?: string }) {
  return (
    <section id="contacto" className="sobre-azul scroll-mt-20 bg-azul py-20 text-roto sm:py-28">
      <div className="mx-auto grid max-w-7xl gap-14 px-5 sm:px-8 lg:grid-cols-2 lg:gap-20">
        <div>
          <p className="eyebrow">Diagnóstico</p>
          <h2 className="mt-4 text-4xl font-semibold leading-[1.08] sm:text-5xl">{titulo}</h2>
          <p className="mt-6 max-w-lg text-xl leading-relaxed text-roto/80">{texto}</p>
          <p className="mt-9 text-roto/80">
            O llámanos:{' '}
            <a href="tel:+34858215026" data-cta="contacto_telefono" className="font-bold underline underline-offset-4">858 215 026</a>
          </p>
          <p className="mt-10 font-display text-2xl text-cobre-claro">Nosotros ponemos los sistemas. Tú disfrutas.</p>
        </div>
        <ContactForm />
      </div>
    </section>
  )
}

/**
 * Enlace al diagnóstico justo debajo de un vídeo de demo (23/12/2026). Motivo: el 22/12 una
 * visita desde Google vio 3 demos en /automatizaciones y se fue sin contacto; el botón solo
 * estaba arriba del todo y al final. Lleva al formulario #contacto de la misma página.
 */
export function CtaTrasDemo({ origen }: { origen: string }) {
  return (
    <a href="#contacto" data-cta={`demo_diagnostico_${origen}`} className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-cobre-texto hover:underline">
      ¿Lo quieres en tu empresa? Pide tu diagnóstico <span aria-hidden>→</span>
    </a>
  )
}
