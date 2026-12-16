// Deterministic PRNG so every demo load shows the same practice.
export function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const rnd = mulberry32(20261217)
export const pick = <T,>(arr: T[]): T => arr[Math.floor(rnd() * arr.length)]
export const int = (lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1))

export const FIRST = ['Maya', 'Liam', 'Priya', 'Noah', 'Sofia', 'Ethan', 'Amara', 'Lucas', 'Hana', 'Mateo',
  'Zoe', 'Omar', 'Grace', 'Arjun', 'Lena', 'Diego', 'Nora', 'Kai', 'Isla', 'Theo', 'Ava', 'Rafael', 'Ines', 'Jonah']
export const LAST = ['Patel', 'Nguyen', 'Garcia', 'Okafor', 'Kim', 'Rossi', 'Haddad', 'Schmidt', 'Silva', 'Ahmed',
  'Brennan', 'Tanaka', 'Mensah', 'Novak', 'Reyes', 'Dubois', 'Ivanova', 'Osei', 'Larsen', 'Moreau']
export const PAYERS = ['Delta Dental', 'MetLife', 'Cigna Dental', 'Aetna Dental', 'Guardian', 'Medicaid', 'Humana Dental']

export function addDays(iso: string, n: number): string {
  const d = new Date(iso + 'T12:00:00')
  d.setDate(d.getDate() + n)
  return d.toISOString().slice(0, 10)
}
export const daysBetween = (a: string, b: string) =>
  Math.round((new Date(b + 'T12:00:00').getTime() - new Date(a + 'T12:00:00').getTime()) / 86400000)
