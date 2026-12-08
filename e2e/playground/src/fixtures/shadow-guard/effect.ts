import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Button } from "@gaganref/ui-sdk-effect/button"
import { Schema } from "effect"
import { mountEffect } from "../../effect/mount"

// A form with a submit button that refuses presses, as a pending one does,
// and what its presses and submits did. With `?shadow`, it mounts inside a
// shadow root.
const FixtureMessage = UiSchema.TaggedEnum({ Pressed: {}, Submitted: {} })

function fixture() {
  return Html.component({
    name: "Fixture",
    model: Schema.Struct({ presses: Schema.Number, submits: Schema.Number }),
    message: FixtureMessage,
  }).make({
    init: () => ({ presses: 0, submits: 0 }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Pressed: () => $.evolve({ presses: (presses) => presses + 1 }),
        Submitted: () => $.evolve({ submits: (submits) => submits + 1 }),
      }),
    view: (h, model) =>
      h.form
        .class("fixture")
        .on("submit", () => FixtureMessage.Submitted())
        .children(
          h.button.attr("type", "button").children("Before"),
          h.output.attr("id", "presses").children(String(model.presses)),
          h.output.attr("id", "submits").children(String(model.submits)),
          Button(h, {
            key: "save",
            view: (button) =>
              button
                .root(h.button.attr("type", "submit"))
                .attr("aria-disabled", "true")
                .on("click", () => FixtureMessage.Pressed())
                .children("Save"),
          }),
          h.button
            .attr("type", "button")
            .on("click", () => FixtureMessage.Pressed())
            .children("Own")
        ),
  })
}

function mount(root: HTMLElement) {
  const inShadow = new URLSearchParams(location.search).has("shadow")
  const container = inShadow
    ? root
        .appendChild(document.createElement("div"))
        .attachShadow({ mode: "open" })
        .appendChild(document.createElement("div"))
    : root
  return mountEffect(fixture(), container)
}

export { fixture, mount }
