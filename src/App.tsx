import { useEffect, useState } from 'react'
import { useStore } from './store'
import { cx } from './components/ui'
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
  ['queue', 'Work queue', Queue],
  ['schedule', 'Schedule', Schedule],
  ['patients', 'Patients', Patients],
  ['revenue', 'Revenue', Revenue],
  ['insights', 'Insights', Insights],
  ['practice', 'Practice', Settings],
  ['architecture', 'How it works', Architecture],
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
      <aside className="flex w-56 shrink-0 flex-col bg-slate-900 text-slate-200">
        <div className="px-5 py-5">
          <div className="text-lg font-bold tracking-tight text-white">Relay</div>
          <div className="text-[11px] text-slate-400">Harbor Medical Group</div>
        </div>
        <nav className="flex-1 space-y-0.5 px-3">
          {ROUTES.map(([id, label]) => (
            <a key={id} href={`#${id}`}
              className={cx('flex items-center justify-between rounded-lg px-3 py-2 text-sm hover:bg-slate-800', route === id && 'bg-slate-800 text-white')}>
              {label}
              {id === 'queue' && open > 0 && <span className="rounded-full bg-teal-500 px-2 text-[11px] font-semibold text-white">{open}</span>}
            </a>
          ))}
        </nav>
        <div className="px-5 py-4 text-[11px] text-slate-500">
          Demo data · {state.today}
          <button className="ml-2 underline hover:text-slate-300" onClick={() => dispatch({ type: 'reset' })}>reset</button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 overflow-y-auto p-6"><Page /></main>
    </div>
  )
}
