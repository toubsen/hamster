/** Integration tests against real collections on fake-indexeddb. */
import { beforeAll, describe, expect, it } from 'vitest'
import { initData, seedDatabase } from './init'
import { buildSeed, type SeedFile } from './seed'
import fixture from './test-seed.json'
import * as A from './actions'
import {
  itemTagsCollection,
  itemsCollection,
  locationChecksCollection,
  tagSetsCollection,
  tagsCollection,
} from './collections'
import { findByName } from './queries'

const byName = (n: string) => findByName(itemsCollection.values(), n)!
const setId = (key: string) => [...tagSetsCollection.values()].find((s) => s.key === key)!.id
const tagId = (label: string) => [...tagsCollection.values()].find((t) => t.label === label)!.id

beforeAll(async () => {
  if (!(await initData()).isEmpty) throw new Error('expected a fresh, empty database')
  // a small fixture, independent of the shipped example lists
  A.insertSnapshot(buildSeed(fixture as SeedFile))
})

describe('actions', () => {
  it('seeds an empty database once', async () => {
    const n = itemsCollection.size
    expect(n).toBeGreaterThan(0)
    expect((await initData()).isEmpty).toBe(false)
    seedDatabase('de')
    expect(itemsCollection.size).toBe(n)
  })

  it('quick add: existing name → needed; new name → created as needed', () => {
    const r1 = A.addOrNeed('  milk ')!
    expect(r1.created).toBe(false)
    expect(byName('Milk').needed).toBe(true)
    const r2 = A.addOrNeed('Oat  milk')!
    expect(r2.created).toBe(true)
    expect(byName('oat milk')).toMatchObject({ name: 'Oat milk', needed: true })
    expect(A.addOrNeed('   ')).toBeUndefined()
  })

  it('markBought sets lastBought and undo restores', () => {
    const milk = byName('Milk')
    const undo = A.markBought(milk.id)
    expect(byName('Milk')).toMatchObject({ needed: false })
    expect(byName('Milk').lastBought).toBeTruthy()
    undo()
    expect(byName('Milk')).toMatchObject({ needed: true, lastBought: undefined })
  })

  it('rename refuses duplicates', () => {
    expect(A.renameItem(byName('Butter').id, 'MILK')).toEqual({ kind: 'exists', name: 'Milk' })
    expect(A.renameItem(byName('Butter').id, '  ')).toEqual({ kind: 'empty' })
    expect(A.renameItem(byName('Butter').id, 'Salted butter')).toBeUndefined()
    expect(byName('Salted butter')).toBeTruthy()
  })

  it('setItemTag keeps one tag per single-valued set and appends', () => {
    const item = byName('Oat milk')
    const dept = setId('department')
    A.setItemTag(item.id, dept, tagId('Produce'))
    A.setItemTag(item.id, dept, tagId('Dairy'))
    const links = [...itemTagsCollection.values()].filter((l) => l.itemId === item.id)
    expect(links).toHaveLength(1)
    const dairy = [...itemTagsCollection.values()].filter((l) => l.tagId === tagId('Dairy'))
    expect(links[0]!.position).toBe(Math.max(...dairy.map((l) => l.position)))
    A.setItemTag(item.id, dept, null)
    expect([...itemTagsCollection.values()].filter((l) => l.itemId === item.id)).toHaveLength(0)
  })

  it('moveItemInTag reorders within a location', () => {
    const fridge = tagId('Fridge')
    const order = () =>
      [...itemTagsCollection.values()]
        .filter((l) => l.tagId === fridge)
        .sort((a, b) => a.position - b.position)
        .map((l) => itemsCollection.get(l.itemId)!.name)
    expect(order().slice(0, 2)).toEqual(['Tomatoes', 'Milk'])
    A.moveItemInTag(byName('Milk').id, fridge, -1)
    expect(order().slice(0, 2)).toEqual(['Milk', 'Tomatoes'])
  })

  it('deleteItem removes links and undo restores them', () => {
    const cheese = byName('Cheese')
    const before = [...itemTagsCollection.values()].filter((l) => l.itemId === cheese.id).length
    const undo = A.deleteItem(cheese.id)
    expect(findByName(itemsCollection.values(), 'Cheese')).toBeUndefined()
    expect([...itemTagsCollection.values()].filter((l) => l.itemId === cheese.id)).toHaveLength(0)
    undo()
    expect(byName('Cheese')).toBeTruthy()
    expect([...itemTagsCollection.values()].filter((l) => l.itemId === cheese.id)).toHaveLength(
      before,
    )
  })

  it('completeCheck marks missing items and records the check', () => {
    const bathroom = tagId('Bathroom')
    const tp = byName('Toilet paper')
    const undo = A.completeCheck(bathroom, [tp.id])
    expect(byName('Toilet paper').needed).toBe(true)
    expect(locationChecksCollection.get(bathroom)?.lastChecked).toBeTruthy()
    undo()
    expect(byName('Toilet paper').needed).toBe(false)
    expect(locationChecksCollection.has(bathroom)).toBe(false)
  })

  it('tags: add, move, delete with undo', () => {
    const dept = setId('department')
    const t = A.addTag(dept, 'Frozen')!
    const ordered = () =>
      [...tagsCollection.values()]
        .filter((x) => x.tagSetId === dept)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((x) => x.label)
    expect(ordered().at(-1)).toBe('Frozen')
    A.moveTag(t.id, -1)
    expect(ordered().at(-2)).toBe('Frozen')
    const dairyLinks = () =>
      [...itemTagsCollection.values()].filter((l) => l.tagId === tagId('Dairy')).length
    const n = dairyLinks()
    const dairy = tagId('Dairy')
    const undo = A.deleteTag(dairy)
    expect(tagsCollection.has(dairy)).toBe(false)
    expect([...itemTagsCollection.values()].some((l) => l.tagId === dairy)).toBe(false)
    undo()
    expect(dairyLinks()).toBe(n)
  })

  it('import replaces everything and undo brings it back', async () => {
    const before = A.snapshot()
    const undo = await A.importSnapshot({
      tagSets: [],
      tags: [],
      items: [],
      itemTags: [],
      locationChecks: [],
    })
    expect(itemsCollection.size).toBe(0)
    undo()
    await new Promise((r) => setTimeout(r, 50))
    expect(itemsCollection.size).toBe(before.items.length)
  })
})

describe('json export/import', () => {
  it('round-trips through JSON', async () => {
    const json = A.exportJson()
    const n = itemsCollection.size
    await A.importJson(json)
    expect(itemsCollection.size).toBe(n)
    await expect(A.importJson('{}')).rejects.toThrow('Not a Hamster backup')
  })
})

describe('amounts', () => {
  it('quick add sets an amount; without one the usual amount is kept, also after buying', () => {
    A.addOrNeed('Pasta', { qty: 500, unit: 'g' })
    expect(byName('Pasta')).toMatchObject({ needed: true, qty: 500, unit: 'g' })
    A.markBought(byName('Pasta').id)
    A.addOrNeed('pasta')
    expect(byName('Pasta')).toMatchObject({ needed: true, qty: 500, unit: 'g' })
    A.setAmount(byName('Pasta').id, undefined)
    expect(byName('Pasta').qty).toBeUndefined()
  })
})
