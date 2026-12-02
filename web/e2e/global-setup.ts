import { execSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

/**
 * Starts the end-to-end API (docker compose profile "e2e") and reloads the demo
 * data into its own database before every run. With E2E_API_URL set (CI), the
 * API is already running and E2E_RESET_COMMAND resets it.
 */
export default function globalSetup() {
  const run = (command: string) => execSync(command, { cwd: root, stdio: 'inherit' })
  if (process.env.E2E_API_URL) {
    if (process.env.E2E_RESET_COMMAND) run(process.env.E2E_RESET_COMMAND)
    return
  }
  run('docker compose --profile e2e up -d --wait api-e2e')
  run('docker compose exec -T api-e2e bin/rails sogo:e2e_reset')
}
