import { ref, onUnmounted } from 'vue'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { WebviewWindow } from '@tauri-apps/api/webviewWindow'
import { Menu } from '@tauri-apps/api/menu'
import { emitTo } from '@tauri-apps/api/event'
import { usePetStore } from '@/stores/pet'
import { dispatchPetInteraction } from '@/utils/petActions'
import { useI18n } from './useI18n'

export function usePetInteraction() {
  const petStore = usePetStore()
  const currentWindow = getCurrentWindow()
  const { t } = useI18n()
  const showTooltip = ref(false),
    isHovering = ref(false),
    pressing = ref(false)
  let hoverTimer: ReturnType<typeof setTimeout> | undefined
  let dragTimer: ReturnType<typeof setTimeout> | undefined
  let cleanupDragTimer: ReturnType<typeof setTimeout> | undefined
  let clickTimer: ReturnType<typeof setTimeout> | undefined
  let isClick = true,
    clickCount = 0
  let contextMenu: Menu | null = null

  function clearHoverTimer() {
    clearTimeout(hoverTimer)
    hoverTimer = undefined
  }
  function onWindowEnter() {
    isHovering.value = true
  }
  function onWindowLeave() {
    isHovering.value = false
    pressing.value = false
    clearHoverTimer()
    showTooltip.value = false
    clearTimeout(dragTimer)
    isClick = false
  }
  function onPetEnter() {
    clearHoverTimer()
    hoverTimer = setTimeout(() => {
      showTooltip.value = true
    }, 300)
  }
  function onPetLeave() {
    clearHoverTimer()
    showTooltip.value = false
  }
  function onWindowMouseDown(e: MouseEvent) {
    if (e.button !== 0) return
    isClick = true
    pressing.value = true
    dragTimer = setTimeout(async () => {
      isClick = false
      pressing.value = false
      petStore.isDragging = true
      clearTimeout(clickTimer)
      clickCount = 0
      try {
        await currentWindow.startDragging()
      } catch (error) {
        console.warn('Could not drag pet window', error)
      } finally {
        petStore.isDragging = false
      }
    }, 150)
  }
  function onPetClick() {
    showTooltip.value = false
    clearHoverTimer()
    clickCount++
    clearTimeout(clickTimer)
    if (clickCount >= 2) {
      clickCount = 0
      void dispatchPetInteraction('poke')
    } else
      clickTimer = setTimeout(() => {
        clickCount = 0
        void dispatchPetInteraction('pat')
      }, 250)
  }
  function onWindowMouseUp(e: MouseEvent) {
    if (e.button !== 0) return
    pressing.value = false
    clearTimeout(dragTimer)
    const petEl = (e.currentTarget as HTMLElement)?.querySelector('.pet-canvas')
    if (isClick && petEl && e.target instanceof HTMLElement && petEl.contains(e.target))
      onPetClick()
    clearTimeout(cleanupDragTimer)
    cleanupDragTimer = setTimeout(() => {
      petStore.isDragging = false
    }, 50)
  }
  async function openRoom() {
    const social = await WebviewWindow.getByLabel('social')
    if (!social) return
    await emitTo('social', 'aibubu:open-room')
    await social.show()
    await social.setFocus()
  }
  async function onContextMenu(e: MouseEvent) {
    e.preventDefault()
    isClick = false
    showTooltip.value = false
    clearHoverTimer()
    clearTimeout(clickTimer)
    clearTimeout(dragTimer)
    clickCount = 0
    try {
      await contextMenu?.close()
      contextMenu = await Menu.new({
        items: [
          {
            id: 'pat',
            text: t('roomPat'),
            action: () => {
              void dispatchPetInteraction('pat')
            },
          },
          {
            id: 'wave',
            text: t('roomWave'),
            action: () => {
              void dispatchPetInteraction('wave')
            },
          },
          {
            id: 'celebrate',
            text: t('roomCelebrate'),
            action: () => {
              void dispatchPetInteraction('celebrate')
            },
          },
          { item: 'Separator' },
          {
            id: 'room',
            text: t('roomOpen'),
            action: () => {
              void openRoom().catch((error) => console.error('Could not open room', error))
            },
          },
        ],
      })
      await contextMenu.popup()
    } catch (error) {
      console.error('Could not open pet menu', error)
    }
  }
  onUnmounted(() => {
    clearHoverTimer()
    clearTimeout(dragTimer)
    clearTimeout(cleanupDragTimer)
    clearTimeout(clickTimer)
    void contextMenu?.close().catch((error) => console.warn('Could not release pet menu', error))
  })
  return {
    showTooltip,
    isHovering,
    pressing,
    onWindowEnter,
    onWindowLeave,
    onPetEnter,
    onPetLeave,
    onWindowMouseDown,
    onWindowMouseUp,
    onContextMenu,
  }
}
