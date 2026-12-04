import { useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { Hand, Maximize, Minus, Plus } from 'lucide-react'
import { useLanguage } from '../i18n'
import type { Circuit } from './circuits'
import { type Result } from './engine'
import { circuitDiagram, wireArrow, wirePath } from './diagramLayout'
import { Symbol } from './Schematic'

const frame = { x: 42, y: 12, width: 695, height: 367 }
const center = { x: frame.x + frame.width / 2, y: frame.y + frame.height / 2 }
const home = { zoom: 1, x: 0, y: 0 }
const threshold = 1e-9

export function CircuitCanvas({ circuit, result, selected, select, closed, moving, gate, status }: {
  circuit: Circuit; result: Result; selected: string; select: (id: string) => void; closed: boolean; moving: boolean; gate?: number; status: ReactNode
}) {
  const { t, measure } = useLanguage()
  const svg = useRef<SVGSVGElement>(null)
  const drag = useRef<{ id: number; start: DOMPoint; x: number; y: number } | null>(null)
  const [camera, setCamera] = useState(home)
  const [dragging, setDragging] = useState(false)
  const [wireIndex, setWireIndex] = useState<number | null>(null)
  const layout = circuitDiagram(circuit.id, result)
  const digital = circuit.subject === 'digital'

  function panPoint(event: PointerEvent<SVGSVGElement>) {
    const matrix = svg.current?.getScreenCTM()
    return matrix ? new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse()) : null
  }

  function zoom(factor: number) {
    setCamera(current => {
      const next = Math.max(0.75, Math.min(3.25, current.zoom * factor))
      return { zoom: next, x: current.x * next / current.zoom, y: current.y * next / current.zoom }
    })
  }

  function activate(event: React.KeyboardEvent, action: () => void) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      action()
    }
  }

  const roles = { supply: 'Positive supply', ground: 'Ground', positive: 'Positive node', negative: 'Negative node', control: digital ? 'Logic signal' : 'Gate signal', idle: 'Zero potential' } as const
  const wire = wireIndex === null ? undefined : layout.wires[wireIndex]
  const activeWireCurrent = wire?.current ? result.readings[wire.current].current : 0

  return <>
    <div className="diagram-head">
      <div className="diagram-status">{status}</div>
      <div className="canvas-tools" role="group" aria-label={t('View controls')}>
        <button type="button" className="icon-button" title={t('Zoom out')} aria-label={t('Zoom out')} onClick={() => zoom(1 / 1.24)} disabled={camera.zoom <= .75}><Minus size={17}/></button>
        <output className="zoom-level" aria-label={t('Zoom level')}>{Math.round(camera.zoom * 100)}%</output>
        <button type="button" className="icon-button" title={t('Zoom in')} aria-label={t('Zoom in')} onClick={() => zoom(1.24)} disabled={camera.zoom >= 3.25}><Plus size={17}/></button>
        <button type="button" className="icon-button" title={t('Fit circuit')} aria-label={t('Fit circuit')} onClick={() => setCamera(home)}><Maximize size={16}/></button>
      </div>
    </div>
    <div className={'diagram' + (dragging ? ' dragging' : '')}>
      <svg ref={svg} viewBox={`${frame.x} ${frame.y} ${frame.width} ${frame.height}`} role="group" aria-label={t('{name} circuit schematic', { name: t(circuit.title) })} tabIndex={0}
        onKeyDown={event => {
          if (event.target !== event.currentTarget) return
          if (event.key === '+' || event.key === '=') zoom(1.24)
          else if (event.key === '-') zoom(1 / 1.24)
          else if (event.key === '0') setCamera(home)
          else {
            const offsets: Record<string, [number, number]> = { ArrowLeft: [-28,0], ArrowRight: [28,0], ArrowUp: [0,-28], ArrowDown: [0,28] }
            const offset = offsets[event.key]
            if (!offset) return
            setCamera(value => ({ ...value, x: value.x + offset[0], y: value.y + offset[1] }))
          }
          event.preventDefault()
        }}
        onPointerDown={event => {
          if (event.button !== 0 || (event.target as Element).closest('[role=button]')) return
          const start = panPoint(event)
          if (!start) return
          drag.current = { id: event.pointerId, start, x: camera.x, y: camera.y }
          event.currentTarget.setPointerCapture(event.pointerId)
          setDragging(true)
        }}
        onPointerMove={event => {
          const activeDrag = drag.current
          if (!activeDrag || activeDrag.id !== event.pointerId) return
          const point = panPoint(event)
          if (point) setCamera(value => ({ ...value, x: activeDrag.x + point.x - activeDrag.start.x, y: activeDrag.y + point.y - activeDrag.start.y }))
        }}
        onLostPointerCapture={() => { drag.current = null; setDragging(false) }}>
        <g className="circuit-view" transform={`translate(${center.x + camera.x} ${center.y + camera.y}) scale(${camera.zoom}) translate(${-center.x} ${-center.y})`}>
          {layout.wires.map((net, i) => {
            const current = net.current ? result.readings[net.current].current : 0
            const active = Math.abs(current) > threshold
            const path = wirePath(net.points)
            const { middle, angle } = wireArrow(net.points, current < 0)
            return <g key={i} className={`wire-group net-${net.role}${wireIndex === i ? ' inspected' : ''}`} role="button" tabIndex={0} aria-label={t('{role}: {voltage}, {current}', { role: t(roles[net.role]), voltage: measure(net.voltage, 'V'), current: measure(current * 1000, 'mA') })} aria-pressed={wireIndex === i}
              onClick={() => setWireIndex(wireIndex === i ? null : i)} onKeyDown={event => activate(event, () => setWireIndex(wireIndex === i ? null : i))}>
              <path d={path} className="net-wire" />
              {active && <><path d={path} className={`current-flow${moving ? ' moving' : ''}${current < 0 ? ' reverse' : ''}`} />
                <path d="M-8-5 1 0-8 5" className="wire-arrow" transform={`translate(${middle.join(' ')}) rotate(${angle})`} /></>}
              <path d={path} className="wire-hit" />
            </g>
          })}
          {layout.junctions?.map(([x, y]) => <circle key={y} cx={x} cy={y} r="4.6" className={y > 300 ? 'net-ground junction' : 'junction net-positive'} />)}
          {layout.ground && <g className="net-ground" transform={`translate(${layout.ground.join(' ')})`}>
            <circle r="4" className="junction"/><path d="M0 0v14m-12 0h24m-17 6h10m-7 6h4" className="net-wire"/>
            <text x="18" y="25" className="pin-label">GND</text>
          </g>}
          {layout.output && <g className={digital ? 'net-control' : 'net-positive'} transform={`translate(${layout.output.join(' ')})`}><circle r="5" className="output-terminal"/><text y="-14" textAnchor="end" className="pin-label">{digital ? 'Y' : 'VOUT'}</text></g>}
          {layout.devices.map(device => {
            const element = circuit.elements.find(item => item.id === device.id)!
            const reading = result.readings[device.id]
            const [x, y] = device.at
            const across = device.axis === 'horizontal'
            const state = reading.state
            const fault = !Number.isFinite(reading.current) || !Number.isFinite(reading.voltage)
            const blocked = state === 'Blocking' || state === 'Open'
            const active = Math.abs(reading.current) > threshold || state === 'On · resistive model' || state === 'Closed' || state === 'HIGH' || state === 'On'
            const appearance = fault ? 'fault' : blocked ? 'blocking' : active ? 'active' : 'idle'
            const caption = fault ? 'Fault' : state === 'Near steady state' ? 'Settling' : ['Charging', 'Clamping', 'HIGH', 'LOW'].includes(state ?? '') ? state! : state ? (blocked || appearance === 'idle' ? 'Off' : 'On') : ''
            const labelX = across ? -57 : 34
            const labelY = across ? -63 : -23
            const polarity = !digital && Math.abs(reading.voltage) > threshold ? (reading.voltage < 0 ? ['−', '+'] : ['+', '−']) : null
            const mos = element.kind === 'mosfet'
            return <g className={`schematic-part device-${appearance}${selected === device.id ? ' selected' : ''}`} key={device.id}
              transform={`translate(${x} ${y})`} role="button" tabIndex={0}
              aria-label={t('Select {name}', { name: t(element.label) })} aria-pressed={selected === device.id}
              onClick={() => { select(device.id); setWireIndex(null) }} onKeyDown={event => activate(event, () => { select(device.id); setWireIndex(null) })}>
              <rect className="symbol-hit" x={across ? -32 : -23} y={across ? -23 : -33} width={across ? 64 : 46} height={across ? 46 : 66} rx="7" />
              <g className="symbol-stroke" transform={across ? undefined : 'rotate(90)'}><Symbol kind={element.kind} closed={closed}/>{!digital && <circle cx="-30" r="2.3"/>}<circle cx="30" r="2.3"/></g>
              {mos && <g className="net-control"><path className="net-wire" d="M-30 17h-56"/><circle className="output-terminal" cx="-86" cy="17" r="4"/><text x="-91" y="7" textAnchor="end" className="pin-label">G · VGS</text><text x="-91" y="29" textAnchor="end" className="pin-label">{measure(gate ?? 0, 'V')}</text><text x="12" y="-42" className="pin-label">D</text><text x="12" y="48" className="pin-label">S</text></g>}
              {polarity && <g className="polarity"><text x={across ? -28 : -10} y={across ? 27 : -41} textAnchor="middle">{polarity[0]}</text><text x={across ? 28 : -10} y={across ? 27 : 49} textAnchor="middle">{polarity[1]}</text></g>}
              <g className="symbol-label" transform={`translate(${labelX} ${labelY})`}>
                <rect width="114" height="43" rx="6" />
                <text x="8" y="16" className="diagram-id">{device.id}</text>
                <text x="8" y="34" className={reading.voltage < -threshold ? 'voltage-negative' : 'voltage-value'}>{fault ? t('Fault') : measure(reading.voltage, 'V', 2)}</text>
                <text x="106" y="16" className="device-state" textAnchor="end">{t(caption)}</text>
              </g>
            </g>
          })}
        </g>
      </svg>
    </div>
    <div className="canvas-readout">
      {wire ? <span><strong>{t(roles[wire.role])}</strong> · {measure(wire.voltage, 'V')} · {measure(activeWireCurrent * 1000, 'mA')}</span> : <span><Hand size={15}/>{t('Drag to pan or use the arrow keys')}</span>}
      {digital ? <span className="voltage-value">Y = {Number(result.output > 0)} · {measure(result.output, 'V')}</span> : <span className="current-readout">I = {measure(result.current * 1000, 'mA')}</span>}
    </div>
  </>
}
