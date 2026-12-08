// @vitest-environment jsdom
// A part that refuses presses refuses them inside a shadow root too. At the
// window a click from a shadow root has the root's host as its target, which
// happy-dom doesn't do, so these run in jsdom.
import { UiSchema } from "effect/ui"
import { BrowserHost, Html } from "effect/ui/html"
import { Effect, Schema } from "effect"
import { describe, expect, it } from "vitest"
import { Button } from "../src/button"
import { tick } from "./helpers"

const Message = UiSchema.TaggedEnum({ Pressed: {} })

// A submit button the author marks as refusing presses, as a pending button
// is, and the author's own button beside it.
const App = Html.component({
  name: "App",
  model: Schema.Number,
  message: Message,
}).make({
  init: () => 0,
  update: ($) => $.model + 1,
  view: (h, presses) =>
    h.form.children(
      h.output.class("presses").children(String(presses)),
      Button(h, {
        key: "refusing",
        view: (button) =>
          button
            .root(h.button.attr("type", "submit"))
            .class("refusing")
            .attr("aria-disabled", "true")
            .on("click", () => Message.Pressed())
            .children(h.span.class("label").children("Save")),
      }),
      h.button
        .attr("type", "button")
        .class("own")
        .on("click", () => Message.Pressed())
        .children("Own")
    ),
})

// Mounts the app in a container the test places, clicks `selector`, and
// says what the click did.
const clickIn = (
  place: (container: HTMLElement) => () => void,
  selector: string
) =>
  Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const container = document.createElement("div")
        yield* Effect.acquireRelease(
          Effect.sync(() => place(container)),
          (remove) => Effect.sync(remove)
        )
        yield* BrowserHost.mountEffect(App, {}, container)
        yield* tick
        let submits = 0
        container.addEventListener("submit", (event) => {
          event.preventDefault()
          submits++
        })
        const event = new MouseEvent("click", {
          bubbles: true,
          cancelable: true,
          composed: true,
        })
        container.querySelector<HTMLElement>(selector)!.dispatchEvent(event)
        yield* tick
        return {
          refused: event.defaultPrevented,
          presses: container.querySelector(".presses")!.textContent,
          submits,
        }
      })
    )
  )

const inDocument = (container: HTMLElement) => {
  document.body.append(container)
  return () => container.remove()
}
const inShadowRoot = (mode: ShadowRootMode) => (container: HTMLElement) => {
  const host = document.body.appendChild(document.createElement("div"))
  host.attachShadow({ mode }).append(container)
  return () => host.remove()
}

describe.each([
  ["a document", inDocument],
  ["an open shadow root", inShadowRoot("open")],
  ["a closed shadow root", inShadowRoot("closed")],
])("in %s", (_name, place) => {
  it("a part that refuses presses takes no click and submits nothing", async () => {
    expect(await clickIn(place, ".refusing")).toEqual({
      refused: true,
      presses: "0",
      submits: 0,
    })
  })

  it("a click on what is inside that part does nothing either", async () => {
    expect(await clickIn(place, ".refusing .label")).toEqual({
      refused: true,
      presses: "0",
      submits: 0,
    })
  })

  it("the author's own button beside it still works", async () => {
    expect(await clickIn(place, ".own")).toEqual({
      refused: false,
      presses: "1",
      submits: 0,
    })
  })
})
