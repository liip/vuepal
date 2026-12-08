import { execSync } from 'node:child_process'
import { defineConfig, devices } from '@playwright/test'

// The URL of the ddev site: https://vuepal.ddev.site, or another one when a
// worktree has its own ddev project. Stored in BASE_URL, so that the workers,
// which load this file again, don't ask ddev again.
process.env.BASE_URL ||= getSiteUrl()

function getSiteUrl(): string {
  try {
    const output = execSync('ddev describe -j', {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    })
    return JSON.parse(output).raw.primary_url
  } catch {
    throw new Error(
      'Could not get the URL of the site from `ddev describe`. Start ddev, or set BASE_URL.',
    )
  }
}

/**
 * E2E tests for the playground, running against the ddev site.
 *
 * Start it with `ddev setup` (once) and `ddev frontend`, see README.md.
 */
export default defineConfig({
  testDir: './test/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: process.env.BASE_URL,
    // ddev's certificate is not trusted in CI.
    ignoreHTTPSErrors: true,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'setup',
      testMatch: /.*\.setup\.ts/,
    },
    // Every spec runs twice: rendered on the server, and as an SPA like for
    // logged in users (see playground/server/middleware/spa.ts).
    {
      name: 'ssr',
      dependencies: ['setup'],
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'spa',
      dependencies: ['setup'],
      use: {
        ...devices['Desktop Chrome'],
        extraHTTPHeaders: { 'x-vuepal-spa': '1' },
      },
    },
  ],
})
