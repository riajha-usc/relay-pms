import { useEffect, useState } from 'react'
import { useStore } from './store'
import { cx } from './components/ui'
import { Icon } from './components/icons'
import { TOUR_KEY } from './components/Tour'
import Today from './pages/Today'
import Schedule from './pages/Schedule'
import Patients from './pages/Patients'
import Revenue from './pages/Revenue'
import Queue from './pages/Queue'
import Insights from './pages/Insights'
import Settings from './pages/Settings'
import Production from './pages/Production'
import Architecture from './pages/Architecture'

// Hash routing with plain #names so links survive the artifact host.
const ROUTES = [
  ['today', 'Today', Today],
  ['queue', 'Work Queue', Queue],
  ['schedule', 'Schedule', Schedule],
  ['patients', 'Patients', Patients],
  ['production', 'Production', Production],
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
const SHORT: Partial<Record<Route, string>> = { queue: 'Queue', architecture: 'How', production: 'Prod' }
const SIDEBAR_KEY = 'relay-sidebar'
const readCollapsed = () => { try { return localStorage.getItem(SIDEBAR_KEY) === 'collapsed' } catch { return false } }

export default function App() {
  const [route, setRoute] = useState<Route>(read)
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const { state, dispatch } = useStore()
  const open = state.queue.filter((q) => q.status === 'open').length
  useEffect(() => {
    const on = () => setRoute(read())
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  useEffect(() => { try { localStorage.setItem(SIDEBAR_KEY, collapsed ? 'collapsed' : 'open') } catch { /* ignore */ } }, [collapsed])
  const Page = ROUTES.find((r) => r[0] === route)![2]
  return (
    <div className="flex h-full">
      {/* Sidebar: light grouped style; the top-left toggle collapses it to an icon rail. */}
      <aside className={cx('flex shrink-0 flex-col border-r border-separator bg-grouped transition-[width] duration-200 ease-apple', collapsed ? 'w-[76px]' : 'w-[232px]')}>
        <div className={cx('flex items-center gap-3 pt-4 pb-2', collapsed ? 'justify-center px-2' : 'px-4')}>
          <button aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed} onClick={() => setCollapsed((c) => !c)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-label hover:bg-fill">
            <Icon name="menu" size={20} />
          </button>
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-[17px] font-semibold tracking-tight text-label">Relay</div>
              <div className="truncate text-[12px] text-label-2">Harbor Dental Group</div>
            </div>
          )}
        </div>
        <nav className={cx('flex-1 space-y-0.5', collapsed ? 'px-2' : 'px-3')}>
          {ROUTES.map(([id, label]) => (
            <a key={id} href={`#${id}`} aria-current={route === id ? 'page' : undefined} title={collapsed ? label : undefined}
              className={cx('relative flex rounded-sm transition-colors duration-200 ease-apple',
                collapsed ? 'min-h-14 flex-col items-center justify-center gap-1 px-1 text-[10px]' : 'min-h-8 items-center gap-2.5 px-3 text-[15px]',
                route === id ? 'bg-accent-tint font-medium text-accent-text' : 'text-label hover:bg-fill')}>
              <Icon name={id} size={collapsed ? 22 : 17} className={route === id ? 'text-accent' : 'text-label-2'} />
              <span className={collapsed ? 'leading-none' : 'flex-1'}>{collapsed ? SHORT[id] ?? label : label}</span>
              {id === 'queue' && open > 0 && (
                <span className={cx('rounded-full bg-accent-fill px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white', collapsed && 'absolute right-1.5 top-1 px-1 text-[9px]')}>{open}</span>
              )}
            </a>
          ))}
        </nav>
        {!collapsed && (
          <div className="px-5 py-4 text-[12px] text-label-3">
            Demo data · {state.today}
            <button className="ml-2 min-h-7 text-accent-text hover:underline" onClick={() => { try { localStorage.removeItem(TOUR_KEY) } catch { /* ignore */ } dispatch({ type: 'reset' }); location.hash = 'today' }}>Reset</button>
          </div>
        )}
      </aside>
      <main className="min-w-0 flex-1 overflow-y-auto p-6"><Page /></main>
    </div>
  )
}
