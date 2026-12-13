/** Row types. Every row carries `updatedAt` (ISO string) for v2 server sync. */

export type TagSetKey = 'department' | 'location' | (string & {})

export interface TagSetUi {
  /** Which view this tag set groups: 'shopping' (Shop) or 'home' (Home + Check). */
  groupsView?: 'shopping' | 'home'
  [hint: string]: unknown
}

export interface TagSet {
  id: string
  key: TagSetKey
  label: string
  singleValued: boolean
  sortOrder: number
  ui: TagSetUi
  updatedAt: string
}

export interface Tag {
  id: string
  tagSetId: string
  label: string
  sortOrder: number
  updatedAt: string
}

/** Fixed unit keys; display names come from i18n. No unit = pieces. */
export type UnitKey = 'g' | 'kg' | 'ml' | 'l' | 'pack' | 'bottle' | 'jar' | 'can'

export interface Item {
  id: string
  name: string
  needed: boolean
  /**
   * How much to buy next time. Sticky: kept after buying, so it doubles as
   * the usual amount. Undefined = no amount given.
   */
  qty?: number
  /** Unit for qty; undefined = pieces. */
  unit?: UnitKey
  lastBought?: string
  updatedAt: string
}

export interface ItemTag {
  id: string
  itemId: string
  tagId: string
  tagSetId: string
  /** Order within the tag (e.g. shelf order inside a location). */
  position: number
  updatedAt: string
}

export interface LocationCheck {
  /** The location tag id; also the row key. */
  tagId: string
  lastChecked: string
  updatedAt: string
}

export interface Snapshot {
  tagSets: TagSet[]
  tags: Tag[]
  items: Item[]
  itemTags: ItemTag[]
  locationChecks: LocationCheck[]
}
