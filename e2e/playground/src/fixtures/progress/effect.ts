import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Progress, type ProgressOptions } from "@gaganref/ui-sdk-effect/progress"
import { Schema } from "effect"
import { progressFixture } from "tests/fixtures/progress.ts"
import { mountEffect } from "../../effect/mount"

const { upload, loading, files, disk } = progressFixture

const bars: (ProgressOptions & { label: string })[] = [
  { label: loading.label, value: null },
  {
    label: files.label,
    value: files.value,
    max: files.max,
    getValueLabel: (value) => files.valueLabel(value!),
  },
  { label: disk.label, value: disk.value, max: disk.max, format: disk.format },
]

const FixtureMessage = UiSchema.TaggedEnum({
  Advanced: {},
  Restarted: {},
})

function fixture() {
  return Html.component({
    name: "Fixture",
    model: Schema.Number,
    message: FixtureMessage,
  }).make({
    init: () => upload.value,
    update: ($, message) =>
      FixtureMessage.match(message, {
        Advanced: () => Math.min(100, $.model + upload.step),
        Restarted: () => upload.value,
      }),
    view: (h, value) => {
      const bar = (label: string, props: ProgressOptions) =>
        Progress(h, {
          key: label,
          props,
          view: (progress) =>
            progress
              .root(h.div)
              .class("gauge")
              .children(
                progress.label(h.span).children(label),
                progress
                  .value(h.span)
                  .class("gauge-value")
                  .children(progress.stateOf("value").text),
                progress
                  .track(h.div)
                  .class("gauge-track")
                  .children(progress.indicator(h.div).class("gauge-indicator"))
              ),
        })
      return h.div
        .class("fixture")
        .children(
          h.button("Before"),
          bar(upload.label, { value }),
          ...bars.map(({ label, ...props }) => bar(label, props)),
          h.button
            .on("click", () => FixtureMessage.Advanced())
            .children("Advance"),
          h.button
            .on("click", () => FixtureMessage.Restarted())
            .children("Restart"),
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
