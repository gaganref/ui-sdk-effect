import type { Component } from "@effect/ui"
import { HtmlServer } from "@effect/ui/html"
import { Effect } from "effect"

// Renders an Effect fixture in Node for `/__ssr`, with the page's URL
// standing in for `location`. The state the client adopts follows the
// markup, in a script the hydrating page takes out again.
type Fixture = { fixture: () => Component.Any }

const fixtures = import.meta.glob("../fixtures/*/effect-ssr.ts") as Record<
  string,
  () => Promise<Fixture>
>

// Renders run one at a time: a render can wait on Effect's scheduler, and
// another request's URL mustn't stand in for `location` meanwhile.
let queue: Promise<unknown> = Promise.resolve()

async function render(load: () => Promise<Fixture>, url: string) {
  const { fixture } = await load()
  const realm = globalThis as { location?: unknown }
  realm.location = new URL(url)
  try {
    // No data to wait for: the budget is for fetches and provided Layers.
    const rendered = await Effect.runPromise(
      HtmlServer.renderToHtml(fixture() as never, {}, { budget: 0 })
    )
    return `${rendered.html}<script type="application/json" data-effect-state>${HtmlServer.serializeState(rendered.state)}</script>`
  } finally {
    delete realm.location
  }
}

function renderFixture(fixture: string, url: string) {
  const load = fixtures[`../fixtures/${fixture}/effect-ssr.ts`]
  if (!load) {
    return Promise.reject(new Error(`No Effect fixture for ${fixture}.`))
  }
  const rendering = queue.then(() => render(load, url))
  queue = rendering.catch(() => undefined)
  return rendering
}

export { renderFixture }
