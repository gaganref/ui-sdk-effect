import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Meter } from "@gaganref/ui-sdk-effect/meter"
import { Schema } from "effect"
import { mountEffect } from "../../effect/mount"

const FixtureMessage = UiSchema.TaggedEnum({
  Filled: {},
})

// Parts rendered as other elements, and from their state.
function fixture() {
  return Html.component({
    name: "Fixture",
    model: Schema.Number,
    message: FixtureMessage,
  }).make({
    init: () => 40,
    update: (_$, message) =>
      FixtureMessage.match(message, {
        Filled: () => 90,
      }),
    view: (h, value) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Meter(h, {
          props: { value },
          view: (meter) =>
            meter
              .root(h.section)
              .attr("aria-label", "Memory")
              .class(
                `gauge ${meter.stateOf("root").percent >= 80 ? "is-high" : "is-ok"}`
              )
              .children(
                meter
                  .value(h.span)
                  .children(`${meter.stateOf("value").text} used`),
                meter
                  .track(h.div)
                  .class("gauge-track")
                  .children(meter.indicator(h.div).class("gauge-indicator"))
              ),
        }),
        h.button.on("click", () => FixtureMessage.Filled()).children("Fill"),
        h.button("After"),
        h.output.attrs({ role: "status", "aria-label": "Last action" })
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
