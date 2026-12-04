import { searchKey, useLanguage } from '../i18n'
import { useState } from 'react'
import { categories, parts, type Part } from '../data/components'
import { SymbolPreview } from '../simulation/Schematic'
import { Empty, Icon, LinkButton, PageHeading } from '../ui'
import { FurtherReading } from './References'
import { subjects } from '../data/subjects'
import type { Subject } from '../simulation/circuits'
function PartCard({ part }: { part: Part }) {
  const { t } = useLanguage()
  return <a className="card part-card" href={'#/components/' + part.id}>
    <div className={'part-art part-' + categories.indexOf(part.category)}><SymbolPreview kind={part.symbol}/></div>
    <div className="part-copy"><small>{t(part.category)}</small><h3>{t(part.name)}</h3><p>{t(part.summary)}</p></div>
  </a>
}
export function Components() {
  const { t, language } = useLanguage()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [subject, setSubject] = useState('')
  const normalized = searchKey(query)
  const matches = parts.filter(part => (!category || part.category === category) && (!subject || part.subjects?.includes(subject as Subject)) && [part.name, part.category, part.summary, part.applications, part.id].some(text => searchKey(text + ' ' + t(text)).includes(normalized)))
  return <><PageHeading title={t("Component library")} description={t("Open the field journal to investigate symbols, pinouts and operating states.")} icon="library" />
    <div className="filter-row"><label className="search"><Icon name="search" size={18}/><input type="search" placeholder={t("Search components…")} aria-label={t("Search components")} value={query} onChange={e => setQuery(e.target.value)} /></label><div className="select-label"><label htmlFor="component-category">{t("Category")}</label><select id="component-category" value={category} onChange={e => setCategory(e.target.value)}><option value="">{t("All categories")}</option>{categories.map(item => <option key={item} value={item}>{t(item)}</option>)}</select></div><p className="muted" role="status">{matches.length} {matches.length === 1 ? t("component") : t("components")}</p></div>
    <div className="filter-row"><div className="select-label"><label htmlFor="component-subject">{t('Subject')}</label><select id="component-subject" value={subject} onChange={event => setSubject(event.target.value)}><option value="">{t('All subjects')}</option>{Object.entries(subjects).map(([id, title]) => <option value={id} key={id}>{title[language]}</option>)}</select></div></div>
    {matches.length ? <div className="grid four">{matches.map(part => <PartCard part={part} key={part.id}/>)}</div> : <Empty>{t("No components match. Try another name or choose a different category.")}</Empty>}
  </>
}
export function ComponentDetail({ part }: { part: Part }) {
  const { t } = useLanguage()
  const detail = [['Working principle', part.principle], ['Operating states', part.states], ['Typical applications', part.applications], ['Example circuit', part.example]]
  return <><PageHeading title={t(part.name)} description={t(part.summary)} icon="chip" back={{ href: '#/components', label: 'Component library' }} />
    <div className="grid lesson-columns"><article className="card panel reading"><h2>{t("Field notes")}</h2>{detail.map(([name, text]) => <section key={name}><h3>{t(name)}</h3><p>{t(text)}</p></section>)}{part.circuit && <LinkButton href={'#/simulations/' + part.circuit}><Icon name="wave" size={18}/> {t("Open example simulation")}</LinkButton>}</article>
      <aside className="card panel"><div className={'part-art large part-' + categories.indexOf(part.category)}><SymbolPreview kind={part.symbol}/></div><h3>{t("Circuit symbol and pins")}</h3><p>{t(part.pins)}</p><h3>{t("Electrical parameters")}</h3><p>{t(part.parameters)}</p><small className="muted">{t("Values marked as examples are for illustration. Use the specific device datasheet for ratings and pin order.")}</small></aside></div>
    <FurtherReading context={'part:' + part.id}/>
    <section className="dashboard-section"><h2>{t("Related components")}</h2><div className="grid four">{parts.filter(item => part.related.includes(item.id)).map(item => <PartCard part={item} key={item.id}/>)}</div></section>
  </>
}
