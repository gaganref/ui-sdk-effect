import { defineConfig } from "@playwright/test"
import { specsThatSkip } from "./fixture-files"

// Each session can run its own playground with PLAYGROUND_PORT, so parallel work never shares a server.
const port = process.env.PLAYGROUND_PORT ?? "5300"

// *-ssr fixtures render to a string in Node, then hydrate it.
const frameworks = ["effect", "effect-data", "effect-ssr"]

const isCI = !!process.env.CI

// CI serves a build of the playground; PLAYGROUND_BUILD=1 does the same for a
// run of your own. See the web server below.
const built = isCI || process.env.PLAYGROUND_BUILD === "1"

// The popups that can present as a sheet run their shared specs once more as
// one, through ?presentation=sheet. Specs that measure placement against the
// trigger skip themselves there (see `isSheet` in fixtures.ts).
const sheetSpecs = [
  "menu",
  "popover",
  "dialog",
  "select",
  "combobox",
  "autocomplete",
].map((component) => `**/${component}.spec.ts`)

export default defineConfig<{ playground: boolean }>({
  testDir: "specs",
  fullyParallel: true,
  forbidOnly: isCI,
  // A few specs time out now and then under a full run's load. Retries
  // report them as flaky, as the fork's CI does.
  retries: 2,
  workers: isCI ? 2 : undefined,
  reporter: isCI ? [["github"], ["dot"]] : [["list"]],
  use: {
    baseURL: `http://localhost:${port}`,
    trace: isCI ? "on-first-retry" : "off",
    playground: true,
  },
  projects: [
    // Specs that would only skip stay out of a project.
    ...frameworks.map((framework) => ({
      name: framework,
      use: { browserName: "chromium" as const, framework },
      testIgnore: specsThatSkip(framework),
    })),
    {
      name: "effect-sheet",
      use: {
        browserName: "chromium" as const,
        framework: "effect",
        fixtureOptions: { presentation: "sheet" },
      },
      testMatch: sheetSpecs,
      testIgnore: specsThatSkip("effect"),
    },
  ],
  globalTimeout: isCI ? 25 * 60_000 : 0,
  webServer: {
    command: built
      ? `NODE_ENV=development vite build && NODE_ENV=development vite build --ssr src/ssr/effect.ts --outDir dist-ssr && vite preview --port ${port} --strictPort`
      : `vite --port ${port} --strictPort`,
    cwd: "../playground",
    url: `http://localhost:${port}`,
    reuseExistingServer: !isCI,
  },
})
