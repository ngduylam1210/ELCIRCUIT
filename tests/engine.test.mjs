import assert from 'node:assert/strict'
import test from 'node:test'
import { circuits, initialParameters } from '../src/simulation/circuits.ts'
import { quantity, simulate, timeRange } from '../src/simulation/engine.ts'
import { formulas } from '../src/data/formulas.ts'

const model = id => circuits.find(circuit => circuit.id === id)
const near = (a, b, tolerance = 1e-10) => assert.ok(Math.abs(a - b) < tolerance, [a, b].join(' is not near '))

test('series satisfies KVL and opening the switch produces zero current', () => {
  const circuit = model('series')
  const result = simulate(circuit)
  near(result.current, 9 / 1010)
  near(result.readings.R1.voltage + result.readings.R2.voltage, 9)
  near(result.readings.R1.current, result.readings.R2.current)
  const open = simulate(circuit, initialParameters(circuit), 0, false)
  near(open.current, 0)
  near(open.readings.S1.voltage, 9)
  assert.equal(open.readings.S1.state, 'Open')
})
test('parallel branches satisfy KCL and share voltage', () => {
  const result = simulate(model('parallel'), { voltage: 12, r1: 300, r2: 600 })
  near(result.equivalent, 200)
  near(result.current, 0.06)
  near(result.current, result.readings.R1.current + result.readings.R2.current)
  near(result.readings.R2.voltage, 12)
})
test('unloaded divider uses the bottom resistor ratio', () => {
  const result = simulate(model('divider'), { voltage: 10, r1: 1000, r2: 3000 })
  near(result.output, 7.5)
  near(result.readings.R1.voltage, 2.5)
})
test('diode and LED obey configurable forward drop and block at equality', () => {
  const led = simulate(model('led'), { voltage: 6, r1: 200, vf: 1.6 })
  near(led.current, 0.022)
  near(led.readings.D1.voltage, 1.6)
  assert.equal(simulate(model('led'), { voltage: 2, r1: 150, vf: 2 }).readings.D1.state, 'Blocking')
  const circuit = model('rectifier')
  const p = { voltage: 8, r1: 200, vf: 0.5, frequency: 2 }
  const positive = simulate(circuit, p, 0.125)
  near(positive.output, 7.5)
  near(positive.current, 0.0375)
  const negative = simulate(circuit, p, 0.375)
  near(negative.input, -8)
  near(negative.readings.D1.voltage, -8)
  near(negative.output, 0)
  near(negative.current, 0)
  near(timeRange(circuit, p), 1)
})
test('MOSFET uses model gate setting and channel resistance', () => {
  const p = { voltage: 12, r1: 100, gate: 5, drive: 4, ron: 2 }
  const on = simulate(model('mosfet'), p)
  const off = simulate(model('mosfet'), { ...p, gate: 3 })
  near(on.current, 12 / 102)
  near(on.readings.Q1.voltage, 2 * on.current)
  near(off.current, 0)
  near(off.readings.Q1.voltage, 12)
})
test('capacitor charges from zero, reaches 63.2% at tau and conserves voltage', () => {
  const circuit = model('rc')
  const p = { voltage: 10, r1: 1000, cap: 500 }
  const start = simulate(circuit, p)
  near(start.output, 0)
  near(start.current, 0.01)
  const afterTau = simulate(circuit, p, 0.5)
  near(afterTau.output, 10 * (1 - Math.exp(-1)))
  near(afterTau.output + afterTau.readings.R1.voltage, 10)
  near(timeRange(circuit, p), 2.5)
})
test('defaults and bounds keep all expected readings finite', () => {
  for (const circuit of circuits) {
    const invalid = Object.fromEntries(circuit.parameters.map(parameter => [parameter.id, NaN]))
    assert.deepEqual(simulate(circuit, invalid, NaN), simulate(circuit))
    for (const bound of ['min', 'max']) {
      const parameters = Object.fromEntries(circuit.parameters.map(parameter => [parameter.id, parameter[bound]]))
      const result = simulate(circuit, parameters, 10)
      for (const { id } of circuit.elements) {
        assert.ok(Number.isFinite(result.readings[id].voltage))
        assert.ok(Number.isFinite(result.readings[id].current))
      }
    }
  }
  assert.equal(quantity(-0, 'V'), '0 V')
})

test('loaded Zener regulator satisfies KCL above breakdown and acts as a divider below it', () => {
  const circuit = model('zener')
  const p = { voltage: 12, r1: 330, r2: 1000, vz: 5.1 }
  const regulated = simulate(circuit, p)
  near(regulated.output, 5.1)
  near(regulated.current, regulated.readings.R2.current + regulated.readings.D1.current)
  near(regulated.metrics[0].value, 1000 * regulated.output * regulated.readings.D1.current)
  const unregulated = simulate(circuit, { ...p, voltage: 4 })
  near(unregulated.output, 4 * 1000 / 1330)
  near(unregulated.readings.D1.current, 0)
})

test('unloaded RC filter at cutoff has −3 dB, −45° phase, and signed AC current', () => {
  const circuit = model('low-pass')
  const frequency = 1 / (2 * Math.PI * 1000 * 10e-6)
  const p = { voltage: 5, r1: 1000, cap: 10, frequency }
  const result = simulate(circuit, p)
  near(result.metrics[1].value, 1 / Math.sqrt(2))
  near(result.metrics[2].value, -45)
  near(result.output, -2.5)
  near(result.readings.R1.voltage + result.readings.C1.voltage, 0)
  assert.ok(simulate(circuit, p, 0.75 / frequency).current < 0)
})

test('NAND and XOR evaluate all four input combinations with ideal rails', () => {
  for (const [id, expected] of [['nand', [5, 5, 5, 0]], ['xor', [0, 5, 5, 0]]]) {
    for (const [index, output] of expected.entries()) {
      const result = simulate(model(id), { a: Math.floor(index / 2), b: index % 2 })
      assert.equal(result.output, output)
      assert.equal(result.readings.G1.state, output ? 'HIGH' : 'LOW')
      assert.equal(result.current, 0)
    }
  }
})

test('RL step builds to 63.2% at L/R and satisfies the loop law', () => {
  const circuit = model('rl')
  const p = { voltage: 12, r1: 10, ind: 100 }
  near(simulate(circuit, p).current, 0)
  const result = simulate(circuit, p, 0.01)
  near(result.current, 1.2 * (1 - Math.exp(-1)))
  near(result.readings.R1.voltage + result.readings.L1.voltage, 12)
  near(timeRange(circuit, p), 0.05)
})

test('PWM load toggles at the selected duty and gives average, RMS and power', () => {
  const circuit = model('pwm')
  const p = { voltage: 12, r1: 120, frequency: 2, duty: 25 }
  const on = simulate(circuit, p, 0.05)
  const off = simulate(circuit, p, 0.2)
  assert.equal(on.control, 5)
  assert.equal(off.control, 0)
  near(on.output, 12)
  near(off.output, 0)
  near(on.metrics[0].value, 3)
  near(on.metrics[1].value, 6)
  near(on.metrics[2].value, 0.3)
  assert.equal(simulate(circuit, { ...p, duty: 0 }).output, 0)
  assert.equal(simulate(circuit, { ...p, duty: 100 }, 0.49).output, 12)
})

test('the bilingual formula catalog contains valid calculators and expected worked examples', () => {
  assert.equal(new Set(formulas.map(item => item.id)).size, formulas.length)
  const sample = id => {
    const formula = formulas.find(item => item.id === id)
    return formula.calculate(...formula.inputs.map(field => field.initial))
  }
  near(sample('ohm-law'), 12)
  near(sample('kcl'), 11)
  near(sample('kvl'), 7.5)
  near(sample('rc-pole'), 1 / (2 * Math.PI * 0.01))
  near(sample('unsigned-range'), 255)
  near(sample('current-loop'), 50)
  for (const formula of formulas) {
    assert.ok(formula.title.en && formula.title.vi)
    for (const point of ['min', 'initial', 'max']) assert.ok(Number.isFinite(formula.calculate(...formula.inputs.map(field => field[point]))), formula.id)
    if (formula.circuit) assert.ok(model(formula.circuit), formula.id)
  }
})
