import { describe, expect, it } from 'vitest'
import { buildSeed, defaultSeed } from './seed'
import { parseBackup, toBackup } from './backup'
import { findTagSet, groupByTag } from './queries'

describe('seed', () => {
  const s = buildSeed(defaultSeed, '2026-01-01T00:00:00.000Z')

  it('builds the default seed with department + location tag sets', () => {
    expect(s.tagSets.map((t) => t.key)).toEqual(['department', 'location'])
    expect(s.tags.filter((t) => t.tagSetId === s.tagSets[0]!.id)).toHaveLength(5)
    expect(s.tags.filter((t) => t.tagSetId === s.tagSets[1]!.id)).toHaveLength(4)
    expect(s.items.length).toBeGreaterThanOrEqual(15)
    expect(new Set(s.items.map((i) => i.name.toLowerCase())).size).toBe(s.items.length)
  })

  it('keeps seed order as position inside a tag', () => {
    const loc = findTagSet(s.tagSets, 'location')!
    const fridge = groupByTag({ ...s, tagSetId: loc.id }).find((g) => g.tag?.label === 'Fridge')!
    expect(fridge.entries.map((e) => e.item.name)).toEqual(['Tomatoes', 'Milk', 'Butter', 'Yoghurt', 'Cheese'])
  })

  it('rejects unknown tag labels', () => {
    expect(() =>
      buildSeed({ tagSets: [{ key: 'department', label: 'D', singleValued: true, tags: [] }], items: [{ name: 'x', department: 'Nope' }] }),
    ).toThrow(/unknown department/)
  })
})

describe('backup', () => {
  it('round-trips', () => {
    const s = buildSeed(defaultSeed)
    s.locationChecks.push({ tagId: s.tags[0]!.id, lastChecked: 'x', updatedAt: 'x' })
    const text = JSON.stringify(toBackup(s))
    expect(parseBackup(text)).toEqual(s)
  })

  it('rejects garbage with a readable message', () => {
    expect(() => parseBackup('nope')).toThrow('Not a JSON file')
    expect(() => parseBackup('{}')).toThrow('Not a Hamster backup')
    expect(() => parseBackup('{"format":"hamster-backup","version":1}')).toThrow(/missing "tagSets"/)
  })

  it('drops dangling links', () => {
    const s = buildSeed(defaultSeed)
    const b = toBackup(s)
    b.items = b.items.slice(1)
    const parsed = parseBackup(JSON.stringify(b))
    expect(parsed.itemTags.every((l) => parsed.items.some((i) => i.id === l.itemId))).toBe(true)
  })
})
