import { existsSync } from "node:fs"
import { fileURLToPath } from "node:url"

const fixtureRoot = fileURLToPath(
  new URL("../playground/src/fixtures/", import.meta.url)
)

/** Whether the playground has `fixture` for `framework`, like "dialog" for "effect-ssr". */
function hasFixture(fixture: string, framework: string) {
  return existsSync(`${fixtureRoot}${fixture}/${framework}.ts`)
}

export { hasFixture }
