import { useEffect, useId, useState, type ReactNode } from 'react'
import { CircuitBoard, PanelBottom, PanelLeft, PanelRight, Pause, Play, RotateCcw, StepForward } from 'lucide-react'
import { circuits, initialParameters, type Circuit, type Parameter } from './circuits'
import { simulate, timeRange, type Parameters, type Result } from './engine'
import { SymbolPreview } from './Schematic'
import { CircuitCanvas } from './CircuitCanvas'
import { Waveform } from './Waveform'
import { useProgress } from '../state'
import { useLanguage } from '../i18n'
import { FurtherReading } from '../pages/References'
import { logicOutput } from './electronicsMath'
import { subjects } from '../data/subjects'
import { formulas } from '../data/formulas'
import type { Subject } from './circuits'
import { TextLink } from '../ui'

export type BenchState = { parameters: Parameters; time: number; closed: boolean; result: Result }

function ParameterInput({ parameter, value, change }: { parameter: Parameter; value: number; change: (value: number) => void }) {
  const { t } = useLanguage()
  const [draft, setDraft] = useState(String(value))
  const controlId = useId()
  const clamp = (number: number) => Math.max(parameter.min, Math.min(parameter.max, number))
  if (parameter.binary) return <div className="parameter"><label htmlFor={controlId}>{t(parameter.label)}</label><select id={controlId} value={value} onChange={event => change(Number(event.target.value))}>
    <option value="0">0 · {t('LOW')}</option><option value="1">1 · {t('HIGH')}</option>
  </select></div>
  return <label className="parameter"><span>{t(parameter.label)}</span><span className="input-group">
    <input type="number" min={parameter.min} max={parameter.max} step="any" value={draft} onChange={event => {
      const number = event.target.valueAsNumber
      setDraft(event.target.value)
      if (Number.isFinite(number) && number === clamp(number)) change(number)
    }} onBlur={event => {
      const number = event.target.valueAsNumber
      const next = Number.isFinite(number) ? clamp(number) : value
      setDraft(String(next))
      change(next)
    }} /><span>{parameter.unit}</span></span></label>
}
const analysisTabs = ['Waveforms', 'Measurements', 'Model notes'] as const
type Panel = 'tools' | 'properties' | 'analysis'

function TruthTable({ gate, a, b }: { gate: 'nand' | 'xor'; a: number; b: number }) {
  const { t } = useLanguage()
  return <table className="truth-table">
    <caption>{t('Truth table')}</caption>
    <thead><tr><th scope="col">A</th><th scope="col">B</th><th scope="col">Y</th></tr></thead>
    <tbody>{([[0, 0], [0, 1], [1, 0], [1, 1]] as const).map(([x, y]) =>
      <tr key={x * 2 + y} className={a === x && b === y ? 'truth-current' : ''}><td>{x}</td><td>{y}</td><td>{Number(logicOutput(gate, Boolean(x), Boolean(y)))}</td></tr>)}</tbody>
  </table>
}

function panelDefault(panel: Panel) {
  try {
    const saved = sessionStorage.getItem('elcircuit.bench.' + panel)
    if (saved === 'true' || saved === 'false') return saved === 'true'
  } catch { /* Panel controls remain usable without session storage. */ }
  return panel !== 'tools' && matchMedia('(min-width: 901px)').matches
}

export function Bench({ circuit, children }: { circuit: Circuit; children?: (state: BenchState) => ReactNode }) {
  const { language, t, measure } = useLanguage()
  const panelId = useId()
  const [panels, setPanels] = useState(() => ({ tools: panelDefault('tools'), properties: panelDefault('properties'), analysis: panelDefault('analysis') }))
  const [parameters, setParameters] = useState(() => initialParameters(circuit))
  const [selected, select] = useState(circuit.elements[0].id)
  const [time, setTime] = useState(0)
  const [running, setRunning] = useState(false)
  const [closed, setClosed] = useState(true)
  const [tab, setTab] = useState<typeof analysisTabs[number]>('Waveforms')
  const [resetCount, setResetCount] = useState(0)
  const { record, motion } = useProgress()
  const duration = timeRange(circuit, parameters)
  const result = simulate(circuit, parameters, time, closed)
  const element = circuit.elements.find(item => item.id === selected)!
  const reading = result.readings[selected]
  const relatedFormulas = formulas.filter(item => item.circuit === circuit.id)
  const active = Math.abs(result.current) > 1e-9
  const { timing } = circuit
  const rate = timing && duration < 0.5 ? duration / 4 : 1
  const finished = timing === 'step' && time >= duration

  function toggle(panel: Panel) {
    const next = !panels[panel]
    setPanels(current => ({ ...current, [panel]: next }))
    try { sessionStorage.setItem('elcircuit.bench.' + panel, String(next)) } catch { /* This visit still remembers the open panels. */ }
  }
  function inspect(id: string) {
    select(id)
    setPanels(current => current.properties ? current : { ...current, properties: true })
  }

  useEffect(() => {
    if (!running || !timing || finished) return
    let last = performance.now()
    const interval = window.setInterval(() => {
      const now = performance.now()
      const delta = (now - last) / 1000
      last = now
      setTime(value => timing === 'periodic' ? (value + delta * rate) % duration : Math.min(duration, value + delta * rate))
    }, 32)
    return () => window.clearInterval(interval)
  }, [running, timing, duration, finished, rate])

  function start(step = false) {
    if (finished) setTime(0)
    if (step) {
      setRunning(false)
      setTime(value => {
        const next = (finished ? 0 : value) + duration / 80
        return timing === 'periodic' ? next % duration : Math.min(duration, next)
      })
    } else setRunning(true)
    record('simulation', circuit.id, circuit.title)
  }
  function reset() {
    setRunning(false)
    setTime(0)
    setClosed(true)
    select(circuit.elements[0].id)
    setParameters(initialParameters(circuit))
    setResetCount(count => count + 1)
  }
  return <><div className="card bench">
    <div className="bench-toolbar"><div className="bench-title"><CircuitBoard size={21} aria-hidden="true" /><strong>{t(circuit.title)}</strong></div><div className="actions bench-actions">
      <button className="button small-button" onClick={() => start()} disabled={running && !finished}><Play size={16} /> {t("Run")}</button>
      <button className="button secondary small-button" onClick={() => setRunning(false)} disabled={!running || finished}><Pause size={16} /> {t("Pause")}</button>
      <button className="button secondary small-button" onClick={() => start(true)}><StepForward size={16} /> {t("Step")}</button>
      <button className="button secondary small-button" onClick={reset}><RotateCcw size={16} /> {t("Reset")}</button></div>
      <div className="panel-controls" role="group" aria-label={t('Workspace panels')}>
        {([[ 'tools', 'Component tools', PanelLeft ], [ 'properties', 'Inspector', PanelRight ], [ 'analysis', 'Analysis panel', PanelBottom ]] as const).map(([panel, label, Glyph]) =>
          <button key={panel} type="button" className="icon-button" title={t(label)} aria-label={t(label)} aria-expanded={panels[panel]} aria-controls={panelId + panel} onClick={() => toggle(panel)}><Glyph size={18}/></button>)}
      </div>
    </div>
    <div className={'bench-grid' + (panels.tools ? ' tools-open' : '') + (panels.properties ? ' properties-open' : '')}>
      <div className="bench-canvas">
        <CircuitCanvas key={resetCount} circuit={circuit} result={result} selected={selected} select={inspect} closed={closed} moving={running && !finished && motion} gate={result.control ?? parameters.gate} status={
          <><span><b>{t(finished ? 'Complete' : running ? 'Running' : 'Paused')}</b> · {measure(rate < 1 ? time * 1000 : time, rate < 1 ? 'ms' : 's')}{rate < 1 && ' · ' + t('Slow playback')}</span><span className={'status ' + (active || result.output > 0 && circuit.subject === 'digital' ? 'tone-green' : 'tone-stone')}>{t(circuit.subject === 'digital' ? (result.output ? 'HIGH' : 'LOW') : active ? 'Current flowing' : 'No loop current')}</span></>
        }/>
        <div className="net-legend" aria-label={t('Circuit legend')}>
          {(circuit.subject === 'digital' ? [['control', 'Logic signal']] : [['supply','Positive supply'],['ground','Ground'],['flow','Conventional current'],['negative','Negative node'],['positive','Positive node'],['control','Gate signal']]).map(([role, label]) =>
            <span key={role} className={'net-' + role}>{role === 'flow' ? <b aria-hidden="true">→</b> : <i aria-hidden="true"/>}{t(label)}</span>)}
        </div>
      </div>
      <aside className="bench-left" id={panelId + 'tools'} hidden={!panels.tools}>
        <h3>{t("Component library")}</h3><a className="text-link" href="#/components">{t("Browse component journal")}</a>
        <div className="element-list">{circuit.elements.map(item => <button type="button" key={item.id} className={selected === item.id ? 'active' : ''} aria-pressed={selected === item.id} onClick={() => inspect(item.id)}>{item.id} · {t(item.label)}</button>)}</div>
      </aside>
      <aside className="bench-right" id={panelId + 'properties'} hidden={!panels.properties}><h3>{t("Inspector")}</h3><div className="inspector-selected"><SymbolPreview kind={element.kind} /><strong>{t(element.label)}</strong><small>{element.id}</small></div>
        <dl className="readings"><div><dt>{t("Voltage")}</dt><dd className={reading.voltage < 0 ? 'voltage-negative' : 'voltage-value'}>{measure(reading.voltage, 'V')}</dd></div><div><dt>{t("Current")}</dt><dd className="current-readout">{measure(reading.current * 1000, 'mA')}</dd></div>{reading.state && <div><dt>{t("State")}</dt><dd>{t(reading.state)}</dd></div>}</dl>
        <details className="bench-parameters" open><summary>{t("Selected parameters")}</summary>{selected === 'S1' ? <label className="switch-label"><input type="checkbox" checked={closed} onChange={e => setClosed(e.target.checked)} /> {t("Switch closed")}</label> : circuit.parameters.filter(parameter => element.controls.includes(parameter.id)).map(parameter =>
          <ParameterInput parameter={parameter} key={parameter.id + ':' + resetCount} value={parameters[parameter.id]} change={value => {
            if (value === parameters[parameter.id]) return
            setParameters(current => ({ ...current, [parameter.id]: value }))
            if (timing) { setTime(0); setRunning(false) }
          }} />)}
        {selected !== 'S1' && element.controls.length === 0 && <p>{t("There are no adjustable parameters on this component.")}</p>}</details>
        <div className="bench-result"><strong>{t("What’s happening?")}</strong><p>{t(result.explanation)}</p>{result.equivalent !== undefined && <p>{t("Resistor network:")} <strong>{measure(result.equivalent, 'Ω')}</strong></p>}</div>
        {result.metrics.length > 0 && <dl className="readings model-metrics">{result.metrics.map(metric => <div key={metric.label}><dt>{t(metric.label)}</dt><dd>{measure(metric.value, metric.unit)}</dd></div>)}</dl>}
      </aside>
    </div>
    <div id={panelId + 'analysis'} hidden={!panels.analysis}>
      <div className="bench-tabs" role="group" aria-label={t('Analysis view')}>{analysisTabs.map(name => <button key={name} type="button" aria-pressed={tab === name} onClick={() => setTab(name)}>{t(name)}</button>)}</div>
      <div className="analysis-panel">{tab === 'Waveforms' ? <Waveform circuit={circuit} parameters={parameters} time={time} closed={closed} /> : tab === 'Measurements' ? <div className="table-wrap"><table><thead><tr><th>{t("Element")}</th><th>{t("Voltage")}</th><th>{t("Current")}</th><th>{t("State")}</th></tr></thead><tbody>{circuit.elements.map(item => <tr key={item.id}><th>{item.id} · {t(item.label)}</th><td>{measure(result.readings[item.id].voltage, 'V')}</td><td>{measure(result.readings[item.id].current * 1000, 'mA')}</td><td>{t(result.readings[item.id].state ?? '—')}</td></tr>)}</tbody></table></div> : <div><p>{t(circuit.assumption)}</p><p>{t("Arrows show conventional current. Electrons in metal conductors drift in the opposite direction. The bench models fixed circuit examples.")}</p><a className="text-link" href={circuit.source} target="_blank" rel="noreferrer">{t("Technical reference")}</a></div>}</div>
      {tab === 'Model notes' && <FurtherReading context={'circuit:' + circuit.id}/>}
      {tab === 'Model notes' && relatedFormulas.length > 0 && <div className="analysis-panel"><h3>{t('Formula handbook')}</h3><ul>{relatedFormulas.map(item => <li key={item.id}><a className="text-link" href={'#/formulas/' + item.id}>{item.title[language]}</a></li>)}</ul></div>}
      {(circuit.id === 'nand' || circuit.id === 'xor') && <div className="analysis-panel"><TruthTable gate={circuit.id} a={parameters.a} b={parameters.b}/></div>}
    </div>
  </div>{children?.({ parameters, time, closed, result })}</>
}
export function Simulations({ circuit }: { circuit: Circuit }) {
  const { language, t } = useLanguage()
  const [selected, setSelected] = useState(circuit)
  const pickerId = useId()
  return <>
    <header className="workspace-header">
      <h1 className="workspace-heading">{t('Circuit simulations')}</h1>
      <TextLink href="#/circuit-analysis">{t('Circuit analysis')}</TextLink>
      <div className="circuit-picker">
        <label htmlFor={pickerId}>{t('Choose a circuit')}</label>
        <select id={pickerId} value={selected.id} onChange={event => {
          const next = circuits.find(item => item.id === event.target.value)
          if (next) setSelected(next)
        }}>
          {(Object.keys(subjects) as Subject[]).map(subject => <optgroup key={subject} label={subjects[subject][language]}>
            {circuits.filter(item => (item.subject ?? 'basic') === subject).map(item => <option key={item.id} value={item.id}>{t(item.title)}</option>)}
          </optgroup>)}
        </select>
      </div>
    </header>
    <Bench circuit={selected} key={selected.id}/>
  </>
}
