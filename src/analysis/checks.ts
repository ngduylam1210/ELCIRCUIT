import type { Circuit } from '../simulation/circuits.ts'
import { simulate } from '../simulation/engine.ts'
import { rcPole } from '../simulation/electronicsMath.ts'
import type { Detection } from './schema.ts'
import type { Variant } from './netlist.ts'

type Details = Record<string, number | string>
export type Finding = { id: string; level: 'warning' | 'review'; text: string; values?: Details }
export type Change = { id: string; text: string; values?: Details }

const e12 = [1, 10, 100, 1000].flatMap(scale => [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82].map(value => value * scale))
const resistorRatings = [.125, .25, .5, 1, 2, 3, 5, 10, 20, 25, 50, 100, 200]
const display = (value: number) => Number(value.toPrecision(4))

function resistorPower(circuit: Circuit, variant: Variant): number | null {
  const p = variant.parameters
  switch (circuit.id) {
    case 'nand':
    case 'xor': return null
    case 'pwm': return p.voltage ** 2 * (p.duty / 100) / p.r1
    case 'rl':
    case 'rc': return p.voltage ** 2 / p.r1
    case 'low-pass': {
      const omegaTau = p.frequency / rcPole(p.r1, p.cap * 1e-6)
      return (p.voltage * omegaTau / Math.hypot(1, omegaTau)) ** 2 / (2 * p.r1)
    }
    case 'rectifier': return Math.max(0, p.voltage - p.vf) ** 2 / p.r1
    case 'led':
      if (variant.missingLedResistor) return null
      if (variant.reversedLed) return 0
      break
  }
  return simulate(circuit, p).readings.R1.voltage ** 2 / p.r1
}

export function checkCircuit(circuit: Circuit, detection: Detection, original: Variant, targetMa: number) {
  const findings: Finding[] = []
  const changes: Change[] = []
  const corrected: Variant = { ...original, parameters: { ...original.parameters } }
  const p = original.parameters
  const warn = (id: string, text: string, values?: Details) => findings.push({ id, level: 'warning', text, values })
  const review = (id: string, text: string, values?: Details) => findings.push({ id, level: 'review', text, values })

  if (circuit.id === 'led') {
    const headroom = p.voltage - p.vf
    const modeledMa = headroom > 0 && !original.missingLedResistor && !original.reversedLed ? 1000 * headroom / p.r1 : 0
    const needsLimiter = original.missingLedResistor || modeledMa > targetMa ||
      (original.reversedLed && headroom > 0 && 1000 * headroom / p.r1 > targetMa)
    if (original.missingLedResistor) warn('led-limiter', 'An LED directly across a voltage source lacks modeled current limiting. Add a series resistor sized for the LED and worst-case supply.')
    if (original.reversedLed) {
      warn('led-polarity', 'The reported LED polarity is reversed. Verify the part marking and keep reverse voltage within its rating.')
      corrected.reversedLed = false
      changes.push({ id: 'led-polarity', text: 'Reoriented the LED with anode toward the positive supply and cathode toward ground.' })
    }
    if (modeledMa > targetMa) warn('led-current', 'The modeled LED current is {actual} mA, above the {target} mA design target. Compare it with the LED datasheet.', { actual: display(modeledMa), target: targetMa })
    if (headroom <= 0) warn('led-headroom', 'The supply does not exceed the entered forward drop. Verify the source and LED data before choosing a resistor.')
    if (needsLimiter && headroom > 0) {
      const definition = circuit.parameters.find(item => item.id === 'r1')!
      const minimum = 1000 * headroom / targetMa
      const resistance = e12.find(value => value >= minimum && value >= definition.min && value <= definition.max)
      if (resistance !== undefined) {
        corrected.parameters.r1 = resistance
        corrected.missingLedResistor = false
        changes.push({ id: 'led-resistor', text: original.missingLedResistor
          ? 'Added a {resistance} Ω series resistor (E12). Estimated current is {current} mA at the entered supply and forward drop.'
          : 'Changed the series resistor from {old} Ω to {resistance} Ω (E12). Estimated current is {current} mA.',
        values: { old: p.r1, resistance, current: display(1000 * headroom / resistance) } })
      } else review('led-range', 'The calculated limiter is outside the simulator’s range. Select a resistor from the actual supply tolerance and LED data.')
    }
  }

  const originalPower = resistorPower(circuit, original)
  const correctedPower = resistorPower(circuit, corrected)
  if (originalPower !== null && original.resistorWatts !== null && originalPower > original.resistorWatts) {
    warn('resistor-power', 'R1 modeled dissipation reaches {actual} W versus the supplied {rated} W rating.', { actual: display(originalPower), rated: original.resistorWatts })
  }
  if (correctedPower !== null && correctedPower > 0) {
    if (corrected.resistorWatts === null) review('resistor-rating', 'R1 dissipation estimate is {power} W. Verify its rating, pulse limits, ambient temperature and derating.', { power: display(correctedPower) })
    if ((corrected.resistorWatts !== null && correctedPower > corrected.resistorWatts) || changes.some(change => change.id === 'led-resistor')) {
      const rating = resistorRatings.find(value => value >= correctedPower * 2)
      if (rating !== undefined && (corrected.resistorWatts ?? 0) < rating) {
        corrected.resistorWatts = rating
        changes.push({ id: 'resistor-rating', text: 'Suggested an R1 rating of at least {rating} W as a starting margin for the {power} W model estimate. Verify component derating.', values: { rating, power: display(correctedPower) } })
      }
    }
  }
  if (['rc', 'rl', 'rectifier'].includes(circuit.id) && correctedPower !== null && correctedPower > 0) review('peak-power', 'The R1 power check uses a conservative instantaneous bound. Verify pulse duration and average heating separately.')
  if (circuit.id === 'pwm' && correctedPower !== null && correctedPower > 0) review('pwm-power', 'The R1 estimate is average power over a PWM period. Verify its pulse-power limit as well.')
  if (circuit.id === 'mosfet' || circuit.id === 'pwm') review('gate', 'Verify the MOSFET pinout, gate-drive rating, on-resistance at the actual gate voltage, and switching losses. Consider a gate pull-down if the driver can float.')
  if (circuit.id === 'zener') review('zener-rating', 'Check Zener dissipation and minimum bias current against the datasheet across supply and load tolerance.')
  if (circuit.id === 'rc' || circuit.id === 'low-pass') review('capacitor-rating', 'Verify the capacitor voltage rating and polarity. A polarized capacitor may be unsuitable for a signal that reverses voltage.')
  if (circuit.id === 'rl') review('flyback', 'The RL model covers turn-on only. If a switch interrupts current, design a suitable flyback or clamp path and verify coil and switch ratings.')
  if (circuit.id === 'nand' || circuit.id === 'xor') review('logic-supply', 'The ideal logic model omits supply pins. Check actual logic thresholds, tie unused or floating inputs to defined levels, and follow the IC datasheet for local decoupling.')
  if (detection.observations.includes('floating-input')) review('floating-input', 'A floating input was reported. Identify its required default state and size a pull-up or pull-down from the device leakage and drive limits.')
  if (detection.observations.includes('missing-decoupling')) review('missing-decoupling', 'Local bypassing was not identified. Check the IC datasheet for capacitor value, voltage rating, and placement near its supply pins.')
  if (detection.observations.includes('open-drain-output')) review('open-drain', 'An open-drain or open-collector output was reported. If the receiving circuit needs a HIGH level, verify the pull-up rail and choose resistance for sink current and rise time.')
  if (detection.observations.includes('unclear-pins')) review('pinout', 'The pinout was unclear. Verify package orientation and terminal numbers using the part datasheet.')
  return { findings, changes, corrected, originalPower, correctedPower }
}
