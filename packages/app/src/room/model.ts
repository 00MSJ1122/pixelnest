export const ROOM_COLS = 12
export const ROOM_ROWS = 8
export const MAX_ITEMS = 40
export const CATALOG = {
  desk: { width: 2, height: 1, zh: '工作书桌', en: 'Writing desk', category: 'work' },
  chair: { width: 1, height: 1, zh: '小木椅', en: 'Wooden chair', category: 'work' },
  bookshelf: { width: 2, height: 1, zh: '故事书架', en: 'Bookshelf', category: 'work' },
  plant: { width: 1, height: 1, zh: '常青盆栽', en: 'Leafy plant', category: 'decor' },
  lamp: { width: 1, height: 1, zh: '暖光落地灯', en: 'Floor lamp', category: 'decor' },
  bed: { width: 2, height: 2, zh: '午睡小床', en: 'Cozy bed', category: 'rest' },
  sofa: { width: 2, height: 1, zh: '软软沙发', en: 'Soft sofa', category: 'rest' },
  rug: { width: 3, height: 2, zh: '编织地毯', en: 'Woven rug', category: 'decor' },
} as const

export type FurnitureType = keyof typeof CATALOG
export interface Point {
  x: number
  y: number
}
export interface RoomItem extends Point {
  id: string
  type: FurnitureType
}
export type WallColor = 'sage' | 'apricot'
export type FloorColor = 'oak' | 'walnut'
export interface RoomLayout {
  version: 1
  items: RoomItem[]
  wall: WallColor
  floor: FloorColor
}

export function cloneLayout(layout: RoomLayout): RoomLayout {
  return { ...layout, items: layout.items.map((item) => ({ ...item })) }
}

export function createDefaultLayout(): RoomLayout {
  return {
    version: 1,
    wall: 'sage',
    floor: 'oak',
    items: [
      { id: 'desk-1', type: 'desk', x: 1, y: 1 },
      { id: 'chair-1', type: 'chair', x: 1, y: 2 },
      { id: 'books-1', type: 'bookshelf', x: 8, y: 0 },
      { id: 'plant-1', type: 'plant', x: 10, y: 5 },
      { id: 'lamp-1', type: 'lamp', x: 3, y: 1 },
      { id: 'bed-1', type: 'bed', x: 8, y: 5 },
      { id: 'sofa-1', type: 'sofa', x: 1, y: 5 },
      { id: 'rug-1', type: 'rug', x: 4, y: 3 },
    ],
  }
}

function inBounds(point: Point) {
  return (
    Number.isInteger(point.x) &&
    Number.isInteger(point.y) &&
    point.x >= 0 &&
    point.y >= 0 &&
    point.x < ROOM_COLS &&
    point.y < ROOM_ROWS
  )
}

export function containsCell(item: RoomItem, point: Point): boolean {
  const size = CATALOG[item.type]
  return (
    point.x >= item.x &&
    point.x < item.x + size.width &&
    point.y >= item.y &&
    point.y < item.y + size.height
  )
}

export function canPlace(
  items: RoomItem[],
  item: RoomItem,
  pet?: Point,
  ignoreId?: string,
): boolean {
  if (!Object.prototype.hasOwnProperty.call(CATALOG, item.type) || !inBounds(item)) return false
  const size = CATALOG[item.type]
  if (item.x + size.width > ROOM_COLS || item.y + size.height > ROOM_ROWS) return false
  if (pet && item.type !== 'rug' && containsCell(item, pet)) return false
  return !items.some((other) => {
    if (other.id === ignoreId || (other.type === 'rug') !== (item.type === 'rug')) return false
    const otherSize = CATALOG[other.type]
    return (
      item.x < other.x + otherSize.width &&
      item.x + size.width > other.x &&
      item.y < other.y + otherSize.height &&
      item.y + size.height > other.y
    )
  })
}

export function isWalkable(items: RoomItem[], point: Point): boolean {
  return inBounds(point) && !items.some((item) => item.type !== 'rug' && containsCell(item, point))
}

export function findFreeCell(items: RoomItem[], preferred: Point = { x: 6, y: 5 }): Point | null {
  if (isWalkable(items, preferred)) return { ...preferred }
  const free: Point[] = []
  for (let y = 0; y < ROOM_ROWS; y++)
    for (let x = 0; x < ROOM_COLS; x++) {
      if (isWalkable(items, { x, y })) free.push({ x, y })
    }
  free.sort(
    (a, b) =>
      Math.abs(a.x - preferred.x) +
      Math.abs(a.y - preferred.y) -
      (Math.abs(b.x - preferred.x) + Math.abs(b.y - preferred.y)),
  )
  return free[0] ?? null
}

export function findPath(items: RoomItem[], start: Point, end: Point): Point[] | null {
  if (!isWalkable(items, start) || !isWalkable(items, end)) return null
  const key = (p: Point) => p.y * ROOM_COLS + p.x
  const queue: Point[] = [{ ...start }]
  const previous = new Map<number, Point | null>([[key(start), null]])
  for (let i = 0; i < queue.length; i++) {
    const here = queue[i]
    if (key(here) === key(end)) {
      const path: Point[] = []
      let cursor = here
      while (previous.get(key(cursor))) {
        path.unshift(cursor)
        cursor = previous.get(key(cursor))!
      }
      return path
    }
    for (const next of [
      { x: here.x + 1, y: here.y },
      { x: here.x, y: here.y + 1 },
      { x: here.x - 1, y: here.y },
      { x: here.x, y: here.y - 1 },
    ]) {
      if (!previous.has(key(next)) && isWalkable(items, next)) {
        previous.set(key(next), here)
        queue.push(next)
      }
    }
  }
  return null
}

export function decodeLayout(raw: string): RoomLayout {
  if (raw.length > 100_000) throw new Error('Room save too large')
  const value = JSON.parse(raw)
  if (
    !value ||
    value.version !== 1 ||
    !Array.isArray(value.items) ||
    value.items.length > MAX_ITEMS ||
    !['sage', 'apricot'].includes(value.wall) ||
    !['oak', 'walnut'].includes(value.floor)
  )
    throw new Error('Invalid room save')
  const items: RoomItem[] = []
  const ids = new Set<string>()
  for (const item of value.items) {
    if (
      !item ||
      typeof item.id !== 'string' ||
      !item.id ||
      item.id.length > 100 ||
      ids.has(item.id) ||
      typeof item.type !== 'string' ||
      !Object.prototype.hasOwnProperty.call(CATALOG, item.type) ||
      !canPlace(items, item)
    )
      throw new Error('Invalid furniture')
    ids.add(item.id)
    items.push({ id: item.id, type: item.type, x: item.x, y: item.y })
  }
  if (!findFreeCell(items)) throw new Error('Room has no space for pet')
  return { version: 1, wall: value.wall, floor: value.floor, items }
}

export function pointFromClient(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
): Point | null {
  if (rect.width <= 0 || rect.height <= 0) return null
  const point = {
    x: Math.floor(((clientX - rect.left) / rect.width) * ROOM_COLS),
    y: Math.floor(((clientY - rect.top) / rect.height) * ROOM_ROWS),
  }
  return inBounds(point) ? point : null
}
