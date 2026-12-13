/**
 * Pure grouping / sorting logic. No storage, no React: easy to unit test and
 * unchanged when the collections move to a server in v2.
 */
import type { Item, ItemTag, Tag, TagSet } from './types'

export interface GroupEntry {
  item: Item
  /** The item's link to this group's tag (undefined in the "no tag" group). */
  link?: ItemTag
}

export interface Group {
  /** null = items without a tag in this tag set. */
  tag: Tag | null
  entries: GroupEntry[]
  /** Set by withSubgroups for long groups: the same entries, split further. */
  subgroups?: SubGroup[]
}

/** How long Home groups are split: not at all, by first letter, or by another tag set. */
export type SubgroupMode = 'none' | 'letter' | 'tagset'
export const SUBGROUP_MODES: readonly SubgroupMode[] = ['none', 'letter', 'tagset']
export const isSubgroupMode = (v: string): v is SubgroupMode =>
  (SUBGROUP_MODES as readonly string[]).includes(v)

/** Groups up to this many items stay unsplit: sub-headers would only add noise. */
export const SUBGROUP_MIN_ITEMS = 13

export interface SubGroup {
  key: string
  /** Letter or tag label; null = items without a tag in the sub-grouping tag set. */
  label: string | null
  entries: GroupEntry[]
}

const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true })

export const byLabel = (a: string, b: string) => collator.compare(a, b)

/** Tags in display order: sortOrder, then label. */
export function sortTags<T extends Pick<Tag, 'sortOrder' | 'label'>>(tags: Iterable<T>): T[] {
  return [...tags].sort((a, b) => a.sortOrder - b.sortOrder || byLabel(a.label, b.label))
}

export function findTagSet(tagSets: Iterable<TagSet>, key: string): TagSet | undefined {
  for (const ts of tagSets) if (ts.key === key) return ts
  return undefined
}

export interface GroupOptions {
  items: Iterable<Item>
  itemTags: Iterable<ItemTag>
  tags: Iterable<Tag>
  tagSetId: string | undefined
  /** Keep only items passing this filter. */
  filter?: (item: Item) => boolean
  /** Also return tags that have no (matching) items. Default false. */
  includeEmpty?: boolean
}

/**
 * Group items by the tags of one tag set.
 * Groups follow tag order; inside a group items are sorted by name (A–Z,
 * case- and accent-insensitive, so "Äpfel" sorts with A).
 * Items without a tag in the set end up in a trailing `tag: null` group
 * (only present when non-empty). An item linked to several tags of a
 * multi-valued set appears in each of those groups.
 */
export function groupByTag(opts: GroupOptions): Group[] {
  const { tagSetId, filter, includeEmpty = false } = opts
  const tags = sortTags([...opts.tags].filter((t) => t.tagSetId === tagSetId))
  const tagIds = new Set(tags.map((t) => t.id))

  const byTag = new Map<string, GroupEntry[]>()
  for (const t of tags) byTag.set(t.id, [])

  const linksByItem = new Map<string, ItemTag[]>()
  for (const link of opts.itemTags) {
    if (link.tagSetId !== tagSetId || !tagIds.has(link.tagId)) continue
    const list = linksByItem.get(link.itemId)
    if (list) list.push(link)
    else linksByItem.set(link.itemId, [link])
  }

  const untagged: GroupEntry[] = []
  for (const item of opts.items) {
    if (filter && !filter(item)) continue
    const links = linksByItem.get(item.id)
    if (!links?.length) {
      untagged.push({ item })
      continue
    }
    for (const link of links) byTag.get(link.tagId)!.push({ item, link })
  }

  const cmp = (a: GroupEntry, b: GroupEntry) => byLabel(a.item.name, b.item.name)

  const groups: Group[] = []
  for (const tag of tags) {
    const entries = byTag.get(tag.id)!.sort(cmp)
    if (entries.length || includeEmpty) groups.push({ tag, entries })
  }
  if (untagged.length) groups.push({ tag: null, entries: untagged.sort(cmp) })
  return groups
}

/** Index letter of a name: base letter without accents ("Äpfel" → "A"), "#" for non-letters. */
export function letterOf(name: string): string {
  const first = name.trim().normalize('NFD').replace(/\p{M}/gu, '').charAt(0)
  return /\p{L}/u.test(first) ? first.toLocaleUpperCase() : '#'
}

export interface SubgroupOptions {
  mode: SubgroupMode
  itemTags: Iterable<ItemTag>
  tags: Iterable<Tag>
  /** Tag set to split by in 'tagset' mode. */
  tagSetId: string | undefined
  /** Split only groups with at least this many entries. */
  minItems?: number
}

/**
 * Split long groups into sub-groups (A–Z letters, or another tag set in its
 * own order with untagged items last). Entries keep their A–Z order. A group
 * is left as is when it is short or would end up with a single sub-group.
 */
export function withSubgroups(groups: Group[], opts: SubgroupOptions): Group[] {
  const { mode, minItems = SUBGROUP_MIN_ITEMS } = opts
  if (mode === 'none') return groups
  const itemTags = [...opts.itemTags]
  const tags = [...opts.tags]
  return groups.map((g) => {
    if (g.entries.length < minItems) return g
    const subgroups = mode === 'letter' ? byLetter(g.entries) : byTagSet(g.entries)
    return subgroups.length > 1 ? { ...g, subgroups } : g
  })

  function byTagSet(entries: GroupEntry[]): SubGroup[] {
    const items = entries.map((e) => e.item)
    const inner = groupByTag({ items, itemTags, tags, tagSetId: opts.tagSetId })
    // keep the outer group's links on the entries
    const outer = new Map(entries.map((e) => [e.item.id, e]))
    return inner.map((sg) => ({
      key: sg.tag?.id ?? 'none',
      label: sg.tag?.label ?? null,
      entries: sg.entries.map((e) => outer.get(e.item.id)!),
    }))
  }
}

function byLetter(entries: GroupEntry[]): SubGroup[] {
  const byKey = new Map<string, SubGroup>()
  for (const e of entries) {
    const letter = letterOf(e.item.name)
    let sg = byKey.get(letter)
    if (!sg) byKey.set(letter, (sg = { key: letter, label: letter, entries: [] }))
    sg.entries.push(e)
  }
  return [...byKey.values()]
}

/** Name normalisation used for uniqueness: trimmed, single-spaced. */
export function cleanName(name: string): string {
  return name.trim().replace(/\s+/g, ' ')
}

/** Case-insensitive comparison key for names. */
export function nameKey(name: string): string {
  return cleanName(name).toLocaleLowerCase()
}

export function findByName(items: Iterable<Item>, name: string): Item | undefined {
  const key = nameKey(name)
  if (!key) return undefined
  for (const item of items) if (nameKey(item.name) === key) return item
  return undefined
}

/**
 * Autocomplete: case-insensitive matches, word-prefix matches first,
 * then other substring matches; each part alphabetical.
 */
export function matchItems(items: Iterable<Item>, query: string, limit = 6): Item[] {
  const q = nameKey(query)
  if (!q) return []
  const prefix: Item[] = []
  const inner: Item[] = []
  for (const item of items) {
    const n = nameKey(item.name)
    const idx = n.indexOf(q)
    if (idx < 0) continue
    if (idx === 0 || n[idx - 1] === ' ') prefix.push(item)
    else inner.push(item)
  }
  const sort = (a: Item, b: Item) => byLabel(a.name, b.name)
  return [...prefix.sort(sort), ...inner.sort(sort)].slice(0, limit)
}

/** Next free position at the end of a tag. */
export function nextPosition(itemTags: Iterable<ItemTag>, tagId: string): number {
  let max = -1
  for (const l of itemTags) if (l.tagId === tagId && l.position > max) max = l.position
  return max + 1
}

/**
 * Move one link up (-1) or down (+1) within an ordered list of links.
 * Returns the position changes to apply ({ id, position }); the whole list is
 * renumbered 0..n-1 so duplicate positions get resolved too.
 */
export function moveInList(
  ordered: ReadonlyArray<Pick<ItemTag, 'id' | 'position'>>,
  linkId: string,
  dir: -1 | 1,
): Array<{ id: string; position: number }> {
  const idx = ordered.findIndex((l) => l.id === linkId)
  const target = idx + dir
  if (idx < 0 || target < 0 || target >= ordered.length) return []
  const ids = ordered.map((l) => l.id)
  ;[ids[idx], ids[target]] = [ids[target]!, ids[idx]!]
  const changes: Array<{ id: string; position: number }> = []
  ids.forEach((id, position) => {
    const before = ordered.find((l) => l.id === id)!
    if (before.position !== position) changes.push({ id, position })
  })
  return changes
}

/** Remove TanStack DB virtual props ($key, $origin, …) before export/storage. */
export function plain<T extends object>(row: T): T {
  const out = {} as Record<string, unknown>
  for (const [k, v] of Object.entries(row)) if (!k.startsWith('$')) out[k] = v
  return out as T
}
