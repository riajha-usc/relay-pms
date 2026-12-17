import { useState } from 'react'
import { Icon } from './icons'

export const TOUR_KEY = 'relay-tour-dismissed'
const KEY = TOUR_KEY
const STEPS: [string, string, string][] = [
  ['Open the Work Queue', 'Nine agents have already run. Each item says what they found, why it matters and what they propose.', '#queue'],
  ['Draft an appeal with AI', 'On a Denial Resolver item, click Draft with AI. Claude writes the letter; you review it.', '#queue'],
  ['Approve one item', 'Approve executes the action and logs it. Then check Insights to see the dollars protected.', '#insights'],
]

/** A short, dismissible walkthrough so a first-time viewer experiences the loop in a minute. */
export default function Tour() {
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem(KEY) === '1' } catch { return false } })
  const dismiss = () => { setHidden(true); try { localStorage.setItem(KEY, '1') } catch { /* ignore */ } }
  const show = () => { setHidden(false); try { localStorage.removeItem(KEY) } catch { /* ignore */ } }
  if (hidden)
    return (
      <div className="flex justify-end">
        <button onClick={show} className="inline-flex min-h-7 items-center gap-1 text-[13px] text-accent-text hover:underline"><Icon name="play" size={12} />Show the one-minute walkthrough</button>
      </div>
    )
  return (
    <section className="rounded-md border border-separator bg-cell p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-[15px] font-semibold text-label">Try the loop in one minute</div>
          <div className="text-[13px] text-label-2">Relay is a system of action. The fastest way to judge it is to run one action end to end.</div>
        </div>
        <button onClick={dismiss} className="min-h-7 text-[13px] text-label-2 hover:text-label">Hide</button>
      </div>
      <ol className="mt-3 grid gap-3 sm:grid-cols-3">
        {STEPS.map(([title, body, href], i) => (
          <li key={title} className="flex gap-3 rounded-sm bg-fill p-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-fill text-[12px] font-semibold text-white">{i + 1}</span>
            <div className="min-w-0">
              <a href={href} className="inline-flex items-center gap-1 text-[15px] font-medium text-accent-text hover:underline">{title}<Icon name="play" size={12} /></a>
              <div className="text-[13px] text-label-2">{body}</div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
