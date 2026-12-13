/** Read-side React hooks. Components use these, never the collections directly. */
import { useMemo } from 'react'
import { useLiveQuery } from '@tanstack/react-db'
import {
  itemTagsCollection,
  itemsCollection,
  locationChecksCollection,
  tagSetsCollection,
  tagsCollection,
} from './collections'
import { findTagSet, groupByTag, sortTags, type Group } from './queries'
import type { Item, ItemTag, LocationCheck, Tag, TagSet } from './types'

const EMPTY: never[] = []

export function useItems(): Item[] {
  return useLiveQuery({ query: (q) => q.from({ i: itemsCollection }) }).data ?? EMPTY
}
export function useItemTags(): ItemTag[] {
  return useLiveQuery({ query: (q) => q.from({ l: itemTagsCollection }) }).data ?? EMPTY
}
export function useTagSets(): TagSet[] {
  const data = useLiveQuery({ query: (q) => q.from({ s: tagSetsCollection }) }).data ?? EMPTY
  return useMemo(() => [...data].sort((a, b) => a.sortOrder - b.sortOrder), [data])
}
export function useAllTags(): Tag[] {
  return useLiveQuery({ query: (q) => q.from({ t: tagsCollection }) }).data ?? EMPTY
}
export function useLocationChecks(): Map<string, LocationCheck> {
  const data = useLiveQuery({ query: (q) => q.from({ c: locationChecksCollection }) }).data ?? EMPTY
  return useMemo(() => new Map(data.map((c) => [c.tagId, c])), [data])
}

export function useTagSet(key: string): TagSet | undefined {
  const sets = useTagSets()
  return useMemo(() => findTagSet(sets, key), [sets, key])
}

/** Tags of one tag set, in display order. */
export function useTags(tagSetId: string | undefined): Tag[] {
  const tags = useAllTags()
  return useMemo(() => sortTags(tags.filter((t) => t.tagSetId === tagSetId)), [tags, tagSetId])
}

/** Home: every item grouped by location (empty locations included). */
export function useHomeGroups(): Group[] {
  const items = useItems()
  const itemTags = useItemTags()
  const tags = useAllTags()
  const location = useTagSet('location')
  return useMemo(
    () => groupByTag({ items, itemTags, tags, tagSetId: location?.id, includeEmpty: true }),
    [items, itemTags, tags, location?.id],
  )
}

/** Shop: needed items grouped by department in route order. */
export function useShopGroups(): Group[] {
  const items = useItems()
  const itemTags = useItemTags()
  const tags = useAllTags()
  const department = useTagSet('department')
  return useMemo(
    () =>
      groupByTag({
        items,
        itemTags,
        tags,
        tagSetId: department?.id,
        filter: (i) => i.needed,
      }),
    [items, itemTags, tags, department?.id],
  )
}

/** The item's current tag id per tag set id. */
export function useItemTagMap(itemId: string | undefined): Map<string, ItemTag> {
  const itemTags = useItemTags()
  return useMemo(() => {
    const m = new Map<string, ItemTag>()
    for (const l of itemTags) if (l.itemId === itemId) m.set(l.tagSetId, l)
    return m
  }, [itemTags, itemId])
}
