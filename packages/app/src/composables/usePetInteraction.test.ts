import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent } from 'vue'
import { createPinia, setActivePinia, disposePinia } from 'pinia'
import { usePetInteraction } from './usePetInteraction'
import { usePetStore } from '@/stores/pet'
const native = vi.hoisted(() => ({
  options: null as { items: { id: string; action: () => void }[] } | null,
}))
vi.mock('@tauri-apps/api/core', () => ({ isTauri: () => true }))
vi.mock('@tauri-apps/api/event', () => ({ emitTo: async () => {} }))
vi.mock('@tauri-apps/api/window', () => ({
  getCurrentWindow: () => ({ label: 'pet', startDragging: async () => {} }),
}))
vi.mock('@tauri-apps/api/webviewWindow', () => ({
  WebviewWindow: { getByLabel: async () => null },
}))
vi.mock('@tauri-apps/api/menu', () => ({
  Menu: {
    new: async (options: typeof native.options) => {
      native.options = options
      return { popup: async () => {}, close: async () => {} }
    },
  },
}))
let pinia: ReturnType<typeof createPinia>
const wrappers: ReturnType<typeof mount>[] = []
beforeEach(() => {
  pinia = createPinia()
  setActivePinia(pinia)
  vi.useFakeTimers()
  native.options = null
})
afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers.length = 0
  disposePinia(pinia)
  vi.useRealTimers()
})
function render() {
  const wrapper = mount(
    defineComponent({
      setup() {
        return usePetInteraction()
      },
      template:
        '<div @mousedown="onWindowMouseDown" @mouseup="onWindowMouseUp" @contextmenu="onContextMenu"><span class="pet-canvas">Pet</span></div>',
    }),
  )
  wrappers.push(wrapper)
  return wrapper
}
describe('desktop pet interaction', () => {
  it('never treats right-button release as a pat', async () => {
    const wrapper = render()
    await wrapper.find('.pet-canvas').trigger('mousedown', { button: 2 })
    await wrapper.find('.pet-canvas').trigger('mouseup', { button: 2 })
    vi.advanceTimersByTime(300)
    expect(usePetStore().interactionState).toBeNull()
  })
  it('offers native quick actions that actually animate the pet', async () => {
    const wrapper = render()
    await wrapper.trigger('contextmenu')
    expect(native.options).not.toBeNull()
    const wave = native.options!.items.find((item) => item.id === 'wave')!
    wave.action()
    expect(usePetStore().interactionState).toBe('wave')
  })
})
