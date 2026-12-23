"use client"

// Opiniones y valoraciones. Desde el 23/12/2026 las que dejan los clientes en el
// formulario SE VEN aquí (antes entraban al CRM como un lead y no salían en ningún
// sitio): van por /api/opinion → CRM (tabla opiniones), salen publicadas al momento
// y Axel quita el spam desde el CRM. Sin testimonios inventados: solo lo que mandan.

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { MessageSquarePlus, Star, X } from 'lucide-react'
import { track } from '@/lib/website-events'
import type { OpinionPublica } from '@/lib/opiniones'

function ModalResena({ abierto, onClose }: { abierto: boolean; onClose: () => void }) {
  const [nombre, setNombre] = useState('')
  const [empresa, setEmpresa] = useState('')
  const [estrellas, setEstrellas] = useState(5)
  const [hoverEstrellas, setHoverEstrellas] = useState(0)
  const [comentario, setComentario] = useState('')
  const [estado, setEstado] = useState<'idle' | 'enviando' | 'ok' | 'error'>('idle')
  const [motivo, setMotivo] = useState('')
  const [trampa, setTrampa] = useState('')
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setEstado('enviando')
    try {
      const res = await fetch('/api/opinion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre,
          empresa,
          estrellas,
          texto: comentario,
          origen: window.location.pathname,
          website: trampa,
        }),
      })
      if (res.ok) {
        track('form_submit', { form: 'resena_cliente', estrellas })
        setEstado('ok')
        router.refresh()
      } else {
        const data = await res.json().catch(() => ({}))
        setMotivo(typeof data.error === 'string' ? data.error : '')
        setEstado('error')
      }
    } catch {
      setEstado('error')
    }
  }

  if (!abierto) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)' }}>
      <div
        className="relative w-full max-w-lg overflow-hidden rounded-3xl p-7 sm:p-9 shadow-2xl"
        style={{ background: '#173A4A', border: '1px solid rgba(184,115,74,0.35)' }}
      >
        <button
          onClick={onClose}
          className="absolute right-5 top-5 rounded-full p-2 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
          aria-label="Cerrar modal"
        >
          <X className="h-5 w-5" />
        </button>

        {estado === 'ok' ? (
          <div className="py-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full text-2xl font-bold text-white" style={{ background: 'var(--accent)' }}>
              ✓
            </div>
            <h3 className="mb-2 text-2xl font-black text-white">¡Muchas gracias!</h3>
            <p className="text-sm leading-6" style={{ color: 'rgba(245,245,245,0.7)' }}>
              Tu opinión ya está publicada en la web. Nos ayuda muchísimo a seguir mejorando y a que otras empresas se animen a dar el paso.
            </p>
            <button
              onClick={() => { setEstado('idle'); onClose() }}
              className="mt-6 rounded-full px-6 py-2.5 text-xs font-bold text-white transition-all hover:scale-105"
              style={{ background: 'var(--accent)' }}
            >
              Cerrar
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Campo trampa para bots: una persona no lo ve ni lo rellena. */}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={trampa}
              onChange={(e) => setTrampa(e.target.value)}
              className="absolute -left-[9999px] h-0 w-0 opacity-0"
            />
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--accent-light)' }}>Tu experiencia</p>
              <h3 className="text-2xl font-black text-white">Déjanos tu opinión</h3>
              <p className="text-xs" style={{ color: 'rgba(245,245,245,0.55)' }}>
                ¿Has trabajado con SendaIA? Cuéntanos tu experiencia real. Tu nombre, tu empresa y tu opinión se publicarán en esta web.
              </p>
            </div>

            {/* Selector de estrellas interactivo */}
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'rgba(245,245,245,0.7)' }}>
                Puntuación
              </label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setEstrellas(star)}
                    onMouseEnter={() => setHoverEstrellas(star)}
                    onMouseLeave={() => setHoverEstrellas(0)}
                    className="p-1 transition-transform hover:scale-125 focus:outline-none"
                    aria-label={`${star} estrellas`}
                  >
                    <Star
                      className="h-6 w-6 transition-colors"
                      fill={(hoverEstrellas || estrellas) >= star ? '#B8734A' : 'none'}
                      stroke={(hoverEstrellas || estrellas) >= star ? '#B8734A' : 'rgba(255,255,255,0.3)'}
                    />
                  </button>
                ))}
                <span className="ml-2 text-xs font-bold" style={{ color: 'var(--accent-light)' }}>
                  {estrellas} de 5 estrellas
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1" style={{ color: 'rgba(245,245,245,0.7)' }}>Tu nombre *</label>
              <input
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Tu nombre y apellidos"
                className="w-full rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1" style={{ color: 'rgba(245,245,245,0.7)' }}>Empresa / Sector *</label>
              <input
                type="text"
                required
                value={empresa}
                onChange={(e) => setEmpresa(e.target.value)}
                placeholder="Ej. Clínica Dental / Asesoría / Inmobiliaria"
                className="w-full rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1" style={{ color: 'rgba(245,245,245,0.7)' }}>Tu valoración o comentario *</label>
              <textarea
                required
                rows={3}
                minLength={10}
                maxLength={1500}
                value={comentario}
                onChange={(e) => setComentario(e.target.value)}
                placeholder="¿Qué proceso automatizaste? ¿Qué resultado o impacto ha tenido en el día a día?"
                className="w-full rounded-xl px-4 py-2.5 text-sm text-white outline-none resize-none"
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
              />
            </div>

            {estado === 'error' && (
              <p className="text-xs text-red-400">{motivo || 'Hubo un error al enviar. Por favor, inténtalo de nuevo.'}</p>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="w-1/2 rounded-full py-3 text-xs font-semibold text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                style={{ border: '1px solid var(--border)' }}
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={estado === 'enviando'}
                className="w-1/2 rounded-full py-3 text-xs font-bold text-white transition-all hover:scale-105"
                style={{ background: 'var(--accent)' }}
              >
                {estado === 'enviando' ? 'Enviando...' : 'Publicar opinión'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

function Tarjeta({ o }: { o: OpinionPublica }) {
  return (
    <figure className="flex w-full flex-col rounded-3xl p-6 text-left sm:w-[calc(50%-10px)] lg:w-[calc(33.333%-14px)]" style={{ background: 'var(--card)', border: '1px solid rgba(184,115,74,0.22)' }}>
      <div className="flex items-center gap-0.5" aria-label={`${o.estrellas} de 5 estrellas`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Star key={n} className="h-4 w-4" fill={n <= o.estrellas ? '#B8734A' : 'none'} stroke={n <= o.estrellas ? '#B8734A' : 'rgba(255,255,255,0.3)'} />
        ))}
      </div>
      <blockquote className="mt-3 flex-1 whitespace-pre-line break-words text-sm leading-6" style={{ color: 'rgba(245,245,245,0.85)' }}>
        «{o.texto}»
      </blockquote>
      <figcaption className="mt-4 text-xs break-words">
        <span className="font-bold text-white">{o.nombre}</span>
        {o.empresa ? <span style={{ color: 'rgba(245,245,245,0.55)' }}> · {o.empresa}</span> : null}
      </figcaption>
    </figure>
  )
}

export default function Opiniones({ opiniones = [] }: { opiniones?: OpinionPublica[] }) {
  const [modalAbierto, setModalAbierto] = useState(false)
  const media = opiniones.length ? opiniones.reduce((a, o) => a + o.estrellas, 0) / opiniones.length : 0

  return (
    <section id="opiniones" className="sobre-azul scroll-mt-20 bg-azul text-roto py-20 sm:py-28 relative">
      <div className="mx-auto max-w-5xl px-6">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 mb-4" style={{ background: 'rgba(184,115,74,0.12)', border: '1px solid rgba(184,115,74,0.3)' }}>
            <Star className="h-3.5 w-3.5 fill-[#B8734A] text-[#B8734A]" />
            <span className="text-xs font-semibold" style={{ color: 'var(--accent-light)' }}>
              Opiniones y Reseñas
            </span>
          </div>

          {opiniones.length > 0 ? (
            <h2 className="text-3xl font-black sm:text-5xl mb-4">
              Lo que dicen<br />
              <span className="gradient-text">nuestros clientes</span>
            </h2>
          ) : (
            <h2 className="text-3xl font-black sm:text-5xl mb-4">
              ¿Has trabajado con nosotros?<br />
              <span className="gradient-text">Déjanos tu valoración</span>
            </h2>
          )}
          <p className="mx-auto max-w-2xl text-sm leading-7 mb-10" style={{ color: 'rgba(245,245,245,0.65)' }}>
            Trabajamos con total transparencia: sin testimonios inventados ni promesas mágicas.
            Si has implementado una automatización en tu negocio o has realizado un diagnóstico con nosotros, tu opinión ayuda a otras empresas a dar el paso.
          </p>

          {opiniones.length > 0 && (
            <>
              <p className="mb-6 text-sm font-semibold" style={{ color: 'var(--accent-light)' }}>
                {media.toLocaleString('es-ES', { maximumFractionDigits: 1 })} de 5 · {opiniones.length} {opiniones.length === 1 ? 'opinión' : 'opiniones'}
              </p>
              <div className="mb-12 flex flex-wrap justify-center gap-5">
                {opiniones.slice(0, 9).map((o) => <Tarjeta key={o.id} o={o} />)}
              </div>
            </>
          )}

          {/* Tarjetas de opciones para valorar */}
          <div className="grid gap-6 sm:grid-cols-2 max-w-3xl mx-auto text-left">
            {/* Opción 1: Google Reviews */}
            <div
              className="flex flex-col justify-between rounded-3xl p-7 transition-all hover:border-amber-400/40"
              style={{ background: 'var(--card)', border: '1px solid rgba(184,115,74,0.22)' }}
            >
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl mb-4" style={{ background: 'rgba(184,115,74,0.15)', border: '1px solid rgba(184,115,74,0.3)' }}>
                  <Star className="h-5 w-5 fill-[#B8734A] text-[#B8734A]" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">Reseña en Google</h3>
                <p className="text-xs leading-5 mb-6" style={{ color: 'rgba(245,245,245,0.6)' }}>
                  Tu valoración pública en Google ayuda a otros profesionales y negocios a conocer cómo trabajamos de forma verificada.
                </p>
              </div>

              <a
                href="https://g.page/r/CQs5z82aMfGgEBM/review"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => track('cta_click', { cta: 'google_review_hub' })}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full py-3 px-5 text-xs font-bold text-white transition-all hover:scale-105 hover:shadow-lg"
                style={{ background: 'var(--accent)', boxShadow: '0 0 20px rgba(184,115,74,0.25)' }}
              >
                <Star className="h-4 w-4 fill-white" /> Valorar en Google →
              </a>
            </div>

            {/* Opción 2: Formulario directo */}
            <div
              className="flex flex-col justify-between rounded-3xl p-7 transition-all hover:border-white/20"
              style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
            >
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-full mb-4" style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)' }}>
                  <MessageSquarePlus className="h-5 w-5 text-white/80" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">Opinión directa</h3>
                <p className="text-xs leading-5 mb-6" style={{ color: 'rgba(245,245,245,0.6)' }}>
                  Escribe tu opinión y tu puntuación aquí mismo: se publica en esta web con tu nombre y tu empresa.
                </p>
              </div>

              <button
                onClick={() => setModalAbierto(true)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full py-3 px-5 text-xs font-semibold text-white transition-all hover:bg-white/10"
                style={{ border: '1px solid rgba(184,115,74,0.4)', background: 'rgba(184,115,74,0.06)' }}
              >
                <MessageSquarePlus className="h-4 w-4 text-[#B8734A]" /> Escribir opinión →
              </button>
            </div>
          </div>

          <p className="mt-8 text-xs font-medium" style={{ color: 'rgba(245,245,245,0.4)' }}>
            Las opiniones las escriben nuestros clientes y se publican tal cual. Si quieres que retiremos la tuya, escríbenos a info@sendaia.es.
          </p>
        </div>
      </div>

      <ModalResena abierto={modalAbierto} onClose={() => setModalAbierto(false)} />
    </section>
  )
}

