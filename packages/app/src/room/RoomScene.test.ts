import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { useRoomStore } from '@/stores/room'
import RoomScene from './RoomScene.vue'

vi.mock('@/pet/PetRenderer.vue', () => ({ default: { template: '<div />' } }))

const wrappers: ReturnType<typeof mount>[] = []
beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})
afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers.length = 0
})
function scene(placing: 'plant' | null = null) {
  const wrapper = mount(RoomScene, {
    props: { pet: { x: 6, y: 5 }, moving: false, facing: 1, bubble: '', placing },
    global: { stubs: { PetRenderer: true } },
  })
  wrappers.push(wrapper)
  const floor = wrapper.find<HTMLElement>('[data-room-floor]')
  vi.spyOn(floor.element, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 0,
    width: 600,
    height: 400,
    right: 600,
    bottom: 400,
    x: 0,
    y: 0,
    toJSON() {},
  })
  return { wrapper, floor }
}
describe('room scene editing', () => {
  it('maps floor coordinates to a grid and commits selected furniture', async () => {
    const room = useRoomStore()
    room.editing = true
    room.layout.items = []
    const { floor } = scene('plant')
    await floor.trigger('pointerdown', { clientX: 125, clientY: 175, button: 0 })
    expect(room.layout.items[0]).toMatchObject({ type: 'plant', x: 2, y: 3 })
  })
  it('does not commit a stale valid preview when a drag ends outside the floor', async () => {
    const room = useRoomStore()
    room.editing = true
    room.layout.items = [{ id: 'a', type: 'plant', x: 0, y: 0 }]
    const { wrapper } = scene()
    await wrapper
      .find('[data-item-id="a"]')
      .trigger('pointerdown', { clientX: 25, clientY: 25, button: 0 })
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 125, clientY: 75 }))
    window.dispatchEvent(new PointerEvent('pointerup', { clientX: 900, clientY: 75 }))
    expect(room.layout.items[0]).toMatchObject({ x: 0, y: 0 })
  })
  it('supports keyboard movement and removal of the selected item', async () => {
    const room = useRoomStore()
    room.editing = true
    room.layout.items = [{ id: 'a', type: 'plant', x: 0, y: 0 }]
    const { wrapper } = scene()
    room.selectedId = 'a'
    await wrapper.find('[data-room-floor]').trigger('keydown', { key: 'ArrowRight' })
    expect(room.layout.items[0].x).toBe(1)
    await wrapper.find('[data-room-floor]').trigger('keydown', { key: 'Delete' })
    expect(room.layout.items).toHaveLength(0)
  })
})

it('allows keyboard activation to select furniture before nudging it', async () => {
  const room = useRoomStore()
  room.editing = true
  room.layout.items = [{ id: 'a', type: 'plant', x: 0, y: 0 }]
  const { wrapper } = scene()
  await wrapper.find('[data-item-id="a"]').trigger('click', { detail: 0 })
  await wrapper.find('[data-room-floor]').trigger('keydown', { key: 'ArrowRight' })
  expect(room.layout.items[0].x).toBe(1)
})
