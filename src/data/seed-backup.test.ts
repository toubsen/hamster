import { describe, expect, it } from 'vitest'
import { buildSeed, seeds } from './seed'

const defaultSeed = seeds.en!

it('DE and EN example lists line up item by item', () => {
  expect(seeds.de!.items.length).toBe(seeds.en!.items.length)
  expect(seeds.de!.tagSets[0]!.tags.length).toBe(seeds.en!.tagSets[0]!.tags.length)
})
import { parseBackup, toBackup } from './backup'
import { findTagSet, groupByTag } from './queries'

describe('seed', () => {
  const s = buildSeed(defaultSeed, '2026-01-01T00:00:00.000Z')

  it.each(Object.entries(seeds))(
    '%s seed is valid: department + location, unique names',
    (_lang, seed) => {
      const built = buildSeed(seed)
      expect(built.tagSets.map((t) => t.key)).toEqual(['department', 'location'])
      expect(built.tags.length).toBeGreaterThan(0)
      expect(built.items.length).toBeGreaterThan(0)
      expect(new Set(built.items.map((i) => i.name.toLowerCase())).size).toBe(built.items.length)
    },
  )

  it('groups seed items by location, A–Z inside', () => {
    const loc = findTagSet(s.tagSets, 'location')!
    const fridge = groupByTag({ ...s, tagSetId: loc.id }).find((g) => g.tag?.label === 'Fridge')!
    const expected = seeds
      .en!.items.filter((i) => i.location === 'Fridge')
      .map((i) => i.name)
      .sort((a, b) => a.localeCompare(b))
    expect(fridge.entries.map((e) => e.item.name)).toEqual(expected)
  })

  it('rejects unknown tag labels', () => {
    expect(() =>
      buildSeed({
        tagSets: [{ key: 'department', label: 'D', singleValued: true, tags: [] }],
        items: [{ name: 'x', department: 'Nope' }],
      }),
    ).toThrow(/unknown department/)
  })
})

describe('backup', () => {
  it('round-trips', () => {
    const s = buildSeed(defaultSeed)
    const text = JSON.stringify(toBackup(s))
    expect(parseBackup(text)).toEqual(s)
  })

  it('still imports backups from before check mode was removed', () => {
    const s = buildSeed(defaultSeed)
    const old = { ...toBackup(s), locationChecks: [{ tagId: s.tags[0]!.id, lastChecked: 'x' }] }
    expect(parseBackup(JSON.stringify(old))).toEqual(s)
  })

  it('rejects garbage with a readable message', () => {
    expect(() => parseBackup('nope')).toThrow('Not a JSON file')
    expect(() => parseBackup('{}')).toThrow('Not a Hamster backup')
    expect(() => parseBackup('{"format":"hamster-backup","version":1}')).toThrow(
      /missing "tagSets"/,
    )
  })

  it('drops dangling links', () => {
    const s = buildSeed(defaultSeed)
    const b = toBackup(s)
    b.items = b.items.slice(1)
    const parsed = parseBackup(JSON.stringify(b))
    expect(parsed.itemTags.every((l) => parsed.items.some((i) => i.id === l.itemId))).toBe(true)
  })
})

describe('amounts', () => {
  it('seed amounts and units are carried over', () => {
    const s = buildSeed(seeds.de!)
    expect(s.items.find((i) => i.name === 'Essiggurken')).toMatchObject({ qty: 4, unit: 'jar' })
    expect(s.items.find((i) => i.name === 'Milch')).toMatchObject({ qty: 2 })
    expect(s.items.find((i) => i.name === 'Milch')!.unit).toBeUndefined()
  })

  it('import drops malformed amounts', () => {
    const b = toBackup(buildSeed(seeds.en!))
    Object.assign(b.items[0]!, { qty: 'lots', unit: 'bucket' })
    Object.assign(b.items[1]!, { qty: 1.5, unit: 'kg' })
    const parsed = parseBackup(JSON.stringify(b))
    expect(parsed.items[0]!.qty).toBeUndefined()
    expect(parsed.items[0]!.unit).toBeUndefined()
    expect(parsed.items[1]).toMatchObject({ qty: 1.5, unit: 'kg' })
  })
})
