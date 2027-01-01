import { defineConfig } from "@playwright/test"

// Each session can run its own playground with PLAYGROUND_PORT, so parallel work never shares a server.
const port = process.env.PLAYGROUND_PORT ?? "5300"

// *-ssr fixtures render to a string in Node, then hydrate it.
const frameworks = ["effect", "effect-ssr"]

const isCI = !!process.env.CI

// CI serves a build of the playground; PLAYGROUND_BUILD=1 does the same for a
// run of your own. See the web server below.
const built = isCI || process.env.PLAYGROUND_BUILD === "1"

export default defineConfig<{ playground: boolean }>({
  testDir: "specs",
  fullyParallel: true,
  forbidOnly: isCI,
  // One retry in CI, which records a trace of what failed.
  retries: isCI ? 1 : 0,
  workers: isCI ? 2 : undefined,
  reporter: isCI ? [["github"], ["dot"]] : [["list"]],
  use: {
    baseURL: `http://localhost:${port}`,
    trace: isCI ? "on-first-retry" : "off",
    playground: true,
  },
  projects: frameworks.map((framework) => ({
    name: framework,
    use: { browserName: "chromium" as const, framework },
  })),
  globalTimeout: isCI ? 5 * 60_000 : 0,
  webServer: {
    command: built
      ? `NODE_ENV=development vite build && NODE_ENV=development vite build --ssr src/ssr/effect.ts --outDir dist-ssr && vite preview --port ${port} --strictPort`
      : `vite --port ${port} --strictPort`,
    cwd: "../playground",
    url: `http://localhost:${port}`,
    reuseExistingServer: !isCI,
  },
})
