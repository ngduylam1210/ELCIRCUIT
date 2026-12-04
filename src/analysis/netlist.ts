import type { Circuit, CircuitId } from '../simulation/circuits.ts'
import type { Parameters } from '../simulation/engine.ts'

type Pins = Record<string, string>
const loop = (first: string, last: string): Record<string, Pins> => ({
  V1: { '+': 'in', '−': '0' },
  [first]: { '1': 'in', '2': 'out' },
  [last]: { '1': 'out', '2': '0' },
})
const logic = { A: { signal: 'a' }, B: { signal: 'b' }, G1: { A: 'a', B: 'b', Y: 'out' } }
const switchLoad = {
  V1: { '+': 'in', '−': '0' },
  R1: { '1': 'in', '2': 'load' },
  Q1: { D: 'load', G: 'gate', S: '0' },
}
const connections: Record<CircuitId, Record<string, Pins>> = {
  series: { V1: { '+': 'in', '−': '0' }, S1: { '1': 'in', '2': 'sw' }, R1: { '1': 'sw', '2': 'mid' }, R2: { '1': 'mid', '2': '0' } },
  parallel: { V1: { '+': 'in', '−': '0' }, R1: { '1': 'in', '2': '0' }, R2: { '1': 'in', '2': '0' } },
  divider: loop('R1', 'R2'),
  led: { ...loop('R1', 'D1'), D1: { A: 'out', K: '0' } },
  rectifier: { ...loop('D1', 'R1'), D1: { A: 'in', K: 'out' } },
  mosfet: switchLoad,
  pwm: switchLoad,
  rc: loop('R1', 'C1'),
  'low-pass': loop('R1', 'C1'),
  rl: loop('R1', 'L1'),
  zener: { ...loop('R1', 'R2'), D1: { A: '0', K: 'out' } },
  nand: logic,
  xor: logic,
}
export type Variant = {
  parameters: Parameters
  missingLedResistor: boolean
  reversedLed: boolean
  resistorWatts: number | null
}

export function buildNetlist(circuit: Circuit, variant: Variant) {
  const components = circuit.elements.flatMap(({ id, kind, label, controls }) => {
    if (circuit.id === 'led' && variant.missingLedResistor && id === 'R1') return []
    let pins = connections[circuit.id][id]
    if (circuit.id === 'led' && id === 'D1') {
      const upstream = variant.missingLedResistor ? 'in' : 'out'
      pins = variant.reversedLed ? { A: '0', K: upstream } : { A: upstream, K: '0' }
    }
    const values = controls.map(id => {
      const definition = circuit.parameters.find(parameter => parameter.id === id)!
      return { id, label: definition.label, value: variant.parameters[id], unit: definition.unit }
    })
    if (id === 'R1' && variant.resistorWatts !== null) {
      values.push({ id: 'rated-power', label: 'Resistor power rating', value: variant.resistorWatts, unit: 'W' })
    }
    return [{ id, kind, label, pins, values }]
  })
  return { format: 'elcircuit-educational-netlist-v1', topology: circuit.id, components }
}
