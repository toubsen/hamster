/**
 * All writes go through here. Each call mutates the collections synchronously
 * (optimistic, instant UI); persistence happens in the background.
 * Destructive actions return an `undo` function instead of asking to confirm.
 */
import {
  itemTagsCollection,
  itemsCollection,
  locationChecksCollection,
  replaceAllData,
  tagSetsCollection,
  tagsCollection,
} from './collections'
import { cleanName, findByName, moveInList, nextPosition, plain, sortTags } from './queries'
import type { Item, ItemTag, Snapshot, Tag } from './types'
import type { Amount } from './amount'
import { parseBackup, toBackup } from './backup'

export type Undo = () => void

// Writes still being persisted. Import waits for them so a late optimistic
// write cannot resurface on top of the imported data.
const pending = new Set<Promise<unknown>>()
function track<T extends { when(state: 'settled'): Promise<unknown> }>(tx: T): T {
  const p = tx.when('settled').catch((e: unknown) => console.error('Write failed', e))
  pending.add(p)
  void p.finally(() => pending.delete(p))
  return tx
}

/** Resolves when every write issued so far has been persisted. */
export async function settled(): Promise<void> {
  while (pending.size) await Promise.all(pending)
}

const now = () => new Date().toISOString()
const uuid = () => crypto.randomUUID()

const itemTagsOf = (itemId: string) =>
  [...itemTagsCollection.values()].filter((l) => l.itemId === itemId)

function patchItem(id: string, patch: Partial<Omit<Item, 'id'>>) {
  if (!itemsCollection.has(id)) return
  track(
    itemsCollection.update(id, (d) => {
      Object.assign(d, patch, { updatedAt: now() })
    }),
  )
}

/** Current data as plain rows (for export and import-undo). */
export function snapshot(): Snapshot {
  return {
    tagSets: [...tagSetsCollection.values()].map(plain),
    tags: [...tagsCollection.values()].map(plain),
    items: [...itemsCollection.values()].map(plain),
    itemTags: [...itemTagsCollection.values()].map(plain),
    locationChecks: [...locationChecksCollection.values()].map(plain),
  }
}

/** Insert rows for a whole snapshot (used for first-run seeding). */
export function insertSnapshot(s: Snapshot) {
  if (s.tagSets.length) track(tagSetsCollection.insert(s.tagSets))
  if (s.tags.length) track(tagsCollection.insert(s.tags))
  if (s.items.length) track(itemsCollection.insert(s.items))
  if (s.itemTags.length) track(itemTagsCollection.insert(s.itemTags))
  if (s.locationChecks.length) track(locationChecksCollection.insert(s.locationChecks))
}

// ---------------------------------------------------------------- items

export function setNeeded(id: string, needed: boolean) {
  patchItem(id, { needed })
}

export function toggleNeeded(id: string) {
  const item = itemsCollection.get(id)
  if (item) patchItem(id, { needed: !item.needed })
}

/** Set or clear (undefined) the amount to buy. */
export function setAmount(id: string, amount: Amount | undefined) {
  patchItem(id, { qty: amount?.qty, unit: amount?.unit })
}

/** Tick off in the store. Returns undo. */
export function markBought(id: string): Undo {
  const item = itemsCollection.get(id)
  if (!item) return () => {}
  const prev = { needed: item.needed, lastBought: item.lastBought }
  patchItem(id, { needed: false, lastBought: now() })
  return () => patchItem(id, prev)
}

/**
 * Quick add: an existing name (case-insensitive) is marked needed,
 * otherwise a new needed item is created.
 */
export function addOrNeed(
  rawName: string,
  amount?: Amount,
): { item: Item; created: boolean } | undefined {
  const name = cleanName(rawName)
  if (!name) return undefined
  const existing = findByName(itemsCollection.values(), name)
  // Without an amount the item keeps its sticky (usual) amount.
  const amountPatch = amount ? { qty: amount.qty, unit: amount.unit } : {}
  if (existing) {
    patchItem(existing.id, { needed: true, ...amountPatch })
    return { item: existing, created: false }
  }
  const item: Item = { id: uuid(), name, needed: true, ...amountPatch, updatedAt: now() }
  track(itemsCollection.insert(item))
  return { item, created: true }
}

export type RenameError = { kind: 'empty' } | { kind: 'exists'; name: string }

/** Returns an error (for the UI to phrase), or undefined on success. */
export function renameItem(id: string, rawName: string): RenameError | undefined {
  const name = cleanName(rawName)
  if (!name) return { kind: 'empty' }
  const clash = findByName(itemsCollection.values(), name)
  if (clash && clash.id !== id) return { kind: 'exists', name: clash.name }
  patchItem(id, { name })
  return undefined
}

/**
 * Set the item's tag within a single-valued tag set (null removes it).
 * A newly linked item goes to the end of the tag.
 */
export function setItemTag(itemId: string, tagSetId: string, tagId: string | null) {
  const current = itemTagsOf(itemId).filter((l) => l.tagSetId === tagSetId)
  if (tagId && current.length === 1 && current[0]!.tagId === tagId) return
  if (current.length) track(itemTagsCollection.delete(current.map((l) => l.id)))
  if (!tagId) return
  track(
    itemTagsCollection.insert({
      id: uuid(),
      itemId,
      tagId,
      tagSetId,
      position: nextPosition(itemTagsCollection.values(), tagId),
      updatedAt: now(),
    }),
  )
}

/** Move an item up (-1) or down (+1) inside one of its tags. */
export function moveItemInTag(itemId: string, tagId: string, dir: -1 | 1) {
  const links = [...itemTagsCollection.values()].filter((l) => l.tagId === tagId)
  const names = new Map<string, string>()
  for (const l of links) names.set(l.id, itemsCollection.get(l.itemId)?.name ?? '')
  links.sort((a, b) => a.position - b.position || (names.get(a.id)! < names.get(b.id)! ? -1 : 1))
  const link = links.find((l) => l.itemId === itemId)
  if (!link) return
  const t = now()
  for (const { id, position } of moveInList(links, link.id, dir)) {
    track(
      itemTagsCollection.update(id, (d) => {
        d.position = position
        d.updatedAt = t
      }),
    )
  }
}

/** Delete an item and its tag links. Returns undo. */
export function deleteItem(id: string): Undo {
  const item = itemsCollection.get(id)
  if (!item) return () => {}
  const saved = plain(item)
  const links = itemTagsOf(id).map(plain)
  if (links.length) track(itemTagsCollection.delete(links.map((l) => l.id)))
  track(itemsCollection.delete(id))
  return () => {
    if (!itemsCollection.has(saved.id)) track(itemsCollection.insert(saved))
    const missing = links.filter((l) => !itemTagsCollection.has(l.id))
    if (missing.length) track(itemTagsCollection.insert(missing))
  }
}

// ---------------------------------------------------------------- check mode

/** Finish checking a location: mark the missing items needed. Returns undo. */
export function completeCheck(locationTagId: string, missingItemIds: Iterable<string>): Undo {
  const prevNeeded = new Map<string, boolean>()
  for (const id of missingItemIds) {
    const item = itemsCollection.get(id)
    if (!item) continue
    prevNeeded.set(id, item.needed)
    if (!item.needed) patchItem(id, { needed: true })
  }
  const prevCheck = locationChecksCollection.get(locationTagId)
  const prev = prevCheck ? plain(prevCheck) : undefined
  const t = now()
  if (prev) {
    track(
      locationChecksCollection.update(locationTagId, (d) => {
        d.lastChecked = t
        d.updatedAt = t
      }),
    )
  } else {
    track(locationChecksCollection.insert({ tagId: locationTagId, lastChecked: t, updatedAt: t }))
  }
  return () => {
    for (const [id, needed] of prevNeeded) patchItem(id, { needed })
    if (prev) {
      track(
        locationChecksCollection.update(locationTagId, (d) => {
          d.lastChecked = prev.lastChecked
          d.updatedAt = now()
        }),
      )
    } else if (locationChecksCollection.has(locationTagId)) {
      track(locationChecksCollection.delete(locationTagId))
    }
  }
}

// ---------------------------------------------------------------- tags

export function addTag(tagSetId: string, rawLabel: string): Tag | undefined {
  const label = cleanName(rawLabel)
  if (!label) return undefined
  const siblings = [...tagsCollection.values()].filter((t) => t.tagSetId === tagSetId)
  const sortOrder = siblings.reduce((m, t) => Math.max(m, t.sortOrder), -1) + 1
  const tag: Tag = { id: uuid(), tagSetId, label, sortOrder, updatedAt: now() }
  track(tagsCollection.insert(tag))
  return tag
}

export function renameTag(id: string, rawLabel: string) {
  const label = cleanName(rawLabel)
  if (!label || !tagsCollection.has(id)) return
  track(
    tagsCollection.update(id, (d) => {
      d.label = label
      d.updatedAt = now()
    }),
  )
}

export function moveTag(id: string, dir: -1 | 1) {
  const tag = tagsCollection.get(id)
  if (!tag) return
  const ordered = sortTags([...tagsCollection.values()].filter((t) => t.tagSetId === tag.tagSetId))
  const changes = moveInList(
    ordered.map((t) => ({ id: t.id, position: t.sortOrder })),
    id,
    dir,
  )
  const t = now()
  for (const c of changes) {
    track(
      tagsCollection.update(c.id, (d) => {
        d.sortOrder = c.position
        d.updatedAt = t
      }),
    )
  }
}

/** Delete a tag with its item links and check record. Returns undo. */
export function deleteTag(id: string): Undo {
  const tag = tagsCollection.get(id)
  if (!tag) return () => {}
  const saved = plain(tag)
  const links: ItemTag[] = [...itemTagsCollection.values()].filter((l) => l.tagId === id).map(plain)
  const check = locationChecksCollection.get(id)
  const savedCheck = check ? plain(check) : undefined
  if (links.length) track(itemTagsCollection.delete(links.map((l) => l.id)))
  if (savedCheck) track(locationChecksCollection.delete(id))
  track(tagsCollection.delete(id))
  return () => {
    if (!tagsCollection.has(saved.id)) track(tagsCollection.insert(saved))
    const missing = links.filter((l) => !itemTagsCollection.has(l.id))
    if (missing.length) track(itemTagsCollection.insert(missing))
    if (savedCheck && !locationChecksCollection.has(id))
      track(locationChecksCollection.insert(savedCheck))
  }
}

// ---------------------------------------------------------------- import

/** Replace everything with an imported snapshot. Returns undo. */
export async function importSnapshot(s: Snapshot): Promise<Undo> {
  await settled()
  const before = snapshot()
  await replaceAllData(s)
  return () => {
    void settled().then(() => replaceAllData(before))
  }
}

/** Current data as a pretty-printed backup JSON string. */
export function exportJson(): string {
  return JSON.stringify(toBackup(snapshot()), null, 2)
}

/** Parse a backup file and replace everything. Throws on invalid files. Returns undo. */
export async function importJson(text: string): Promise<Undo> {
  return importSnapshot(parseBackup(text))
}
