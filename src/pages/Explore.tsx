import { useLanguage } from '../i18n'
import type { CSSProperties } from 'react'
import { ChevronRight } from 'lucide-react'
import { isUnlocked, lessonById, lessons, regions, type Lesson } from '../data/learning'
import { useProgress } from '../state'
import { Icon, LinkButton, PageHeading, ProgressBar, SectionTitle, Tile } from '../ui'
import { useState } from 'react'
import { FurtherReading } from './References'

type Region = typeof regions[number]
const coordinates = [[19, 31], [50, 33], [81, 32], [16, 72], [50, 78], [83, 72]]

function regionStatus(region: Region, completed: string[]) {
  const items = region.lessonIds.map(id => lessonById(id)!)
  const done = items.filter(item => completed.includes(item.id)).length
  return { done, locked: !items.some(item => isUnlocked(item, completed)), total: items.length }
}

export function RegionCard({ region }: { region: Region }) {
  const { t } = useLanguage()
  const { completed } = useProgress()
  const { done, total, locked } = regionStatus(region, completed)
  const index = regions.indexOf(region)
  return <a className="card region-card" href={'#/explore/' + region.id}>
    <span className={'region-art art-' + index}><span className="art-status"><Icon name={done === total ? 'check' : locked ? 'lock' : 'compass'} size={14} />{done === total ? t("Completed") : locked ? t("Locked") : t("Available")}</span></span>
    <div className="region-copy"><span className={'region-icon tone-' + region.color}><Icon name={region.icon} size={17} /></span><div><h3>{t(region.title)}</h3><p>{t(region.category)}</p></div><ChevronRight size={18} aria-hidden="true" /></div>
    <div className="region-progress"><ProgressBar value={done} total={total} label={t('{name} progress', { name: t(region.title) })} /><small>{t('{done}/{total} lessons', { done, total })}</small></div>
  </a>
}

export function Explore() {
  const { t } = useLanguage()
  const { completed } = useProgress()
  return <><PageHeading title={t("Explore the world")} description={t("Visit six engineering regions and follow the paths between them.")} icon="map" />
    <div className="map-card"><img src="/art/engineering-map.webp" alt={t("Illustrated island with forest, valley, city, power station, factory and dam")} />
      {regions.map((region, index) => {
        const { done, total, locked } = regionStatus(region, completed)
        return <a key={region.id} href={'#/explore/' + region.id} className="map-marker" style={{ '--x': coordinates[index][0] + '%', '--y': coordinates[index][1] + '%' } as CSSProperties} aria-label={t(region.title) + ', ' + t(locked ? 'locked' : done === total ? 'completed' : 'available')}><Icon name={locked ? 'lock' : done === total ? 'check' : region.icon} size={17} /><span>{t(region.title)}</span></a>
      })}
    </div>
    <SectionTitle title={t("Learning regions")} description={t("Complete the prerequisite lessons to open the next trails.")} link={{ href: '#/references', label: 'Reading library' }}/>
    <div className="grid three">{regions.map(region => <RegionCard region={region} key={region.id} />)}</div>
  </>
}

export function RegionPage({ region }: { region: Region }) {
  const { t } = useLanguage()
  const { completed } = useProgress()
  const { done, total } = regionStatus(region, completed)
  return <><PageHeading title={t(region.title)} description={t(region.description)} icon={region.icon} back={{ href: '#/explore', label: 'Explore' }} />
    <div className={'region-banner region-art art-' + regions.indexOf(region)} />
    <div className="card panel region-summary"><div><h2>{t(region.category)}</h2><p>{t('{done} of {total} lessons complete', { done, total })}</p></div><ProgressBar value={done} total={total} label={t("Region progress")} /></div>
    <div className="grid two">{region.lessonIds.map(id => <SkillCard lesson={lessonById(id)!} key={id} />)}</div>
    <FurtherReading context={'region:' + region.id}/>
  </>
}

function SkillCard({ lesson }: { lesson: Lesson }) {
  const { t } = useLanguage()
  const { completed } = useProgress()
  const done = completed.includes(lesson.id)
  const locked = !isUnlocked(lesson, completed)
  return <a className="card skill-card" href={'#/skills/' + lesson.id}><Tile icon={done ? 'check' : locked ? 'lock' : 'book'} color={locked ? 'stone' : 'green'} />
    <div><span className={'status ' + (locked ? 'tone-stone' : 'tone-green')}>{done ? t("Completed") : locked ? t("Locked") : t("Available")}</span><h3>{t(lesson.title)}</h3><p>{t(lesson.intro)}</p><small>{lesson.requires.length ? t('Requires {lessons}', { lessons: lesson.requires.map(id => t(lessonById(id)!.title)).join(', ') }) : t("No prerequisites")}</small></div><ChevronRight size={17} aria-hidden="true" /></a>
}

const tiers = [
  { name: 'Foundations', description: 'Understand charge, resistance and circuit topology.', ids: ['ohm', 'networks'] },
  { name: 'Circuit building blocks', description: 'Branch into analog signals, logic and power devices.', ids: ['divider', 'logic', 'diodes', 'capacitor', 'gates', 'mosfet'] },
  { name: 'Engineering systems', description: 'Combine signals, controls and energy fundamentals.', ids: ['sensors', 'power', 'control', 'distribution'] },
]
const positions: Record<string, [number, number]> = {
  ohm: [50, 8], networks: [50, 23], divider: [19, 39], logic: [50, 39], diodes: [81, 39],
  capacitor: [19, 55], gates: [50, 55], mosfet: [81, 55], sensors: [50, 71], power: [81, 71],
  control: [50, 87], distribution: [81, 87],
}
function SkillGraph({ completed }: { completed: string[] }) {
  const { t } = useLanguage()
  return <div className="tree-scroll"><div className="tree-graph" role="group" aria-label={t("Skill prerequisite graph")}>
    <svg className="tree-connections" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {lessons.flatMap(lesson => lesson.requires.map(requirement => {
        const [x1, y1] = positions[requirement]
        const [x2, y2] = positions[lesson.id]
        const middle = (y1 + y2) / 2
        return <path key={requirement + lesson.id} className={completed.includes(requirement) ? 'traversed' : ''} d={`M${x1} ${y1}V${middle}H${x2}V${y2}`} />
      }))}
    </svg>
    {lessons.map(lesson => {
      const done = completed.includes(lesson.id)
      const locked = !isUnlocked(lesson, completed)
      return <a key={lesson.id} href={'#/skills/' + lesson.id} className={'tree-node ' + (locked ? 'locked' : '')} style={{ '--x': positions[lesson.id][0] + '%', '--y': positions[lesson.id][1] + '%' } as CSSProperties} aria-label={t(lesson.title) + ', ' + t(done ? 'completed' : locked ? 'locked' : 'available')}>
        <Icon name={done ? 'check' : locked ? 'lock' : 'book'} size={16}/><span>{t(lesson.title)}</span>
      </a>
    })}
  </div></div>
}
export function Skills() {
  const { t } = useLanguage()
  const { completed } = useProgress()
  return <><PageHeading title={t("Skills Tree")} description={t("Develop connected skills, from your first circuit to engineering systems.")} icon="sprout" />
    <div className="card skills-banner"><div><h2>{t("Your learning path")}</h2><p>{t('{done} of {total} skills completed', { done: completed.length, total: lessons.length })}</p><ProgressBar value={completed.length} total={lessons.length} label={t("Skill progress")} /></div><img src="/art/field-station.webp" alt="" /></div>
    <SkillGraph completed={completed} />
    <div className="skill-tree">{tiers.map((tier, index) => <section className="skill-tier" key={tier.name}><div className="tier-marker"><span>{index + 1}</span></div><div className="tier-content"><SectionTitle title={t(tier.name)} description={t(tier.description)}/><div className="grid two">{tier.ids.map(id => <SkillCard lesson={lessonById(id)!} key={id}/>)}</div></div></section>)}</div>
  </>
}

export function LessonPage({ lesson }: { lesson: Lesson }) {
  const { t } = useLanguage()
  const { completed, record } = useProgress()
  const [choice, setChoice] = useState(-1)
  const [feedback, setFeedback] = useState('')
  const unlocked = isUnlocked(lesson, completed)
  const done = completed.includes(lesson.id)
  const region = regions.find(region => region.lessonIds.some(id => id === lesson.id))
  const candidate = lessons.find(item => item.requires.includes(lesson.id) && isUnlocked(item, completed) && !completed.includes(item.id))
  const next = candidate ? '#/skills/' + candidate.id : '#/skills'
  return <><PageHeading title={t(lesson.title)} description={t(region?.title ?? 'Field lesson') + ' · ' + t('{minutes} min', { minutes: lesson.minutes })} icon={unlocked ? 'book' : 'lock'} back={{ href: '#/skills', label: 'Skills Tree' }} />
    {!unlocked ? <section className="card panel reading"><h2>{t("Unlock this lesson")}</h2><p>{t("Complete these prerequisite lessons first.")}</p><ul>{lesson.requires.filter(id => !completed.includes(id)).map(id => <li key={id}><a className="text-link" href={'#/skills/' + id}>{t(lessonById(id)!.title)}</a></li>)}</ul></section>
    : <div className="grid lesson-columns"><article className="card panel reading"><h2>{t("Field guide")}</h2><p>{t(lesson.intro)}</p><h3>{t("How it works")}</h3><p>{t(lesson.principle)}</p><h3>{t("Worked example")}</h3><p>{t(lesson.example)}</p>{lesson.circuit && <LinkButton href={'#/simulations/' + lesson.circuit} secondary><Icon name="wave" size={17} /> {t("Try the circuit")}</LinkButton>}<FurtherReading context={'lesson:' + lesson.id}/></article>
      <section className="card panel"><h2>{t("Check your understanding")}</h2><form onSubmit={event => {
        event.preventDefault()
        if (choice !== lesson.answer) return setFeedback('Try again. Review the worked example and select another answer.')
        record('lesson', lesson.id, lesson.title)
        setFeedback('Correct. Lesson complete.')
      }}><fieldset className="quiz"><legend>{t(lesson.question)}</legend>{lesson.options.map((option, index) => <label key={option}><input type="radio" name="answer" checked={choice === index} onChange={() => { setChoice(index); setFeedback('') }} required />{t(option)}</label>)}</fieldset><button className="button" disabled={choice < 0}>{t("Check answer")}</button></form>
      <p role="status">{t(feedback || (done ? 'Lesson complete.' : ''))}</p>{done && <LinkButton href={next} secondary>{candidate ? t("Next lesson") : t("Back to Skills Tree")}</LinkButton>}</section></div>}
  </>
}
export const regionById = (id: string) => regions.find(region => region.id === id)
