import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Collapsible } from "@gaganref/ui-sdk-effect/collapsible"
import { Schema } from "effect"
import { mountEffect } from "../../effect/mount"

const FixtureMessage = UiSchema.TaggedEnum({
  Changed: { action: Schema.String },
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
      FixtureMessage.match(message, { Changed: ({ action }) => action }),
    view: (h, action) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Collapsible(h, {
          onEmit: (event) =>
            event._tag === "OpenChange"
              ? FixtureMessage.Changed({
                  action: event.args[0] ? "open" : "closed",
                })
              : undefined,
          view: (collapsible) =>
            collapsible
              .root(h.div)
              .class(
                `collapsible ${collapsible.state.open ? "is-open" : "is-closed"}`
              )
              .children(
                collapsible
                  .trigger(h.div)
                  .class("collapsible-trigger")
                  .children(
                    "Files",
                    h.span
                      .attr("aria-hidden", "true")
                      .children(
                        ` ${collapsible.stateOf("trigger").open ? "−" : "+"}`
                      )
                  ),
                collapsible.present("panel")
                  ? collapsible
                      .panel(h.section)
                      .class("collapsible-panel")
                      .children("The files panel.")
                  : null
              ),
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
