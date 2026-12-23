// Opiniones de clientes publicadas (23/12/2026). Viven en el CRM (tabla `opiniones`);
// la web las pide desde el SERVIDOR con el token compartido, nunca desde el navegador.
// Se publican solas al mandarlas; Axel quita el spam desde el CRM.

export type OpinionPublica = {
  id: string
  nombre: string
  empresa: string | null
  estrellas: number
  texto: string
  fecha: string
}

export const CRM_OPINION_URL =
  process.env.CRM_OPINION_URL || 'https://sendaia-crm.vercel.app/api/webhooks/opinion'

const txt = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')

/** Una opinión rara del CRM no puede tumbar la portada: se descarta. */
function normalizar(v: unknown): OpinionPublica | null {
  if (!v || typeof v !== 'object') return null
  const o = v as Record<string, unknown>
  const estrellas = Number(o.estrellas)
  const nombre = txt(o.nombre, 80)
  const texto = txt(o.texto, 1500)
  if (!nombre || !texto || !Number.isInteger(estrellas) || estrellas < 1 || estrellas > 5) return null
  return { id: txt(o.id, 64) || nombre, nombre, empresa: txt(o.empresa, 120) || null, estrellas, texto, fecha: txt(o.fecha, 40) }
}

/** Las publicadas. Si el CRM falla, lista vacía: la web nunca se cae por esto. */
export async function getOpinionesPublicadas(): Promise<OpinionPublica[]> {
  const token = process.env.CRM_WEBHOOK_SECRET
  if (!token) return []
  try {
    const res = await fetch(CRM_OPINION_URL, {
      headers: { 'x-webhook-token': token },
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) {
      console.error('[opiniones] El CRM respondió', res.status)
      return []
    }
    const data = (await res.json()) as { opiniones?: OpinionPublica[] }
    return Array.isArray(data.opiniones) ? data.opiniones.map(normalizar).filter((o): o is OpinionPublica => o !== null) : []
  } catch (e) {
    console.error('[opiniones] No se pudieron leer:', String(e))
    return []
  }
}
