import { LanguageProvider, searchKey, useLanguage } from './i18n'
import { StrictMode, useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { Menu, X } from 'lucide-react'
import { ProgressProvider, useProgress } from './state'
import { Icon, LinkButton, PageHeading, type IconName } from './ui'
import { Home } from './pages/Home'
import { Explore, LessonPage, RegionPage, regionById, Skills } from './pages/Explore'
import { ComponentDetail, Components } from './pages/Components'
import { Achievements, Profile } from './pages/Profile'
import { ExperimentPage, Practice } from './pages/Practice'
import { Simulations } from './simulation/Bench'
import { circuits } from './simulation/circuits'
import { lessonById, lessons, regions } from './data/learning'
import { parts } from './data/components'
import { experiments } from './data/practice'
import { referenceById, references } from './data/references'
import { References } from './pages/References'
import { Formulas } from './pages/Formulas'
import { CircuitAnalysis } from './pages/CircuitAnalysis'
import { formulas } from './data/formulas'
import './styles.css'

const navigation: { id: string; title: string; icon: IconName; group: string }[] = [
  { id: '', title: 'Home', icon: 'home', group: 'Discover' },
  { id: 'explore', title: 'Explore', icon: 'map', group: 'Discover' },
  { id: 'skills', title: 'Skills Tree', icon: 'sprout', group: 'Discover' },
  { id: 'components', title: 'Components', icon: 'chip', group: 'Workbench' },
  { id: 'formulas', title: 'Formula handbook', icon: 'book', group: 'Workbench' },
  { id: 'simulations', title: 'Simulations', icon: 'wave', group: 'Workbench' },
  { id: 'circuit-analysis', title: 'Circuit analysis', icon: 'chip', group: 'Workbench' },
  { id: 'practice', title: 'Practice Lab', icon: 'flask', group: 'Workbench' },
  { id: 'achievements', title: 'Achievements', icon: 'trophy', group: 'My journey' },
  { id: 'profile', title: 'Profile', icon: 'user', group: 'My journey' },
]
const searchItems: { title: string; vietnamese?: string; href: string; group: string }[] = [
  ...navigation.map(item => ({ title: item.title, href: '#/' + item.id, group: 'Navigation' })),
  ...regions.map(item => ({ title: item.title, href: '#/explore/' + item.id, group: 'Region' })),
  ...lessons.map(item => ({ title: item.title, href: '#/skills/' + item.id, group: 'Lesson' })),
  ...parts.map(item => ({ title: item.name, href: '#/components/' + item.id, group: 'Component' })),
  ...circuits.map(item => ({ title: item.title, href: '#/simulations/' + item.id, group: 'Simulation' })),
  ...experiments.map(item => ({ title: item.title, href: '#/practice/' + item.id, group: 'Experiment' })),
  { title: 'Reading library', href: '#/references', group: 'Navigation' },
  ...references.map(item => ({ title: item.title, href: '#/references/' + item.id, group: 'Reference' })),
  ...formulas.map(item => ({ title: item.title.en, vietnamese: item.title.vi, href: '#/formulas/' + item.id, group: 'Formula' })),
]
function SearchDialog({ onClose }: { onClose: () => void }) {
  const { language, t } = useLanguage()
  const [query, setQuery] = useState('')
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  const results = searchItems.filter(item => searchKey([item.title, item.group, t(item.title), t(item.group), item.vietnamese].join(' ')).includes(searchKey(query))).slice(0, 12)
  return <dialog ref={ref} onCancel={onClose} className="dialog search-dialog" aria-labelledby="search-title"><div className="card-top"><h2 id="search-title">{t("Search ELCIRCUIT")}</h2><button className="icon-button" type="button" aria-label={t("Close search")} onClick={onClose}><X size={20}/></button></div>
    <form onSubmit={event => { event.preventDefault(); if (results[0]) { location.hash = results[0].href; onClose() } }}><label className="search"><Icon name="search" size={19}/><input autoFocus type="search" aria-label={t("Search the site")} placeholder={t("Lessons, circuits, components…")} value={query} onChange={event => setQuery(event.target.value)}/></label></form>
    <ul className="compact-list search-results">{results.map(item => <li key={item.href}><a className="list-link" href={item.href} onClick={onClose}><strong>{language === 'vi' && item.vietnamese ? item.vietnamese : t(item.title)}</strong><small>{t(item.group)}</small></a></li>)}</ul>
    {!results.length && <p role="status">{t("No matching pages or topics.")}</p>}
  </dialog>
}
function RouteView({ section, id }: { section: string; id?: string }): ReactNode {
  const { t } = useLanguage()
  if (!section) return <Home />
  if (section === 'explore') { if (!id) return <Explore />; const region = regionById(id); if (region) return <RegionPage region={region}/> }
  if (section === 'skills') { if (!id) return <Skills />; const lesson = lessonById(id); if (lesson) return <LessonPage lesson={lesson}/> }
  if (section === 'components') { if (!id) return <Components />; const part = parts.find(item => item.id === id); if (part) return <ComponentDetail part={part}/> }
  if (section === 'simulations') { const circuit = id ? circuits.find(item => item.id === id) : circuits[0]; if (circuit) return <Simulations circuit={circuit}/> }
  if (section === 'circuit-analysis' && !id) return <CircuitAnalysis />
  if (section === 'practice') { if (!id) return <Practice />; const experiment = experiments.find(item => item.id === id); if (experiment) return <ExperimentPage experiment={experiment}/> }
  if (section === 'achievements' && !id) return <Achievements />
  if (section === 'profile' && !id) return <Profile />
  if (section === 'references' && (!id || referenceById(id))) return <References id={id} />
  if (section === 'formulas') { if (!id) return <Formulas />; const formula = formulas.find(item => item.id === id); if (formula) return <Formulas formula={formula}/> }
  return <><PageHeading title={t("Page not found")} description={t("This location isn’t on the learning map.")} icon="map" /><LinkButton href="#/">{t("Back to dashboard")}</LinkButton></>
}
function getRoute() { return location.hash.replace(/^#\/?/, '').replace(/\/$/, '') }

function App() {
  const { t, language, setLanguage } = useLanguage()
  const [route, setRoute] = useState(getRoute)
  const [mobileMenu, setMobileMenu] = useState(false)
  const [search, setSearch] = useState(false)
  const main = useRef<HTMLElement>(null)
  const focusRoute = useRef(false)
  const { xp, level, name, error } = useProgress()
  const [section, id, ...rest] = route.split('/')
  const pageTitle = section === 'references' ? 'Reading library' : navigation.find(item => item.id === section)?.title
  useEffect(() => {
    const changed = () => { focusRoute.current = true; setRoute(getRoute()); setMobileMenu(false) }
    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setSearch(value => !value) }
      if (event.key === 'Escape') setMobileMenu(false)
    }
    window.addEventListener('hashchange', changed)
    window.addEventListener('keydown', shortcut)
    return () => { window.removeEventListener('hashchange', changed); window.removeEventListener('keydown', shortcut) }
  }, [])
  useEffect(() => {
    document.title = t(pageTitle ?? 'Page not found') + ' · ELCIRCUIT'
  }, [pageTitle, t])
  useEffect(() => {
    window.scrollTo(0, 0)
    if (focusRoute.current) main.current?.focus({ preventScroll: true })
  }, [route])

  return <div className="app">
    <a className="skip-link" href="#main-content" onClick={event => { event.preventDefault(); main.current?.focus() }}>{t("Skip to content")}</a>
    {mobileMenu && <button className="menu-backdrop" aria-label={t("Close menu")} onClick={() => setMobileMenu(false)} />}
    <aside className={'sidebar' + (mobileMenu ? ' open' : '')} id="site-menu">
      <a className="brand" href="#/" onClick={() => setMobileMenu(false)}><span className="brand-mark"><Icon name="zap" size={24}/></span><span><strong>ELCIRCUIT</strong><small>{t("Engineering field guide")}</small></span></a>
      <nav aria-label={t("Main navigation")}>{[...new Set(navigation.map(item => item.group))].map(group => <div className="nav-group" key={group}><p>{t(group)}</p>{navigation.filter(item => item.group === group).map(item => <a key={item.id} className={item.id === section ? 'active' : ''} aria-current={item.id === section ? 'page' : undefined} href={'#/' + item.id} onClick={() => setMobileMenu(false)}><Icon name={item.icon} size={19}/>{t(item.title)}</a>)}</div>)}</nav>
      <a href="#/profile" className="sidebar-journal" onClick={() => setMobileMenu(false)}><span className="avatar"><Icon name="compass" size={19}/></span><span><strong>{name === 'Explorer' ? t('Explorer') : name}</strong><small>{t('Level {level} explorer', { level })}</small></span></a>
    </aside>
    <div className="app-body"><header className="topbar"><div className="topbar-start"><button type="button" className="icon-button menu-button" onClick={() => setMobileMenu(value => !value)} aria-expanded={mobileMenu} aria-controls="site-menu" aria-label={t("Toggle navigation")}><Menu size={23}/></button><span className="topbar-location">{t(pageTitle ?? 'ELCIRCUIT')}</span></div>
      <div className="topbar-actions"><select className="language-switch" value={language} onChange={event => setLanguage(event.target.value === 'en' ? 'en' : 'vi')} aria-label={t('Language')} title={t('Language')}><option value="vi" lang="vi">VI</option><option value="en" lang="en">EN</option></select><button type="button" className="global-search" aria-label={t("Search ELCIRCUIT")} onClick={() => setSearch(true)}><Icon name="search" size={18}/><span>{t("Search anything…")}</span><kbd>Ctrl K</kbd></button><a className="xp-pill" href="#/achievements"><Icon name="zap" size={17}/>{xp} XP</a><a className="avatar" href="#/profile" aria-label={t("My profile")}><Icon name="user" size={20}/></a></div>
    </header>
      <main className={'content' + (section === 'simulations' ? ' simulation-content' : '')} id="main-content" ref={main} tabIndex={-1}>{error && <p className="storage-error" role="status">{t(error)}</p>}<div key={route}><RouteView section={rest.length ? '404' : section} id={id}/></div><footer className="footer"><span><Icon name="zap" size={16}/> ELCIRCUIT</span><small>{t("Electrical & electronics learning")}</small></footer></main>
    </div>
    {search && <SearchDialog onClose={() => setSearch(false)}/>}
  </div>
}

createRoot(document.getElementById('root')!).render(<StrictMode><LanguageProvider><ProgressProvider><App /></ProgressProvider></LanguageProvider></StrictMode>)
