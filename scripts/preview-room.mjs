import { spawn } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const url = 'http://127.0.0.1:1420'
const noOpen = process.argv.includes('--no-open')
function openBrowser() {
  if (noOpen) return
  const commands =
    process.platform === 'win32'
      ? ['rundll32.exe', ['url.dll,FileProtocolHandler', url]]
      : process.platform === 'darwin'
        ? ['open', [url]]
        : ['xdg-open', [url]]
  const child = spawn(commands[0], commands[1], {
    windowsHide: true,
    detached: true,
    stdio: 'ignore',
  })
  child.on('error', (error) => console.error('Open this URL in your browser:', url, error.message))
  child.unref()
}
let running = false
try {
  const response = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(1000) })
  running = response.headers.get('x-aibubu-room-preview') === 'true'
} catch {
  /* no existing preview */
}
if (running) {
  console.info('AIbubu Pixel Room is running:', url)
  openBrowser()
} else {
  const child = spawn(
    process.execPath,
    [
      resolve(root, 'packages/app/node_modules/vite/bin/vite.js'),
      '--host',
      '127.0.0.1',
      '--port',
      '1420',
      ...(noOpen ? [] : ['--open']),
    ],
    {
      cwd: resolve(root, 'packages/app'),
      stdio: 'inherit',
      windowsHide: true,
      env: { ...process.env, VITE_ROOM_PREVIEW: 'true' },
    },
  )
  child.on('error', (error) => {
    console.error(error)
    process.exitCode = 1
  })
  child.on('exit', (code) => {
    process.exitCode = code ?? 1
  })
}
