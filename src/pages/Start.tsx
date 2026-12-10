import { Navigate } from 'react-router'
import { laatsteSchema } from '../schema/toestel'

/**
 * Beginpunt van de app op het startscherm (manifest start_url).
 * Heeft dit toestel een schema geopend, dan gaat de app daar meteen naartoe;
 * anders naar het overzicht.
 */
export function Start() {
  const code = laatsteSchema()
  return <Navigate to={code ? `/s/${code}` : '/'} replace />
}
