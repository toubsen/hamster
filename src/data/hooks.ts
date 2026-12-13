/** Read-side React hooks. Components use these, never the collections directly. */
import { useMemo } from 'react'
import { useLiveQuery } from '@tanstack/react-db'
import {
  itemTagsCollection,
  itemsCollection,
  tagSetsCollection,
  tagsCollection,
} from './collections'
import {
  findTagSet,
  groupByTag,
  sortTags,
  withSubgroups,
  type Group,
  type SubgroupMode,
} from './queries'
import type { Item, ItemTag, Tag, TagSet } from './types'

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
export function useTagSet(key: string): TagSet | undefined {
  const sets = useTagSets()
  return useMemo(() => findTagSet(sets, key), [sets, key])
}

/** Tags of one tag set, in display order. */
export function useTags(tagSetId: string | undefined): Tag[] {
  const tags = useAllTags()
  return useMemo(() => sortTags(tags.filter((t) => t.tagSetId === tagSetId)), [tags, tagSetId])
}

/**
 * Home: every item grouped by the given tag set, long groups optionally split
 * into sub-groups. Empty groups are kept for the tag set meant for Home
 * (locations), so a new list shows its places.
 */
export function useHomeGroups(
  groupBy: TagSet | undefined,
  subgroups: { mode: SubgroupMode; by: TagSet | undefined } = { mode: 'none', by: undefined },
): Group[] {
  const items = useItems()
  const itemTags = useItemTags()
  const tags = useAllTags()
  const includeEmpty = groupBy?.ui.groupsView === 'home'
  const { mode, by } = subgroups
  return useMemo(
    () =>
      withSubgroups(groupByTag({ items, itemTags, tags, tagSetId: groupBy?.id, includeEmpty }), {
        mode,
        itemTags,
        tags,
        tagSetId: by?.id,
      }),
    [items, itemTags, tags, groupBy?.id, includeEmpty, mode, by?.id],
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
