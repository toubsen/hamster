import { describe, expect, it } from 'vitest'
import {
  cleanName,
  daysSince,
  findByName,
  groupByTag,
  lastCheckedLabel,
  matchItems,
  moveInList,
  nextPosition,
  plain,
  sortTags,
} from './queries'
import type { Item, ItemTag, Tag } from './types'

const T = '2026-01-01T00:00:00.000Z'
const item = (id: string, name: string, needed = false): Item => ({ id, name, needed, updatedAt: T })
const tag = (id: string, label: string, sortOrder: number, tagSetId = 'dept'): Tag => ({
  id,
  tagSetId,
  label,
  sortOrder,
  updatedAt: T,
})
const link = (itemId: string, tagId: string, position: number, tagSetId = 'dept'): ItemTag => ({
  id: `${itemId}-${tagId}`,
  itemId,
  tagId,
  tagSetId,
  position,
  updatedAt: T,
})

const names = (g: { entries: { item: Item }[] }) => g.entries.map((e) => e.item.name)

describe('sortTags', () => {
  it('orders by sortOrder, then label', () => {
    const r = sortTags([tag('a', 'Zeta', 1), tag('b', 'beta', 0), tag('c', 'Alpha', 1)])
    expect(r.map((t) => t.label)).toEqual(['beta', 'Alpha', 'Zeta'])
  })
})

describe('groupByTag', () => {
  const tags = [tag('dairy', 'Dairy', 2), tag('produce', 'Produce', 0), tag('bakery', 'Bakery', 1)]
  const items = [
    item('milk', 'Milk', true),
    item('butter', 'Butter', true),
    item('apples', 'Apples', true),
    item('bread', 'Bread', false),
    item('batteries', 'Batteries', true),
    item('zinc', 'zinc tape', true),
  ]
  const itemTags = [
    link('milk', 'dairy', 0),
    link('butter', 'dairy', 1),
    link('apples', 'produce', 0),
    link('bread', 'bakery', 0),
    // a link from another tag set must be ignored
    link('batteries', 'loc1', 0, 'location'),
  ]

  it('groups in tag (route) order and positions within a group', () => {
    const groups = groupByTag({ items, itemTags, tags, tagSetId: 'dept' })
    expect(groups.map((g) => g.tag?.label ?? null)).toEqual(['Produce', 'Bakery', 'Dairy', null])
    expect(names(groups[2]!)).toEqual(['Milk', 'Butter'])
  })

  it('puts untagged items last, alphabetically (case-insensitive)', () => {
    const groups = groupByTag({ items, itemTags, tags, tagSetId: 'dept' })
    const last = groups.at(-1)!
    expect(last.tag).toBeNull()
    expect(names(last)).toEqual(['Batteries', 'zinc tape'])
  })

  it('filters (shopping view: needed only) and hides empty groups', () => {
    const groups = groupByTag({ items, itemTags, tags, tagSetId: 'dept', filter: (i) => i.needed })
    expect(groups.map((g) => g.tag?.label ?? null)).toEqual(['Produce', 'Dairy', null])
  })

  it('keeps empty groups when includeEmpty is set (home view)', () => {
    const groups = groupByTag({
      items: [],
      itemTags: [],
      tags,
      tagSetId: 'dept',
      includeEmpty: true,
    })
    expect(groups.map((g) => g.tag!.label)).toEqual(['Produce', 'Bakery', 'Dairy'])
    expect(groups.every((g) => g.entries.length === 0)).toBe(true)
  })

  it('falls back to name order when positions tie', () => {
    const groups = groupByTag({
      items: [item('b', 'Banana'), item('a', 'apple')],
      itemTags: [link('b', 'produce', 0), link('a', 'produce', 0)],
      tags,
      tagSetId: 'dept',
    })
    expect(names(groups[0]!)).toEqual(['apple', 'Banana'])
  })

  it('treats links to deleted tags as untagged', () => {
    const groups = groupByTag({
      items: [item('x', 'X')],
      itemTags: [link('x', 'gone', 0)],
      tags,
      tagSetId: 'dept',
    })
    expect(groups).toHaveLength(1)
    expect(groups[0]!.tag).toBeNull()
  })

  it('without a tag set everything is untagged', () => {
    const groups = groupByTag({ items, itemTags, tags, tagSetId: undefined })
    expect(groups).toHaveLength(1)
    expect(groups[0]!.entries).toHaveLength(items.length)
  })
})

describe('names', () => {
  it('cleans and finds case-insensitively', () => {
    expect(cleanName('  Oat   milk ')).toBe('Oat milk')
    const items = [item('1', 'Oat milk')]
    expect(findByName(items, 'OAT  MILK')?.id).toBe('1')
    expect(findByName(items, '  ')).toBeUndefined()
  })

  it('autocomplete ranks word-prefix matches before inner matches', () => {
    const items = [item('1', 'Buttermilk'), item('2', 'Milk'), item('3', 'Oat milk'), item('4', 'Bread')]
    expect(matchItems(items, 'mil').map((i) => i.name)).toEqual(['Milk', 'Oat milk', 'Buttermilk'])
    expect(matchItems(items, '')).toEqual([])
    expect(matchItems(items, 'mil', 1)).toHaveLength(1)
  })
})

describe('positions', () => {
  it('nextPosition appends after the max', () => {
    expect(nextPosition([link('a', 't', 0), link('b', 't', 4), link('c', 'u', 9)], 't')).toBe(5)
    expect(nextPosition([], 't')).toBe(0)
  })

  it('moveInList swaps neighbours and renumbers', () => {
    const list = [
      { id: 'a', position: 0 },
      { id: 'b', position: 0 },
      { id: 'c', position: 5 },
    ]
    expect(moveInList(list, 'c', -1)).toEqual([
      { id: 'c', position: 1 },
      { id: 'b', position: 2 },
    ])
    expect(moveInList(list, 'a', -1)).toEqual([])
    expect(moveInList(list, 'c', 1)).toEqual([])
    expect(moveInList(list, 'zzz', 1)).toEqual([])
  })
})

describe('dates', () => {
  it('counts calendar days', () => {
    const now = new Date(2026, 5, 10, 8, 0)
    expect(daysSince(new Date(2026, 5, 9, 23, 0).toISOString(), now)).toBe(1)
    expect(daysSince(new Date(2026, 5, 10, 1, 0).toISOString(), now)).toBe(0)
    expect(lastCheckedLabel(undefined, now)).toBe('never checked')
    expect(lastCheckedLabel(new Date(2026, 5, 10).toISOString(), now)).toBe('checked today')
    expect(lastCheckedLabel(new Date(2026, 5, 9).toISOString(), now)).toBe('checked yesterday')
    expect(lastCheckedLabel(new Date(2026, 5, 3).toISOString(), now)).toBe('checked 7 days ago')
  })
})

describe('plain', () => {
  it('drops virtual $ props', () => {
    expect(plain({ id: '1', $key: '1', $origin: 'local' })).toEqual({ id: '1' })
  })
})
