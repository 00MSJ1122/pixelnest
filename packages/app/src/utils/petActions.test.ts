import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia, disposePinia } from 'pinia'
import { usePetStore } from '@/stores/pet'
import { applyPetAction, dispatchPetInteraction } from './petActions'
const transport = vi.hoisted(() => ({ label: 'social', messages: [] as unknown[][] }))
vi.mock('@tauri-apps/api/core', () => ({ isTauri: () => true }))
vi.mock('@tauri-apps/api/window', () => ({ getCurrentWindow: () => ({ label: transport.label }) }))
vi.mock('@tauri-apps/api/event', () => ({
  emitTo: async (...args: unknown[]) => {
    transport.messages.push(args)
  },
}))
let pinia: ReturnType<typeof createPinia>
beforeEach(() => {
  pinia = createPinia()
  setActivePinia(pinia)
  transport.label = 'social'
  transport.messages = []
  vi.useFakeTimers()
})
afterEach(() => {
  disposePinia(pinia)
  vi.useRealTimers()
})
describe('manual pet actions', () => {
  it('rejects malformed actions without interrupting the pet', () => {
    expect(applyPetAction({ action: 'pat' })).toBe(false)
    expect(applyPetAction('run')).toBe(false)
    expect(usePetStore().interactionState).toBeNull()
    expect(applyPetAction('pat')).toBe(true)
    expect(usePetStore().interactionState).toBe('pat')
  })
  it('targets the other window once and received actions do not echo', async () => {
    await dispatchPetInteraction('wave')
    expect(usePetStore().interactionState).toBe('wave')
    expect(transport.messages).toEqual([['pet', 'aibubu:pet-action', 'wave']])
    applyPetAction('celebrate')
    expect(transport.messages).toHaveLength(1)
    transport.label = 'pet'
    await dispatchPetInteraction('pat')
    expect(transport.messages[transport.messages.length - 1]).toEqual([
      'social',
      'aibubu:pet-action',
      'pat',
    ])
  })
})
