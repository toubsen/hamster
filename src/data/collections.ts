/**
 * The ONLY module that knows where data is stored.
 *
 * v1: TanStack DB collections persisted to IndexedDB (built into @tanstack/db).
 * v2: swap these for QueryCollections backed by the server; everything else
 * (queries, actions, hooks, UI) keeps talking to the same collection objects.
 */
import {
  createCollection,
  createIndexedDB,
  indexedDBCollectionOptions,
} from '@tanstack/react-db'
import type { Item, ItemTag, LocationCheck, Snapshot, Tag, TagSet } from './types'

const STORES = ['tagSets', 'tags', 'items', 'itemTags', 'locationChecks'] as const

const db = await createIndexedDB({
  name: 'hamster',
  version: 1,
  stores: STORES,
})

export const tagSetsCollection = createCollection(
  indexedDBCollectionOptions<TagSet, string>({ db, name: 'tagSets', getKey: (r) => r.id }),
)
export const tagsCollection = createCollection(
  indexedDBCollectionOptions<Tag, string>({ db, name: 'tags', getKey: (r) => r.id }),
)
export const itemsCollection = createCollection(
  indexedDBCollectionOptions<Item, string>({ db, name: 'items', getKey: (r) => r.id }),
)
export const itemTagsCollection = createCollection(
  indexedDBCollectionOptions<ItemTag, string>({ db, name: 'itemTags', getKey: (r) => r.id }),
)
export const locationChecksCollection = createCollection(
  indexedDBCollectionOptions<LocationCheck, string>({
    db,
    name: 'locationChecks',
    getKey: (r) => r.tagId,
  }),
)

const all = [
  tagSetsCollection,
  tagsCollection,
  itemsCollection,
  itemTagsCollection,
  locationChecksCollection,
] as const

/** Resolves once every collection has loaded its initial data. */
export async function preloadAll(): Promise<void> {
  await Promise.all(all.map((c) => c.preload()))
}

/** Atomically replace each collection's contents (used by JSON import). */
export async function replaceAllData(s: Snapshot): Promise<void> {
  await tagSetsCollection.utils.importData(s.tagSets)
  await tagsCollection.utils.importData(s.tags)
  await itemsCollection.utils.importData(s.items)
  await itemTagsCollection.utils.importData(s.itemTags)
  await locationChecksCollection.utils.importData(s.locationChecks)
}
