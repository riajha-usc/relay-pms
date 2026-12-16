export type ID = string

export interface Location { id: ID; name: string; city: string }

export interface Enrollment { payer: string; status: 'active' | 'pending' | 'expired'; expires: string }

export interface Provider {
  id: ID
  name: string
  specialty: string
  locationIds: ID[]
  npi: string
  licenseExpires: string
  deaExpires: string
  enrollments: Enrollment[]
}

export interface Patient {
  id: ID
  name: string
  dob: string
  phone: string
  email: string
  payer: string
  memberId: string
  balance: number
  noShowRisk: number // 0..1
  lastVisit: string
  preferredLocationId: ID
}

export type ApptStatus = 'scheduled' | 'confirmed' | 'checked-in' | 'completed' | 'no-show' | 'cancelled'
export type Eligibility = 'verified' | 'inactive' | 'unknown' | 'needs-auth'

export interface Appointment {
  id: ID
  patientId: ID
  providerId: ID
  locationId: ID
  date: string // YYYY-MM-DD
  time: string // HH:MM
  minutes: number
  type: string
  status: ApptStatus
  eligibility: Eligibility
  /** CDT procedure code for the planned treatment, when known. */
  cdt?: string
  /** Set when the procedure needs a chairside print (crown, night guard, surgical guide). */
  printJobId?: ID
  scanId?: ID
}

export type PrinterModel = 'NanoPrint' | 'Pro 2' | 'Midas'

export interface Printer {
  id: ID
  name: string
  model: PrinterModel
  locationId: ID
  status: 'idle' | 'printing' | 'maintenance'
}

export interface Resin {
  id: ID
  name: string
  models: PrinterModel[]
  mlOnHand: number
  mlReorderPoint: number
  costPerMl: number
  mlUsed30d: number
}

/** A chairside procedure. `print` describes the production step when one is required. */
export interface Procedure {
  cdt: string
  name: string
  fee: number
  minutes: number
  print?: { resinId: ID; model: PrinterModel; printMinutes: number; postMinutes: number; ml: number }
}

export type PrintStatus = 'queued' | 'printing' | 'post-processing' | 'done' | 'failed'

export interface PrintJob {
  id: ID
  appointmentId: ID
  printerId: ID
  resinId: ID
  cdt: string
  start: string // HH:MM
  minutes: number // print + wash/cure
  status: PrintStatus
  ml: number
}

export interface Scan {
  id: ID
  patientId: ID
  appointmentId: ID
  device: 'Foundation' | 'ScanOS'
  capturedAt: string
  attached: boolean
}

export type ClaimStatus = 'draft' | 'scrubbed' | 'submitted' | 'paid' | 'denied' | 'appealed'

export interface Claim {
  id: ID
  patientId: ID
  providerId: ID
  payer: string
  dos: string
  cdt: string
  amount: number
  materialCost: number
  paid: number
  status: ClaimStatus
  submitted?: string
  denialCode?: string
  denialReason?: string
}

export interface WaitlistEntry { id: ID; patientId: ID; providerId: ID; since: string }

export type Severity = 'high' | 'medium' | 'low'
export type QueueStatus = 'open' | 'approved' | 'dismissed'

export interface QueueItem {
  id: ID
  agent: string
  title: string
  rationale: string
  action: string
  severity: Severity
  impact: number // estimated dollars protected or recovered
  status: QueueStatus
  refs: { kind: 'appointment' | 'claim' | 'provider' | 'patient' | 'printer' | 'resin' | 'scan' | 'printJob'; id: ID }[]
  createdAt: string
  draft?: string
}

export interface EventLog { id: ID; at: string; actor: 'user' | 'agent'; text: string }

export interface State {
  today: string
  locations: Location[]
  providers: Provider[]
  patients: Patient[]
  appointments: Appointment[]
  claims: Claim[]
  waitlist: WaitlistEntry[]
  printers: Printer[]
  resins: Resin[]
  procedures: Procedure[]
  printJobs: PrintJob[]
  scans: Scan[]
  queue: QueueItem[]
  log: EventLog[]
}
