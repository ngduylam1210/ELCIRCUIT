import type { CircuitId } from './circuits'
import type { Result } from './engine'

export type Point = readonly [number, number]
type Device = { id: string; at: Point; axis: 'horizontal' | 'vertical' }
type Net = 'supply' | 'ground' | 'positive' | 'negative' | 'control' | 'idle'
export type Wire = { points: Point[]; current?: string; role: Net; voltage: number }
type Branch = { points: Point[]; current?: string; net: 'supply' | 'ground' | 'node' | 'logic-a' | 'logic-b' | 'logic-y'; upper?: boolean }
type Layout = { devices: Device[]; branches: Branch[]; junctions?: Point[]; ground?: Point; output?: Point }

const device = (id: string, x: number, y: number, axis: Device['axis']): Device => ({ id, at: [x, y], axis })
const branch = (net: Branch['net'], points: Point[], current?: string, upper?: boolean): Branch => ({ points, current, net, upper })
const source = device('V1', 115, 205, 'vertical')
const ground = [177, 310] as const

const load = (top: string, right: string): Layout => ({
  devices: [source, device(top, 331, 100, 'horizontal'), device(right, 563, 205, 'vertical')],
  branches: [branch('supply', [[115,175],[115,100],[301,100]], 'V1'), branch('node', [[361,100],[563,100],[563,175]], 'V1'), branch('ground', [[563,235],[563,310],[115,310],[115,235]], 'V1')],
  ground,
})
const logic: Layout = {
  devices: [device('A', 185, 120, 'horizontal'), device('B', 185, 261, 'horizontal'), device('G1', 450, 190, 'horizontal')],
  branches: [
    branch('logic-a', [[215,120],[352,120],[352,177],[420,177]]),
    branch('logic-b', [[215,261],[352,261],[352,203],[420,203]]),
    branch('logic-y', [[480,190],[668,190]]),
  ],
  output: [668,190],
}

const layouts: Record<CircuitId, Layout> = {
  series: {
    devices: [source, device('S1', 225, 100, 'horizontal'), device('R1', 401, 100, 'horizontal'), device('R2', 578, 100, 'horizontal')],
    branches: [
      branch('supply', [[115,175],[115,100],[195,100]], 'V1'),
      branch('node', [[255,100],[371,100]], 'V1', true),
      branch('node', [[431,100],[548,100]], 'V1'),
      branch('ground', [[608,100],[674,100],[674,310],[115,310],[115,235]], 'V1'),
    ],
    ground,
  },
  parallel: {
    devices: [source, device('R1', 342, 205, 'vertical'), device('R2', 563, 205, 'vertical')],
    branches: [
      branch('supply', [[115,175],[115,100],[342,100]], 'V1'), branch('supply', [[342,100],[563,100],[563,175]], 'R2'),
      branch('supply', [[342,100],[342,175]], 'R1'), branch('ground', [[563,235],[563,310],[342,310]], 'R2'),
      branch('ground', [[342,235],[342,310]], 'R1'), branch('ground', [[342,310],[115,310],[115,235]], 'V1'),
    ],
    junctions: [[342,100],[342,310]], ground,
  },
  divider: {
    devices: [source, device('R1', 506, 131, 'vertical'), device('R2', 506, 266, 'vertical')],
    branches: [
      branch('supply', [[115,175],[115,73],[506,73],[506,101]], 'V1'), branch('node', [[506,161],[506,236]], 'V1'),
      branch('ground', [[506,296],[506,331],[115,331],[115,235]], 'V1'),
      branch('node', [[506,199],[668,199]]),
    ],
    junctions: [[506,199]], ground: [177,331], output: [668,199],
  },
  led: load('R1', 'D1'),
  rectifier: load('D1', 'R1'),
  mosfet: load('R1', 'Q1'),
  rc: load('R1', 'C1'),
  'low-pass': load('R1', 'C1'),
  rl: load('R1', 'L1'),
  pwm: load('R1', 'Q1'),
  nand: logic,
  xor: logic,
  zener: {
    devices: [source, device('R1', 279, 100, 'horizontal'), device('D1', 410, 205, 'vertical'), device('R2', 577, 205, 'vertical')],
    branches: [
      branch('supply', [[115,175],[115,100],[249,100]], 'V1'), branch('node', [[309,100],[410,100]], 'V1'),
      branch('node', [[410,100],[410,175]], 'D1'), branch('node', [[410,100],[577,100],[577,175]], 'R2'),
      branch('ground', [[577,235],[577,310],[410,310]], 'R2'), branch('ground', [[410,235],[410,310]], 'D1'),
      branch('ground', [[410,310],[115,310],[115,235]], 'V1'),
    ],
    junctions: [[410,100],[410,310]], ground,
  },
}

export function circuitDiagram(id: CircuitId, result: Result) {
  const layout = layouts[id]
  const wires: Wire[] = layout.branches.map(({ net, points, current, upper }) => {
    if (net === 'logic-a' || net === 'logic-b' || net === 'logic-y') {
      const voltage = net === 'logic-a' ? result.readings.A.voltage : net === 'logic-b' ? result.readings.B.voltage : result.output
      return { points, role: 'control', voltage }
    }
    let voltage = 0
    if (net === 'supply') voltage = result.input
    if (net === 'node') {
      if (id === 'series' && upper) voltage = result.input - result.readings.S1.voltage
      else if (id === 'led') voltage = result.readings.D1.voltage
      else if (id === 'mosfet' || id === 'pwm') voltage = result.readings.Q1.voltage
      else voltage = result.output
    }
    const role = net === 'ground' ? 'ground' : voltage < -1e-9 ? 'negative' : voltage <= 1e-9 ? 'idle' : net === 'supply' ? 'supply' : 'positive'
    return { points, current, role, voltage }
  })
  return { ...layout, wires }
}

export function wirePath(points: Point[]) {
  return points.map(([x, y], i) => (i ? 'L' : 'M') + x + ' ' + y).join('')
}

export function wireArrow(points: Point[], reverse: boolean) {
  let longest = -1
  let middle: Point = points[0]
  let angle = 0
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1]
    const [bx, by] = points[i]
    const length = Math.hypot(bx - ax, by - ay)
    if (length <= longest) continue
    longest = length
    middle = [(ax + bx) / 2, (ay + by) / 2]
    angle = Math.atan2(by - ay, bx - ax) * 180 / Math.PI
  }
  return { middle, angle: angle + (reverse ? 180 : 0) }
}
