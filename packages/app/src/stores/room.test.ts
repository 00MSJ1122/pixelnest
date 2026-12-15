import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useRoomStore, ROOM_STORAGE_KEY } from './room'

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

describe('room editing transactions', () => {
  it('commits only valid placement and restores edits through undo/redo', () => {
    const room = useRoomStore()
    const initial = room.layout.items.length
    expect(room.add('plant', { x: 5, y: 7 })).toBe(true)
    expect(room.layout.items).toHaveLength(initial + 1)
    const id = room.selectedId!
    expect(room.move(id, { x: -1, y: 7 })).toBe(false)
    expect(room.layout.items.find((i) => i.id === id)?.x).toBe(5)
    room.undo()
    expect(room.layout.items).toHaveLength(initial)
    room.redo()
    expect(room.layout.items).toHaveLength(initial + 1)
    room.remove(id)
    expect(room.layout.items).toHaveLength(initial)
    expect(JSON.parse(localStorage.getItem(ROOM_STORAGE_KEY)!).items).toHaveLength(initial)
  })
  it('clears redo after a new edit and caps history at 20', () => {
    const room = useRoomStore()
    for (let i = 0; i < 25; i++) room.setPalette(i % 2 ? 'sage' : 'apricot', 'oak')
    for (let i = 0; i < 20; i++) {
      expect(room.canUndo).toBe(true)
      room.undo()
    }
    expect(room.canUndo).toBe(false)
    room.setPalette('apricot', 'walnut')
    expect(room.canRedo).toBe(false)
  })
  it('recovers corrupt saves while preserving the raw backup', () => {
    localStorage.setItem(ROOM_STORAGE_KEY, '{bad')
    const room = useRoomStore()
    expect(room.recovered).toBe(true)
    expect(room.layout.items.length).toBeGreaterThan(0)
    expect(localStorage.getItem(ROOM_STORAGE_KEY + '-backup')).toBe('{bad')
  })
  it('reports save failure rather than claiming persistence', () => {
    const room = useRoomStore()
    const storage = localStorage
    vi.stubGlobal('localStorage', { getItem: storage.getItem.bind(storage), setItem() { throw new Error('quota') } })
    room.add('plant', { x: 5, y: 7 })
    expect(room.saved).toBe(false)
    expect(room.layout.items.some((i) => i.type === 'plant' && i.x === 5 && i.y === 7)).toBe(true)
  })
})

it('retries the corrupt backup before replacing a damaged save', () => {
  localStorage.setItem(ROOM_STORAGE_KEY, '{damaged')
  const storage = localStorage
  const original = storage.setItem.bind(storage)
  let failBackup = true
  vi.stubGlobal('localStorage', { getItem: storage.getItem.bind(storage), setItem(key: string, value: string) {
    if (key.includes('-backup') && failBackup) throw new Error('quota')
    original(key, value)
  } })
  const room = useRoomStore()
  expect(room.saved).toBe(false)
  failBackup = false
  room.add('plant', { x: 11, y: 7 })
  expect(localStorage.getItem(ROOM_STORAGE_KEY + '-backup')).toBe('{damaged')
  expect(room.saved).toBe(true)
})
