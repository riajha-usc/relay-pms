import type { QueueItem, State } from '../types'
import type { Agent } from './types'
import { eligibilitySentinel } from './eligibility'
import { noShowGuard, waitlistBackfill } from './schedule'
import { arChaser, denialResolver } from './revenue'
import { credentialingWatchdog } from './credentialing'
import { printCapacityPlanner } from './production'
import { resinInventory, scanToClaim } from './scanInventory'

export const AGENTS: Agent[] = [
  printCapacityPlanner,
  scanToClaim,
  resinInventory,
  eligibilitySentinel,
  denialResolver,
  credentialingWatchdog,
  waitlistBackfill,
  noShowGuard,
  arChaser,
]

const RANK = { high: 0, medium: 1, low: 2 }

/**
 * Runs every agent over the current state and returns the work queue.
 * Items the user already approved or dismissed keep their status (matched by title).
 */
export function runAgents(state: State): QueueItem[] {
  const prior = new Map(state.queue.map((q) => [q.title, q]))
  const items: QueueItem[] = []
  let n = 0
  for (const agent of AGENTS) {
    for (const p of agent.run(state)) {
      const old = prior.get(p.title)
      items.push({
        ...p,
        id: old?.id ?? `q-${++n}-${agent.name.replace(/\s/g, '').toLowerCase()}`,
        status: old?.status ?? 'open',
        createdAt: old?.createdAt ?? state.today,
        draft: old?.draft,
      })
    }
  }
  // Keep decided items whose trigger has since cleared (e.g. an appealed claim) so history survives.
  const seen = new Set(items.map((i) => i.title))
  for (const old of state.queue) if (old.status !== 'open' && !seen.has(old.title)) items.push(old)
  return items.sort((a, b) => RANK[a.severity] - RANK[b.severity] || b.impact - a.impact)
}
