import raw from './brazil-states.json'

export interface BrazilStateShape {
  uf: string
  name: string
  d: string
  cx: number
  cy: number
  bbox: [number, number, number, number]
}

export const BRAZIL_MAP = raw as {
  width: number
  height: number
  attribution: string
  states: BrazilStateShape[]
}
