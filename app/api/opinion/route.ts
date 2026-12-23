import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { CRM_OPINION_URL } from '@/lib/opiniones'
import { ipDe } from '@/lib/ip'

// Opinión de un cliente desde el formulario de la web → CRM (23/12/2026).
// La opinión sale en la web en cuanto se guarda (Pachi: «que dejen la opinión, luego
// tú miras si es spam»). Frenos aquí, que es donde se ve la IP del visitante:
// campo trampa (honeypot) y un máximo por IP. La validación de verdad está en el CRM.

const MAX_POR_IP = 3
const VENTANA_MS = 60 * 60 * 1000
const vistos = new Map<string, { n: number; hasta: number }>()

function pasa(ip: string): boolean {
  const ahora = Date.now()
  const e = vistos.get(ip)
  if (!e || e.hasta < ahora) {
    vistos.set(ip, { n: 1, hasta: ahora + VENTANA_MS })
    if (vistos.size > 5000) {
      for (const [k, v] of vistos) if (v.hasta < ahora) vistos.delete(k)
      // Tope duro: si siguen siendo demasiadas, fuera las más antiguas (el Map guarda el orden).
      for (const k of vistos.keys()) {
        if (vistos.size <= 5000) break
        vistos.delete(k)
      }
    }
    return true
  }
  e.n++
  return e.n <= MAX_POR_IP
}

export async function POST(request: Request) {
  let body: Record<string, unknown>
  try {
    const crudo: unknown = await request.json()
    if (!crudo || typeof crudo !== 'object' || Array.isArray(crudo)) throw new Error('no es un objeto')
    body = crudo as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: 'Petición no válida' }, { status: 400 })
  }

  // Campo que una persona no ve: si viene relleno es un bot. 200 sin hacer nada.
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    return NextResponse.json({ success: true })
  }

  // IP que pone Vercel (no se puede falsear). El tope compartido entre instancias lo
  // pone el CRM: más de 10 en una hora y las siguientes esperan a que Axel las mire.
  const ip = ipDe(request)
  if (!ip) {
    return NextResponse.json({ error: 'No se ha podido enviar' }, { status: 400 })
  }
  if (!pasa(ip)) {
    return NextResponse.json({ error: 'Has enviado varias opiniones seguidas. Prueba dentro de un rato.' }, { status: 429 })
  }

  const token = process.env.CRM_WEBHOOK_SECRET
  if (!token) {
    console.error('[opinion] Falta CRM_WEBHOOK_SECRET')
    return NextResponse.json({ error: 'No se ha podido enviar' }, { status: 500 })
  }

  const opinion = {
    nombre: body.nombre,
    empresa: body.empresa,
    estrellas: body.estrellas,
    texto: body.texto,
    origen: typeof body.origen === 'string' ? body.origen.slice(0, 200) : null,
  }

  try {
    const res = await fetch(CRM_OPINION_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-webhook-token': token },
      body: JSON.stringify(opinion),
      // 25 s: con el CRM frío la primera tardó más de 10 y el cliente vio un error
      // con la opinión ya guardada (23/12).
      signal: AbortSignal.timeout(25000),
    })
    const data = (await res.json().catch(() => ({}))) as { error?: string }
    if (!res.ok) {
      // Solo el estado: la opinión trae nombres y texto personal, no va a los logs.
      if (res.status >= 500) console.error('[opinion] El CRM falló con estado', res.status)
      // Los 400 del CRM traen el motivo en castellano (falta el nombre, texto corto…).
      return NextResponse.json({ error: res.status < 500 && data.error ? data.error : 'No se ha podido enviar' }, { status: res.status < 500 ? 400 : 500 })
    }
  } catch (e) {
    console.error('[opinion] No se pudo contactar con el CRM:', String(e))
    return NextResponse.json({ error: 'No se ha podido enviar' }, { status: 500 })
  }

  // Que salga ya en las páginas que enseñan opiniones, sin esperar a los 5 min.
  // Ya está guardada: si esto falla no se devuelve error (un reintento la duplicaría).
  try {
    revalidatePath('/')
    revalidatePath('/sendaia')
  } catch (e) {
    console.error('[opinion] No se pudo refrescar la portada:', String(e))
  }
  return NextResponse.json({ success: true })
}
