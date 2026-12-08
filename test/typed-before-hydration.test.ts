// Text typed into inputs the model owns, while the page is still the server's
// markup, stays and reaches the model once the page hydrates.
import { UiSchema } from "effect/ui"
import { Html, HtmlHydrate, HtmlServer } from "effect/ui/html"
import { Effect, Layer, Schema } from "effect"
import { describe, expect, it } from "vitest"
import { Input } from "../src/input"
import { tick } from "./helpers"

const names = ["one", "two", "three", "four"] as const

const Message = UiSchema.TaggedEnum({
  Typed: { name: Schema.String, value: Schema.String },
})

const App = Html.component({
  name: "App",
  model: Schema.Record(Schema.String, Schema.String),
  message: Message,
}).make({
  init: () => ({}),
  update: ($, { name, value }) => ({ ...$.model, [name]: value }),
  view: (h, model) =>
    h.form.children(
      h.output.children(JSON.stringify(model)),
      ...names.map((name) =>
        Input(h, {
          key: name,
          props: { value: model[name] ?? "" },
          onEmit: (event) => Message.Typed({ name, value: event.args[0] }),
          view: (input) => input.root(h.input).attr("name", name),
        })
      )
    ),
})

// How an app hydrates: as an effect the caller runs, or as a launched Layer.
const ways = {
  "as an effect": HtmlHydrate.hydrateEffect,
  "as a launched Layer": (...args: Parameters<typeof HtmlHydrate.hydrate>) =>
    Effect.forkScoped(Layer.launch(HtmlHydrate.hydrate(...args))),
}

// Renders the app as a server would, types `typed` into the markup, then
// hydrates it. Gives what each input shows and what the model holds.
const hydratedAfterTyping = (
  typed: ReadonlyArray<string>,
  hydrate: (typeof ways)[keyof typeof ways]
) =>
  Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const rendered = yield* HtmlServer.renderToHtml(App, {}, { budget: 0 })
        const container = yield* Effect.acquireRelease(
          Effect.sync(() =>
            document.body.appendChild(document.createElement("div"))
          ),
          (element) => Effect.sync(() => element.remove())
        )
        container.innerHTML = rendered.html
        const field = (name: string) =>
          container.querySelector<HTMLInputElement>(`input[name="${name}"]`)!
        for (const name of typed) {
          field(name).value = name
        }
        yield* hydrate(App, {}, container, rendered.state)
        yield* tick
        return {
          shown: Object.fromEntries(
            names.map((name) => [name, field(name).value])
          ),
          model: JSON.parse(container.querySelector("output")!.textContent!),
        }
      })
    )
  )

describe.each(Object.entries(ways))("hydrated %s", (_name, hydrate) => {
  it.each([
    [["one", "two", "three", "four"]],
    [["one", "three", "four"]],
    [["three", "four"]],
    [["two"]],
  ])("text typed into %j before hydration stays", async (typed) => {
    const text = Object.fromEntries(typed.map((name) => [name, name]))
    const { shown, model } = await hydratedAfterTyping(typed, hydrate)
    expect(model).toEqual(text)
    expect(shown).toEqual({ one: "", two: "", three: "", four: "", ...text })
  })
})
