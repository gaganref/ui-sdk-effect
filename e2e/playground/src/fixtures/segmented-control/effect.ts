import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import {
  createSegmentedControlController,
  SegmentedControl,
} from "@gaganref/ui-sdk-effect/segmented-control"
import { Schema } from "effect"
import {
  indicatorOptions,
  segmentedControlOptions,
} from "tests/fixtures/page.ts"
import { segmentedControlFixture as f } from "tests/fixtures/segmented-control.ts"
import { mountEffect } from "../../effect/mount"

const FixtureModel = Schema.Struct({
  action: Schema.String,
  submitted: Schema.String,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Changed: { action: Schema.String },
  Submitted: { submitted: Schema.String },
})

function fixture() {
  const controller = createSegmentedControlController()
  const { cancel, ...options } = segmentedControlOptions()
  const indicator = indicatorOptions()

  // Runs before the change, so it can cancel the one the URL names.
  function onValueChange(
    value: string | null,
    details: { cancel: () => void }
  ) {
    if (value === cancel) {
      details.cancel()
    }
  }

  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({ action: "", submitted: "" }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Changed: ({ action }) => $.evolve({ action }),
        Submitted: ({ submitted }) => $.evolve({ submitted }),
      }),
    view: (h, model) =>
      h.form
        .class("fixture")
        .on("submit", ({ entries }) =>
          FixtureMessage.Submitted({
            submitted: entries
              .map(([key, value]) => `${key}=${value}`)
              .join("&"),
          })
        )
        .children(
          h.button.attr("type", "button").children("Before"),
          SegmentedControl(h, {
            props: { name: f.name, controller, ...options, onValueChange },
            onEmit: (event) =>
              event._tag === "ValueChange"
                ? FixtureMessage.Changed({
                    action: `${event.args[0]}:${event.args[1].reason}`,
                  })
                : undefined,
            view: (control) =>
              control
                .root(h.div)
                .attr("aria-label", f.label)
                .children(
                  control.present("indicator", indicator)
                    ? control.indicator(h.span, indicator)
                    : null,
                  // Each item's hidden native radio follows it, and takes
                  // part in the form.
                  ...f.items.flatMap((item) => {
                    const props = { value: item.value, disabled: item.disabled }
                    return [
                      control
                        .item(h.button.key(item.value), props)
                        .children(item.label),
                      control.input(h.input.key(`${item.value}-input`), props),
                    ]
                  })
                ),
          }),
          h.button.attr("type", "button").children("After"),
          h.button.attr("type", "submit").children("Save"),
          h.button.attr("type", "reset").children("Reset"),
          h.button
            .attr("type", "button")
            .on("click", () => {
              controller.setValue("calendar")
              return undefined
            })
            .children("Show calendar"),
          h.output
            .attrs({ role: "status", "aria-label": "Last action" })
            .children(model.action),
          h.output.attr("aria-label", "Submitted").children(model.submitted)
        ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
