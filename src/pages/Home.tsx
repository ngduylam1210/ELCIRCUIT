import { useLanguage } from '../i18n'
import { ChevronRight } from 'lucide-react'
import { experiments } from '../data/practice'
import { isUnlocked, lessons, regions } from '../data/learning'
import { badges, useProgress } from '../state'
import { Icon, LinkButton, MissionList, ProgressBar, SectionTitle, TextLink, Tile } from '../ui'
import { RegionCard } from './Explore'
import { ActivityList, BadgeCard, Statistics } from './Profile'

export function Home() {
  const { t } = useLanguage()
  const progress = useProgress()
  const next = lessons.find(lesson => isUnlocked(lesson, progress.completed) && !progress.completed.includes(lesson.id))
  const featured = regions.slice(0, 2)
  const highlight = badges.find(badge => progress[badge.key].length >= badge.goal) ?? badges[0]
  return <>
    <div className="home-heading"><div><p className="eyebrow"><Icon name="compass" size={15} /> {t("Engineering learning platform")}</p><h1>{t("Your learning dashboard")}</h1></div><a className="date-label" href="#/profile"><Icon name="path" size={16}/> {t("My learning journal")}</a></div>
    <div className="home-top">
      <section className="hero"><div className="hero-copy"><span className="hero-label"><Icon name="zap" size={14} /> {t("The engineering trail")}</span><h2>{t('Welcome, {name}.', { name: progress.name === 'Explorer' ? t('Explorer') : progress.name })}</h2><p>{t("Explore electronics, build intuition, and see what makes a circuit come alive.")}</p><div className="actions"><LinkButton href={next ? '#/skills/' + next.id : '#/skills'}><Icon name="book" size={18} /> {progress.completed.length === 0 ? t("Start learning") : next ? t("Continue learning") : t("Review skills")}</LinkButton><LinkButton href="#/explore" secondary><Icon name="map" size={18} /> {t("Explore the map")}</LinkButton></div></div></section>
      <section className="card daily-card"><div className="daily-heading"><Tile icon="target" color="amber" /><div><h2>{t("Daily missions")}</h2><p>{t("Small steps, steady progress.")}</p></div></div><MissionList /><TextLink href="#/achievements">{t("View achievements")}</TextLink></section>
    </div>
    <Statistics />
    <div className="home-middle">
      <section className="card continue-card"><Tile icon="book" /><div><p className="eyebrow">{t("Continue learning")}</p><h2>{t(next?.title ?? 'All field lessons complete')}</h2><p>{next ? t(regions.find(region => region.lessonIds.some(id => id === next.id))!.title) + ' · ' + t('{minutes} min', { minutes: next.minutes }) : t("Revisit the Skills Tree or take your learning to the bench.")}</p></div><LinkButton href={next ? '#/skills/' + next.id : '#/skills'} secondary>{next ? t("Open lesson") : t("Review skills")}</LinkButton></section>
      <section className="card panel progress-card"><div><h2>{t("Learning progress")}</h2><p>{t('{done} of {total} skills completed', { done: progress.completed.length, total: lessons.length })}</p></div><strong>{Math.round(progress.completed.length / lessons.length * 100)}%</strong><ProgressBar value={progress.completed.length} total={lessons.length} label={t("Overall skill progress")} /></section>
    </div>
    <section className="dashboard-section"><SectionTitle title={t("Explore learning regions")} description={t("Choose a trail through the world of electrical engineering.")} link={{ href: '#/explore', label: 'View world map' }} /><div className="grid three">{regions.map(region => <RegionCard region={region} key={region.id}/>)}</div></section>
    <div className="grid two dashboard-section"><section className="card panel"><SectionTitle title={t("Featured courses")} link={{ href: '#/explore', label: 'All regions' }} /><ul className="compact-list">{featured.map(region => <li key={region.id}><a href={'#/explore/' + region.id} className="list-link"><Tile icon={region.icon} color={region.color} /><span><strong>{t(region.category)}</strong><small>{t(region.description)}</small></span><ChevronRight size={16}/></a></li>)}</ul></section>
      <section className="card panel"><SectionTitle title={t("Recommended experiments")} link={{ href: '#/practice', label: 'Practice lab' }} /><ul className="compact-list">{experiments.slice(0, 3).map(experiment => <li key={experiment.id}><a className="list-link" href={'#/practice/' + experiment.id}><Tile icon="flask" color="blue"/><span><strong>{t(experiment.title)}</strong><small>{t(experiment.category)} · {t(experiment.time)}</small></span><ChevronRight size={16}/></a></li>)}</ul></section></div>
    <div className="grid two dashboard-section"><section className="card panel"><SectionTitle title={t("Recent activity")} link={{ href: '#/profile', label: 'View journal' }} /><ActivityList limit={4}/></section><section className="card panel"><SectionTitle title={t("Achievement highlight")} link={{ href: '#/achievements', label: 'All badges' }} /><BadgeCard badge={highlight}/></section></div>
  </>
}
