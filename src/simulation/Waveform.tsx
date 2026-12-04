import { useLanguage } from '../i18n'
import { useMemo } from 'react'
import type { Circuit } from './circuits'
import { simulate, timeRange, type Parameters } from './engine'

export function Waveform({ circuit, parameters, closed, time }: { circuit: Circuit; parameters: Parameters; closed: boolean; time: number }) {
  const { t, measure } = useLanguage()
  const duration = timeRange(circuit, parameters)
  const points = useMemo(() => Array.from({ length: 161 }, (_, i) => simulate(circuit, parameters, duration * i / 160, closed)), [circuit, parameters, duration, closed])
  const high = Math.max(1, ...points.flatMap(result => [result.input, result.output]))
  const low = Math.min(0, ...points.flatMap(result => [result.input, result.output]))
  const y = (volts: number) => 15 + 92 * (high - volts) / (high - low)
  const line = (key: 'input' | 'output') => points.map((point, i) => [54 + i * 3.125, y(point[key])].join(',')).join(' ')
  const duty = parameters.duty / 100
  const on = y(points[0].output)
  const off = y(0)
  const pwmOutput = duty === 0 || duty === 1
    ? `54,${on} 554,${on}`
    : `54,${on} ${54 + 250 * duty},${on} ${54 + 250 * duty},${off} 304,${off} 304,${on} ${304 + 250 * duty},${on} ${304 + 250 * duty},${off} 554,${off}`
  const cursor = 54 + 500 * Math.min(1, time / duration)
  return <div className="waveform"><p className="wave-legend"><span>{t(circuit.subject === 'digital' ? 'Logic input A' : 'Input voltage')}</span><span>{t(circuit.id === 'rc' || circuit.id === 'low-pass' ? 'Capacitor voltage' : circuit.id === 'rl' ? 'Inductor voltage' : circuit.subject === 'digital' ? 'Logic output Y' : 'Load voltage')}</span></p><svg viewBox="0 0 580 142" role="img" aria-label={t("Input and output voltage versus time")}>
    {[high, ...(low < 0 ? [0] : []), low].map(value => <g key={value}><text x="47" y={y(value) + 4} textAnchor="end">{measure(value, 'V', 1)}</text><path d={`M54 ${y(value)}H554`} className="chart-grid" /></g>)}
    <polyline points={line('input')} className="trace input"/><polyline points={circuit.id === 'pwm' ? pwmOutput : line('output')} className="trace output"/>
    <path d={`M${cursor} 15v92`} className="chart-cursor"/><text x="54" y="129">0 s</text><text x="554" y="129" textAnchor="end">{measure(duration, 's')}</text>
  </svg><p className="muted small">{circuit.timing ? t("Modeled voltage over time. The vertical marker shows the live reading.") : t("Steady-state analysis. Flat traces show the modeled DC voltages.")}</p></div>
}
