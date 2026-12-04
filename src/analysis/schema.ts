import { circuits, type CircuitId } from '../simulation/circuits.ts'

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
export const MAX_DESCRIPTION = 2000
export const observations = ['missing-led-resistor', 'reversed-led', 'floating-input', 'missing-decoupling', 'open-drain-output', 'unclear-pins'] as const
export type Observation = typeof observations[number]
export type Detection = {
  circuitId: CircuitId | null
  values: Record<string, number>
  observations: Observation[]
  targetMa: number | null
  resistorWatts: number | null
  review: boolean
  note: string
}

const circuitIds = circuits.map(circuit => circuit.id)
const parameterIds = [...new Set(circuits.flatMap(circuit => circuit.parameters.map(parameter => parameter.id)))]
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const positive = (value: unknown, max: number): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= max ? value : null

export function readDetection(value: unknown): Detection {
  if (!isObject(value) || !isObject(value.values) || !Array.isArray(value.observations) ||
    typeof value.review !== 'boolean' || typeof value.note !== 'string' || value.note.length > 1200) {
    throw new Error('The circuit service returned an invalid result.')
  }
  const circuit = circuits.find(item => item.id === value.circuitId)
  if (!circuit && value.circuitId !== null) throw new Error('The circuit service returned an invalid result.')
  const values = Object.fromEntries((circuit?.parameters ?? []).flatMap(({ id }) => {
    const number = (value.values as Record<string, unknown>)[id]
    return typeof number === 'number' && Number.isFinite(number) ? [[id, number]] : []
  }))
  return {
    circuitId: circuit?.id ?? null,
    values,
    observations: observations.filter(item => (value.observations as unknown[]).includes(item)),
    targetMa: positive(value.targetMa, 1000),
    resistorWatts: positive(value.resistorWatts, 10000),
    review: value.review,
    note: value.note,
  }
}

export const detectionSchema = {
  type: 'object', additionalProperties: false,
  required: ['circuitId', 'values', 'observations', 'targetMa', 'resistorWatts', 'review', 'note'],
  properties: {
    circuitId: { anyOf: [{ type: 'string', enum: circuitIds }, { type: 'null' }] },
    values: { type: 'object', additionalProperties: false, required: parameterIds,
      properties: Object.fromEntries(parameterIds.map(id => [id, { type: ['number', 'null'] }])) },
    observations: { type: 'array', items: { type: 'string', enum: observations } },
    targetMa: { type: ['number', 'null'] },
    resistorWatts: { type: ['number', 'null'] },
    review: { type: 'boolean' },
    note: { type: 'string' },
  },
}
