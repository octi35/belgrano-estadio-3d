import { City } from './City'
import { Exterior } from './Exterior'
import { Field } from './Field'

/** Todo lo que no es tribuna: campo de juego, arquitectura exterior y barrio. */
export function Dressing() {
  return (
    <group>
      <City />
      <Exterior />
      <Field />
    </group>
  )
}
