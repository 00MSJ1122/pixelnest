import { describe, it, expect } from 'vitest'
import { canPlace, findPath, decodeLayout, createDefaultLayout } from './model'
import type { RoomItem } from './model'

const chair = (id: string, x: number, y: number): RoomItem => ({ id, type: 'chair', x, y })

describe('room placement', () => {
  it('rejects footprints crossing the boundary and fractional coordinates', () => {
    expect(canPlace([], { id: 'd', type: 'desk', x: 11, y: 1 })).toBe(false)
    expect(canPlace([], chair('a', -1, 0))).toBe(false)
    expect(canPlace([], chair('a', 1.5, 0))).toBe(false)
    expect(canPlace([], { id: 'd', type: 'desk', x: 10, y: 7 })).toBe(true)
  })
  it('blocks solid overlap while allowing furniture over a rug', () => {
    const rug: RoomItem = { id: 'r', type: 'rug', x: 2, y: 2 }
    expect(canPlace([chair('a', 2, 2)], chair('b', 2, 2))).toBe(false)
    expect(canPlace([rug], chair('a', 2, 2))).toBe(true)
    expect(canPlace([rug], { ...rug, id: 'r2', x: 3 })).toBe(false)
  })
  it('can move an item over its old cells but never over the pet', () => {
    expect(canPlace([chair('a', 2, 2)], chair('a', 2, 2), undefined, 'a')).toBe(true)
    expect(canPlace([], chair('a', 2, 2), { x: 2, y: 2 })).toBe(false)
  })
})

describe('room paths', () => {
  it('walks around obstacles through adjacent free cells', () => {
    const path = findPath([chair('a', 1, 0)], { x: 0, y: 0 }, { x: 2, y: 0 })
    expect(path).toHaveLength(4)
    expect(path?.[path.length - 1]).toEqual({ x: 2, y: 0 })
    expect(path).not.toContainEqual({ x: 1, y: 0 })
  })
  it('reports blocked, enclosed and outside targets as unreachable', () => {
    expect(
      findPath([chair('a', 1, 0), chair('b', 0, 1)], { x: 0, y: 0 }, { x: 2, y: 2 }),
    ).toBeNull()
    expect(findPath([chair('a', 1, 0)], { x: 0, y: 0 }, { x: 1, y: 0 })).toBeNull()
    expect(findPath([], { x: 0, y: 0 }, { x: 12, y: 0 })).toBeNull()
  })
  it('treats rugs as walkable and same-position requests as no movement', () => {
    expect(
      findPath([{ id: 'r', type: 'rug', x: 0, y: 0 }], { x: 0, y: 0 }, { x: 1, y: 0 }),
    ).toEqual([{ x: 1, y: 0 }])
    expect(findPath([], { x: 2, y: 2 }, { x: 2, y: 2 })).toEqual([])
  })
})

describe('room saves', () => {
  it('round-trips a complete valid room', () => {
    const layout = createDefaultLayout()
    expect(decodeLayout(JSON.stringify(layout))).toEqual(layout)
  })
  it.each([
    '{bad',
    '{"version":2,"items":[]}',
    '{"version":1,"items":null}',
    JSON.stringify({ ...createDefaultLayout(), items: [chair('a', 0, 0), chair('a', 2, 2)] }),
    JSON.stringify({ ...createDefaultLayout(), items: [chair('a', 0, 0), chair('b', 0, 0)] }),
    JSON.stringify({
      ...createDefaultLayout(),
      items: [{ id: 'a', type: '__proto__', x: 0, y: 0 }],
    }),
    JSON.stringify({
      ...createDefaultLayout(),
      items: Array.from({ length: 41 }, (_, i) => chair(String(i), i % 12, Math.floor(i / 12))),
    }),
  ])('rejects damaged or unsafe layout %s', (raw) => {
    expect(() => decodeLayout(raw)).toThrow()
  })
})

it('rejects layouts with no walkable space for the pet', () => {
  const items = Array.from({ length: 24 }, (_, i) => ({
    id: String(i),
    type: 'bed',
    x: (i % 6) * 2,
    y: Math.floor(i / 6) * 2,
  }))
  expect(() =>
    decodeLayout(JSON.stringify({ version: 1, items, wall: 'sage', floor: 'oak' })),
  ).toThrow()
})
