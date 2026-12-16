import type { Appointment, Printer, PrintJob, Procedure, Resin, Scan } from '../types'
import { int, rnd } from './random'

export const printers: Printer[] = [
  { id: 'prn-1', name: 'Pro 2 (Op 3)', model: 'Pro 2', locationId: 'loc-1', status: 'idle' },
  { id: 'prn-2', name: 'Midas (Lab)', model: 'Midas', locationId: 'loc-1', status: 'idle' },
  { id: 'prn-3', name: 'NanoPrint (Lab)', model: 'NanoPrint', locationId: 'loc-1', status: 'maintenance' },
  { id: 'prn-4', name: 'Pro 2 (Lakeside)', model: 'Pro 2', locationId: 'loc-2', status: 'idle' },
  { id: 'prn-5', name: 'Midas (Lakeside)', model: 'Midas', locationId: 'loc-2', status: 'idle' },
]

export const resins: Resin[] = [
  { id: 'res-crown', name: 'OnX Tough 2 (crown)', models: ['Pro 2', 'Midas'], mlOnHand: 420, mlReorderPoint: 500, costPerMl: 0.62, mlUsed30d: 1180 },
  { id: 'res-guard', name: 'Night Guard Flex', models: ['Pro 2', 'NanoPrint'], mlOnHand: 1600, mlReorderPoint: 600, costPerMl: 0.38, mlUsed30d: 760 },
  { id: 'res-guide', name: 'Surgical Guide 3', models: ['Pro 2', 'NanoPrint'], mlOnHand: 240, mlReorderPoint: 300, costPerMl: 0.45, mlUsed30d: 410 },
  { id: 'res-model', name: 'Die and Model 2', models: ['Pro 2', 'NanoPrint', 'Midas'], mlOnHand: 2900, mlReorderPoint: 800, costPerMl: 0.21, mlUsed30d: 1500 },
  { id: 'res-temp', name: 'Temporary Crown', models: ['Midas'], mlOnHand: 150, mlReorderPoint: 250, costPerMl: 0.58, mlUsed30d: 320 },
]

export const procedures: Procedure[] = [
  { cdt: 'D0120', name: 'Periodic exam', fee: 65, minutes: 20 },
  { cdt: 'D1110', name: 'Prophylaxis (adult)', fee: 115, minutes: 45 },
  { cdt: 'D0274', name: 'Bitewing x-rays', fee: 70, minutes: 15 },
  { cdt: 'D2392', name: 'Composite filling, 2 surfaces', fee: 240, minutes: 45 },
  { cdt: 'D2740', name: 'Same-day crown (printed)', fee: 1250, minutes: 90, print: { resinId: 'res-crown', model: 'Midas', printMinutes: 12, postMinutes: 25, ml: 9 } },
  { cdt: 'D2799', name: 'Provisional crown (printed)', fee: 320, minutes: 60, print: { resinId: 'res-temp', model: 'Midas', printMinutes: 10, postMinutes: 20, ml: 6 } },
  { cdt: 'D9944', name: 'Occlusal night guard (printed)', fee: 480, minutes: 40, print: { resinId: 'res-guard', model: 'Pro 2', printMinutes: 55, postMinutes: 35, ml: 28 } },
  { cdt: 'D6190', name: 'Implant surgical guide (printed)', fee: 395, minutes: 30, print: { resinId: 'res-guide', model: 'Pro 2', printMinutes: 48, postMinutes: 40, ml: 22 } },
  { cdt: 'D7140', name: 'Extraction', fee: 210, minutes: 40 },
  { cdt: 'D8090', name: 'Aligner consult', fee: 0, minutes: 30 },
]

const addMin = (hhmm: string, n: number) => {
  const [h, m] = hhmm.split(':').map(Number)
  const t = h * 60 + m + n
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}

/** One print job per print procedure. Most of today's are scheduled; a few earlier ones failed or are in post-processing. */
export function makePrintJobs(today: string, appts: Appointment[]): PrintJob[] {
  const byCdt = new Map(procedures.map((p) => [p.cdt, p]))
  const out: PrintJob[] = []
  for (const a of appts) {
    const proc = a.cdt ? byCdt.get(a.cdt) : undefined
    if (!proc?.print || a.status === 'cancelled') continue
    const candidates = printers.filter((p) => p.locationId === a.locationId && p.model === proc.print!.model && p.status !== 'maintenance')
    const printer = candidates[0] ?? printers.find((p) => p.model === proc.print!.model)!
    const past = a.date < today
    const r = rnd()
    const status = past ? (r < 0.07 ? 'failed' : 'done') : a.date === today && a.time < '10:00' ? (r < 0.5 ? 'post-processing' : 'printing') : 'queued'
    const job: PrintJob = {
      id: `pj-${out.length + 1}`, appointmentId: a.id, printerId: printer.id, resinId: proc.print.resinId, cdt: a.cdt!,
      start: addMin(a.time, 25), minutes: proc.print.printMinutes + proc.print.postMinutes, status, ml: proc.print.ml,
    }
    out.push(job)
    a.printJobId = job.id
  }
  return out
}

/** Intraoral scans captured on Foundation or ScanOS. Some recent ones are not yet attached to the chart. */
export function makeScans(today: string, appts: Appointment[]): Scan[] {
  const out: Scan[] = []
  for (const a of appts) {
    if (!a.cdt || !['D2740', 'D2799', 'D9944', 'D6190', 'D8090'].includes(a.cdt)) continue
    if (a.date > today || a.status === 'cancelled') continue
    const recent = a.date === today
    const scan: Scan = {
      id: `scan-${out.length + 1}`, patientId: a.patientId, appointmentId: a.id,
      device: rnd() < 0.6 ? 'Foundation' : 'ScanOS', capturedAt: `${a.date} ${addMin(a.time, int(5, 15))}`,
      attached: recent ? rnd() < 0.3 : true,
    }
    out.push(scan)
    a.scanId = scan.id
  }
  return out
}
