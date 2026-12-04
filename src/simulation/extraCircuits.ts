import type { Circuit, Element, Parameter } from './circuits.ts'

const voltage: Parameter = { id: 'voltage', label: 'Source voltage', unit: 'V', initial: 12, min: 0, max: 24, step: 0.1 }
const resistor: Parameter = { id: 'r1', label: 'Resistance R1', unit: 'Ω', initial: 330, min: 10, max: 10000, step: 10 }
const frequency: Parameter = { id: 'frequency', label: 'Source frequency', unit: 'Hz', initial: 5, min: 0.5, max: 5000, step: 0.5 }
const source: Element = { id: 'V1', kind: 'dc', label: 'DC source', controls: ['voltage'] }
const r1: Element = { id: 'R1', kind: 'resistor', label: 'Resistor R1', controls: ['r1'] }

function logic(id: 'nand' | 'xor', initialB: number): Circuit {
  const label = id.toUpperCase() + ' gate'
  return {
    id, title: label, subject: 'digital',
    summary: 'Set the two binary inputs and compare the result with the truth table.',
    assumption: 'Ideal combinational logic with 0 V and 5 V levels. The diagram omits supply pins, propagation delay, output loading and analog thresholds.',
    source: id === 'nand' ? 'https://www.ti.com/product/SN74HC00' : 'https://www.ti.com/product/SN74HC86',
    parameters: [
      { id: 'a', label: 'Logic input A', unit: '', initial: 1, min: 0, max: 1, step: 1, binary: true },
      { id: 'b', label: 'Logic input B', unit: '', initial: initialB, min: 0, max: 1, step: 1, binary: true },
    ],
    elements: [
      { id: 'A', kind: 'logic-input', label: 'Logic input A', controls: ['a'] },
      { id: 'B', kind: 'logic-input', label: 'Logic input B', controls: ['b'] },
      { id: 'G1', kind: id, label, controls: [] },
    ],
  }
}

export const extraCircuits: Circuit[] = [
  { id: 'zener', title: 'Zener shunt regulator', subject: 'basic',
    summary: 'Compare the loaded divider voltage with the reverse-breakdown setpoint.',
    assumption: 'The reverse-biased Zener clamps at a fixed voltage when current is available. Dynamic resistance, the knee and power limits are omitted.',
    source: 'https://www.nexperia.com/products/diodes/zener-diodes',
    parameters: [voltage, resistor,
      { ...resistor, id: 'r2', label: 'Load resistance', initial: 1000 },
      { id: 'vz', label: 'Zener model voltage', unit: 'V', initial: 5.1, min: 1, max: 18, step: 0.1 }],
    elements: [source, r1, { id: 'D1', kind: 'zener', label: 'Zener diode', controls: ['vz'] }, { id: 'R2', kind: 'resistor', label: 'Load resistor', controls: ['r2'] }],
  },
  { id: 'low-pass', title: 'RC low-pass filter', subject: 'analog', timing: 'periodic',
    summary: 'Change frequency to see attenuation and phase lag.',
    assumption: 'Sinusoidal steady state for an ideal unloaded RC filter. Switching-on transients and external loading are omitted.',
    source: 'https://wiki.analog.com/university/courses/electronics/lp_hp_filters',
    parameters: [{ ...voltage, label: 'Source peak voltage', initial: 5 }, { ...resistor, initial: 1000 }, frequency,
      { id: 'cap', label: 'Capacitance', unit: 'µF', initial: 10, min: 0.1, max: 1000, step: 0.1 }],
    elements: [{ ...source, kind: 'ac', label: 'Sine source', controls: ['voltage', 'frequency'] }, r1, { id: 'C1', kind: 'capacitor', label: 'Capacitor', controls: ['cap'] }],
  },
  logic('nand', 1),
  logic('xor', 0),
  { id: 'rl', title: 'RL step response', subject: 'industrial', timing: 'step',
    summary: 'See how a coil limits the initial rise of current.',
    assumption: 'An ideal DC step energizes a series resistor and linear inductor with zero initial current. Magnetic saturation and switch-off are outside this model.',
    source: 'https://openstax.org/books/university-physics-volume-2/pages/14-4-rl-circuits',
    parameters: [voltage, { ...resistor, initial: 10 }, { id: 'ind', label: 'Inductance', unit: 'mH', initial: 100, min: 1, max: 2000, step: 1 }],
    elements: [source, r1, { id: 'L1', kind: 'inductor', label: 'Power inductor', controls: ['ind'] }],
  },
  { id: 'pwm', title: 'PWM resistive load', subject: 'industrial', timing: 'periodic',
    summary: 'Use duty cycle to adjust average power in a resistive load.',
    assumption: 'An ideal low-side switch applies the supply voltage or zero to a pure resistor. Its gate signal is idealized; losses and inductive kick are outside this model.',
    source: 'https://www.mheducation.com/highered/product/Power-Electronics-Hart.html',
    parameters: [voltage, { ...resistor, label: 'Load resistance', initial: 100 },
      { ...frequency, label: 'PWM frequency', initial: 2 }, { id: 'duty', label: 'Duty cycle', unit: '%', initial: 40, min: 0, max: 100, step: 1 }],
    elements: [source, r1, { id: 'Q1', kind: 'mosfet', label: 'PWM switch', controls: ['duty', 'frequency'] }],
  },
]
