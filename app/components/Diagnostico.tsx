"use client"

// Diagnóstico por pasos (04-dic-2026). Cuatro preguntas de pulsar y, al final, los datos de contacto.
// Envía por la MISMA puerta que el formulario de siempre (/api/contact → CRM): las respuestas viajan en
// `message`, así llegan a la ficha del lead sin tocar el CRM. Mismo consentimiento RGPD y mismo tracking.

import { useRef, useState } from 'react'
import Link from 'next/link'
import { track } from '@/lib/website-events'

type Paso = {
  id: 'sector' | 'tareas' | 'volumen' | 'herramientas'
  pregunta: string
  ayuda: string
  varias: boolean
  opciones: string[]
}

const PASOS: Paso[] = [
  {
    id: 'sector',
    pregunta: '¿A qué se dedica tu negocio?',
    ayuda: 'Elige lo que más se parezca.',
    varias: false,
    opciones: ['Clínica o centro de salud', 'Instalaciones, obras o reformas', 'Asesoría o despacho', 'Tienda o comercio', 'Hostelería', 'Inmobiliaria', 'Otro'],
  },
  {
    id: 'tareas',
    pregunta: '¿Qué os quita más tiempo?',
    ayuda: 'Puedes marcar varias.',
    varias: true,
    opciones: ['Coger el teléfono', 'Contestar WhatsApp y correos', 'Dar y mover citas', 'Facturas y papeleo', 'Hacer presupuestos', 'Seguir a los clientes que preguntaron'],
  },
  {
    id: 'volumen',
    pregunta: '¿Cuántas llamadas y mensajes os entran al día?',
    ayuda: 'A ojo, sumando teléfono, WhatsApp y correo.',
    varias: false,
    opciones: ['Menos de 10', 'Entre 10 y 30', 'Entre 30 y 100', 'Más de 100'],
  },
  {
    id: 'herramientas',
    pregunta: '¿Con qué trabajáis hoy?',
    ayuda: 'Puedes marcar varias.',
    varias: true,
    opciones: ['Excel', 'Un programa de gestión o ERP', 'Un CRM', 'Agenda en papel o Google Calendar', 'Nada en concreto'],
  },
]

// Qué enseñamos al acabar según lo marcado. Solo nombra lo que ya ofrecemos: sin cifras ni promesas.
const ENCAJA: { si: string; titulo: string; texto: string; ruta: string }[] = [
  { si: 'Coger el teléfono', titulo: 'Agente de voz', texto: 'Coge el teléfono cuando no puedes, da citas y te pasa lo importante.', ruta: '/agentes' },
  { si: 'Contestar WhatsApp y correos', titulo: 'Agente de WhatsApp', texto: 'Contesta al momento, a cualquier hora, y te deja el resumen.', ruta: '/agentes' },
  { si: 'Dar y mover citas', titulo: 'Agenda conectada', texto: 'Los agentes reservan, cambian y recuerdan las citas en tu calendario.', ruta: '/agentes' },
  { si: 'Facturas y papeleo', titulo: 'Facturas que se leen solas', texto: 'El sistema lee la factura, la comprueba y la deja lista para contabilizar.', ruta: '/demos/facturas' },
  { si: 'Hacer presupuestos', titulo: 'Presupuestos y seguimiento', texto: 'Del correo al presupuesto, y un aviso cuando toca volver a llamar.', ruta: '/automatizaciones' },
  { si: 'Seguir a los clientes que preguntaron', titulo: 'Seguimiento automático', texto: 'Nadie que preguntó se queda sin respuesta ni sin segunda llamada.', ruta: '/automatizaciones' },
]

function dominioDe(direccion: string): string | undefined {
  try {
    return direccion ? new URL(direccion).origin : undefined
  } catch {
    return undefined
  }
}

type Respuestas = Record<Paso['id'], string[]>
const VACIO: Respuestas = { sector: [], tareas: [], volumen: [], herramientas: [] }

export default function Diagnostico() {
  const [paso, setPaso] = useState(0)
  const [resp, setResp] = useState<Respuestas>(VACIO)
  const [datos, setDatos] = useState({ name: '', email: '', phone: '', website: '' })
  const [acepta, setAcepta] = useState(false)
  const [estado, setEstado] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle')
  const titulo = useRef<HTMLHeadingElement>(null)

  const total = PASOS.length + 1
  const actual = PASOS[paso]

  function ir(a: number) {
    setPaso(a)
    // El foco va al título del paso nuevo: el teclado y el lector de pantalla siguen el cambio.
    requestAnimationFrame(() => titulo.current?.focus())
  }

  function marcar(p: Paso, opcion: string) {
    setResp((r) => {
      const ya = r[p.id]
      const nuevo = p.varias ? (ya.includes(opcion) ? ya.filter((o) => o !== opcion) : [...ya, opcion]) : [opcion]
      return { ...r, [p.id]: nuevo }
    })
    if (!p.varias) ir(paso + 1) // una sola respuesta: se avanza al pulsarla
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    if (!acepta) return // sin la casilla marcada no se envía nada (el botón ya está desactivado)
    setEstado('loading')
    try {
      const params = new URLSearchParams(window.location.search)
      const origen = {
        utm_source: params.get('utm_source') || undefined,
        utm_medium: params.get('utm_medium') || undefined,
        utm_campaign: params.get('utm_campaign') || undefined,
        landing: window.location.pathname,
        // Solo el dominio de procedencia: la dirección completa puede llevar datos en sus parámetros.
        referrer: dominioDe(document.referrer),
      }
      const message = [
        'DIAGNÓSTICO DE LA WEB',
        ...PASOS.map((p) => `${p.pregunta} ${resp[p.id].join(', ') || 'sin contestar'}`),
        `Aceptó la política de privacidad el ${new Date().toLocaleString('es-ES', { timeZone: 'Europe/Madrid' })} (hora de Madrid).`,
      ].join('\n')
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: datos.name, email: datos.email, phone: datos.phone, website: datos.website, message, origen, consentimiento: acepta }),
        // Si el servidor no contesta en 20 s se avisa del fallo en vez de dejar «Enviando…» para siempre.
        signal: AbortSignal.timeout(20_000),
      })
      if (res.ok) track('form_submit', { form: 'diagnostico', has_phone: Boolean(datos.phone) })
      setEstado(res.ok ? 'ok' : 'error')
    } catch {
      setEstado('error')
    }
  }

  if (estado === 'ok') {
    const encaja = ENCAJA.filter((x) => resp.tareas.includes(x.si)).slice(0, 3)
    return (
      <div aria-live="polite">
        <p className="eyebrow">Recibido</p>
        <h2 className="mt-3 font-display text-3xl font-semibold text-azul sm:text-4xl">Gracias, {datos.name.split(' ')[0]}. Te escribimos en menos de 24 horas.</h2>
        <p className="mt-4 max-w-2xl text-lg text-grafito-suave">
          Con lo que nos has contado preparamos el diagnóstico de tu caso: qué tiene sentido automatizar y qué no.
        </p>
        {encaja.length > 0 && (
          <>
            <p className="mt-10 text-sm font-bold uppercase tracking-[0.14em] text-cobre-texto">Por lo que has marcado, mira esto mientras tanto</p>
            <ul className="mt-4 grid gap-4 sm:grid-cols-3">
              {encaja.map((x) => (
                <li key={x.titulo}>
                  <Link href={x.ruta} className="block h-full rounded-2xl border border-azul/15 bg-roto p-5 transition-colors hover:border-cobre">
                    <span className="block font-display text-xl font-semibold text-azul">{x.titulo}</span>
                    <span className="mt-2 block text-sm leading-relaxed text-grafito-suave">{x.texto}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    )
  }

  const puedeSeguir = actual ? resp[actual.id].length > 0 : false

  return (
    <div>
      <div className="flex items-center justify-between gap-4 text-sm text-grafito-suave">
        <span>Paso {paso + 1} de {total}</span>
        {paso > 0 && (
          <button type="button" onClick={() => ir(paso - 1)} className="rounded-full px-3 py-1.5 font-semibold text-azul underline-offset-4 hover:underline">
            ← Atrás
          </button>
        )}
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-piedra" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={paso + 1} aria-label="Avance del diagnóstico">
        <div className="h-full rounded-full bg-cobre transition-[width] duration-300 ease-out motion-reduce:transition-none" style={{ width: `${((paso + 1) / total) * 100}%` }} />
      </div>

      {actual ? (
        <fieldset className="mt-9">
          <legend className="w-full">
            <h2 ref={titulo} tabIndex={-1} className="font-display text-3xl font-semibold leading-tight text-azul outline-none sm:text-4xl">{actual.pregunta}</h2>
            <span className="mt-2 block text-base text-grafito-suave">{actual.ayuda}</span>
          </legend>
          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            {actual.opciones.map((o) => {
              const marcada = resp[actual.id].includes(o)
              return (
                <button
                  key={o}
                  type="button"
                  aria-pressed={marcada}
                  onClick={() => marcar(actual, o)}
                  className={`flex min-h-14 items-center justify-between gap-3 rounded-2xl border px-5 py-4 text-left text-base font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobre ${
                    marcada ? 'border-azul bg-azul text-roto' : 'border-azul/20 bg-roto text-azul hover:border-azul/50'
                  }`}
                >
                  <span>{o}</span>
                  <span aria-hidden className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border text-sm ${marcada ? 'border-cobre-claro text-cobre-claro' : 'border-azul/25 text-transparent'}`}>✓</span>
                </button>
              )
            })}
          </div>
          {actual.varias && (
            <button
              type="button"
              disabled={!puedeSeguir}
              onClick={() => ir(paso + 1)}
              className="mt-8 rounded-full bg-cobre-boton px-8 py-4 text-sm font-bold text-roto transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              Siguiente →
            </button>
          )}
        </fieldset>
      ) : (
        <form onSubmit={enviar} className="mt-9">
          <h2 ref={titulo} tabIndex={-1} className="font-display text-3xl font-semibold leading-tight text-azul outline-none sm:text-4xl">¿A quién le mandamos el diagnóstico?</h2>
          <p className="mt-2 text-base text-grafito-suave">Te contesta una persona del equipo de SendaIA. Sin compromiso.</p>
          <div className="mt-7 grid gap-5 sm:grid-cols-2">
            {([
              { id: 'name', label: 'Nombre', type: 'text', auto: 'name', req: true, ph: 'Tu nombre' },
              { id: 'email', label: 'Correo', type: 'email', auto: 'email', req: true, ph: 'tu@empresa.com' },
              { id: 'phone', label: 'Teléfono (si prefieres que te llamemos)', type: 'tel', auto: 'tel', req: false, ph: '600 000 000' },
            ] as const).map((c) => (
              <label key={c.id} className={`block text-sm font-semibold text-azul ${c.id === 'phone' ? 'sm:col-span-2' : ''}`}>
                {c.label}
                <input
                  type={c.type}
                  required={c.req}
                  autoComplete={c.auto}
                  placeholder={c.ph}
                  value={datos[c.id]}
                  onChange={(e) => setDatos((d) => ({ ...d, [c.id]: e.target.value }))}
                  className="casilla-clara mt-2 w-full rounded-xl border border-azul/25 bg-roto px-4 py-3 text-base font-normal outline-none focus:border-azul"
                />
              </label>
            ))}
          </div>
          {/* Trampa para robots: una persona no lo ve ni lo rellena (lo comprueba /api/contact). */}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={datos.website} onChange={(e) => setDatos((d) => ({ ...d, website: e.target.value }))} className="hidden" />
          {/* Consentimiento RGPD: obligatorio y SIN premarcar, igual que el formulario de contacto. */}
          <label className="mt-6 flex items-start gap-3 text-sm leading-6 text-grafito-suave">
            <input type="checkbox" required checked={acepta} onChange={(e) => setAcepta(e.target.checked)} className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[#b8734a]" />
            <span>
              He leído y acepto la{' '}
              <Link href="/privacidad" target="_blank" className="font-semibold text-cobre-texto underline underline-offset-4">política de privacidad</Link>
              . Usaremos tus datos solo para responderte.
            </span>
          </label>
          <button
            type="submit"
            disabled={estado === 'loading' || !acepta}
            className="mt-7 rounded-full bg-cobre-boton px-8 py-4 text-sm font-bold text-roto transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            {estado === 'loading' ? 'Enviando…' : 'Quiero mi diagnóstico →'}
          </button>
          {estado === 'error' && (
            <p role="alert" className="mt-4 text-sm font-semibold text-[#a3262a]">
              No se ha podido enviar. Vuelve a pulsar o llámanos al <a href="tel:+34858215026" className="underline">858 215 026</a>.
            </p>
          )}
        </form>
      )}
    </div>
  )
}
