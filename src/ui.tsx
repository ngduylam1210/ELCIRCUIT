import { useLanguage } from './i18n'
import { useEffect, useRef, type ReactNode } from 'react'
import { Activity, ArrowUpRight, Award, BookOpen, Check, ChevronLeft, ChevronRight, CircleHelp, Clock3, Compass, Cpu, Factory, FlaskConical, Globe2, House, LibraryBig, LockKeyhole, Map, Medal, Milestone, Search, Sprout, Target, TreePine, Trophy, UserRound, Waves, Zap } from 'lucide-react'
import { dayKey, missions, useProgress } from './state'

const icons = {
  activity: Activity, award: Award, book: BookOpen, check: Check, clock: Clock3, compass: Compass,
  chip: Cpu, factory: Factory, flask: FlaskConical, globe: Globe2, home: House, library: LibraryBig,
  lock: LockKeyhole, map: Map, medal: Medal, path: Milestone, search: Search, sprout: Sprout,
  target: Target, tree: TreePine, trophy: Trophy, user: UserRound, wave: Waves, zap: Zap,
}
export type IconName = keyof typeof icons
export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const Glyph = icons[name]
  return <Glyph size={size} strokeWidth={1.85} aria-hidden="true" />
}
export function Tile({ icon, color = 'green' }: { icon: IconName; color?: string }) {
  return <span className={'tile tone-' + color}><Icon name={icon} /></span>
}
export function LinkButton({ href, children, secondary = false }: { href: string; children: ReactNode; secondary?: boolean }) {
  return <a href={href} className={'button' + (secondary ? ' secondary' : '')}>{children}</a>
}
export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return <a className="text-link" href={href}>{children}<ArrowUpRight size={15} aria-hidden="true" /></a>
}
export function PageHeading({ title, description, icon, back }: { title: string; description: string; icon: IconName; back?: { href: string; label: string } }) {
  const { t } = useLanguage()
  return <header className="page-heading">{back && <a className="breadcrumb" href={back.href}><ChevronLeft size={17} />{t(back.label)}</a>}
    <div className="heading-line"><Tile icon={icon} /><div><h1>{title}</h1><p>{description}</p></div></div>
  </header>
}
export function SectionTitle({ title, description, link }: { title: string; description?: string; link?: { href: string; label: string } }) {
  return <div className="section-title"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{link && <SectionLink href={link.href} label={link.label}/>}</div>
}
function SectionLink({ href, label }: { href: string; label: string }) {
  const { t } = useLanguage()
  return <TextLink href={href}>{t(label)}</TextLink>
}
export function ProgressBar({ value, total, label }: { value: number; total: number; label: string }) {
  return <progress className="progress" value={value} max={total} aria-label={label} />
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty"><CircleHelp size={23} aria-hidden="true" /><p>{children}</p></div>
}
export function MissionList() {
  const { t } = useLanguage()
  const { activity } = useProgress()
  return <ul className="compact-list">{missions.map(mission => {
    const done = activity.some(item => item.kind === mission.kind && dayKey(new Date(item.time)) === dayKey())
    return <li key={mission.kind}><a href={mission.href} className="list-link"><Tile icon={done ? 'check' : mission.icon} color={done ? 'green' : mission.color} /><span><strong>{t(mission.title)}</strong><small>{done ? t("Completed today") : t(mission.detail)}</small></span><ChevronRight size={16} aria-hidden="true" /></a></li>
  })}</ul>
}
export function ConfirmDialog({ title, children, onConfirm, onClose }: { title: string; children: ReactNode; onConfirm: () => void; onClose: () => void }) {
  const { t } = useLanguage()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return <dialog className="dialog" ref={ref} onCancel={onClose} aria-labelledby="confirm-title"><h2 id="confirm-title">{title}</h2><p>{children}</p>
    <div className="actions"><button autoFocus className="button secondary" onClick={onClose}>{t("Cancel")}</button><button className="button danger" onClick={onConfirm}>{t("Reset progress")}</button></div></dialog>
}
