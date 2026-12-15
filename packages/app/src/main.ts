import { createApp } from 'vue'
import { createPinia } from 'pinia'
import './styles/main.css'

async function bootstrap() {
  if (import.meta.env.DEV && import.meta.env.VITE_ROOM_PREVIEW === 'true') {
    const { setupPreview } = await import('./dev/preview')
    await setupPreview()
  }
  const { default: App } = await import('./App.vue')
  createApp(App).use(createPinia()).mount('#app')
}
void bootstrap().catch((error) => {
  console.error('Could not start application', error)
  const root = document.getElementById('app')
  if (root) root.textContent = '应用启动失败，请检查启动日志。'
})
