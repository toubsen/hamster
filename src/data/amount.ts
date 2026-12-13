/** Amounts: parsing quick-add input, step sizes, validation. Pure, no i18n. */
import type { UnitKey } from './types'
import { cleanName } from './queries'

export const UNIT_KEYS: readonly UnitKey[] = ['g', 'kg', 'ml', 'l', 'pack', 'bottle', 'jar', 'can']

export function isUnitKey(v: unknown): v is UnitKey {
  return typeof v === 'string' && (UNIT_KEYS as readonly string[]).includes(v)
}

export interface Amount {
  qty: number
  unit?: UnitKey
}

/** +/- step per unit. */
export function stepFor(unit: UnitKey | undefined): number {
  switch (unit) {
    case 'g':
    case 'ml':
      return 100
    case 'kg':
    case 'l':
      return 0.5
    default:
      return 1
  }
}

/** Apply one step; returns undefined when the amount drops to zero (= no amount). */
export function stepAmount(amount: Amount | undefined, dir: -1 | 1): Amount | undefined {
  const step = stepFor(amount?.unit)
  const next = Math.round(((amount?.qty ?? 0) + dir * step) * 1000) / 1000
  return next > 0 ? { qty: next, unit: amount?.unit } : undefined
}

const FACTOR: Partial<Record<UnitKey, { base: UnitKey; f: number }>> = {
  g: { base: 'g', f: 1 },
  kg: { base: 'g', f: 1000 },
  ml: { base: 'ml', f: 1 },
  l: { base: 'ml', f: 1000 },
}

/** Change the unit, converting g↔kg and ml↔l; other switches keep the number. */
export function changeUnit(amount: Amount | undefined, unit: UnitKey | undefined): Amount {
  const from = amount?.unit ? FACTOR[amount.unit] : undefined
  const to = unit ? FACTOR[unit] : undefined
  if (amount && from && to && from.base === to.base) {
    return { qty: Math.round(((amount.qty * from.f) / to.f) * 1000) / 1000, unit }
  }
  return { qty: amount?.qty ?? 1, unit }
}

/** Words (lowercase) recognised as units in typed input, EN + DE. */
const UNIT_ALIASES: Record<string, UnitKey | 'pcs'> = {
  g: 'g',
  gr: 'g',
  gramm: 'g',
  gram: 'g',
  grams: 'g',
  kg: 'kg',
  kilo: 'kg',
  ml: 'ml',
  l: 'l',
  ltr: 'l',
  liter: 'l',
  litre: 'l',
  liters: 'l',
  litres: 'l',
  pck: 'pack',
  'pck.': 'pack',
  packung: 'pack',
  packungen: 'pack',
  pack: 'pack',
  packs: 'pack',
  pk: 'pack',
  pkg: 'pack',
  fl: 'bottle',
  'fl.': 'bottle',
  flasche: 'bottle',
  flaschen: 'bottle',
  bottle: 'bottle',
  bottles: 'bottle',
  btl: 'bottle',
  glas: 'jar',
  gläser: 'jar',
  gl: 'jar',
  'gl.': 'jar',
  jar: 'jar',
  jars: 'jar',
  dose: 'can',
  dosen: 'can',
  can: 'can',
  cans: 'can',
  x: 'pcs',
  '×': 'pcs',
  stk: 'pcs',
  'stk.': 'pcs',
  stück: 'pcs',
  pcs: 'pcs',
  pc: 'pcs',
}

const NUM = String.raw`(\d+(?:[.,]\d+)?)`
const UNIT = String.raw`([^\s\d]+\.?)`
// "2 Milch", "2x Milch", "2 x Milch", "500g Mehl", "1,5 l Milch"
const LEADING = new RegExp(String.raw`^${NUM}\s*(?:${UNIT}\s+|(?=\s))\s*(.+)$`, 'iu')
// "Milch 2", "Mascarpone 4x", "Mehl 1 kg", "Milch x2"
const TRAILING = new RegExp(String.raw`^(.+?)\s+(?:${NUM}\s*${UNIT}?|[x×]\s*${NUM})$`, 'iu')

const toNum = (s: string) => Number(s.replace(',', '.'))

function unitOf(word: string | undefined): UnitKey | undefined | null {
  if (!word) return undefined
  const u = UNIT_ALIASES[word.toLowerCase()]
  if (!u) return null // not a unit word
  return u === 'pcs' ? undefined : u
}

/**
 * Split quick-add input into name and optional amount.
 * Unknown words after a number stay part of the name ("3 Musketiere").
 */
export function parseQuickAdd(input: string): { name: string; amount?: Amount } {
  const text = cleanName(input)
  const lead = LEADING.exec(text)
  if (lead) {
    const [, num, word, rest] = lead
    const unit = unitOf(word)
    const qty = toNum(num!)
    if (qty > 0 && unit !== null) return { name: cleanName(rest!), amount: { qty, unit } }
    if (qty > 0 && word && unit === null) {
      // number followed by a non-unit word: that word belongs to the name
      return { name: cleanName(`${word} ${rest}`), amount: { qty } }
    }
  }
  const trail = TRAILING.exec(text)
  if (trail) {
    const [, rest, num, word, xNum] = trail
    const qty = toNum((num ?? xNum)!)
    const unit = unitOf(word)
    if (qty > 0 && unit !== null) return { name: cleanName(rest!), amount: { qty, unit } }
  }
  return { name: text }
}
