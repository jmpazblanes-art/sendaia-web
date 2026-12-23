import Opiniones from './Opiniones'
import { getOpinionesPublicadas } from '@/lib/opiniones'

// Parte de servidor: pide al CRM las opiniones publicadas y se las pasa a la sección.
export default async function OpinionesSeccion() {
  const opiniones = await getOpinionesPublicadas()
  return <Opiniones opiniones={opiniones} />
}
