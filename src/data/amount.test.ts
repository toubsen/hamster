import { describe, expect, it } from 'vitest'
import { changeUnit, parseQuickAdd, stepAmount } from './amount'

describe('parseQuickAdd', () => {
  it.each([
    ['Milch', { name: 'Milch' }],
    ['2 Milch', { name: 'Milch', amount: { qty: 2 } }],
    ['2 x Milch', { name: 'Milch', amount: { qty: 2 } }],
    ['2x Milch', { name: 'Milch', amount: { qty: 2 } }],
    ['3 x Geriebener Käse', { name: 'Geriebener Käse', amount: { qty: 3 } }],
    ['500g Mehl', { name: 'Mehl', amount: { qty: 500, unit: 'g' } }],
    ['500 g Mehl', { name: 'Mehl', amount: { qty: 500, unit: 'g' } }],
    ['1,5 l Milch', { name: 'Milch', amount: { qty: 1.5, unit: 'l' } }],
    ['2 Gläser Essiggurken', { name: 'Essiggurken', amount: { qty: 2, unit: 'jar' } }],
    ['Butter 6', { name: 'Butter', amount: { qty: 6 } }],
    ['Mascarpone 4x', { name: 'Mascarpone', amount: { qty: 4 } }],
    ['Milch x2', { name: 'Milch', amount: { qty: 2 } }],
    ['Mehl 1 kg', { name: 'Mehl', amount: { qty: 1, unit: 'kg' } }],
    ['Sonnenblumenöl 2 Flaschen', { name: 'Sonnenblumenöl', amount: { qty: 2, unit: 'bottle' } }],
    ['  oat   milk 2 l ', { name: 'oat milk', amount: { qty: 2, unit: 'l' } }],
    ['0 Milch', { name: '0 Milch' }],
    ['42', { name: '42' }],
  ])('%s', (input, expected) => {
    expect(parseQuickAdd(input)).toEqual(expected)
  })

  it('keeps unknown words after a number in the name', () => {
    expect(parseQuickAdd('3 Musketiere Riegel')).toEqual({
      name: 'Musketiere Riegel',
      amount: { qty: 3 },
    })
  })
})

describe('changeUnit', () => {
  it('converts within mass/volume, keeps the number otherwise', () => {
    expect(changeUnit({ qty: 600, unit: 'g' }, 'kg')).toEqual({ qty: 0.6, unit: 'kg' })
    expect(changeUnit({ qty: 1.5, unit: 'l' }, 'ml')).toEqual({ qty: 1500, unit: 'ml' })
    expect(changeUnit({ qty: 2 }, 'jar')).toEqual({ qty: 2, unit: 'jar' })
    expect(changeUnit({ qty: 500, unit: 'g' }, 'l')).toEqual({ qty: 500, unit: 'l' })
    expect(changeUnit(undefined, 'kg')).toEqual({ qty: 1, unit: 'kg' })
  })
})

describe('stepAmount', () => {
  it('steps by unit and drops to undefined at zero', () => {
    expect(stepAmount(undefined, 1)).toEqual({ qty: 1, unit: undefined })
    expect(stepAmount({ qty: 1 }, -1)).toBeUndefined()
    expect(stepAmount({ qty: 500, unit: 'g' }, 1)).toEqual({ qty: 600, unit: 'g' })
    expect(stepAmount({ qty: 1, unit: 'l' }, -1)).toEqual({ qty: 0.5, unit: 'l' })
  })
})
