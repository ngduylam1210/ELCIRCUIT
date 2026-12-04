import { createContext, useContext, useState, type ReactNode } from 'react'

type Kind = 'lesson' | 'experiment' | 'simulation'
type Activity = { kind: Kind; id: string; title: string; time: string }
export type LabRecord = { prediction: number; simulated: number; unit: string; seconds: number; parameters: Record<string, number>; closed: boolean; physical?: number }
type Save = { name: string; motion: boolean; activity: Activity[]; lab: Record<string, LabRecord> }

export const dayKey = (date = new Date()) => date.toLocaleDateString('en-CA')
const key = 'elcircuit.progress.v1'
const fresh = (): Save => ({ name: 'Explorer', motion: true, activity: [], lab: {} })

function load(): { data: Save; error: string } {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return { data: fresh(), error: '' }
    const value = JSON.parse(raw)
    if (typeof value.name !== 'string' || !Array.isArray(value.activity) || !value.lab || typeof value.motion !== 'boolean') throw new Error()
    return { data: value, error: '' }
  } catch {
    return { data: fresh(), error: 'Saved progress could not be loaded. This session starts with a new journal.' }
  }
}

function useSave() {
  const [session, setSession] = useState(load)
  const { data, error } = session
  function update(recipe: (current: Save) => Save) {
    setSession(current => {
      const next = recipe(current.data)
      if (next === current.data) return current
      try {
        localStorage.setItem(key, JSON.stringify(next))
        return { data: next, error: '' }
      } catch {
        return { data: next, error: 'Changes are available in this session. Browser storage is unavailable.' }
      }
    })
  }

  function record(kind: Kind, id: string, title: string, result?: LabRecord) {
    const time = new Date().toISOString()
    update(current => {
      const alreadyToday = current.activity.some(item => item.kind === kind && item.id === id && dayKey(new Date(item.time)) === dayKey())
      const activity = alreadyToday ? current.activity : [{ kind, id, title, time }, ...current.activity]
      if (activity === current.activity && !result) return current
      return { ...current, activity, lab: result ? { ...current.lab, [id]: result } : current.lab }
    })
  }

  const ids = (kind: Kind) => [...new Set(data.activity.filter(item => item.kind === kind).map(item => item.id))]
  const completed = ids('lesson')
  const labs = ids('experiment')
  const simulations = ids('simulation')
  const xp = completed.length * 25 + labs.length * 40 + simulations.length * 10
  return { ...data, error, completed, labs, simulations, xp, level: 1 + Math.floor(xp / 100), record,
    settings: (name: string, motion: boolean) => update(current => ({ ...current, name, motion })),
    reset: () => update(fresh) }
}

const Context = createContext<ReturnType<typeof useSave> | null>(null)
export function ProgressProvider({ children }: { children: ReactNode }) {
  const value = useSave()
  return <Context.Provider value={value}>{children}</Context.Provider>
}
export function useProgress() {
  const progress = useContext(Context)
  if (!progress) throw new Error('ProgressProvider is missing')
  return progress
}

export const missions = [
  { kind: 'lesson', title: 'Finish a lesson', detail: 'Read a field guide and answer its check.', href: '#/skills', icon: 'book', color: 'green' },
  { kind: 'simulation', title: 'Run a simulation', detail: 'Power up a circuit at the bench.', href: '#/simulations', icon: 'zap', color: 'amber' },
  { kind: 'experiment', title: 'Complete an experiment', detail: 'Make a prediction and capture a reading.', href: '#/practice', icon: 'flask', color: 'blue' },
] as const
export const badges = [
  { title: 'First Spark', description: 'Complete your first lesson.', icon: 'zap', color: 'amber', goal: 1, key: 'completed' },
  { title: 'Circuit Scout', description: 'Run three different simulations.', icon: 'compass', color: 'green', goal: 3, key: 'simulations' },
  { title: 'Bench Scientist', description: 'Log your first experiment.', icon: 'flask', color: 'blue', goal: 1, key: 'labs' },
  { title: 'Trailblazer', description: 'Complete six lessons.', icon: 'medal', color: 'violet', goal: 6, key: 'completed' },
  { title: 'Lab Veteran', description: 'Complete every practice experiment.', icon: 'trophy', color: 'rose', goal: 5, key: 'labs' },
  { title: 'Field Engineer', description: 'Complete all twelve lessons.', icon: 'award', color: 'green', goal: 12, key: 'completed' },
] as const
