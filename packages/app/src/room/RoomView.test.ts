import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, disposePinia } from 'pinia'
import { useRoomStore } from '@/stores/room'
import { usePetStore } from '@/stores/pet'
import { currentLang } from '@/composables/useI18n'
import RoomView from './RoomView.vue'
vi.mock('@/pet/PetRenderer.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@tauri-apps/api/core', () => ({ invoke: async () => [], isTauri: () => false }))
let pinia: ReturnType<typeof createPinia>
const wrappers: ReturnType<typeof mount>[] = []
beforeEach(() => {
  localStorage.clear()
  pinia = createPinia()
  setActivePinia(pinia)
  currentLang.value = 'zh'
  vi.useFakeTimers()
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }))
  vi.spyOn(globalThis, 'fetch').mockResolvedValue({
    ok: true,
    json: async () => ({
      id: 'vita',
      name: 'Vita',
      version: '1',
      author: 'upstream',
      style: 'pixel',
      format: 'sprite',
      description: '',
      size: { width: 48, height: 48 },
      animations: {},
    }),
  } as Response)
})
afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers.length = 0
  disposePinia(pinia)
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})
async function render() {
  const wrapper = mount(RoomView)
  wrappers.push(wrapper)
  await flushPromises()
  return wrapper
}
describe('room home controls', () => {
  it('opens a usable editor with eight furniture choices and working undo/redo', async () => {
    const wrapper = await render()
    expect(wrapper.find('h1').text()).toContain('我的小房间')
    await wrapper.find('.decorate-button').trigger('click')
    expect(wrapper.findAll('.catalog-item')).toHaveLength(8)
    const room = useRoomStore()
    room.add('plant', { x: 11, y: 7 })
    await wrapper.vm.$nextTick()
    await wrapper.find('[aria-label="撤销"]').trigger('click')
    expect(room.layout.items).toHaveLength(8)
    await wrapper.find('[aria-label="重做"]').trigger('click')
    expect(room.layout.items).toHaveLength(9)
  })
  it('a visible interaction button changes the real pet state and shows feedback', async () => {
    const wrapper = await render()
    await wrapper.find('.interaction-buttons button').trigger('click')
    expect(usePetStore().interactionState).toBe('pat')
    expect(wrapper.find('.pet-speech').text()).toContain('摸摸')
  })
})
