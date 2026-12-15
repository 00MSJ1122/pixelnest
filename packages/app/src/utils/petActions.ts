import { isTauri } from '@tauri-apps/api/core'
import { emitTo } from '@tauri-apps/api/event'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { usePetStore } from '@/stores/pet'

export type UserPetAction = 'pat' | 'poke' | 'wave' | 'celebrate'
export function applyPetAction(payload: unknown): boolean {
  if (typeof payload !== 'string' || !['pat', 'poke', 'wave', 'celebrate'].includes(payload))
    return false
  usePetStore().playInteraction(payload as UserPetAction)
  return true
}
export async function dispatchPetInteraction(action: UserPetAction) {
  if (!applyPetAction(action) || !isTauri()) return
  if (import.meta.env.DEV && import.meta.env.VITE_ROOM_PREVIEW === 'true') return
  const target = getCurrentWindow().label === 'pet' ? 'social' : 'pet'
  try {
    await emitTo(target, 'aibubu:pet-action', action)
  } catch (error) {
    console.warn('Pet interaction could not reach the other window', error)
  }
}
