import { timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'

// El CRM llama aquí al quitar o volver a publicar una opinión (23/12/2026), para que la
// portada y /sendaia cambien al momento y no a los 5 minutos. Solo con el token compartido.

function tokenValido(recibido: string | null): boolean {
  const esperado = process.env.CRM_WEBHOOK_SECRET
  if (!esperado || !recibido) return false
  const a = Buffer.from(recibido)
  const b = Buffer.from(esperado)
  return a.length === b.length && timingSafeEqual(a, b)
}

export async function POST(request: Request) {
  if (!tokenValido(request.headers.get('x-webhook-token'))) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }
  revalidatePath('/')
  revalidatePath('/sendaia')
  return NextResponse.json({ success: true })
}
