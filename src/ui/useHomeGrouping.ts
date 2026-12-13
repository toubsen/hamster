import { useTagSets } from '../data/hooks'
import { isSubgroupMode, type SubgroupMode } from '../data/queries'
import type { TagSet } from '../data/types'
import { useStoredState } from './useStoredState'

/**
 * How Home is grouped, as per-device preferences: the primary tag set (by
 * key, falling back to the set meant for Home) and how long groups are split.
 */
export function useHomeGrouping() {
  const tagSets = useTagSets()
  const [groupByKey, setGroupByKey] = useStoredState<string>('hamster.homeGroupBy', 'location')
  const [subgroupMode, setSubgroupMode] = useStoredState<SubgroupMode>(
    'hamster.homeSubgroup',
    'tagset',
    isSubgroupMode,
  )
  const groupBy =
    tagSets.find((s) => s.key === groupByKey) ??
    tagSets.find((s) => s.ui.groupsView === 'home') ??
    tagSets[0]
  // Sub-grouping by tag set uses the first other set (department under location and vice versa).
  const subgroupBy: TagSet | undefined = tagSets.find((s) => s.id !== groupBy?.id)
  return {
    tagSets,
    groupBy,
    setGroupBy: (s: TagSet) => setGroupByKey(s.key),
    subgroupMode: subgroupBy || subgroupMode !== 'tagset' ? subgroupMode : 'none',
    subgroupBy,
    setSubgroupMode,
  }
}
