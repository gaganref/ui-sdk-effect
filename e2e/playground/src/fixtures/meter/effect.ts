import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Meter, type MeterOptions } from "@gaganref/ui-sdk-effect/meter"
import { Schema } from "effect"
import { meterFixture } from "tests/fixtures/meter.ts"
import { mountEffect } from "../../effect/mount"

const { storage, requests, disk, score } = meterFixture

const meters = [
  {
    label: requests.label,
    value: requests.value,
    max: requests.max,
    getValueLabel: requests.valueLabel,
  },
  { label: disk.label, value: disk.value, max: disk.max, format: disk.format },
  { label: score.label, value: score.value, min: score.min, max: score.max },
]

const FixtureMessage = UiSchema.TaggedEnum({
  Filled: {},
  Reset: {},
})

function fixture() {
  return Html.component({
    name: "Fixture",
    model: Schema.Number,
    message: FixtureMessage,
  }).make({
    init: () => storage.value,
    update: ($, message) =>
      FixtureMessage.match(message, {
        Filled: () => $.model + storage.step,
        Reset: () => storage.value,
      }),
    view: (h, value) => {
      const gauge = (label: string, props: MeterOptions) =>
        Meter(h, {
          key: label,
          props,
          view: (meter) =>
            meter
              .root(h.div)
              .class("gauge")
              .children(
                meter.label(h.span).children(label),
                meter
                  .value(h.span)
                  .class("gauge-value")
                  .children(meter.stateOf("value").text),
                meter
                  .track(h.div)
                  .class("gauge-track")
                  .children(meter.indicator(h.div).class("gauge-indicator"))
              ),
        })
      return h.div
        .class("fixture")
        .children(
          h.button("Before"),
          gauge(storage.label, { value }),
          ...meters.map(({ label, ...props }) => gauge(label, props)),
          h.button.on("click", () => FixtureMessage.Filled()).children("Fill"),
          h.button.on("click", () => FixtureMessage.Reset()).children("Reset"),
          h.button("After"),
          h.output.attrs({ role: "status", "aria-label": "Last action" })
        )
    },
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
