import { useState } from 'react'
import { formulas, type Formula } from '../data/formulas'
import { subjects } from '../data/subjects'
import { searchKey, useLanguage } from '../i18n'
import { circuits } from '../simulation/circuits'
import { Empty, LinkButton, PageHeading } from '../ui'

export function Formulas({ formula }: { formula?: Formula }) {
  const { language, t } = useLanguage()
  const [query, setQuery] = useState('')
  const [subject, setSubject] = useState('')
  const results = formulas.filter(item => (!subject || item.subject === subject) &&
    searchKey([item.id, item.title.en, item.title.vi, item.equation].join(' ')).includes(searchKey(query)))
  return <div className="formula-page">
    <PageHeading title={formula?.title[language] ?? t('Formula handbook')}
      description={formula ? subjects[formula.subject][language] : t('Browse laws and formulas by subject, then change the inputs in the worked examples.')}
      icon="book" back={formula ? { href: '#/formulas', label: 'Formula handbook' } : undefined}/>
    {formula ? <FormulaCalculator formula={formula} key={formula.id}/> : <>
      <div className="filter-row"><label className="parameter">{t('Search formulas')}<input type="search" value={query} onChange={e => setQuery(e.target.value)}/></label>
        <div className="parameter"><label htmlFor="formula-subject">{t('Subject')}</label><select id="formula-subject" value={subject} onChange={e => setSubject(e.target.value)}><option value="">{t('All subjects')}</option>
          {Object.entries(subjects).map(([id, title]) => <option key={id} value={id}>{title[language]}</option>)}
        </select></div></div>
      {results.length ? <div className="grid three">{results.map(item => <a className="card panel formula-card" key={item.id} href={'#/formulas/' + item.id} aria-labelledby={'formula-title-' + item.id}>
        <small>{subjects[item.subject][language]}</small><h2 id={'formula-title-' + item.id}>{item.title[language]}</h2><p className="formula-equation">{item.equation}</p>
      </a>)}</div> : <Empty>{t('No formulas match your search.')}</Empty>}
    </>}
  </div>
}

function FormulaCalculator({ formula }: { formula: Formula }) {
  const { language, t, measure } = useLanguage()
  const defaults = formula.inputs.map(field => String(field.initial))
  const [values, setValues] = useState(defaults)
  const numbers = values.map(Number)
  const valid = formula.inputs.every((field, i) => values[i].trim() !== '' && Number.isFinite(numbers[i]) &&
    numbers[i] >= field.min && numbers[i] <= field.max && (!field.integer || Number.isInteger(numbers[i])))
  const circuit = circuits.find(item => item.id === formula.circuit)
  return <article className="card panel">
    <p className="formula-equation">{formula.equation}</p>
    <p>{formula.note[language]}</p>
    <div className="formula-inputs">
      {formula.inputs.map((field, i) => <label className="parameter" key={field.symbol}>
        <span>{field.symbol}{field.unit && ' (' + field.unit + ')'}</span>
        <input type="number" min={field.min} max={field.max} step={field.integer ? 1 : 'any'} value={values[i]}
          onChange={event => setValues(current => current.map((value, index) => index === i ? event.target.value : value))}/>
      </label>)}
    </div>
    <output className="formula-result" aria-live="polite">{valid ? <>{formula.result} = {measure(formula.calculate(...numbers), formula.unit, 6).trim()}</> : t('Enter a valid value within the range for each input.')}</output>
    <div className="actions">
      <button className="button secondary" onClick={() => setValues(defaults)}>{t('Reset example')}</button>
      {circuit && <LinkButton href={'#/simulations/' + circuit.id}>{t(circuit.title)}</LinkButton>}
      {formula.source && <a className="text-link" href={formula.source} target="_blank" rel="noreferrer">{t('Technical reference')}</a>}
    </div>
  </article>
}
