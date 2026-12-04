import { useId, useState } from 'react'
import type { Detection } from '../analysis/schema'
import { checkCircuit } from '../analysis/checks'
import { buildNetlist, type Variant } from '../analysis/netlist'
import { circuits, initialParameters, type Circuit } from '../simulation/circuits'
import { simulate, timeRange } from '../simulation/engine'
import { CircuitCanvas } from '../simulation/CircuitCanvas'
import { useLanguage } from '../i18n'

export function AnalysisResult({ detection, source }: { detection: Detection; source: 'text' | 'image' }) {
  const circuit = circuits.find(circuit => circuit.id === detection.circuitId)!
  const { t, measure } = useLanguage()
  const hintId = useId()
  const supplied = (id: string) => Object.hasOwn(detection.values, id)
  const startingValues = { ...initialParameters(circuit), ...detection.values }
  const [draft, setDraft] = useState(() => Object.fromEntries(Object.entries(startingValues).map(([id, value]) => [id, String(value)])))
  const [missing, setMissing] = useState(detection.observations.includes('missing-led-resistor') || detection.values.r1 === 0 && circuit.id === 'led')
  const [reversed, setReversed] = useState(detection.observations.includes('reversed-led'))
  const [target, setTarget] = useState(String(detection.targetMa ?? 10))
  const [rating, setRating] = useState(detection.resistorWatts === null ? '' : String(detection.resistorWatts))
  const [showOriginal, setShowOriginal] = useState(false)
  const [selected, select] = useState(circuit.elements[0].id)
  const [phase, setPhase] = useState(0)
  const invalid = circuit.parameters.filter(parameter => {
    if (missing && circuit.id === 'led' && parameter.id === 'r1') return false
    const number = Number(draft[parameter.id])
    return !draft[parameter.id]?.trim() || !Number.isFinite(number) || number < parameter.min ||
      number > parameter.max || Boolean(parameter.binary && number !== 0 && number !== 1)
  })
  const targetInvalid = circuit.id === 'led' && (!Number.isFinite(Number(target)) || Number(target) <= 0 || Number(target) > 1000)
  const ratingInvalid = rating !== '' && (!Number.isFinite(Number(rating)) || Number(rating) <= 0)
  const ready = !invalid.length && !targetInvalid && !ratingInvalid
  const original: Variant = {
    parameters: Object.fromEntries(circuit.parameters.map(parameter => [parameter.id, Number(draft[parameter.id])])),
    missingLedResistor: circuit.id === 'led' && missing,
    reversedLed: circuit.id === 'led' && reversed,
    resistorWatts: rating === '' ? null : Number(rating),
  }
  const report = ready ? checkCircuit(circuit, detection, original, Number(target)) : null
  const displayed = report && (showOriginal ? original : report.corrected)
  const supportedPreview = displayed && !displayed.missingLedResistor && !displayed.reversedLed
  const time = displayed && supportedPreview ? phase * timeRange(circuit, displayed.parameters) / 1000 : 0
  const sample = displayed && supportedPreview ? simulate(circuit, displayed.parameters, time) : null
  const activeReading = sample?.readings[selected]

  return <>
    <div className="card panel">
      <h2>{t('Matched topology')} · {t(circuit.title)}</h2>
      <p>{t(circuit.summary)}</p>
      <p>{t(source === 'image' ? 'Review the image transcription before using the generated circuit.' : 'The description was matched to a supported model. Review its assumptions and the values below.')}</p>
      {detection.note && <p>{detection.note}</p>}
      {source === 'image' && detection.review && <p className="analysis-alert">{t('Some image connections or values could not be confirmed.')}</p>}
      <details><summary>{t('Model assumptions')}</summary><p>{t(circuit.assumption)}</p><a className="text-link" href={circuit.source} target="_blank" rel="noreferrer">{t('Technical reference')}</a></details>
      <h3>{t('Parameters and ratings')}</h3>
      <div className="formula-inputs">
        {circuit.parameters.map(parameter => {
          const value = draft[parameter.id]
          const origin = value !== String(startingValues[parameter.id]) ? 'Edited' : supplied(parameter.id) ? 'Supplied' : 'Assumed'
          const label = t(parameter.label) + (parameter.unit ? ' (' + parameter.unit + ')' : '')
          return <label className="parameter analysis-parameter" key={parameter.id}>
            <span>{label}</span>
            {parameter.binary ? <select aria-label={label} value={value} onChange={event => setDraft({ ...draft, [parameter.id]: event.target.value })}>
              {!['0', '1'].includes(value) && <option value={value}>{value}</option>}
              <option value="0">0</option><option value="1">1</option>
            </select> : <input type="number" min={parameter.min} max={parameter.max} step="any" value={value}
              aria-label={label} aria-describedby={hintId + parameter.id} disabled={circuit.id === 'led' && parameter.id === 'r1' && missing}
              aria-invalid={invalid.includes(parameter)} onChange={event => setDraft({ ...draft, [parameter.id]: event.target.value })}/>}
            <small id={hintId + parameter.id}>{t(origin)} · {parameter.min}–{parameter.max}</small>
          </label>
        })}
        {circuit.id === 'led' && <label className="parameter">
          <span>{t('LED design target (mA)')}</span>
          <input type="number" min="0.001" max="1000" step="any" value={target} aria-label={t('LED design target (mA)')} aria-describedby={hintId + 'target'} aria-invalid={targetInvalid} onChange={event => setTarget(event.target.value)}/>
          <small id={hintId + 'target'}>{t('Design target, not the device rating')}</small>
        </label>}
        {circuit.parameters.some(parameter => parameter.id === 'r1') && <label className="parameter">
          <span>{t('R1 rating (W, optional)')}</span>
          <input type="number" min="0.001" step="any" value={rating} aria-invalid={ratingInvalid} onChange={event => setRating(event.target.value)}/>
        </label>}
      </div>
      {circuit.id === 'led' && <div className="actions analysis-options">
        <label className="switch-label"><input type="checkbox" checked={missing} onChange={event => setMissing(event.target.checked)}/>{t('Series resistor absent in the input')}</label>
        <label className="switch-label"><input type="checkbox" checked={reversed} onChange={event => setReversed(event.target.checked)}/>{t('LED reversed in the input')}</label>
      </div>}
      {!ready && <p role="alert" className="analysis-alert">{t('Correct the highlighted inputs before generating the circuit. Values outside the model range were kept for review.')}</p>}
    </div>

    {report && displayed && <>
      <div className="grid two">
        <section className="card panel">
          <h2>{t('Findings and checks')}</h2>
          {report.findings.length ? <ul className="analysis-list">{report.findings.map(item => <li key={item.id}>
            <strong className={'status ' + (item.level === 'warning' ? 'tone-amber' : 'tone-stone')}>{t(item.level === 'warning' ? 'Potential issue' : 'Verify')}</strong>
            <p>{t(item.text, item.values)}</p>
          </li>)}</ul> : <p>{t('No issue was flagged by the checks for this model. Verify the real component limits before building.')}</p>}
        </section>
        <section className="card panel">
          <h2>{t('Proposed changes')}</h2>
          {report.changes.length ? <ul className="analysis-list">{report.changes.map(change => <li key={change.id}><p>{t(change.text, change.values)}</p></li>)}</ul>
            : <p>{t('The checks did not support an automatic change. Use the model and the checks to guide a manual review.')}</p>}
        </section>
      </div>
      <section className="card panel">
        <div className="card-top"><h2>{t('Generated circuit')}</h2><div className="actions" role="group" aria-label={t('Circuit version')}>
          <button type="button" className={'button' + (showOriginal ? '' : ' secondary')} aria-pressed={showOriginal} onClick={() => setShowOriginal(true)}>{t('Interpreted input')}</button>
          <button type="button" className={'button' + (showOriginal ? ' secondary' : '')} aria-pressed={!showOriginal} onClick={() => setShowOriginal(false)}>{t('Suggested circuit')}</button>
        </div></div>
        {sample && <div className="bench analysis-preview">
          <CircuitCanvas circuit={circuit} result={sample} selected={selected} select={select} closed moving={false}
            gate={sample.control ?? displayed.parameters.gate} status={<span>{t('Model preview')} · {measure(time, 's', 5)}</span>}/>
          {circuit.timing && <label className="parameter analysis-time"><span>{t('Time in the model window')}</span>
            <input type="range" min="0" max="1000" value={phase} onChange={event => setPhase(Number(event.target.value))}/>
          </label>}
          {activeReading && <p className="small analysis-reading">{selected} · {t('Voltage')} {measure(activeReading.voltage, 'V')} · {t('Current')} {measure(activeReading.current * 1000, 'mA')}</p>}
          <p className="small analysis-reading">{t(sample.explanation)}</p>
          {sample.metrics.length > 0 && <ul className="analysis-metrics">{sample.metrics.map(metric => <li key={metric.label}>{t(metric.label)} <strong>{measure(metric.value, metric.unit)}</strong></li>)}</ul>}
        </div>}
        {!sample && <p className="analysis-alert">{t('The connection table shows the missing series resistor or reversed LED. Once corrected, the circuit can be previewed with the LED model.')}</p>}
        <Connections circuit={circuit} variant={displayed}/>
      </section>
    </>}
  </>
}

function Connections({ circuit, variant }: { circuit: Circuit; variant: Variant }) {
  const { t, measure } = useLanguage()
  const netlist = buildNetlist(circuit, variant)
  return <section className="analysis-connections">
    <h3>{t('Components and connections')}</h3>
    <div className="table-wrap"><table>
      <thead><tr><th scope="col">{t('Element')}</th><th scope="col">{t('Nodes')}</th><th scope="col">{t('Values')}</th></tr></thead>
      <tbody>{netlist.components.map(component => <tr key={component.id}>
        <th scope="row">{component.id} · {t(component.label)}</th>
        <td>{Object.entries(component.pins).map(([pin, net]) => pin + ' → ' + net).join(', ')}</td>
        <td>{component.values.map(value => t(value.label) + ' ' + measure(value.value, value.unit, 5).trim()).join(' · ') || '—'}</td>
      </tr>)}</tbody>
    </table></div>
    <p className="small">{t('Node 0 is the reference. Some ideal models omit supplies, package pins or loads.')}</p>
    <details><summary>{t('Structured netlist (JSON)')}</summary><pre>{JSON.stringify(netlist, null, 2)}</pre></details>
  </section>
}
