import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { NumberInput } from "@gaganref/ui-sdk-effect/number-input"
import { Slider } from "@gaganref/ui-sdk-effect/slider"
import { Schema } from "effect"
import { mountEffect } from "../../effect/mount"

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
})

// The slider's one thumb.
const thumb = { index: 0, id: "0" }

// Parts rendered as other elements, and from their state. One fixture covers
// Slider and Number Input.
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
        Slider(h, {
          props: { defaultValue: 40 },
          onEmit: (event) =>
            event._tag === "ValueChange"
              ? FixtureMessage.Acted({
                  action: `brightness:${String(event.args[0])}`,
                })
              : undefined,
          view: (slider) => {
            const { dragging } = slider.stateOf("indicator")
            return slider.root(h.div).children(
              slider
                .value(h.output)
                .class("slider-value")
                .children(`Brightness ${slider.stateOf("value").text}`),
              slider
                .control(h.div)
                .class("slider-control")
                .children(
                  slider
                    .track(h.div)
                    .class("slider-track")
                    .children(
                      slider
                        .indicator(h.div)
                        .class(
                          `slider-indicator ${dragging ? "is-dragging" : "is-idle"}`
                        )
                        .style({ opacity: dragging ? "0.5" : "1" }),
                      slider
                        .thumb(h.span, thumb)
                        .class("slider-thumb")
                        .children(
                          h.span
                            .class("thumb-label")
                            .children(
                              String(slider.stateOf("thumb", thumb).thumbValue)
                            ),
                          slider
                            .thumbInput(h.input, thumb)
                            .attr("aria-label", "Brightness")
                        )
                    )
                ),
              slider.input(h.input)
            )
          },
        }),
        NumberInput(h, {
          props: { defaultValue: 8, max: 9 },
          view: (input) =>
            input
              .root(h.div)
              .attr("aria-label", "Count")
              .children(
                input.control(h.input).attr("aria-label", "Count"),
                input
                  .increment(h.button)
                  .attr("aria-label", "Increase count")
                  .children(
                    input.stateOf("increment").disabled ? "At most" : "More"
                  ),
                input.hiddenInput(h.input)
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
