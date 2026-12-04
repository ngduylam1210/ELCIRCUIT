import { extraCircuits } from './extraCircuits.ts'

export type SymbolKind = 'dc' | 'ac' | 'resistor' | 'switch' | 'led' | 'diode' | 'capacitor' | 'mosfet' | 'zener' | 'inductor' | 'nand' | 'xor' | 'logic-input'
export type Subject = 'basic' | 'analog' | 'digital' | 'industrial'
export type CircuitId = 'series' | 'parallel' | 'divider' | 'led' | 'rectifier' | 'mosfet' | 'rc' | 'zener' | 'low-pass' | 'nand' | 'xor' | 'rl' | 'pwm'
export type Parameter = { id: string; label: string; unit: string; initial: number; min: number; max: number; step: number; binary?: boolean }
export type Element = { id: string; kind: SymbolKind; label: string; controls: string[] }
export type Circuit = { id: CircuitId; title: string; summary: string; assumption: string; source: string; parameters: Parameter[]; elements: Element[]; subject?: Subject; timing?: 'periodic' | 'step' }

const resistors = 'https://openstax.org/books/university-physics-volume-2/pages/10-2-resistors-in-series-and-parallel'
const diodes = 'https://wiki.analog.com/university/courses/electronics/electronics-lab-2'
const voltage = { id: 'voltage', label: 'Source voltage', unit: 'V', initial: 9, min: 0, max: 24, step: 0.1 }
const r1 = { id: 'r1', label: 'Resistance R1', unit: 'Ω', initial: 330, min: 10, max: 10000, step: 10 }
const r2 = { ...r1, id: 'r2', label: 'Resistance R2', initial: 680 }
const vf = { id: 'vf', label: 'Model forward drop', unit: 'V', initial: 0.7, min: 0, max: 4, step: 0.1 }
const source: Element = { id: 'V1', kind: 'dc', label: 'DC source', controls: ['voltage'] }
const first: Element = { id: 'R1', kind: 'resistor', label: 'Resistor R1', controls: ['r1'] }
const second: Element = { id: 'R2', kind: 'resistor', label: 'Resistor R2', controls: ['r2'] }

export const circuits: Circuit[] = [
  { id: 'series', title: 'Series resistors', summary: 'Follow the same current through two resistors in one loop.',
    assumption: 'Ideal DC source and switch, ohmic resistors and zero wire resistance. The same current passes through both resistors.',
    source: resistors, parameters: [voltage, r1, r2], elements: [source, { id: 'S1', kind: 'switch', label: 'Switch', controls: [] }, first, second] },
  { id: 'parallel', title: 'Parallel resistors', summary: 'See how current splits between two paths.',
    assumption: 'Both branches receive the full source voltage. Kirchhoff’s current law adds the branch currents at the junction.',
    source: resistors, parameters: [voltage, r1, r2], elements: [source, first, second] },
  { id: 'divider', title: 'Voltage divider', subject: 'analog', summary: 'Use two resistors to set an intermediate voltage.',
    assumption: 'The output is the voltage at the midpoint relative to ground. The virtual probe draws zero current, so the divider is unloaded.',
    source: resistors, parameters: [voltage, r1, r2], elements: [source, first, second] },
  { id: 'led', title: 'LED current limiter', summary: 'Use a resistor to control current through an LED.',
    assumption: 'The LED uses a user-set constant forward drop. Reverse current, temperature and the real current–voltage curve are omitted. The default drop is an example model setting.',
    source: diodes, parameters: [{ ...voltage, initial: 5 }, { ...r1, initial: 220 }, { ...vf, initial: 2 }], elements: [source, first, { id: 'D1', kind: 'led', label: 'Light-emitting diode', controls: ['vf'] }] },
  { id: 'rectifier', title: 'Diode rectifier', subject: 'industrial', timing: 'periodic', summary: 'Turn an alternating voltage into positive pulses.',
    assumption: 'A sine source drives a resistive load through a diode with a user-set forward drop. Reverse leakage, breakdown and junction charge are omitted.',
    source: diodes, parameters: [{ ...voltage, label: 'Source peak voltage', initial: 6 }, { id: 'frequency', label: 'Source frequency', initial: 1, min: 0.5, max: 10, step: 0.5, unit: 'Hz' }, r1, vf],
    elements: [{ ...source, kind: 'ac', label: 'Sine source', controls: ['voltage', 'frequency'] }, { id: 'D1', kind: 'diode', label: 'Rectifier diode', controls: ['vf'] }, first] },
  { id: 'mosfet', title: 'MOSFET DC switch', subject: 'industrial', summary: 'Control a DC load with a gate voltage.',
    assumption: 'This two-state model uses zero leakage when open and an example on-resistance when driven. The gate drive setting is a model decision point. A real device’s VGS(th) indicates the onset of conduction at a specified small current, and its RDS(on) is specified at a separate drive voltage. Body-diode conduction and switching transients are omitted.',
    source: 'https://www.ti.com/lit/an/slpa021/slpa021.pdf',
    parameters: [voltage, r1, { id: 'gate', label: 'Gate-to-source voltage', initial: 5, min: 0, max: 15, step: 0.1, unit: 'V' }, { id: 'drive', label: 'Model drive decision point', initial: 4.5, min: 0.5, max: 12, step: 0.1, unit: 'V' }, { id: 'ron', label: 'On-state resistance', initial: 0.2, min: 0.01, max: 5, step: 0.01, unit: 'Ω' }],
    elements: [source, first, { id: 'Q1', kind: 'mosfet', label: 'N-channel MOSFET', controls: ['gate', 'drive', 'ron'] }] },
  { id: 'rc', title: 'Capacitor charging', subject: 'analog', timing: 'step', summary: 'Watch voltage rise as an RC circuit charges.',
    assumption: 'The ideal capacitor starts discharged at t = 0 and charges through one ideal resistor from an ideal DC source. Leakage, ESR and initial charge are omitted.',
    source: 'https://openstax.org/books/university-physics-volume-2/pages/10-5-rc-circuits',
    parameters: [voltage, { ...r1, initial: 1000 }, { id: 'cap', label: 'Capacitance', initial: 470, min: 10, max: 5000, step: 10, unit: 'µF' }],
    elements: [source, first, { id: 'C1', kind: 'capacitor', label: 'Capacitor', controls: ['cap'] }] },
  ...extraCircuits,
]

export const initialParameters = (circuit: Circuit) =>
  Object.fromEntries(circuit.parameters.map(parameter => [parameter.id, parameter.initial]))
