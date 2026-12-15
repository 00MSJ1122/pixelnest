import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { effectScope, nextTick } from 'vue'
import { useRoomStore } from '@/stores/room'
import { usePetStore } from '@/stores/pet'
import { useRoomPet } from './useRoomPet'

const scopes: ReturnType<typeof effectScope>[] = []
beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  vi.useFakeTimers()
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }))
})
afterEach(() => {
  scopes.forEach((s) => s.stop())
  scopes.length = 0
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
function createPet() {
  const scope = effectScope()
  scopes.push(scope)
  return scope.run(() => useRoomPet())!
}

describe('room pet movement', () => {
  it('walks to a floor cell without changing monitored steps or energy', () => {
    const room = useRoomStore()
    room.layout.items = []
    const monitored = usePetStore()
    monitored.dailySteps = 321
    monitored.energy = 60
    const pet = createPet()
    expect(pet.walkTo({ x: 8, y: 5 })).toBe(true)
    vi.advanceTimersByTime(1000)
    expect(pet.position.value).toEqual({ x: 8, y: 5 })
    expect(monitored.dailySteps).toBe(321)
    expect(monitored.energy).toBe(60)
  })
  it('cancels an old route on editing and cleans up timers when disposed', async () => {
    const room = useRoomStore()
    room.layout.items = []
    const pet = createPet()
    pet.walkTo({ x: 11, y: 7 })
    room.editing = true
    await nextTick()
    const paused = { ...pet.position.value }
    vi.advanceTimersByTime(3000)
    expect(pet.position.value).toEqual(paused)
    expect(pet.moving.value).toBe(false)
    scopes[0].stop()
    expect(vi.getTimerCount()).toBe(0)
  })
  it('moves immediately with reduced motion and reports blocked destinations', () => {
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
      addEventListener() {},
      removeEventListener() {},
    }))
    const room = useRoomStore()
    room.layout.items = []
    const pet = createPet()
    pet.walkTo({ x: 8, y: 5 })
    expect(pet.position.value).toEqual({ x: 8, y: 5 })
    room.layout.items = [{ id: 'block', type: 'chair', x: 9, y: 5 }]
    expect(pet.walkTo({ x: 9, y: 5 })).toBe(false)
    expect(pet.bubble.value).toBe('roomBlocked')
  })
})
