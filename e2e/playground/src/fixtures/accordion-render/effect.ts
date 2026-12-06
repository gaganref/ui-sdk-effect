import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Accordion } from "@gaganref/ui-sdk-effect/accordion"
import { Schema } from "effect"
import { describeValue } from "tests/fixtures/accordion.ts"
import { mountEffect } from "../../effect/mount"

const FixtureMessage = UiSchema.TaggedEnum({
  Changed: { value: Schema.Array(Schema.String) },
})

const overview = { value: "overview" }
const details = { value: "details" }

// Parts rendered as other elements, and from their state.
function fixture() {
  return Html.component({
    name: "Fixture",
    model: Schema.String,
    message: FixtureMessage,
  }).make({
    init: () => "",
    update: (_$, message) =>
      FixtureMessage.match(message, {
        Changed: ({ value }) => describeValue(value),
      }),
    view: (h, action) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Accordion(h, {
          props: { defaultValue: ["overview"] },
          onEmit: (event) =>
            event._tag === "ValueChange"
              ? FixtureMessage.Changed({ value: event.args[0] })
              : undefined,
          view: (acc) => {
            const trigger = acc.stateOf("trigger", overview)
            return acc
              .root(h.div)
              .class("accordion")
              .children(
                acc
                  .item(h.div.key("overview"), overview)
                  .class(
                    `accordion-item ${acc.stateOf("item", overview).open ? "is-open" : "is-closed"}`
                  )
                  .children(
                    acc
                      .header(h.h2, overview)
                      .class("accordion-header")
                      .children(
                        acc
                          .trigger(h.button, overview)
                          .class("accordion-trigger")
                          .children(
                            "Overview",
                            h.span
                              .attr("aria-hidden", "true")
                              .children(` ${trigger.open ? "−" : "+"}`),
                            h.span
                              .class("index")
                              .attr("hidden", "")
                              .children(String(trigger.index))
                          )
                      ),
                    acc.present("panel", overview)
                      ? acc
                          .panel(h.section, overview)
                          .class("accordion-panel")
                          .children("The overview panel.")
                      : null
                  ),
                acc
                  .item(h.div.key("details"), details)
                  .class("accordion-item")
                  .children(
                    acc
                      .header(h.h3, details)
                      .class("accordion-header")
                      .children(
                        acc
                          .trigger(h.div, details)
                          .class("accordion-trigger")
                          .children("Details")
                      ),
                    acc.present("panel", details)
                      ? acc
                          .panel(h.div, details)
                          .class("accordion-panel")
                          .children("The details panel.")
                      : null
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
