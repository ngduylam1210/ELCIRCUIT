import type { CircuitId } from '../simulation/circuits.ts'
import type { Detection, Observation } from './schema.ts'

const normalize = (value: string) => value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replaceAll('đ', 'd')
type Unit = 'voltage' | 'resistance' | 'frequency' | 'capacitance' | 'inductance' | 'percent' | 'amperes' | 'watts'
type Token = { type: Unit; value: number; before: string }

function measurements(text: string): Token[] {
  const pattern = /(?:^|[^\p{L}\d.,])(-?\d+(?:[.,]\d+)?)\s*(mV|V|[mkM]?\s*(?:Ω|ohms?)|[kM]?Hz|[munpµμ]F|[munµμ]?H|%|mA|A|mW|W)(?![\p{L}])/giu
  return [...text.matchAll(pattern)].map(match => {
    const value = Number(match[1].replace(',', '.'))
    const raw = match[2].replace(/\s/g, '')
    const unit = raw.toLowerCase()
    const before = normalize(text.slice(Math.max(0, match.index - 42), match.index + match[0].indexOf(match[1])))
    if (unit === '%') return { type: 'percent', value, before }
    if (unit.endsWith('v')) return { type: 'voltage', value: unit === 'mv' ? value / 1000 : value, before }
    if (unit.endsWith('hz')) return { type: 'frequency', value: value * (unit === 'khz' ? 1000 : unit === 'mhz' ? 1e6 : 1), before }
    if (unit.endsWith('f')) return { type: 'capacitance', value: value * (unit === 'mf' ? 1000 : unit === 'nf' ? .001 : unit === 'pf' ? .000001 : 1), before }
    if (unit.endsWith('h')) return { type: 'inductance', value: value * (unit === 'h' ? 1000 : /[uµμ]h/.test(unit) ? .001 : unit === 'nh' ? .000001 : 1), before }
    if (unit.endsWith('a')) return { type: 'amperes', value: unit === 'ma' ? value : value * 1000, before }
    if (unit.endsWith('w')) return { type: 'watts', value: unit === 'mw' ? value / 1000 : value, before }
    return { type: 'resistance', value: value * (raw.startsWith('M') ? 1e6 : unit.startsWith('k') ? 1000 : unit.startsWith('m') ? .001 : 1), before }
  })
}

const models: [CircuitId, RegExp][] = [
  ['nand', /\bnand\b/], ['xor', /\bxor\b/],
  ['pwm', /\bpwm\b|duty cycle/], ['zener', /\bzener\b/],
  ['low-pass', /low[ -]?pass|thong thap/], ['rectifier', /half[ -]?wave|chinh luu nua|diode rectifier/],
  ['mosfet', /\bmosfet\b/], ['led', /\bled\b|light.emitting diode/], ['rl', /\brl\b|induct(?:or|ance)|cuon cam/],
  ['divider', /voltage divider|chia ap/], ['rc', /\brc\b|capacitor charg|nap tu/],
  ['parallel', /\bparallel\b|song song/], ['series', /\bseries\b|noi tiep/],
]

export function describeCircuit(text: string): Detection {
  const canonical = text.normalize('NFC')
  const words = normalize(canonical)
  const tokens = measurements(canonical)
  const matched = models.find(([, pattern]) => pattern.test(words))?.[0]
  const unsupported = /full[ -]?wave|bridge rectifier|chinh luu cau|\bop[ -]?amp\b|\bbuck\b|\bboost\b|\bspice\b|\brlc\b|\bh[ -]?bridge\b|high[ -]?pass|thong cao/.test(words) ||
    (matched === 'pwm' || matched === 'mosfet') && /\bmotor\b|inductive|solenoid|cuon day|dong co|high[ -]?side|p[ -]?channel/.test(words)
  const circuitId = unsupported ? null : matched ?? null
  const values: Record<string, number> = {}
  const set = (key: string, value?: number) => { if (value !== undefined) values[key] = value }
  const of = (type: Unit) => tokens.filter(token => token.type === type)
  const lastLabel = (label: RegExp, type: Unit) => of(type).find(token => label.test(token.before))?.value
  const tail = '(?:\\s*(?:=|:|of|la|o|is))*\\s*$'
  const label = (source: string) => new RegExp('(?:^|[^a-z0-9])(?:' + source + ')' + tail)
  const vfLabel = label('vf|forward drop|led drop|sut ap thuan')
  const vzLabel = label('vz|zener voltage|dien ap zener|zener')
  const gateLabel = label('gate|vgs|cong')
  const supplyLabel = label('vin|vcc|vdd|source|supply|nguon|pin|battery|peak')
  const resistor = of('resistance')
  const r2Label = label('r2|rl|load resistor|dien tro tai')
  const r1Label = label('r1|rs|series resistor|dien tro noi tiep')
  const ronLabel = label('ron|rds\\(on\\)')
  const driveLabel = label('drive|threshold|nguong')
  const voltage = of('voltage')
  set('voltage', lastLabel(supplyLabel, 'voltage') ?? voltage.find(token => ![vfLabel, vzLabel, gateLabel, driveLabel].some(pattern => pattern.test(token.before)))?.value)
  if (circuitId === 'led' || circuitId === 'rectifier') set('vf', lastLabel(vfLabel, 'voltage'))
  if (circuitId === 'zener') set('vz', lastLabel(vzLabel, 'voltage'))
  if (circuitId === 'mosfet') {
    set('gate', lastLabel(gateLabel, 'voltage'))
    set('drive', lastLabel(driveLabel, 'voltage'))
    set('ron', lastLabel(ronLabel, 'resistance'))
  }
  const resistances = resistor.filter(token => !ronLabel.test(token.before))
  set('r1', lastLabel(r1Label, 'resistance') ?? resistances.find(token => !r2Label.test(token.before))?.value ??
    (circuitId === 'pwm' || circuitId === 'mosfet' ? resistances[0]?.value : undefined))
  if (['series', 'parallel', 'divider', 'zener'].includes(circuitId ?? '')) {
    set('r2', lastLabel(r2Label, 'resistance') ?? resistances.filter(token => !r1Label.test(token.before))[resistances.some(token => r1Label.test(token.before)) ? 0 : 1]?.value)
  }
  set('cap', of('capacitance')[0]?.value)
  set('ind', of('inductance')[0]?.value)
  set('frequency', of('frequency')[0]?.value)
  set('duty', of('percent')[0]?.value)
  if (circuitId === 'nand' || circuitId === 'xor') {
    for (const name of ['a', 'b']) {
      const bit = words.match(new RegExp('\\b' + name + '\\s*(?:=|:|is|la)\\s*([01])\\b'))
      if (bit) set(name, Number(bit[1]))
    }
  }

  const observations: Observation[] = []
  if (circuitId === 'led' && /directly|without (?:a |any )?(?:series )?resistor|noi truc tiep|khong (?:co |qua )?dien tro|no (?:series )?resistor/.test(words)) observations.push('missing-led-resistor')
  if (circuitId === 'led' && /reversed led|led reversed|reverse polarity|led (?:bi )?(?:nguoc|mac nguoc)/.test(words)) observations.push('reversed-led')
  if (/floating input|input (?:is )?floating|dau vao tha noi/.test(words)) observations.push('floating-input')
  if (/no decoupling|missing decoupling|khong (?:co )?tu decoupling/.test(words)) observations.push('missing-decoupling')
  if (/open[ -]drain|open[ -]collector/.test(words)) observations.push('open-drain-output')
  if (/unclear pinout|pinout unknown|khong ro so do chan/.test(words)) observations.push('unclear-pins')
  return {
    circuitId, values, observations,
    targetMa: lastLabel(label('target(?: current)?|current limit|dong muc tieu'), 'amperes') ?? null,
    resistorWatts: lastLabel(label('resistor rating|power rating|rated|cong suat dinh muc'), 'watts') ?? null,
    review: true, note: '',
  }
}
