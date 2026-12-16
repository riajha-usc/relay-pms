import type { QueueItem, State } from '../types'

export type Proposal = Omit<QueueItem, 'id' | 'status' | 'createdAt'>

export interface Agent {
  name: string
  /** One-line description shown in the UI and docs. */
  purpose: string
  run(state: State): Proposal[]
}

export const money = (n: number) => `$${Math.round(n).toLocaleString()}`
