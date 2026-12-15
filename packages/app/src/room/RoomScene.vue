<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted, watch } from 'vue'
import { useRoomStore } from '@/stores/room'
import { useI18n } from '@/composables/useI18n'
import PetRenderer from '@/pet/PetRenderer.vue'
import FurnitureSprite from './FurnitureSprite.vue'
import { CATALOG, canPlace, pointFromClient, ROOM_COLS, ROOM_ROWS } from './model'
import type { FurnitureType, Point, RoomItem } from './model'

const props = defineProps<{
  pet: Point
  moving: boolean
  facing: number
  bubble: string
  placing: FurnitureType | null
}>()
const emit = defineEmits<{
  walk: [point: Point]
  interact: [action: 'pat' | 'poke']
  placed: []
  cancel: []
  notice: [key: string]
}>()
const room = useRoomStore()
const { t, isZh } = useI18n()
const floor = ref<HTMLElement>()
const hover = ref<Point | null>(null)
const drag = ref<{
  pointerId: number
  id: string
  offset: Point
  client: Point
  moved: boolean
  point: Point | null
} | null>(null)
let clickTimer: ReturnType<typeof setTimeout> | undefined
let clicks = 0

const items = computed(() =>
  [...room.layout.items].sort((a, b) => {
    if ((a.type === 'rug') !== (b.type === 'rug')) return a.type === 'rug' ? -1 : 1
    return a.y + CATALOG[a.type].height - b.y - CATALOG[b.type].height
  }),
)
const ghost = computed<RoomItem | null>(() => {
  if (drag.value?.moved && drag.value.point) {
    const item = room.layout.items.find((i) => i.id === drag.value!.id)
    return item ? { ...item, ...drag.value.point } : null
  }
  return props.placing && hover.value
    ? { id: 'preview', type: props.placing, ...hover.value }
    : null
})
const validGhost = computed(
  () => !!ghost.value && canPlace(room.layout.items, ghost.value, props.pet, drag.value?.id),
)
const speechStyle = computed(() => {
  const edge = props.pet.x < 2 ? 'left' : props.pet.x > 9 ? 'right' : 'center'
  return {
    left: edge === 'left' ? '0%' : edge === 'right' ? '100%' : '50%',
    transform: 'translateX(' + (edge === 'left' ? '0' : edge === 'right' ? '-100%' : '-50%') + ')',
    '--tail-left':
      edge === 'left' ? '20px' : edge === 'right' ? 'calc(100% - 20px)' : 'calc(50% - 3px)',
  }
})
function itemStyle(item: RoomItem) {
  const size = CATALOG[item.type]
  return {
    left: (item.x / ROOM_COLS) * 100 + '%',
    top: (item.y / ROOM_ROWS) * 100 + '%',
    width: (size.width / ROOM_COLS) * 100 + '%',
    height: (size.height / ROOM_ROWS) * 100 + '%',
    zIndex: item.type === 'rug' ? 1 : 10 + (item.y + size.height) * 2,
  }
}
function point(event: PointerEvent): Point | null {
  return floor.value
    ? pointFromClient(event.clientX, event.clientY, floor.value.getBoundingClientRect())
    : null
}
function endDrag() {
  const pointerId = drag.value?.pointerId
  drag.value = null
  if (pointerId !== undefined && floor.value?.hasPointerCapture?.(pointerId))
    floor.value.releasePointerCapture(pointerId)
}
function cancel() {
  endDrag()
  hover.value = null
  room.selectedId = null
  emit('cancel')
}
function onFloorDown(event: PointerEvent) {
  if (event.button !== 0 || drag.value) return
  const cell = point(event)
  if (!cell) return
  floor.value?.focus({ preventScroll: true })
  if (!room.editing) {
    emit('walk', cell)
    return
  }
  if (props.placing) {
    if (room.add(props.placing, cell, props.pet)) {
      emit('placed')
      emit('notice', 'roomPlaced')
    } else emit('notice', room.layout.items.length >= 40 ? 'roomLimit' : 'roomInvalid')
  } else room.selectedId = null
}
function onItemDown(event: PointerEvent, item: RoomItem) {
  if (event.button !== 0 || drag.value) return
  if (!room.editing || props.placing) {
    onFloorDown(event)
    return
  }
  room.selectedId = item.id
  emit('cancel')
  const cell = point(event)
  if (!cell) return
  floor.value?.focus({ preventScroll: true })
  drag.value = {
    pointerId: event.pointerId,
    id: item.id,
    offset: { x: cell.x - item.x, y: cell.y - item.y },
    client: { x: event.clientX, y: event.clientY },
    moved: false,
    point: { x: item.x, y: item.y },
  }
  floor.value?.setPointerCapture?.(event.pointerId)
}
function onItemClick(event: MouseEvent, item: RoomItem) {
  if (event.detail !== 0) return
  if (!room.editing) {
    emit('walk', { x: item.x, y: item.y })
    return
  }
  room.selectedId = item.id
  emit('cancel')
  floor.value?.focus({ preventScroll: true })
}
function onPointerMove(event: PointerEvent) {
  if (drag.value && event.pointerId !== drag.value.pointerId) return
  const cell = point(event)
  hover.value = cell
  if (!drag.value) return
  if (Math.hypot(event.clientX - drag.value.client.x, event.clientY - drag.value.client.y) > 4)
    drag.value.moved = true
  drag.value.point = cell
    ? { x: cell.x - drag.value.offset.x, y: cell.y - drag.value.offset.y }
    : null
}
function onPointerUp(event: PointerEvent) {
  if (!drag.value || event.pointerId !== drag.value.pointerId) return
  const current = drag.value
  const cell = point(event)
  if (current.moved && cell) {
    const destination = { x: cell.x - current.offset.x, y: cell.y - current.offset.y }
    if (!room.move(current.id, destination, props.pet)) emit('notice', 'roomInvalid')
    else emit('notice', 'roomPlaced')
  }
  endDrag()
}
function onCancelPointer(event?: Event) {
  if (drag.value && event && 'pointerId' in event && event.pointerId !== drag.value.pointerId)
    return
  endDrag()
}
function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    cancel()
    return
  }
  if (!room.editing || !room.selected) return
  if (event.key === 'Delete' || event.key === 'Backspace') {
    event.preventDefault()
    room.remove(room.selected.id)
    emit('notice', 'roomRemoved')
    return
  }
  const delta: Record<string, Point> = {
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
  }
  const d = delta[event.key]
  if (d) {
    event.preventDefault()
    if (
      !room.move(
        room.selected.id,
        { x: room.selected.x + d.x, y: room.selected.y + d.y },
        props.pet,
      )
    )
      emit('notice', 'roomInvalid')
  }
}
function onPetClick() {
  if (room.editing) return
  clicks++
  clearTimeout(clickTimer)
  if (clicks >= 2) {
    clicks = 0
    emit('interact', 'poke')
  } else
    clickTimer = setTimeout(() => {
      clicks = 0
      emit('interact', 'pat')
    }, 240)
}
watch(
  () => room.editing,
  () => {
    endDrag()
    hover.value = null
  },
)
onMounted(() => {
  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', onPointerUp)
  window.addEventListener('pointercancel', onCancelPointer)
  window.addEventListener('blur', onCancelPointer)
})
onUnmounted(() => {
  endDrag()
  clearTimeout(clickTimer)
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', onPointerUp)
  window.removeEventListener('pointercancel', onCancelPointer)
  window.removeEventListener('blur', onCancelPointer)
})
</script>

<template>
  <div class="room-shell" :class="[room.layout.wall, room.layout.floor, { editing: room.editing }]">
    <div class="room-wall" aria-hidden="true">
      <div class="wall-art">
        <span></span>
        <i></i>
      </div>
      <div class="pixel-window">
        <div class="cloud"></div>
        <div class="cloud small"></div>
        <div class="hills"></div>
      </div>
      <div class="wall-clock">
        <i></i>
        <b></b>
      </div>
      <div class="wall-base"></div>
    </div>
    <div
      ref="floor"
      class="room-floor"
      data-room-floor
      tabindex="0"
      role="group"
      :aria-label="t('roomFloorLabel')"
      @pointerdown="onFloorDown"
      @lostpointercapture="onCancelPointer"
      @keydown="onKey"
      @contextmenu.prevent="cancel"
    >
      <div class="floor-boards" aria-hidden="true"></div>
      <button
        v-for="item in items"
        :key="item.id"
        type="button"
        class="furniture"
        :class="{
          selected: room.editing && room.selectedId === item.id,
          dragging: drag?.id === item.id && drag.moved,
          rug: item.type === 'rug',
        }"
        :data-item-id="item.id"
        :style="itemStyle(item)"
        :aria-label="isZh ? CATALOG[item.type].zh : CATALOG[item.type].en"
        :title="isZh ? CATALOG[item.type].zh : CATALOG[item.type].en"
        @pointerdown.stop="onItemDown($event, item)"
        @click.stop="onItemClick($event, item)"
        @keydown="onKey"
      >
        <FurnitureSprite class="item-art" :type="item.type" />
        <span
          v-if="room.editing && room.selectedId === item.id"
          class="selection-corners"
          aria-hidden="true"
        ></span>
      </button>
      <div
        v-if="room.editing && ghost"
        class="placement-ghost"
        :class="{ valid: validGhost }"
        :style="itemStyle(ghost)"
        aria-hidden="true"
      >
        <FurnitureSprite class="item-art" :type="ghost.type" />
      </div>
      <button
        class="room-pet"
        :class="{ moving }"
        type="button"
        :aria-label="t('roomPetLabel')"
        :style="{
          left: ((pet.x + 0.5) / ROOM_COLS) * 100 + '%',
          top: ((pet.y + 1) / ROOM_ROWS) * 100 + '%',
          zIndex: 11 + (pet.y + 1) * 2,
        }"
        @pointerdown.stop
        @click.stop="onPetClick"
      >
        <Transition name="room-speech">
          <span v-if="bubble" class="pet-speech" :style="speechStyle" role="status">
            {{ t(bubble) }}
          </span>
        </Transition>
        <span class="pet-ground-shadow"></span>
        <span class="pet-direction" :style="{ transform: 'scaleX(' + facing + ')' }">
          <PetRenderer :movement-override="moving ? 'walk' : undefined" />
        </span>
      </button>
    </div>
    <div class="room-front-edge" aria-hidden="true"></div>
  </div>
</template>

<style scoped>
.room-shell {
  --wall: #c4d1b1;
  --wall-line: #a9b995;
  --wood: #d3b58b;
  --wood-dark: #b39166;
  padding: 20px 24px 28px;
  position: relative;
  isolation: isolate;
  background: #ede7d7;
  border: 1px solid var(--border-strong);
  border-radius: 18px;
  box-shadow: 0 10px 24px #473b2510;
  overflow: hidden;
}
.room-shell.apricot {
  --wall: #e4c7ac;
  --wall-line: #cda98a;
}
.room-shell.walnut {
  --wood: #9a8068;
  --wood-dark: #78634f;
}
.room-wall {
  height: 108px;
  background: var(--wall);
  position: relative;
  border: 3px solid #8d795c;
  border-bottom: 0;
  background-image: linear-gradient(90deg, transparent 49%, #ffffff0d 50%);
  background-size: 24px 100%;
  box-shadow: inset 0 5px #ffffff20;
}
.wall-base {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 10px;
  background: #b18d65;
  border-top: 3px solid #c4a77e;
}
.pixel-window {
  position: absolute;
  width: 106px;
  height: 74px;
  left: 50%;
  top: 13px;
  transform: translateX(-50%);
  border: 6px solid #faf0d6;
  background: #b4d5d3;
  box-shadow:
    0 0 0 3px #8d795c,
    5px 5px #887e5840;
  overflow: hidden;
}
.pixel-window:before,
.pixel-window:after {
  content: '';
  position: absolute;
  background: #faf0d6;
  z-index: 3;
}
.pixel-window:before {
  width: 5px;
  height: 100%;
  left: 48%;
}
.pixel-window:after {
  height: 5px;
  width: 100%;
  top: 48%;
}
.cloud {
  position: absolute;
  background: #f1f0d7;
  width: 30px;
  height: 7px;
  top: 15px;
  left: 9px;
  box-shadow: 5px -5px #f1f0d7;
}
.cloud.small {
  left: 65px;
  top: 8px;
  width: 20px;
}
.hills {
  position: absolute;
  width: 90px;
  height: 29px;
  bottom: -8px;
  left: -18px;
  background: #91ad7f;
  box-shadow: 40px -8px #a5bc8e;
  transform: rotate(-20deg);
}
.wall-art {
  position: absolute;
  left: 12%;
  top: 23px;
  width: 37px;
  height: 43px;
  background: #f4e5c4;
  border: 4px solid #957657;
  box-shadow: 3px 3px #a0926b50;
}
.wall-art span {
  position: absolute;
  width: 13px;
  height: 17px;
  background: #95aa77;
  left: 7px;
  bottom: 4px;
  clip-path: polygon(
    30% 0,
    70% 0,
    70% 25%,
    100% 25%,
    100% 75%,
    65% 75%,
    65% 100%,
    35% 100%,
    35% 75%,
    0 75%,
    0 25%,
    30% 25%
  );
}
.wall-art i {
  position: absolute;
  width: 7px;
  height: 5px;
  background: #bc8964;
  bottom: 2px;
  left: 10px;
}
.wall-clock {
  position: absolute;
  right: 12%;
  top: 26px;
  width: 32px;
  height: 32px;
  border: 4px solid #897052;
  background: #eee0b7;
  clip-path: polygon(
    15% 0,
    85% 0,
    85% 10%,
    100% 10%,
    100% 90%,
    85% 90%,
    85% 100%,
    15% 100%,
    15% 90%,
    0 90%,
    0 10%,
    15% 10%
  );
}
.wall-clock i {
  position: absolute;
  width: 2px;
  height: 9px;
  background: #6b6247;
  left: 11px;
  top: 3px;
}
.wall-clock b {
  position: absolute;
  width: 9px;
  height: 2px;
  background: #6b6247;
  left: 11px;
  top: 11px;
}
.room-floor {
  position: relative;
  width: 100%;
  aspect-ratio: 12/8;
  background: var(--wood);
  border: 3px solid #8d795c;
  border-top: 0;
  outline: none;
  touch-action: none;
  cursor: crosshair;
}
.floor-boards {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(0deg, #6a4c2518 1px, transparent 1px),
    linear-gradient(90deg, #6a4c2510 1px, transparent 1px);
  background-size:
    100% 12.5%,
    25% 25%;
  box-shadow: inset 0 14px 10px #50422e16;
  pointer-events: none;
}
.editing .room-floor {
  background-image:
    linear-gradient(#fff8 1px, transparent 1px), linear-gradient(90deg, #fff8 1px, transparent 1px);
  background-size: 8.333333% 12.5%;
  cursor: cell;
}
.room-floor:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 4px;
}
.furniture {
  position: absolute;
  padding: 0;
  border: 0;
  background: none;
  cursor: inherit;
  outline: none;
  touch-action: none;
}
.editing .furniture {
  cursor: grab;
}
.editing .furniture:active {
  cursor: grabbing;
}
.item-art {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: auto;
  pointer-events: none;
  filter: drop-shadow(2px 3px 0 #59483015);
}
.rug .item-art {
  height: 100%;
  object-fit: fill;
}
.selection-corners {
  position: absolute;
  inset: 0;
  border: 2px dashed #2b7154;
  border-radius: 2px;
  pointer-events: none;
  box-shadow: 0 0 0 2px #f9f1d9a0;
}
.furniture:focus-visible {
  outline: 2px solid var(--accent);
}
.furniture.dragging {
  opacity: 0.3;
}
.placement-ghost {
  position: absolute;
  pointer-events: none;
  opacity: 0.65;
  outline: 2px dashed #bb4d44;
  background: #c95d5d44;
  z-index: 60 !important;
}
.placement-ghost.valid {
  outline-color: #377456;
  background: #41765633;
}
.room-pet {
  position: absolute;
  transform: translate(-50%, -100%);
  border: 0;
  background: none;
  padding: 0;
  cursor: pointer;
  outline: none;
  transition:
    left 180ms linear,
    top 180ms linear;
  touch-action: manipulation;
}
.room-pet:focus-visible {
  outline: 2px dashed #347150;
  outline-offset: 3px;
}
.pet-direction {
  display: block;
  transform-origin: center;
}
.room-pet :deep(.pet-renderer) {
  max-width: 68px;
  max-height: 68px;
}
.room-pet :deep(.pet-canvas) {
  padding: 0;
}
.pet-ground-shadow {
  position: absolute;
  bottom: 1px;
  width: 26px;
  height: 5px;
  background: #6f593a38;
  left: 50%;
  transform: translateX(-50%);
}
.pet-speech {
  position: absolute;
  bottom: calc(100% + 8px);
  left: 50%;
  transform: translateX(-50%);
  background: #fff9e9;
  color: #4c503f;
  border: 2px solid #9b9d78;
  box-shadow: 3px 3px #71644c25;
  padding: 7px 10px;
  font:
    11px/1.4 system-ui,
    sans-serif;
  white-space: nowrap;
  max-width: 220px;
  z-index: 100;
  pointer-events: none;
}
.pet-speech:after {
  content: '';
  position: absolute;
  width: 6px;
  height: 6px;
  background: #fff9e9;
  border-right: 2px solid #9b9d78;
  border-bottom: 2px solid #9b9d78;
  bottom: -5px;
  left: var(--tail-left, calc(50% - 3px));
  transform: rotate(45deg);
}
.room-front-edge {
  height: 9px;
  background: var(--wood-dark);
  border: 3px solid #8d795c;
  border-top: 0;
  box-shadow: 0 6px 0 #8d795c20;
}
.room-speech-enter-active,
.room-speech-leave-active {
  transition: opacity 0.15s;
}
.room-speech-enter-from,
.room-speech-leave-to {
  opacity: 0;
}
@media (max-width: 800px) {
  .room-shell {
    padding: 16px;
  }
  .room-wall {
    height: 90px;
  }
  .pixel-window {
    top: 9px;
    width: 92px;
    height: 65px;
  }
  .wall-art {
    top: 17px;
  }
  .wall-clock {
    top: 24px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .room-pet {
    transition: none;
  }
  .room-speech-enter-active,
  .room-speech-leave-active {
    transition: none;
  }
}
</style>
