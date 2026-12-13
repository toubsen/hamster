import { describe, expect, it } from 'vitest'
import { HOME, initialView } from './navigation'

describe('initialView', () => {
  it('starts at Home without a usable history entry', () => {
    expect(initialView(null)).toEqual(HOME)
    expect(initialView('junk')).toEqual(HOME)
  })

  it('keeps tab, Manage and depth across a reload but drops sheets', () => {
    expect(
      initialView({ tab: 'shop', manage: true, editItemId: 'x', newItemId: 'y', depth: 2 }),
    ).toEqual({ ...HOME, tab: 'shop', manage: true, depth: 2 })
  })

  it('ignores malformed values', () => {
    expect(initialView({ tab: 'nope', manage: 'yes', depth: -1 })).toEqual(HOME)
  })
})
