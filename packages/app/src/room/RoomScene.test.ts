import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { useRoomStore } from '@/stores/room'
import RoomScene from './RoomScene.vue'
import type { FurnitureType } from './model'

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
function scene(placing: FurnitureType | null = null) {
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

describe('rug pointer routing', () => {
  it('places solid furniture on a rug at the actual clicked cell', async () => {
    const room = useRoomStore()
    room.editing = true
    room.layout.items = [{ id: 'r', type: 'rug', x: 2, y: 2 }]
    const { wrapper } = scene('plant')
    await wrapper
      .find('[data-item-id="r"]')
      .trigger('pointerdown', { clientX: 175, clientY: 175, button: 0 })
    expect(room.layout.items).toEqual(
      expect.arrayContaining([expect.objectContaining({ type: 'plant', x: 3, y: 3 })]),
    )
  })
  it('places a rug under solid furniture when that furniture receives the click', async () => {
    const room = useRoomStore()
    room.editing = true
    room.layout.items = [{ id: 'c', type: 'chair', x: 3, y: 3 }]
    const { wrapper } = scene('rug')
    await wrapper
      .find('[data-item-id="c"]')
      .trigger('pointerdown', { clientX: 175, clientY: 175, button: 0 })
    expect(room.layout.items).toEqual(
      expect.arrayContaining([expect.objectContaining({ type: 'rug', x: 3, y: 3 })]),
    )
  })
  it('walks to the clicked rug square rather than its origin', async () => {
    const room = useRoomStore()
    room.layout.items = [{ id: 'r', type: 'rug', x: 2, y: 2 }]
    const { wrapper } = scene()
    await wrapper
      .find('[data-item-id="r"]')
      .trigger('pointerdown', { clientX: 175, clientY: 175, button: 0 })
    expect(wrapper.emitted('walk')?.[0]).toEqual([{ x: 3, y: 3 }])
  })
})
describe('drag pointer ownership', () => {
  it('ignores a second pointer and commits only the initiating pointer', async () => {
    const room = useRoomStore()
    room.editing = true
    room.layout.items = [{ id: 'a', type: 'plant', x: 0, y: 0 }]
    const { wrapper } = scene()
    await wrapper
      .find('[data-item-id="a"]')
      .trigger('pointerdown', { clientX: 25, clientY: 25, button: 0, pointerId: 1 })
    window.dispatchEvent(
      new PointerEvent('pointermove', { clientX: 125, clientY: 125, pointerId: 2 }),
    )
    window.dispatchEvent(
      new PointerEvent('pointerup', { clientX: 125, clientY: 125, pointerId: 2 }),
    )
    expect(room.layout.items[0]).toMatchObject({ x: 0, y: 0 })
    window.dispatchEvent(
      new PointerEvent('pointermove', { clientX: 175, clientY: 25, pointerId: 1 }),
    )
    window.dispatchEvent(new PointerEvent('pointerup', { clientX: 175, clientY: 25, pointerId: 1 }))
    expect(room.layout.items[0]).toMatchObject({ x: 3, y: 0 })
  })
  it('cancels a drag on lost pointer capture', async () => {
    const room = useRoomStore()
    room.editing = true
    room.layout.items = [{ id: 'a', type: 'plant', x: 0, y: 0 }]
    const { wrapper, floor } = scene()
    await wrapper
      .find('[data-item-id="a"]')
      .trigger('pointerdown', { clientX: 25, clientY: 25, button: 0, pointerId: 1 })
    window.dispatchEvent(
      new PointerEvent('pointermove', { clientX: 175, clientY: 25, pointerId: 1 }),
    )
    await floor.trigger('lostpointercapture', { pointerId: 1 })
    window.dispatchEvent(new PointerEvent('pointerup', { clientX: 175, clientY: 25, pointerId: 1 }))
    expect(room.layout.items[0]).toMatchObject({ x: 0, y: 0 })
  })
})
