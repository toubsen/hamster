import type { ItemTag, Snapshot, Tag, TagSet, TagSetUi } from './types'
import { isUnitKey } from './amount'
import deSeed from './seeds/de.json'
import enSeed from './seeds/en.json'

/** Human-friendly seed format (see seed.json). */
export interface SeedFile {
  tagSets: Array<{
    key: string
    label: string
    singleValued: boolean
    ui?: TagSetUi
    tags: string[]
  }>
  /** Extra keys are tag set keys mapping to a tag label, e.g. "department": "Dairy". */
  items: Array<
    { name: string; needed?: boolean; qty?: number; unit?: string } & Record<
      string,
      string | number | boolean | undefined
    >
  >
}

/** Example lists per language code (keep in sync with src/i18n). */
export const seeds: Record<string, SeedFile> = {
  en: enSeed as SeedFile,
  de: deSeed as SeedFile,
}

/** Expand a seed file into full rows with fresh UUIDs. */
export function buildSeed(
  seed: SeedFile,
  now = new Date().toISOString(),
  uuid: () => string = () => crypto.randomUUID(),
): Snapshot {
  const tagSets: TagSet[] = []
  const tags: Tag[] = []
  const tagIndex = new Map<string, Map<string, Tag>>() // setKey -> label -> tag
  const setByKey = new Map<string, TagSet>()

  seed.tagSets.forEach((s, i) => {
    const ts: TagSet = {
      id: uuid(),
      key: s.key,
      label: s.label,
      singleValued: s.singleValued,
      sortOrder: i,
      ui: s.ui ?? {},
      updatedAt: now,
    }
    tagSets.push(ts)
    setByKey.set(s.key, ts)
    const labels = new Map<string, Tag>()
    s.tags.forEach((label, j) => {
      const tag: Tag = { id: uuid(), tagSetId: ts.id, label, sortOrder: j, updatedAt: now }
      tags.push(tag)
      labels.set(label, tag)
    })
    tagIndex.set(s.key, labels)
  })

  const items: Snapshot['items'] = []
  const itemTags: ItemTag[] = []
  const nextPos = new Map<string, number>()
  for (const entry of seed.items) {
    if (entry.unit !== undefined && !isUnitKey(entry.unit)) {
      throw new Error(`Seed item "${entry.name}": unknown unit "${entry.unit}"`)
    }
    const item: Snapshot['items'][number] = {
      id: uuid(),
      name: entry.name,
      needed: entry.needed ?? false,
      ...(typeof entry.qty === 'number' && entry.qty > 0 ? { qty: entry.qty } : {}),
      ...(isUnitKey(entry.unit) ? { unit: entry.unit } : {}),
      updatedAt: now,
    }
    items.push(item)
    for (const [setKey, labels] of tagIndex) {
      const label = entry[setKey]
      if (typeof label !== 'string') continue
      const tag = labels.get(label)
      if (!tag) throw new Error(`Seed item "${entry.name}": unknown ${setKey} "${label}"`)
      const position = nextPos.get(tag.id) ?? 0
      nextPos.set(tag.id, position + 1)
      itemTags.push({
        id: uuid(),
        itemId: item.id,
        tagId: tag.id,
        tagSetId: setByKey.get(setKey)!.id,
        position,
        updatedAt: now,
      })
    }
  }

  return { tagSets, tags, items, itemTags, locationChecks: [] }
}
