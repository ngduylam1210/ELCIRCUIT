import assert from 'node:assert/strict'
import test from 'node:test'
import { createServer } from 'node:http'
import { circuits, initialParameters } from '../src/simulation/circuits.ts'
import { describeCircuit } from '../src/analysis/describe.ts'
import { checkCircuit } from '../src/analysis/checks.ts'
import { buildNetlist } from '../src/analysis/netlist.ts'
import { readDetection } from '../src/analysis/schema.ts'
import { requestVision, validImage, visionMiddleware } from '../server/circuitVision.mjs'

const led = circuits.find(item => item.id === 'led')
const image = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAYCAIAAAAUMWhjAAAATElEQVR4nGP8//8/Ay0BE01NZxgOFrDAWYyMjNQy9D9SvLLgkiAbMKI6dOjHAdOoBYTAaBARBKNBNJhKUwaqFqhwwDhaZRICQz8fAAAB3wwyR/i8TgAAAABJRU5ErkJggg=='
const detection = { circuitId: 'divider', values: { voltage: 9, r1: 1000 }, observations: [], targetMa: null, resistorWatts: null, review: true, note: 'R2 was unclear.' }
const variant = (circuit, data, flags = {}) => ({
  parameters: { ...initialParameters(circuit), ...data.values },
  missingLedResistor: false, reversedLed: false, resistorWatts: data.resistorWatts, ...flags,
})

test('bilingual text extracts explicit values in engineering units', () => {
  const data = describeCircuit('Nguồn 5 V, LED có Vf 2 V, điện trở nối tiếp 100 Ω, dòng mục tiêu 10 mA.')
  assert.equal(data.circuitId, 'led')
  assert.deepEqual(data.values, { voltage: 5, vf: 2, r1: 100 })
  assert.equal(data.targetMa, 10)
  const divider = describeCircuit('Voltage divider from 9 V with R2 = 2.2 kΩ and R1 = 1 kΩ.')
  assert.deepEqual(divider.values, { voltage: 9, r1: 1000, r2: 2200 })
  const lowpass = describeCircuit('RC low-pass with R1 = 1 kΩ, capacitor 100 nF, source 2.5 V at 1.2 kHz')
  assert.ok(Math.abs(lowpass.values.cap - .1) < 1e-9)
  assert.equal(lowpass.values.frequency, 1200)
  assert.equal(describeCircuit('NAND, input A = 1 and B = 0').values.b, 0)
  assert.equal(describeCircuit('PWM drive for a motor').circuitId, null)
  assert.equal(describeCircuit('full-wave bridge rectifier with LED load').circuitId, null)
})

test('accepts decomposed Vietnamese accents and uppercase Vietnamese D with stroke', () => {
  const description = 'NAND, ĐẦU VÀO THẢ NỔI. A = 1 và B = 0'
  const result = describeCircuit(description.normalize('NFD'))
  assert.deepEqual(result, describeCircuit(description))
  assert.deepEqual(result.values, { a: 1, b: 0 })
  assert.deepEqual(result.observations, ['floating-input'])
})

test('computes a standard limiter and preserves the interpreted values', () => {
  const input = describeCircuit('LED on 5 V, Vf 2 V, resistor 100 ohms, target 10 mA')
  const original = variant(led, input)
  const checked = checkCircuit(led, input, original, 10)
  assert.equal(original.parameters.r1, 100)
  assert.equal(checked.corrected.parameters.r1, 330)
  assert.ok(checked.findings.some(item => item.id === 'led-current'))
  assert.ok(checked.changes.some(item => item.id === 'led-resistor'))
  assert.equal(checked.corrected.resistorWatts, .125)
})

test('inserts a missing LED limiter and reorients the netlist only in the proposed version', () => {
  const input = describeCircuit('Reversed LED directly on a 5 V source, Vf 2 V')
  assert.deepEqual(input.observations, ['missing-led-resistor', 'reversed-led'])
  const original = variant(led, input, { missingLedResistor: true, reversedLed: true })
  const checked = checkCircuit(led, input, original, 10)
  const before = buildNetlist(led, original).components
  const after = buildNetlist(led, checked.corrected).components
  assert.ok(!before.find(item => item.id === 'R1'))
  assert.deepEqual(before.find(item => item.id === 'D1').pins, { A: '0', K: 'in' })
  assert.equal(after.find(item => item.id === 'R1').values[0].value, 330)
  assert.deepEqual(after.find(item => item.id === 'D1').pins, { A: 'out', K: '0' })
  assert.equal(checked.changes.length, 3)
})

test('reports inadequate headroom and R1 power without inventing device ratings', () => {
  const input = describeCircuit('LED on 2 V with Vf 3 V, no series resistor')
  const noHeadroom = checkCircuit(led, input, variant(led, input, { missingLedResistor: true }), 10)
  assert.equal(noHeadroom.corrected.missingLedResistor, true)
  assert.ok(noHeadroom.findings.some(item => item.id === 'led-headroom'))
  const pwm = circuits.find(item => item.id === 'pwm')
  const data = describeCircuit('PWM on 12 V, load resistor 100 Ω, duty cycle 50%, resistor rating 0.25 W')
  const checked = checkCircuit(pwm, data, variant(pwm, data), 10)
  assert.ok(Math.abs(checked.originalPower - .72) < 1e-9)
  assert.equal(checked.corrected.resistorWatts, 2)
  assert.ok(checked.findings.some(item => item.id === 'resistor-power'))
})

test('checks provider schema and sends only the bounded structured vision request', async () => {
  assert.equal(validImage(image), true)
  assert.equal(validImage(image.replace('png', 'jpeg')), false)
  assert.throws(() => readDetection({ ...detection, circuitId: 'invented' }), /invalid result/)
  assert.deepEqual(readDetection({ ...detection, values: { ...detection.values, cap: 50 }, observations: ['invented'] }), detection)
  const result = await requestVision({ image, description: '', language: 'en' }, {
    key: 'test-key', model: 'test-model', request: async (url, init) => {
      assert.equal(url, 'https://api.openai.com/v1/responses')
      assert.equal(init.headers.Authorization, 'Bearer test-key')
      const body = JSON.parse(init.body)
      assert.equal(body.store, false)
      assert.equal(body.text.format.strict, true)
      assert.equal(body.input[0].content[1].image_url, image)
      return Response.json({ status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(detection) }] }] })
    },
  })
  assert.deepEqual(result, detection)
})

test('vision endpoint validates input, invokes the injected provider, and handles absent configuration', async () => {
  let calls = 0
  const middleware = visionMiddleware({ key: 'only-for-testing', analyze: async input => {
    calls++
    assert.equal(input.image, image)
    return detection
  } })
  const off = visionMiddleware({})
  const server = createServer((req, res) => (req.headers['x-test-unconfigured'] ? off : middleware)(req, res, () => res.writeHead(404).end()))
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  try {
    const url = 'http://127.0.0.1:' + server.address().port + '/api/circuit-analysis'
    const send = (body, headers = {}) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) })
    const unavailable = await send({ image, description: '' }, { 'x-test-unconfigured': '1' })
    assert.equal(unavailable.status, 503)
    assert.equal((await send({ image, description: '' }, { Origin: 'https://example.com' })).status, 403)
    assert.equal((await send({ image: 'data:image/png;base64,AAAA', description: '' })).status, 400)
    const valid = await send({ image, description: 'R1 = 1 kΩ', language: 'vi' })
    assert.equal(valid.status, 200)
    assert.deepEqual(await valid.json(), detection)
    assert.equal(calls, 1)
  } finally { await new Promise(resolve => server.close(resolve)) }
})
