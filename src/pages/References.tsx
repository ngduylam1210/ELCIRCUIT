import { references, referencesFor } from '../data/references'
import { useLanguage } from '../i18n'
import { PageHeading, SectionTitle, TextLink } from '../ui'

const library = '#/references'

export function FurtherReading({ context }: { context: string }) {
  const { t } = useLanguage()
  const items = referencesFor(context)
  if (!items.length) return null
  return <section className="further-reading">
    <h3>{t('Further reading')}</h3>
    <ul>{items.map(item => <li key={item.id}><TextLink href={library + '/' + item.id}>{item.title}</TextLink></li>)}</ul>
  </section>
}

export function References({ id }: { id?: string }) {
  const { t, language } = useLanguage()
  const items = id ? references.filter(item => item.id === id) : references
  const current = id ? items[0] : undefined
  return <>
    <PageHeading
      title={current?.title ?? t('Reading library')}
      description={t('Find the recommended sections in your copy or visit the official source where available.')}
      icon="library"
      back={current ? { href: library, label: 'Reading library' } : { href: '#/explore', label: 'Explore' }} />
    {current ? <article className="card panel reading">
      <SectionTitle title={t('Suggested sections')} description={current.credit} />
      <p>{current.overview[language]}</p>
      <ul className="reference-sections">{current.readings.map(({ page, topic }) =>
        <li key={page}><strong>{t('PDF page {page}', { page })}</strong><span>{topic[language]}</span></li>)}</ul>
      <p className="small">{t('Page numbers follow the supplied PDF and may differ from the printed edition.')}</p>
      {current.source && <a className="text-link" href={current.source} target="_blank" rel="noreferrer">{t('Official source')}</a>}
    </article> : <div className="grid two">
      {items.map(item => <article className="card panel reference-card" key={item.id}>
        <h2><TextLink href={library + '/' + item.id}>{item.title}</TextLink></h2>
        {item.credit && <p className="small">{item.credit}</p>}
        <p>{item.overview[language]}</p>
      </article>)}
    </div>}
  </>
}
