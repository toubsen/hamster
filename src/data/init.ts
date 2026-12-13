import { itemsCollection, preloadAll, tagSetsCollection } from './collections'
import { insertSnapshot } from './actions'
import { buildSeed, seeds, type SeedFile } from './seed'

/** Load persisted data. Resolves to true when the database is brand new (empty). */
export async function initData(): Promise<{ isEmpty: boolean }> {
  await preloadAll()
  return { isEmpty: itemsCollection.size === 0 && tagSetsCollection.size === 0 }
}

/**
 * First run: insert the example list for `lang`, or with `withItems: false`
 * only its tag sets and tags (an empty list that is still organised).
 */
export function seedDatabase(lang: string, withItems = true): void {
  if (itemsCollection.size || tagSetsCollection.size) return
  const seed: SeedFile = seeds[lang] ?? seeds.en!
  insertSnapshot(buildSeed(withItems ? seed : { ...seed, items: [] }))
}
