import type { Snapshot } from './types'
import { plain } from './queries'
import { isUnitKey } from './amount'

export const BACKUP_FORMAT = 'hamster-backup'
export const BACKUP_VERSION = 1

export interface Backup extends Snapshot {
  format: typeof BACKUP_FORMAT
  version: number
  exportedAt: string
}

export function toBackup(s: Snapshot, now = new Date().toISOString()): Backup {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: now,
    tagSets: s.tagSets.map(plain),
    tags: s.tags.map(plain),
    items: s.items.map(plain),
    itemTags: s.itemTags.map(plain),
    locationChecks: s.locationChecks.map(plain),
  }
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const str = (o: Record<string, unknown>, k: string) => typeof o[k] === 'string'

/** Parse and validate a backup file. Throws an Error with a readable message. */
export function parseBackup(text: string): Snapshot {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('Not a JSON file')
  }
  if (!isObj(data) || data.format !== BACKUP_FORMAT) throw new Error('Not a Hamster backup')
  if (data.version !== BACKUP_VERSION)
    throw new Error(`Unsupported backup version ${String(data.version)}`)

  const list = (key: keyof Snapshot, ok: (r: Record<string, unknown>) => boolean) => {
    const arr = data[key]
    if (!Array.isArray(arr)) throw new Error(`Backup is missing "${key}"`)
    arr.forEach((r, i) => {
      if (!isObj(r) || !ok(r)) throw new Error(`Invalid row ${i} in "${key}"`)
    })
    return arr.map((r) => plain(r as object))
  }
  const now = new Date().toISOString()
  const withUpdatedAt = <T extends object>(r: T) =>
    ({ updatedAt: now, ...r }) as T & { updatedAt: string }

  const snapshot = {
    tagSets: list('tagSets', (r) => str(r, 'id') && str(r, 'key') && str(r, 'label')).map((r) => ({
      singleValued: true,
      sortOrder: 0,
      ui: {},
      ...withUpdatedAt(r),
    })),
    tags: list('tags', (r) => str(r, 'id') && str(r, 'tagSetId') && str(r, 'label')).map((r) => ({
      sortOrder: 0,
      ...withUpdatedAt(r),
    })),
    items: list('items', (r) => str(r, 'id') && str(r, 'name')).map((r) => {
      const row = { needed: false, ...withUpdatedAt(r) } as Record<string, unknown>
      // drop malformed amounts instead of failing the import
      if (!(typeof row.qty === 'number' && row.qty > 0)) delete row.qty
      if (!isUnitKey(row.unit)) delete row.unit
      return row
    }),
    itemTags: list(
      'itemTags',
      (r) => str(r, 'id') && str(r, 'itemId') && str(r, 'tagId') && str(r, 'tagSetId'),
    ).map((r) => ({ position: 0, ...withUpdatedAt(r) })),
    locationChecks: list('locationChecks', (r) => str(r, 'tagId') && str(r, 'lastChecked')).map(
      withUpdatedAt,
    ),
  } as unknown as Snapshot

  // Drop links pointing at missing rows rather than failing the whole import.
  const itemIds = new Set(snapshot.items.map((i) => i.id))
  const tagIds = new Set(snapshot.tags.map((t) => t.id))
  snapshot.itemTags = snapshot.itemTags.filter((l) => itemIds.has(l.itemId) && tagIds.has(l.tagId))
  snapshot.locationChecks = snapshot.locationChecks.filter((c) => tagIds.has(c.tagId))
  return snapshot
}
