import { useEffect, useState } from 'react'
import { useStore } from './store'
import { cx } from './components/ui'
import { Icon } from './components/icons'
import Today from './pages/Today'
import Schedule from './pages/Schedule'
import Patients from './pages/Patients'
import Revenue from './pages/Revenue'
import Queue from './pages/Queue'
import Insights from './pages/Insights'
import Settings from './pages/Settings'
import Architecture from './pages/Architecture'

// Hash routing with plain #names so links survive the artifact host.
const ROUTES = [
  ['today', 'Today', Today],
  ['queue', 'Work Queue', Queue],
  ['schedule', 'Schedule', Schedule],
  ['patients', 'Patients', Patients],
  ['revenue', 'Revenue', Revenue],
  ['insights', 'Insights', Insights],
  ['practice', 'Practice', Settings],
  ['architecture', 'How It Works', Architecture],
] as const

type Route = (typeof ROUTES)[number][0]
const read = (): Route => {
  const h = location.hash.replace('#', '') as Route
  return ROUTES.some((r) => r[0] === h) ? h : 'today'
}

export default function App() {
  const [route, setRoute] = useState<Route>(read)
  const { state, dispatch } = useStore()
  const open = state.queue.filter((q) => q.status === 'open').length
  useEffect(() => {
    const on = () => setRoute(read())
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  const Page = ROUTES.find((r) => r[0] === route)![2]
  return (
    <div className="flex h-full">
      {/* macOS-style sidebar: light, translucent-feeling, selected row tinted with the accent. */}
      <aside className="flex w-[232px] shrink-0 flex-col border-r border-separator bg-grouped">
        <div className="px-5 pb-3 pt-6">
          <div className="text-[17px] font-semibold tracking-tight text-label">Relay</div>
          <div className="text-[13px] text-label-2">Harbor Medical Group</div>
        </div>
        <nav className="flex-1 space-y-0.5 px-3">
          {ROUTES.map(([id, label]) => (
            <a key={id} href={`#${id}`} aria-current={route === id ? 'page' : undefined}
              className={cx('flex min-h-8 items-center gap-2.5 rounded-sm px-3 text-[15px] transition-colors duration-200 ease-apple',
                route === id ? 'bg-accent-tint font-medium text-accent-text' : 'text-label hover:bg-fill')}>
              <Icon name={id} size={17} className={route === id ? 'text-accent' : 'text-label-2'} />
              <span className="flex-1">{label}</span>
              {id === 'queue' && open > 0 && <span className="rounded-full bg-accent-fill px-2 py-0.5 text-[11px] font-semibold text-white">{open}</span>}
            </a>
          ))}
        </nav>
        <div className="px-5 py-4 text-[12px] text-label-3">
          Demo data · {state.today}
          <button className="ml-2 min-h-7 text-accent-text hover:underline" onClick={() => dispatch({ type: 'reset' })}>Reset</button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 overflow-y-auto p-6"><Page /></main>
    </div>
  )
}
