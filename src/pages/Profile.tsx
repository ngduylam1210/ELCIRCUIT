import { useLanguage } from '../i18n'
import { useState, type FormEvent } from 'react'
import { lessons, regions } from '../data/learning'
import { badges, useProgress } from '../state'
import { ConfirmDialog, Empty, Icon, MissionList, PageHeading, ProgressBar, SectionTitle, Tile } from '../ui'

export function Statistics() {
  const { t } = useLanguage()
  const { completed, labs, xp, level } = useProgress()
  return <div className="stat-grid"><div className="card stat"><Tile icon="book" /><div><strong>{completed.length}</strong><span>{t("Lessons finished")}</span></div></div><div className="card stat"><Tile icon="flask" color="blue"/><div><strong>{labs.length}</strong><span>{t("Experiments logged")}</span></div></div><div className="card stat"><Tile icon="zap" color="amber"/><div><strong>{xp} XP</strong><span>{t("Experience earned")}</span></div></div><div className="card stat"><Tile icon="medal" color="violet"/><div><strong>{t("Level")} {level}</strong><span>{t("Explorer rank")}</span></div></div></div>
}
export function BadgeCard({ badge }: { badge: typeof badges[number] }) {
  const { t } = useLanguage()
  const progress = useProgress()
  const value = Math.min(progress[badge.key].length, badge.goal)
  const earned = value === badge.goal
  return <div className="badge-card"><div className={'badge-icon tone-' + badge.color}><Icon name={badge.icon} size={28}/></div><div><h3>{t(badge.title)}</h3><p>{t(badge.description)}</p><small>{earned ? t("Earned") : value + ' / ' + badge.goal + ' · ' + t('Not yet earned')}</small><ProgressBar value={value} total={badge.goal} label={t('{name} progress', { name: t(badge.title) })} /></div></div>
}
export function ActivityList({ limit }: { limit?: number }) {
  const { t, language } = useLanguage()
  const { activity } = useProgress()
  const items = activity.slice(0, limit)
  const paths = { lesson: 'skills', experiment: 'practice', simulation: 'simulations' }
  if (!items.length) return <Empty>{t("Your lessons, simulations and experiments will appear here as you explore.")}</Empty>
  return <ul className="compact-list history">{items.map(item => <li key={item.kind + item.id + item.time}><a href={'#/' + paths[item.kind] + '/' + item.id} className="list-link"><Tile icon={item.kind === 'lesson' ? 'book' : item.kind === 'experiment' ? 'flask' : 'wave'}/><span><strong>{t(item.title)}</strong><small>{item.kind === 'simulation' ? t("Simulation run") : item.kind === 'lesson' ? t("Lesson completed") : t("Experiment logged")} · {new Date(item.time).toLocaleDateString(language === 'vi' ? 'vi-VN' : undefined)}</small></span></a></li>)}</ul>
}
export function Achievements() {
  const { t } = useLanguage()
  const progress = useProgress()
  const earned = badges.filter(badge => progress[badge.key].length >= badge.goal).length
  return <><PageHeading title={t("Achievements")} description={t("See the milestones you earned through lessons and experiments.")} icon="trophy" /><Statistics />
    <div className="grid lesson-columns"><section className="card panel"><SectionTitle title={t("Achievement badges")} description={t('{done} of {total} earned', { done: earned, total: badges.length })} /><div className="grid two">{badges.map(badge => <BadgeCard key={t(badge.title)} badge={badge}/>)}</div></section>
      <div className="stack"><section className="card panel"><SectionTitle title={t('Explorer level {level}', { level: progress.level })} /><p>{t('{xp} / 100 XP to the next level', { xp: progress.xp % 100 })}</p><ProgressBar value={progress.xp % 100} total={100} label={t("Experience toward next level")} /></section><section className="card panel"><SectionTitle title={t("Daily missions")} /><MissionList /></section></div></div>
  </>
}
export function Profile() {
  const { t } = useLanguage()
  const progress = useProgress()
  const [name, setName] = useState(progress.name)
  const [motion, setMotion] = useState(progress.motion)
  const [confirm, setConfirm] = useState(false)
  const [message, setMessage] = useState('')
  const courses = regions.filter(region => region.lessonIds.every(id => progress.completed.includes(id)))
  const earned = badges.filter(badge => progress[badge.key].length >= badge.goal)
  function save(event: FormEvent) {
    event.preventDefault()
    const displayName = name.trim().normalize('NFC') || 'Explorer'
    progress.settings(displayName, motion)
    setName(displayName)
    setMessage('Profile settings saved.')
  }
  return <><PageHeading title={t("My learning journal")} description={t("Your profile, field notes and learning history on this browser.")} icon="user" />
    <section className="card panel profile-banner"><div className="avatar"><Icon name="compass" size={42}/></div><div><h2>{progress.name === 'Explorer' ? t('Explorer') : progress.name}</h2><p>{t('Level {level} explorer', { level: progress.level })} · {progress.xp} XP</p></div></section><Statistics />
    <div className="grid lesson-columns"><div className="stack"><section className="card panel"><SectionTitle title={t("Skills and courses")} link={{ href: '#/skills', label: 'Skills Tree' }}/><p>{t('{done} of {total} skills completed', { done: progress.completed.length, total: lessons.length })}</p><ProgressBar value={progress.completed.length} total={lessons.length} label={t("Profile skill progress")} /><h3>{t("Completed courses")}</h3>{courses.length ? <ul>{courses.map(course => <li key={course.id}><a className="text-link" href={'#/explore/' + course.id}>{t(course.category)}</a></li>)}</ul> : <Empty>{t("Finish every lesson in a region to complete its course.")}</Empty>}</section>
      <section className="card panel"><SectionTitle title={t("Learning history")}/><ActivityList /></section></div>
      <div className="stack"><section className="card panel"><SectionTitle title={t("Achievements")} link={{ href: '#/achievements', label: 'View all' }}/>{earned.length ? earned.map(badge => <BadgeCard key={t(badge.title)} badge={badge}/>) : <Empty>{t("Earn your first badge by completing a lesson.")}</Empty>}</section>
      <section className="card panel"><h2>{t("Settings")}</h2><form onSubmit={save} className="settings-form"><label className="parameter"><span>{t("Display name")}</span><input maxLength={30} required value={name} onChange={e => setName(e.target.value)} /></label><label className="switch-label"><input type="checkbox" checked={motion} onChange={e => setMotion(e.target.checked)}/> {t("Animate current flow")}</label><button className="button">{t("Save settings")}</button></form><p role="status">{t(message)}</p><button className="button secondary danger-text" onClick={() => setConfirm(true)}>{t("Reset local progress")}</button></section></div></div>
    {confirm && <ConfirmDialog title={t("Reset your learning journal?")} onClose={() => setConfirm(false)} onConfirm={() => { progress.reset(); setName('Explorer'); setMotion(true); setConfirm(false); setMessage('Local learning journal reset.') }}>{t("This clears your local settings, learning history, badges and experiment records in this browser.")}</ConfirmDialog>}
  </>
}
