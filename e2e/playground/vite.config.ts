import { fileURLToPath } from "node:url"
import { defineConfig } from "vite"
import { ssrFixtures } from "./ssr-plugin.ts"

export default defineConfig({
  plugins: [ssrFixtures()],
  resolve: {
    alias: [
      {
        find: /^tests\//,
        replacement: fileURLToPath(new URL("../tests/", import.meta.url)),
      },
    ],
  },
  // main.ts loads core's own modules by file, so core is served as files,
  // not bundled, and those are the instances the adapter uses.
  optimizeDeps: { exclude: ["@ui-sdk/core"] },
})
