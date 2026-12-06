import { Html } from "@effect/ui/html"
import { Effect, Schema } from "effect"
import { expect, it } from "vitest"
import { contents } from "../src/primitive"
import {
  fromText,
  TokenInput,
  type TokenInputRenderToken,
  TokenInputTokens,
} from "../src/token-input"
import { mounted, tick } from "./helpers"

const Named = Html.component({
  name: "Named",
  model: Schema.UndefinedOr(Schema.String),
  message: Schema.TaggedUnion({ Named: {} }),
}).make({
  init: () => undefined,
  update: () => "prompt",
  view: (h, name) =>
    h.div(
      h.button
        .class("name")
        .attr("type", "button")
        .on("click", () => ({ _tag: "Named" as const }))
        .children("Name"),
      h.form.children(
        TokenInput(h, {
          props: { defaultValue: ["Hello"], name },
          view: (input) =>
            contents(h).children(
              input.editor(h.div).attr("aria-label", "Prompt"),
              input.state.name ? input.formInput(h.textarea) : null
            ),
        })
      )
    ),
})

it("a token input named after mount renders the textarea its form submits", () =>
  mounted(Named, (app) =>
    Effect.gen(function* () {
      app.querySelector<HTMLElement>(".name")!.click()
      yield* tick
      expect(new FormData(app.querySelector("form")!).get("prompt")).toBe(
        "Hello"
      )
    })
  ))

// What each token's host shows: its content, then its kind.
const hosts = () =>
  [...document.querySelectorAll("[data-slot='token-input-host']")].map(
    (host) => host.textContent
  )

const renderToken: TokenInputRenderToken = (h, token, { label }) =>
  token.token(h.span).children(label)

// The editor takes TokenInputTokens while `custom` is on, as Solid's takes
// `renderToken`.
const Custom = Html.component({
  name: "Custom",
  model: Schema.Boolean,
  message: Schema.TaggedUnion({ Toggled: {} }),
}).make({
  init: () => true,
  update: ($) => !$.model,
  view: (h, custom) =>
    h.div(
      h.button
        .class("toggle")
        .on("click", () => ({ _tag: "Toggled" as const }))
        .children("Toggle"),
      TokenInput(h, {
        props: { defaultValue: fromText("Open [@routes.ts](file:routes.ts)") },
        view: (input) => {
          const editor = input.editor(h.div).attr("aria-label", "Prompt")
          return custom
            ? editor.onMount(
                TokenInputTokens({ input: input.instance, render: renderToken })
              )
            : editor
        },
      })
    ),
})

// Fails in Effect UI: on an element that also holds a part's mount, a dropped
// author mount is never detached. What shows without it is read, then the
// mount comes back, since a mount left running keeps the app from closing.
it.fails(
  "tokens a token input starts with show only what the render function renders, or their label without it",
  () =>
    mounted(Custom, (app) =>
      Effect.gen(function* () {
        const toggle = app.querySelector<HTMLElement>(".toggle")!
        const tokens = () =>
          document.querySelectorAll("[data-slot='token-input-token']").length
        expect(hosts()).toEqual(["routes.ts file"])
        expect(tokens()).toBe(1)
        toggle.click()
        yield* tick
        const without = { hosts: hosts(), tokens: tokens() }
        toggle.click()
        yield* tick
        expect(hosts()).toEqual(["routes.ts file"])
        expect(tokens()).toBe(1)
        expect(without).toEqual({ hosts: ["routes.ts file"], tokens: 0 })
      })
    )
)
