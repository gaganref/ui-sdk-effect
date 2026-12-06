import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { PasswordInput } from "@gaganref/ui-sdk-effect/password-input"
import { Schema } from "effect"
import { mountEffect } from "../../effect/mount"

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
})

// Parts rendered as other elements, and from their state.
function fixture() {
  return Html.component({
    name: "Fixture",
    model: Schema.String,
    message: FixtureMessage,
  }).make({
    init: () => "",
    update: (_$, message) =>
      FixtureMessage.match(message, { Acted: ({ action }) => action }),
    view: (h, action) =>
      h.div.class("fixture").children(
        h.button("Before"),
        PasswordInput(h, {
          onEmit: (event) =>
            event._tag === "VisibleChange"
              ? FixtureMessage.Acted({ action: `visible: ${event.args[0]}` })
              : undefined,
          view: (password) => {
            const { visible } = password.stateOf("toggle")
            return password
              .root(h.div)
              .class("password-input")
              .children(
                password
                  .control(h.input)
                  .class("input")
                  .attr("aria-label", "Password"),
                password
                  .toggle(h.span)
                  .attr("aria-label", "Show password")
                  .class(
                    `password-toggle ${visible ? "is-visible" : "is-hidden"}`
                  )
                  .children(
                    h.span
                      .attr("aria-hidden", "true")
                      .children(visible ? "Hide" : "Show")
                  )
              )
          },
        }),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(action)
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
