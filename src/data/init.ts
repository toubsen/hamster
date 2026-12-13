import { itemsCollection, preloadAll, tagSetsCollection } from './collections'
import { insertSnapshot } from './actions'
import { buildSeed, defaultSeed } from './seed'

/** Load persisted data; on a brand-new (empty) database insert the seed. */
export async function initData(): Promise<void> {
  await preloadAll()
  if (itemsCollection.size === 0 && tagSetsCollection.size === 0) {
    insertSnapshot(buildSeed(defaultSeed))
  }
}
