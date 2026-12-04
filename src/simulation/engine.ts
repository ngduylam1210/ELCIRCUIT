import { initialParameters, type Circuit } from './circuits.ts'
import { logicOutput, pwmRms, rcGain, rcPole, rlCurrent } from './electronicsMath.ts'

export type Parameters = Record<string, number>
type Reading = { voltage: number; current: number; state?: string }
export type Result = { input: number; output: number; current: number; equivalent?: number; control?: number; metrics: { label: string; value: number; unit: string }[]; explanation: string; readings: Record<string, Reading> }

export function simulate(circuit: Circuit, parameters: Parameters = initialParameters(circuit), seconds = 0, closed = true): Result {
  const p = Object.fromEntries(circuit.parameters.map(({ id, initial, min, max }) => {
    const value = parameters[id]
    return [id, Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : initial]
  }))
  const time = Number.isFinite(seconds) ? Math.max(0, seconds) : 0
  const { voltage, r1 } = p
  let input = voltage
  let output = 0
  let current = 0
  let equivalent: number | undefined
  let control: number | undefined
  let explanation: string
  const metrics: Result['metrics'] = []
  const readings: Record<string, Reading> = {}
  const read = (id: string, voltage: number, current: number, state?: string) => {
    readings[id] = { voltage, current, state }
  }

  switch (circuit.id) {
    case 'series':
    case 'divider': {
      equivalent = r1 + p.r2
      const connected = circuit.id === 'divider' || closed
      current = connected ? voltage / equivalent : 0
      output = current * p.r2
      read('R1', current * r1, current)
      read('R2', output, current)
      if (circuit.id === 'series') read('S1', connected ? 0 : voltage, current, connected ? 'Closed' : 'Open')
      explanation = connected ? 'The loop has one current path. Each resistor drops a share of the source voltage proportional to its resistance.' : 'The open switch breaks the path. The source voltage appears across the gap and the loop current is zero.'
      break
    }
    case 'parallel': {
      equivalent = (r1 * p.r2) / (r1 + p.r2)
      const i1 = voltage / r1
      const i2 = voltage / p.r2
      current = i1 + i2
      output = voltage
      read('R1', voltage, i1)
      read('R2', voltage, i2)
      explanation = 'Both branches have the same voltage. The lower resistance carries more current when the source is energized.'
      break
    }
    case 'led':
    case 'rectifier': {
      if (circuit.id === 'rectifier') input = voltage * Math.sin(2 * Math.PI * ((time * p.frequency) % 1))
      output = Math.max(0, input - p.vf)
      current = output / r1
      const conducting = current > 0
      read('D1', input - output, current, conducting ? 'Conducting' : 'Blocking')
      read('R1', output, current)
      explanation = conducting ? 'The input exceeds the forward drop selected for this model. The remaining voltage drives current through the resistor.' : 'The input is at or below the selected forward drop. The piecewise model gives zero load current.'
      break
    }
    case 'mosfet': {
      const on = p.gate >= p.drive
      current = on ? voltage / (r1 + p.ron) : 0
      output = current * r1
      read('R1', output, current)
      read('Q1', voltage - output, current, on ? 'On · resistive model' : 'Off · open model')
      explanation = on ? 'The selected gate drive enables the low-resistance state. The load and channel resistance set the current.' : 'The selected gate drive leaves the model switch open. The channel carries zero current.'
      break
    }
    case 'rc': {
      const tau = r1 * p.cap * 1e-6
      const remaining = Math.exp(-time / tau)
      output = -voltage * Math.expm1(-time / tau)
      current = voltage * remaining / r1
      read('R1', voltage * remaining, current)
      read('C1', output, current, voltage === 0 ? 'Unpowered' : time < 5 * tau ? 'Charging' : 'Near steady state')
      explanation = 'The initially discharged capacitor charges toward the supply voltage. After one time constant RC, it reaches about 63% of that voltage.'
      break
    }
    case 'zener': {
      const dividerVoltage = voltage * p.r2 / (r1 + p.r2)
      output = Math.min(dividerVoltage, p.vz)
      current = (voltage - output) / r1
      const loadCurrent = output / p.r2
      const zenerCurrent = Math.max(0, (dividerVoltage - p.vz) * (1 / r1 + 1 / p.r2))
      read('R1', voltage - output, current)
      read('R2', output, loadCurrent)
      read('D1', output, zenerCurrent, zenerCurrent > 0 ? 'Clamping' : 'Blocking')
      metrics.push({ label: 'Zener dissipation', value: output * zenerCurrent * 1000, unit: 'mW' })
      explanation = zenerCurrent > 0 ? 'The Zener carries the difference between the series resistor current and the load current.' : 'The loaded divider is at or below the Zener setpoint, so the Zener does not carry model current.'
      break
    }
    case 'low-pass': {
      const cap = p.cap * 1e-6
      const cutoff = rcPole(r1, cap)
      const gain = rcGain(p.frequency, r1, cap)
      const phase = Math.atan(p.frequency / cutoff)
      const angle = 2 * Math.PI * ((time * p.frequency) % 1)
      input = voltage * Math.sin(angle)
      output = gain * voltage * Math.sin(angle - phase)
      current = (input - output) / r1
      read('R1', input - output, current)
      read('C1', output, current)
      metrics.push({ label: 'Cutoff frequency', value: cutoff, unit: 'Hz' }, { label: 'Gain magnitude', value: gain, unit: 'V/V' }, { label: 'Phase shift', value: -phase * 180 / Math.PI, unit: '°' })
      explanation = 'Higher frequencies reduce the output amplitude and increase its phase lag.'
      break
    }
    case 'nand':
    case 'xor': {
      const high = logicOutput(circuit.id, p.a >= 0.5, p.b >= 0.5)
      input = p.a >= 0.5 ? 5 : 0
      output = high ? 5 : 0
      read('A', input, 0, input ? 'HIGH' : 'LOW')
      read('B', p.b >= 0.5 ? 5 : 0, 0, p.b >= 0.5 ? 'HIGH' : 'LOW')
      read('G1', output, 0, high ? 'HIGH' : 'LOW')
      return { input, output, current, metrics, readings, explanation: circuit.id === 'nand' ? 'NAND is low only when both inputs are high.' : 'XOR is high only when the inputs differ.' }
    }
    case 'rl': {
      const inductance = p.ind * 1e-3
      const tau = inductance / r1
      current = rlCurrent(voltage, r1, inductance, time)
      output = voltage * Math.exp(-time / tau)
      read('R1', r1 * current, current)
      read('L1', output, current)
      metrics.push({ label: 'Time constant', value: tau * 1000, unit: 'ms' })
      explanation = 'The current rises toward V/R and the voltage across the inductor falls toward zero.'
      break
    }
    case 'pwm': {
      const duty = p.duty / 100
      const on = duty === 1 || (duty > 0 && (time * p.frequency) % 1 < duty)
      control = on ? 5 : 0
      output = on ? voltage : 0
      current = output / r1
      read('R1', output, current)
      read('Q1', voltage - output, current, on ? 'On' : 'Off')
      const rms = pwmRms(voltage, duty)
      metrics.push({ label: 'Average load voltage', value: voltage * duty, unit: 'V' }, { label: 'RMS load voltage', value: rms, unit: 'V' }, { label: 'Average load power', value: rms ** 2 / r1, unit: 'W' })
      explanation = 'Duty cycle sets the fraction of each cycle with voltage across the load.'
      break
    }
  }
  read('V1', input, current)
  return { input, output, current, equivalent, control, metrics, explanation, readings }
}

export function timeRange(circuit: Circuit, p: Parameters) {
  if (circuit.id === 'rc') return 5 * p.r1 * p.cap * 1e-6
  if (circuit.id === 'rl') return 5 * p.ind * 1e-3 / p.r1
  if (circuit.timing === 'periodic') return 2 / p.frequency
  return 1
}

export function quantity(value: number, unit: string, precision = 3) {
  return new Intl.NumberFormat('en', { maximumFractionDigits: precision }).format(Math.abs(value) < 1e-12 ? 0 : value) + ' ' + unit
}
