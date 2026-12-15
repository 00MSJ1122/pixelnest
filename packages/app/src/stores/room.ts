import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { canPlace, cloneLayout, createDefaultLayout, decodeLayout, MAX_ITEMS } from '@/room/model'
import type {
  FloorColor,
  FurnitureType,
  Point,
  RoomItem,
  RoomLayout,
  WallColor,
} from '@/room/model'

export const ROOM_STORAGE_KEY =
  import.meta.env.DEV && import.meta.env.VITE_ROOM_PREVIEW === 'true'
    ? 'aibubu-room-preview-v1'
    : 'aibubu-room-v1'

export const useRoomStore = defineStore('room', () => {
  const recovered = ref(false)
  const saved = ref(true)
  let initial = createDefaultLayout()
  let pendingBackup: string | null = null
  try {
    const raw = localStorage.getItem(ROOM_STORAGE_KEY)
    if (raw) {
      try {
        initial = decodeLayout(raw)
      } catch {
        recovered.value = true
        pendingBackup = raw
      }
    }
  } catch {
    saved.value = false
  }
  const layout = ref<RoomLayout>(initial)
  const selectedId = ref<string | null>(null)
  const editing = ref(false)
  const past = ref<RoomLayout[]>([])
  const future = ref<RoomLayout[]>([])
  const canUndo = computed(() => past.value.length > 0)
  const canRedo = computed(() => future.value.length > 0)
  const selected = computed(
    () => layout.value.items.find((item) => item.id === selectedId.value) ?? null,
  )

  function persist() {
    try {
      if (pendingBackup) {
        let backupKey = ROOM_STORAGE_KEY + '-backup'
        const oldBackup = localStorage.getItem(backupKey)
        if (oldBackup && oldBackup !== pendingBackup) backupKey += '-' + crypto.randomUUID()
        localStorage.setItem(backupKey, pendingBackup)
        pendingBackup = null
      }
      localStorage.setItem(ROOM_STORAGE_KEY, JSON.stringify(layout.value))
      saved.value = true
    } catch {
      saved.value = false
    }
  }
  function commit(next: RoomLayout) {
    past.value.push(cloneLayout(layout.value))
    if (past.value.length > 20) past.value.shift()
    future.value = []
    layout.value = next
    persist()
  }
  function add(type: FurnitureType, point: Point, pet?: Point): boolean {
    if (layout.value.items.length >= MAX_ITEMS) return false
    const item: RoomItem = { id: crypto.randomUUID(), type, ...point }
    if (!canPlace(layout.value.items, item, pet)) return false
    commit({
      ...cloneLayout(layout.value),
      items: [...layout.value.items.map((i) => ({ ...i })), item],
    })
    selectedId.value = item.id
    return true
  }
  function move(id: string, point: Point, pet?: Point): boolean {
    const item = layout.value.items.find((item) => item.id === id)
    if (!item || !canPlace(layout.value.items, { ...item, ...point }, pet, id)) return false
    if (item.x === point.x && item.y === point.y) return true
    const next = cloneLayout(layout.value)
    Object.assign(
      next.items.find((item) => item.id === id)!,
      point,
    )
    commit(next)
    return true
  }
  function remove(id: string) {
    if (!layout.value.items.some((item) => item.id === id)) return
    const next = cloneLayout(layout.value)
    next.items = next.items.filter((item) => item.id !== id)
    commit(next)
    selectedId.value = null
  }
  function undo() {
    const previous = past.value.pop()
    if (!previous) return
    future.value.push(cloneLayout(layout.value))
    layout.value = previous
    selectedId.value = null
    persist()
  }
  function redo() {
    const next = future.value.pop()
    if (!next) return
    past.value.push(cloneLayout(layout.value))
    layout.value = next
    selectedId.value = null
    persist()
  }
  function setPalette(wall: WallColor, floor: FloorColor) {
    if (layout.value.wall === wall && layout.value.floor === floor) return
    commit({ ...cloneLayout(layout.value), wall, floor })
  }
  function reset() {
    commit(createDefaultLayout())
    selectedId.value = null
  }
  if (recovered.value) persist()
  return {
    layout,
    selectedId,
    selected,
    editing,
    saved,
    recovered,
    canUndo,
    canRedo,
    add,
    move,
    remove,
    undo,
    redo,
    setPalette,
    reset,
    persist,
  }
})
