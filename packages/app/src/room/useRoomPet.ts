import { ref, watch, onScopeDispose } from 'vue'
import { useRoomStore } from '@/stores/room'
import { usePetStore } from '@/stores/pet'
import { findFreeCell, findPath } from './model'
import type { Point } from './model'

export function useRoomPet() {
  const room = useRoomStore()
  const pet = usePetStore()
  const position = ref<Point>(findFreeCell(room.layout.items) ?? { x: 6, y: 5 })
  const moving = ref(false)
  const facing = ref(1)
  const bubble = ref('')
  const media = window.matchMedia('(prefers-reduced-motion: reduce)')
  const reduced = ref(media.matches)
  let walkTimer: ReturnType<typeof setTimeout> | undefined
  let speechTimer: ReturnType<typeof setTimeout> | undefined

  function stop() {
    clearTimeout(walkTimer)
    moving.value = false
  }
  function say(key: string) {
    clearTimeout(speechTimer)
    bubble.value = key
    speechTimer = setTimeout(() => {
      bubble.value = ''
    }, 2500)
  }
  function walkTo(target: Point): boolean {
    if (room.editing) return false
    stop()
    const path = findPath(room.layout.items, position.value, target)
    if (!path) {
      say('roomBlocked')
      return false
    }
    if (reduced.value) {
      position.value = { ...target }
      return true
    }
    if (!path.length) return true
    moving.value = true
    function step() {
      const next = path!.shift()
      if (!next) {
        moving.value = false
        return
      }
      if (next.x !== position.value.x) facing.value = next.x > position.value.x ? 1 : -1
      position.value = next
      walkTimer = setTimeout(step, 180)
    }
    walkTimer = setTimeout(step, 180)
    return true
  }
  watch(() => room.editing, stop, { flush: 'sync' })
  watch(
    () => room.layout.items,
    () => {
      stop()
      position.value = findFreeCell(room.layout.items, position.value) ?? position.value
    },
    { deep: true, flush: 'sync' },
  )
  watch(
    () => pet.interactionTick,
    () => {
      const key = {
        pat: 'roomPatSpeech',
        poke: 'roomPokeSpeech',
        wave: 'roomWaveSpeech',
        celebrate: 'roomCelebrateSpeech',
      }[pet.interactionState as 'pat' | 'poke' | 'wave' | 'celebrate']
      if (key) {
        stop()
        say(key)
      }
    },
  )
  const roamTimer = setInterval(() => {
    if (reduced.value || room.editing || moving.value || pet.interactionState) return
    const dx = Math.floor(Math.random() * 5) - 2
    const dy = Math.floor(Math.random() * 5) - 2
    const target = { x: position.value.x + dx, y: position.value.y + dy }
    if (findPath(room.layout.items, position.value, target)) walkTo(target)
  }, 8500)
  function onMotionChange(event: MediaQueryListEvent) {
    reduced.value = event.matches
    stop()
  }
  media.addEventListener('change', onMotionChange)
  onScopeDispose(() => {
    stop()
    clearTimeout(speechTimer)
    clearInterval(roamTimer)
    media.removeEventListener('change', onMotionChange)
  })
  return { position, moving, facing, bubble, reduced, walkTo, stop, say }
}
