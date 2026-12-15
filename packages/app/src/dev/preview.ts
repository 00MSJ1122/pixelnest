import { mockIPC, mockWindows } from '@tauri-apps/api/mocks'

export async function setupPreview() {
  const response = await fetch('/skins/order.json')
  const skinIds: string[] = await response.json()
  if (!localStorage.getItem('aibubu-lang')) localStorage.setItem('aibubu-lang', 'zh')
  if (!localStorage.getItem('aibubu-theme')) localStorage.setItem('aibubu-theme', 'light')
  const dateString = (date: Date) =>
    [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0'),
    ].join('-')
  const today = dateString(new Date())
  mockIPC(
    (command) => {
      if (command === 'list_skins') return skinIds.map((id) => ({ id, builtin: true }))
      if (command === 'load_steps')
        return {
          date: today,
          steps: 1786,
          peakScore: 72,
          activeMinutes: 86,
          hourlySteps: Array.from({ length: 24 }, (_, h) => (h > 8 && h < 18 ? 90 + h * 3 : 0)),
          providerMinutes: { 'codex-cli': 54, cursor: 32 },
        }
      if (command === 'load_step_history')
        return [2200, 1480, 3160, 980, 2410, 1620].map((steps, index) => {
          const date = new Date()
          date.setDate(date.getDate() - index - 1)
          return { date: dateString(date), steps, peakScore: 65, activeMinutes: 60 }
        })
      if (command.includes('is_enabled') || command.includes('is_visible')) return false
      if (command.includes('get_self_peer_id')) return 'room-preview'
      if (command.includes('get_peers')) return []
      return null
    },
    { shouldMockEvents: true },
  )
  mockWindows('social')
}
