import { PaginaInterior, Hero } from '../components/Pagina'
import Diagnostico from '../components/Diagnostico'
import { meta } from '../components/datos'

export const metadata = meta(
  '/diagnostico',
  'Diagnóstico en 2 minutos: qué puede automatizar tu negocio',
  'Cuatro preguntas de pulsar sobre tu negocio y te decimos qué tiene sentido automatizar: teléfono, WhatsApp, citas, facturas o seguimiento. Gratis y sin compromiso.',
)

export default function PaginaDiagnostico() {
  return (
    <PaginaInterior seccion="diagnostico" migas={[{ nombre: 'Diagnóstico', ruta: '/diagnostico' }]}>
      <Hero
        eyebrow="Diagnóstico gratuito"
        titulo="Cuatro preguntas."
        acento="Y te decimos por dónde empezar."
        lead="Dos minutos, todo de pulsar. Con tus respuestas una persona del equipo prepara qué tiene sentido automatizar en tu negocio y qué no."
      />
      <section className="py-16 text-grafito sm:py-24">
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          <div className="aparece rounded-[2rem] border border-azul/15 bg-white p-6 sm:p-12">
            <Diagnostico />
          </div>
        </div>
      </section>
    </PaginaInterior>
  )
}
