import { isIP } from 'node:net'

// IP del visitante para frenos por IP (copiada de app/api/voice/route.ts, 23/12/2026).
// Solo cabeceras que pone Vercel; IPv6 se agrupa por su /64. Vacía si no hay IP fiable.
export function ipDe(request: Request): string {
  // Solo cabeceras que pone Vercel (el visitante no las puede falsear): x-vercel-forwarded-for
  // y x-real-ip. NUNCA el primer valor de x-forwarded-for, que el cliente puede rellenar.
  const vercel = request.headers.get('x-vercel-forwarded-for') || request.headers.get('x-real-ip') || ''
  let ip = vercel.split(',')[0].trim().split('%')[0]
  const mapeada = ip.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i)
  if (mapeada) ip = mapeada[1]
  const tipo = isIP(ip)
  if (tipo === 4) return ip
  if (tipo !== 6) return ''
  const [izq, der = ''] = ip.split('::')
  const a = izq ? izq.split(':') : []
  const b = ip.includes('::') && der ? der.split(':') : []
  const llena = ip.includes('::') ? [...a, ...Array(8 - a.length - b.length).fill('0'), ...b] : a
  return llena.slice(0, 4).map((g) => (g || '0').toLowerCase().replace(/^0+(?=.)/, '')).join(':') + '::/64'
}
