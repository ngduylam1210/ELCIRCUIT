import { useLanguage } from '../i18n'
import { useState } from 'react'
import { experiments, type Experiment } from '../data/practice'
import { useProgress } from '../state'
import { Empty, Icon, LinkButton, PageHeading, Tile } from '../ui'
import { Bench, type BenchState } from '../simulation/Bench'
import { circuits, type Circuit } from '../simulation/circuits'
import { simulate } from '../simulation/engine'

export function Practice() {
  const { t } = useLanguage()
  const { labs } = useProgress()
  const [category, setCategory] = useState('')
  return <><PageHeading title={t("Practice laboratory")} description={t("Make a prediction, change a circuit and compare your result with the model.")} icon="flask" />
    <div className="filter-row"><div className="select-label"><label htmlFor="experiment-category">{t("Experiment category")}</label><select id="experiment-category" value={category} onChange={e => setCategory(e.target.value)}><option value="">{t("All categories")}</option>{[...new Set(experiments.map(experiment => experiment.category))].map(item => <option key={item} value={item}>{t(item)}</option>)}</select></div></div>
    <div className="grid three">{experiments.filter(item => !category || item.category === category).map(experiment => <article className="card panel experiment-card" key={experiment.id}><div className="card-top"><Tile icon="flask" color="blue"/><span className={'status ' + (labs.includes(experiment.id) ? 'tone-green' : 'tone-stone')}>{labs.includes(experiment.id) ? t("Completed") : t("Available")}</span></div><small>{t(experiment.category)} · {t(experiment.time)}</small><h2>{t(experiment.title)}</h2><p>{t(experiment.task)}</p><LinkButton href={'#/practice/' + experiment.id} secondary>{t("Open experiment")}</LinkButton></article>)}</div></>
}
function Measurement({ experiment, state, circuit }: { experiment: Experiment; state: BenchState; circuit: Circuit }) {
  const { t, measure } = useLanguage()
  const { lab, record } = useProgress()
  const [prediction, setPrediction] = useState('')
  const [physical, setPhysical] = useState('')
  const [sample, setSample] = useState<Pick<BenchState, 'parameters' | 'time' | 'closed'> & { value: number }>()
  const [message, setMessage] = useState('')
  const saved = lab[experiment.id]
  function capture() {
    const time = experiment.at === undefined ? state.time : experiment.at / state.parameters.frequency
    const reading = simulate(circuit, state.parameters, time, state.closed)
    const value = reading[experiment.measure] ?? 0
    setSample({ parameters: state.parameters, time, closed: state.closed, value: experiment.measure === 'current' ? value * 1000 : value })
    setMessage('')
  }
  return <section className="card panel dashboard-section"><h2>{t("Measurement log")}</h2><p>{t(experiment.task)} {t("Use the same settings for your prediction and simulator reading.")}</p>
    <form className="measurement-form" onSubmit={event => {
      event.preventDefault()
      if (!sample || !prediction.trim() || !Number.isFinite(Number(prediction)) || (physical.trim() && !Number.isFinite(Number(physical)))) return
      record('experiment', experiment.id, experiment.title, { prediction: Number(prediction), simulated: sample.value, unit: experiment.unit, seconds: sample.time, parameters: sample.parameters, closed: sample.closed, ...(physical.trim() ? { physical: Number(physical) } : {}) })
      setMessage('Experiment saved. Compare your theoretical prediction with the simulated reading below.')
    }}>
      <label className="parameter"><span>{t('Theoretical prediction ({unit})', { unit: experiment.unit })}</span><input required type="number" min="0" step="any" value={prediction} onChange={e => setPrediction(e.target.value)} /></label>
      <label className="parameter"><span>{t('Physical measurement ({unit}, optional)', { unit: experiment.unit })}</span><input type="number" min="0" step="any" value={physical} onChange={e => setPhysical(e.target.value)} /></label>
      <div className="actions"><button type="button" className="button secondary" onClick={capture}>{experiment.at === undefined ? t("Capture simulated reading") : t("Capture simulated peak")}</button><button className="button" disabled={!sample || !prediction.trim()}>{t("Save experiment")}</button></div>
    </form>
    {sample && <p className="capture" role="status">{t('Captured simulation reading: {value} at {time}.', { value: measure(sample.value, experiment.unit), time: measure(sample.time, 's') })} {sample.parameters !== state.parameters || sample.closed !== state.closed ? t("Circuit settings have changed since this capture.") : ''}</p>}
    <p role="status">{t(message)}</p>
    {saved ? <div className="result-summary"><h3>{t("Saved result")}</h3><dl className="measurement-results"><div><dt>{t("Theoretical prediction")}</dt><dd>{measure(saved.prediction, saved.unit)}</dd></div><div><dt>{t("Simulated reading")}</dt><dd>{measure(saved.simulated, saved.unit)}</dd></div><div><dt>{t("Absolute difference")}</dt><dd>{measure(Math.abs(saved.simulated - saved.prediction), saved.unit)}</dd></div><div><dt>{t("Physical measurement")}</dt><dd>{saved.physical === undefined ? t("No physical reading entered") : measure(saved.physical, saved.unit)}</dd></div></dl>
      <details><summary>{t("Captured settings")}</summary><ul>{circuit.parameters.map(parameter => <li key={parameter.id}>{t(parameter.label)} — {measure(saved.parameters[parameter.id], parameter.unit)}</li>)}<li>{t("Capture time —")} {measure(saved.seconds, 's')}</li>{circuit.id === 'series' && <li>{t("Switch —")} {saved.closed ? t("Closed") : t("Open")}</li>}</ul></details></div> : <Empty>{t("Save a prediction and a simulated reading to complete this experiment.")}</Empty>}
  </section>
}
export function ExperimentPage({ experiment }: { experiment: Experiment }) {
  const { t } = useLanguage()
  const circuit = circuits.find(item => item.id === experiment.id)!
  const { labs } = useProgress()
  return <><PageHeading title={t(experiment.title)} description={t(experiment.category) + ' · ' + t(experiment.time)} icon="flask" back={{ href: '#/practice', label: 'Practice lab' }} />
    <section className="card panel instructions"><div className="card-top"><h2>{t("Procedure")}</h2><span className={'status ' + (labs.includes(experiment.id) ? 'tone-green' : 'tone-stone')}><Icon name={labs.includes(experiment.id) ? 'check' : 'flask'} size={14}/>{labs.includes(experiment.id) ? t("Completed") : t("In progress")}</span></div><ol>{experiment.instructions.map(step => <li key={step}>{t(step)}</li>)}</ol><p><strong>{t("Expected observation.")}</strong> {t(experiment.expected)}</p></section>
    <Bench circuit={circuit} key={experiment.id}>{state => <Measurement experiment={experiment} state={state} circuit={circuit} />}</Bench></>
}
