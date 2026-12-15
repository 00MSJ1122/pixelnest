<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useRoomStore } from '@/stores/room'
import { usePetStore } from '@/stores/pet'
import { useSkinStore } from '@/stores/skin'
import { useI18n } from '@/composables/useI18n'
import { dispatchPetInteraction } from '@/utils/petActions'
import type { UserPetAction } from '@/utils/petActions'
import { CATALOG } from './model'
import type { FurnitureType } from './model'
import FurnitureSprite from './FurnitureSprite.vue'
import RoomScene from './RoomScene.vue'
import { useRoomPet } from './useRoomPet'

const room = useRoomStore()
const pet = usePetStore()
const skin = useSkinStore()
const { t, isZh } = useI18n()
const { position, moving, facing, bubble, walkTo } = useRoomPet()
const placing = ref<FurnitureType | null>(null)
const category = ref('all')
const notice = ref('')
const confirmReset = ref(false)
const dialog = ref<HTMLElement>()
const resetCancel = ref<HTMLButtonElement>()
const decorateButton = ref<HTMLButtonElement>()
const preview = import.meta.env.DEV && import.meta.env.VITE_ROOM_PREVIEW === 'true'
let noticeTimer: ReturnType<typeof setTimeout> | undefined
const furnitureTypes = computed(() =>
  (Object.keys(CATALOG) as FurnitureType[]).filter(
    (type) => category.value === 'all' || CATALOG[type].category === category.value,
  ),
)
const hint = computed(() =>
  placing.value ? t('roomPlaceHint') : t(room.editing ? 'roomEditHint' : 'roomWalkHint'),
)
function toggleEditing() {
  room.editing = !room.editing
  placing.value = null
  room.selectedId = null
}
function selectFurniture(type: FurnitureType) {
  placing.value = placing.value === type ? null : type
  room.selectedId = null
}
function showNotice(key: string) {
  clearTimeout(noticeTimer)
  notice.value = key
  noticeTimer = setTimeout(() => {
    notice.value = ''
  }, 3000)
}
function interact(action: UserPetAction) {
  void dispatchPetInteraction(action)
}
function undoLayout() {
  room.undo()
  placing.value = null
}
function redoLayout() {
  room.redo()
  placing.value = null
}
function removeSelected() {
  if (room.selected) room.remove(room.selected.id)
  showNotice('roomRemoved')
}
function restoreExample() {
  room.reset()
  placing.value = null
  confirmReset.value = false
}
function onKey(event: KeyboardEvent) {
  if (confirmReset.value) {
    if (event.key === 'Escape') confirmReset.value = false
    if (event.key === 'Tab' && dialog.value) {
      const buttons = [...dialog.value.querySelectorAll<HTMLButtonElement>('button')]
      const first = buttons[0],
        last = buttons[buttons.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }
    return
  }
  if (!room.editing) return
  const tag = (event.target as HTMLElement)?.tagName
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
    event.preventDefault()
    placing.value = null
    if (event.shiftKey) room.redo()
    else room.undo()
  }
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
    event.preventDefault()
    placing.value = null
    room.redo()
  }
  if (event.key === 'Escape') {
    placing.value = null
    room.selectedId = null
  }
}
watch(confirmReset, async (open) => {
  await nextTick()
  if (open) resetCancel.value?.focus()
  else decorateButton.value?.focus()
})
onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => {
  clearTimeout(noticeTimer)
  window.removeEventListener('keydown', onKey)
  room.editing = false
  room.selectedId = null
})
</script>

<template>
  <div class="room-view">
    <header class="room-header">
      <div>
        <p class="eyebrow">{{ t('roomEyebrow') }}</p>
        <h1>
          {{ t('roomTitle') }}
          <span class="title-spark" aria-hidden="true">✦</span>
        </h1>
        <p class="subtitle">{{ t('roomSubtitle') }}</p>
      </div>
      <button
        ref="decorateButton"
        class="room-btn primary decorate-button"
        :aria-pressed="room.editing"
        @click="toggleEditing"
      >
        <svg
          v-if="!room.editing"
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path d="m15 4 5 5-11 11H4v-5L15 4Z" stroke="currentColor" stroke-width="1.8" />
          <path d="m12 7 5 5" stroke="currentColor" stroke-width="1.8" />
        </svg>
        <span v-else aria-hidden="true">✓</span>
        {{ t(room.editing ? 'roomDone' : 'roomEdit') }}
      </button>
    </header>
    <p v-if="preview" class="preview-note">{{ t('roomPreview') }}</p>
    <div v-if="room.recovered" class="recovery-note" role="status">
      {{ t('roomRecovered') }}
      <button @click="room.recovered = false">{{ t('roomDismiss') }}</button>
    </div>
    <div class="room-layout">
      <section class="scene-column">
        <div class="scene-meta">
          <span class="tiny-tag">ROOM 01</span>
          <span class="scene-caption">{{ t('roomCozy') }}</span>
          <span class="state-pill">
            <i></i>
            {{ skin.currentManifest.name }}
          </span>
        </div>
        <RoomScene
          :pet="position"
          :moving="moving"
          :facing="facing"
          :bubble="bubble"
          :placing="placing"
          @walk="walkTo"
          @interact="interact"
          @placed="placing = null"
          @cancel="placing = null"
          @notice="showNotice"
        />
        <div class="scene-footer">
          <span class="floor-hint">{{ hint }}</span>
          <span>{{ room.layout.items.length }} / 40</span>
        </div>
        <div v-if="room.editing" class="edit-toolbar">
          <div class="history-buttons">
            <button
              class="room-btn icon-btn"
              :disabled="!room.canUndo"
              :aria-label="t('roomUndo')"
              :title="t('roomUndo') + ' (Ctrl+Z)'"
              @click="undoLayout"
            >
              ↶
              <span>{{ t('roomUndo') }}</span>
            </button>
            <button
              class="room-btn icon-btn"
              :disabled="!room.canRedo"
              :aria-label="t('roomRedo')"
              :title="t('roomRedo') + ' (Ctrl+Shift+Z)'"
              @click="redoLayout"
            >
              ↷
              <span>{{ t('roomRedo') }}</span>
            </button>
          </div>
          <button v-if="room.selected" class="room-btn danger" @click="removeSelected">
            {{ t('roomRemove') }}
          </button>
          <button v-else-if="placing" class="room-btn" @click="placing = null">
            {{ t('roomCancel') }}
          </button>
          <span v-else class="toolbar-spacer"></span>
          <button class="room-btn quiet" @click="confirmReset = true">{{ t('roomReset') }}</button>
        </div>
        <div class="save-line" :class="{ unsaved: !room.saved }" role="status">
          <span aria-hidden="true">{{ room.saved ? '✓' : '!' }}</span>
          {{ t(room.saved ? 'roomSaved' : 'roomUnsaved') }}
          <button v-if="!room.saved" @click="room.persist()">{{ t('roomRetry') }}</button>
        </div>
      </section>

      <aside v-if="room.editing" class="room-aside catalog-panel">
        <div class="aside-heading">
          <h2>{{ t('roomFurniture') }}</h2>
          <span class="aside-flower" aria-hidden="true">✿</span>
        </div>
        <p class="aside-description">{{ t('roomFurnitureHint') }}</p>
        <div class="catalog-filters" :aria-label="t('roomFurniture')">
          <button
            v-for="filter in ['all', 'work', 'decor', 'rest']"
            :key="filter"
            :class="{ active: category === filter }"
            :aria-pressed="category === filter"
            @click="category = filter"
          >
            {{
              t({ all: 'roomAll', work: 'roomWork', decor: 'roomDecor', rest: 'roomRest' }[filter]!)
            }}
          </button>
        </div>
        <div class="furniture-catalog">
          <button
            v-for="type in furnitureTypes"
            :key="type"
            class="catalog-item"
            :class="{ active: placing === type }"
            :aria-pressed="placing === type"
            @click="selectFurniture(type)"
          >
            <FurnitureSprite :type="type" />
            <span>{{ isZh ? CATALOG[type].zh : CATALOG[type].en }}</span>
            <small>{{ CATALOG[type].width }} × {{ CATALOG[type].height }}</small>
          </button>
        </div>
        <div class="palette-section">
          <h3>{{ t('roomWall') }}</h3>
          <div class="swatches">
            <button
              class="swatch sage"
              :class="{ chosen: room.layout.wall === 'sage' }"
              :aria-pressed="room.layout.wall === 'sage'"
              :aria-label="t('roomSage')"
              :title="t('roomSage')"
              @click="room.setPalette('sage', room.layout.floor)"
            ></button>
            <button
              class="swatch apricot"
              :class="{ chosen: room.layout.wall === 'apricot' }"
              :aria-pressed="room.layout.wall === 'apricot'"
              :aria-label="t('roomApricot')"
              :title="t('roomApricot')"
              @click="room.setPalette('apricot', room.layout.floor)"
            ></button>
          </div>
          <h3>{{ t('roomFloor') }}</h3>
          <div class="swatches">
            <button
              class="swatch oak"
              :class="{ chosen: room.layout.floor === 'oak' }"
              :aria-pressed="room.layout.floor === 'oak'"
              :aria-label="t('roomOak')"
              :title="t('roomOak')"
              @click="room.setPalette(room.layout.wall, 'oak')"
            ></button>
            <button
              class="swatch walnut"
              :class="{ chosen: room.layout.floor === 'walnut' }"
              :aria-pressed="room.layout.floor === 'walnut'"
              :aria-label="t('roomWalnut')"
              :title="t('roomWalnut')"
              @click="room.setPalette(room.layout.wall, 'walnut')"
            ></button>
          </div>
        </div>
      </aside>

      <aside v-else class="room-aside companion-panel">
        <p class="eyebrow">{{ t('roomCompanion') }}</p>
        <h2>
          {{ skin.currentManifest.name }}
          <span class="companion-dot"></span>
        </h2>
        <p class="companion-note">{{ t('roomCompanionNote') }}</p>
        <div class="interaction-buttons">
          <button class="room-btn interaction" @click="interact('pat')">
            <span aria-hidden="true">♡</span>
            {{ t('roomPat') }}
            <span class="action-arrow" aria-hidden="true">↗</span>
          </button>
          <button class="room-btn interaction" @click="interact('wave')">
            <span aria-hidden="true">✧</span>
            {{ t('roomWave') }}
            <span class="action-arrow" aria-hidden="true">↗</span>
          </button>
          <button class="room-btn interaction" @click="interact('celebrate')">
            <span aria-hidden="true">✺</span>
            {{ t('roomCelebrate') }}
            <span class="action-arrow" aria-hidden="true">↗</span>
          </button>
        </div>
        <div class="today-small">
          <span>{{ t('todaySteps') }}</span>
          <strong>
            {{ pet.formattedSteps }}
            <small>{{ t('steps') }}</small>
          </strong>
        </div>
        <div class="energy-small">
          <div>
            <span>{{ t('roomEnergy') }}</span>
            <span>{{ Math.round(pet.energy) }}%</span>
          </div>
          <div class="energy-track">
            <i :style="{ width: Math.max(0, Math.min(100, pet.energy)) + '%' }"></i>
          </div>
        </div>
        <div class="cozy-note">
          <span aria-hidden="true">☘</span>
          {{ t('roomWalkHint') }}
        </div>
      </aside>
    </div>
    <Transition name="notice">
      <div v-if="notice" class="room-notice" role="status">{{ t(notice) }}</div>
    </Transition>
    <div v-if="confirmReset" class="dialog-backdrop" @click.self="confirmReset = false">
      <section
        ref="dialog"
        class="room-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-title"
      >
        <span class="dialog-leaf" aria-hidden="true">✿</span>
        <h2 id="reset-title">{{ t('roomResetTitle') }}</h2>
        <p>{{ t('roomResetBody') }}</p>
        <div>
          <button ref="resetCancel" class="room-btn" @click="confirmReset = false">
            {{ t('roomCancelButton') }}
          </button>
          <button class="room-btn primary" @click="restoreExample">
            {{ t('roomResetConfirm') }}
          </button>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.room-view {
  padding: 28px 28px 20px;
  min-width: 0;
  position: relative;
}
.room-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  margin-bottom: 23px;
}
.eyebrow {
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 1.8px;
  color: var(--accent-text);
  margin: 0 0 8px;
}
h1 {
  margin: 0;
  font-size: 27px;
  letter-spacing: -0.8px;
  font-weight: 750;
  color: var(--text-bright);
}
.title-spark {
  font-size: 17px;
  color: #b7a06f;
  margin-left: 10px;
  vertical-align: middle;
}
.subtitle {
  margin: 7px 0 0;
  color: var(--text-secondary);
  font-size: 12px;
  line-height: 1.7;
}
.room-btn {
  border: 1px solid var(--border-strong);
  background: var(--bg-elevated);
  border-radius: 9px;
  color: var(--text);
  padding: 9px 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-weight: 600;
  font-size: 11px;
  line-height: 1.3;
  font-family: inherit;
  cursor: pointer;
  white-space: nowrap;
  transition:
    background 0.15s,
    transform 0.15s,
    box-shadow 0.15s;
}
.room-btn:hover {
  background: var(--bg-surface-hover);
  box-shadow: 0 2px 5px var(--shadow-soft);
}
.room-btn:active {
  transform: translateY(1px);
}
.room-btn.primary {
  background: var(--accent);
  color: #fff9e9;
  border-color: transparent;
  box-shadow: 0 3px 0 #2245342a;
}
.room-btn.primary:hover {
  filter: brightness(1.08);
}
.room-btn:focus-visible,
.catalog-item:focus-visible,
.swatch:focus-visible,
.catalog-filters button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
}
.room-btn:disabled {
  opacity: 0.35;
  cursor: default;
  transform: none;
  box-shadow: none;
}
.room-btn.quiet {
  border-color: transparent;
  background: none;
  color: var(--text-secondary);
}
.room-btn.danger {
  color: var(--danger);
  background: var(--danger-bg);
  border-color: var(--danger-border);
}
.decorate-button {
  padding: 11px 15px;
  font-size: 12px;
}
.room-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 192px;
  gap: 20px;
  align-items: start;
}
.scene-column {
  min-width: 0;
}
.scene-meta {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 12px;
  min-height: 18px;
}
.tiny-tag {
  font-size: 8px;
  letter-spacing: 1.2px;
  color: var(--text-secondary);
  font-weight: 700;
  border: 1px solid var(--border-strong);
  padding: 3px 5px;
  border-radius: 4px;
  white-space: nowrap;
}
.scene-caption {
  font-size: 9px;
  color: var(--text-tertiary);
  flex: 1;
  line-height: 1.5;
}
.state-pill {
  font-size: 10px;
  display: flex;
  align-items: center;
  gap: 4px;
  color: var(--accent-text);
}
.state-pill i,
.companion-dot {
  width: 5px;
  height: 5px;
  background: #7c9b65;
  border-radius: 50%;
  display: inline-block;
}
.scene-footer {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  font-size: 9px;
  line-height: 1.7;
  color: var(--text-tertiary);
  margin: 12px 1px 0;
}
.scene-footer > span:last-child {
  white-space: nowrap;
}
.floor-hint {
  flex: 1;
}
.edit-toolbar {
  display: flex;
  gap: 6px;
  align-items: center;
  margin-top: 12px;
  flex-wrap: wrap;
}
.history-buttons {
  display: flex;
  gap: 5px;
  flex: 1;
}
.toolbar-spacer {
  flex: 1;
}
.icon-btn {
  font-size: 15px;
  padding: 7px 9px;
}
.icon-btn span {
  font-size: 10px;
}
.save-line {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  font-size: 9px;
  color: var(--text-tertiary);
  margin: 14px 0 2px;
}
.save-line.unsaved {
  color: var(--danger);
}
.save-line button,
.recovery-note button {
  border: 0;
  background: none;
  color: var(--accent-text);
  text-decoration: underline;
  cursor: pointer;
  font: inherit;
}
.room-aside {
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 18px 14px;
  margin-top: 30px;
  box-shadow: 0 3px 12px var(--shadow-soft);
}
.room-aside h2 {
  font-size: 15px;
  font-weight: 700;
  color: var(--text-bright);
  margin: 0;
}
.aside-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.aside-flower {
  font-size: 18px;
  color: #a6ad79;
}
.aside-description {
  font-size: 10px;
  color: var(--text-secondary);
  line-height: 1.7;
  margin: 9px 0 13px;
}
.catalog-filters {
  display: flex;
  gap: 3px;
  border-bottom: 1px solid var(--border);
  padding-bottom: 10px;
  margin-bottom: 9px;
}
.catalog-filters button {
  border: 0;
  background: none;
  font-weight: 500;
  font-size: 9px;
  line-height: 1.6;
  font-family: inherit;
  padding: 4px 6px;
  border-radius: 5px;
  color: var(--text-tertiary);
  cursor: pointer;
}
.catalog-filters button.active {
  background: var(--accent-bg-strong);
  color: var(--accent-text);
}
.furniture-catalog {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 7px;
}
.catalog-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  border: 1px solid var(--border);
  border-radius: 9px;
  background: var(--bg);
  padding: 6px 4px;
  cursor: pointer;
  position: relative;
  color: var(--text-secondary);
  transition:
    border-color 0.15s,
    background 0.15s;
}
.catalog-item:hover {
  border-color: var(--accent-border-strong);
}
.catalog-item.active {
  background: var(--accent-bg-strong);
  border-color: var(--accent);
  color: var(--accent-text);
}
.catalog-item svg {
  width: 49px;
  height: 49px;
  margin-bottom: 3px;
}
.catalog-item span {
  font-size: 9px;
  font-weight: 600;
  line-height: 1.5;
}
.catalog-item small {
  font-size: 8px;
  opacity: 0.65;
  margin-top: 1px;
}
.palette-section {
  border-top: 1px solid var(--border);
  margin-top: 14px;
  padding-top: 7px;
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  row-gap: 10px;
}
.palette-section h3 {
  font-size: 10px;
  font-weight: 500;
  color: var(--text-secondary);
  margin: 5px 0;
}
.swatches {
  display: flex;
  gap: 8px;
}
.swatch {
  width: 23px;
  height: 23px;
  border: 3px solid var(--bg-elevated);
  box-shadow: 0 0 0 1px var(--border-strong);
  border-radius: 6px;
  cursor: pointer;
}
.swatch.chosen {
  box-shadow: 0 0 0 2px var(--accent);
}
.swatch.sage {
  background: #b6c5a1;
}
.swatch.apricot {
  background: #dfbea1;
}
.swatch.oak {
  background: #d3b58b;
}
.swatch.walnut {
  background: #9a8068;
}
.companion-panel {
  padding: 21px 16px;
}
.companion-panel .eyebrow {
  letter-spacing: 1px;
  font-size: 9px;
}
.companion-panel h2 {
  font-size: 22px;
  letter-spacing: -0.6px;
  display: flex;
  gap: 8px;
  align-items: center;
}
.companion-note {
  font-size: 10px;
  line-height: 1.9;
  color: var(--text-secondary);
  margin: 10px 0 20px;
}
.interaction-buttons {
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin-bottom: 23px;
}
.room-btn.interaction {
  justify-content: flex-start;
  padding: 10px 12px;
  background: var(--bg);
  font-size: 11px;
}
.interaction > span:first-child {
  font-size: 16px;
  color: var(--accent-text);
  width: 18px;
}
.action-arrow {
  margin-left: auto;
  font-size: 12px;
  color: var(--text-tertiary);
}
.today-small {
  border-top: 1px solid var(--border);
  padding-top: 18px;
}
.today-small > span {
  font-size: 10px;
  color: var(--text-secondary);
}
.today-small strong {
  display: block;
  font-size: 28px;
  letter-spacing: -1px;
  margin-top: 5px;
  color: var(--text-bright);
  font-variant-numeric: tabular-nums;
}
.today-small small {
  font-size: 10px;
  font-weight: 500;
  color: var(--text-tertiary);
  margin-left: 5px;
  letter-spacing: 0;
}
.energy-small {
  margin-top: 17px;
}
.energy-small > div:first-child {
  display: flex;
  justify-content: space-between;
  font-size: 9px;
  color: var(--text-secondary);
}
.energy-track {
  height: 5px;
  background: var(--border-strong);
  border-radius: 4px;
  margin-top: 8px;
  overflow: hidden;
}
.energy-track i {
  display: block;
  height: 100%;
  background: #9eae7b;
  border-radius: 4px;
}
.cozy-note {
  margin-top: 24px;
  padding-top: 13px;
  border-top: 1px dashed var(--border-strong);
  font-size: 9px;
  line-height: 1.8;
  color: var(--text-tertiary);
}
.cozy-note > span {
  display: block;
  font-size: 21px;
  color: #9eae7b;
  margin-bottom: 5px;
}
.room-notice {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  padding: 11px 18px;
  border-radius: 10px;
  background: var(--text-bright);
  color: var(--bg);
  font-size: 11px;
  box-shadow: 0 5px 24px var(--shadow);
  z-index: 90;
  max-width: 80%;
  line-height: 1.7;
}
.notice-enter-active,
.notice-leave-active {
  transition: opacity 0.15s;
}
.notice-enter-from,
.notice-leave-to {
  opacity: 0;
}
.preview-note {
  font-size: 9px;
  color: var(--text-tertiary);
  border-left: 2px solid var(--accent-border-strong);
  padding-left: 7px;
  margin: -10px 0 18px;
}
.recovery-note {
  font-size: 11px;
  line-height: 1.7;
  background: var(--accent-bg-strong);
  padding: 12px;
  border-radius: 9px;
  margin-bottom: 15px;
  color: var(--text-secondary);
}
.dialog-backdrop {
  position: fixed;
  inset: 0;
  background: #252c2460;
  backdrop-filter: blur(3px);
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}
.room-dialog {
  max-width: 370px;
  background: var(--bg-elevated);
  border: 1px solid var(--border-strong);
  border-radius: 18px;
  padding: 28px;
  box-shadow: 0 15px 50px var(--shadow);
}
.dialog-leaf {
  font-size: 32px;
  color: var(--accent-text);
}
.room-dialog h2 {
  font-size: 18px;
  margin: 15px 0 10px;
}
.room-dialog p {
  font-size: 12px;
  line-height: 1.8;
  color: var(--text-secondary);
  margin-bottom: 22px;
}
.room-dialog > div {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
@media (max-width: 880px) {
  .room-view {
    padding: 23px 22px 18px;
  }
  .room-layout {
    grid-template-columns: minmax(0, 1fr);
    gap: 0;
  }
  .room-aside {
    margin-top: 17px;
  }
  .companion-panel {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px 20px;
  }
  .companion-panel > .eyebrow,
  .companion-panel > h2,
  .companion-panel > .companion-note {
    grid-column: 1;
  }
  .companion-panel .interaction-buttons {
    grid-column: 2;
    grid-row: 1/5;
    margin: 0;
  }
  .companion-panel .today-small {
    grid-column: 1;
    padding-top: 10px;
  }
  .cozy-note {
    display: none;
  }
  .energy-small {
    margin-top: 0;
  }
  .furniture-catalog {
    grid-template-columns: repeat(4, 1fr);
  }
  .catalog-panel {
    padding: 16px;
  }
  .palette-section {
    grid-template-columns: auto 1fr auto 1fr;
    column-gap: 18px;
  }
  .catalog-item svg {
    width: 55px;
    height: 55px;
  }
  .scene-caption {
    font-size: 10px;
  }
}
@media (prefers-reduced-motion: reduce) {
  * {
    transition: none !important;
  }
}
</style>
