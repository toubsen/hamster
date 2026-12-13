// Turn a Hamster JSON backup (Manage → Export JSON) into a seed file:
//   node scripts/seed-from-backup.mjs backup.json > src/data/seeds/de.json
// Keeps tag sets and tags in their order, each item's tag per tag set, and
// the sticky amount (qty/unit). Drops ids, timestamps and list state
// (needed, lastBought), so the example list starts empty. Items are ordered
// by their first tag set (department route), then name.
// Other languages must stay aligned item by item (see seed-backup.test.ts):
// translate them by hand in the same order.
import { readFileSync } from 'node:fs'

const file = process.argv[2]
if (!file) {
  console.error('usage: node scripts/seed-from-backup.mjs <backup.json>')
  process.exit(1)
}
const backup = JSON.parse(readFileSync(file, 'utf8'))
if (backup.format !== 'hamster-backup') throw new Error('not a Hamster backup')

const byOrder = (a, b) => a.sortOrder - b.sortOrder || a.label?.localeCompare(b.label)
const sets = [...backup.tagSets].sort(byOrder)
const tagsById = new Map(backup.tags.map((t) => [t.id, t]))
const setKeyById = new Map(sets.map((s) => [s.id, s.key]))

const tagSets = sets.map((s) => ({
  key: s.key,
  label: s.label,
  singleValued: s.singleValued,
  ui: s.ui ?? {},
  tags: backup.tags
    .filter((t) => t.tagSetId === s.id)
    .sort(byOrder)
    .map((t) => t.label),
}))

const linksByItem = new Map()
for (const l of backup.itemTags) {
  const tag = tagsById.get(l.tagId)
  const key = setKeyById.get(l.tagSetId)
  if (!tag || !key) continue
  if (!linksByItem.has(l.itemId)) linksByItem.set(l.itemId, {})
  linksByItem.get(l.itemId)[key] = tag.label
}

const first = tagSets[0]
const rank = (label) => (label === undefined ? Infinity : first.tags.indexOf(label))
const collator = new Intl.Collator(undefined, { sensitivity: 'base' })
const items = backup.items
  .map((it) => {
    const links = linksByItem.get(it.id) ?? {}
    const out = { name: it.name }
    for (const s of tagSets) if (links[s.key] !== undefined) out[s.key] = links[s.key]
    if (it.qty) out.qty = it.qty
    if (it.unit) out.unit = it.unit
    return out
  })
  .sort((a, b) => rank(a[first.key]) - rank(b[first.key]) || collator.compare(a.name, b.name))

process.stdout.write(JSON.stringify({ tagSets, items }, null, 2) + '\n')
