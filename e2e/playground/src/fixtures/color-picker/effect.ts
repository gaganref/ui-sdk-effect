import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import {
  ColorPicker,
  createColorPickerController,
} from "@gaganref/ui-sdk-effect/color-picker"
import { Schema } from "effect"
import { colorPickerFixture } from "tests/fixtures/color-picker.ts"
import { colorPickerOptions } from "tests/fixtures/page.ts"
import { mountEffect } from "../../effect/mount"

const FixtureModel = Schema.Struct({
  action: Schema.String,
  committed: Schema.String,
  submitted: Schema.String,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
  Committed: { value: Schema.String },
  Submitted: { value: Schema.String },
})

// A slider's thumb takes its channel and id from its slider in the other
// adapters. Effect parts don't inherit props, and two sliders would share one
// generated id, so each slider and its thumb get the same props here.
const sliders = [
  { channel: "hue", id: "color-picker-hue" },
  { channel: "alpha", id: "color-picker-alpha" },
] as const

function fixture() {
  const controller = createColorPickerController()
  const { cancel, ...options } = colorPickerOptions()
  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({ action: "", committed: "", submitted: "" }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Acted: ({ action }) => $.evolve({ action }),
        Committed: ({ value }) => $.evolve({ committed: value }),
        Submitted: ({ value }) => $.evolve({ submitted: value }),
      }),
    view: (h, model) =>
      h.form
        .class("fixture")
        .on("submit", ({ entries }) =>
          FixtureMessage.Submitted({
            value: entries.map(([key, value]) => `${key}=${value}`).join("&"),
          })
        )
        .children(
          h.button.attr("type", "button").children("Before"),
          ColorPicker(h, {
            props: {
              name: colorPickerFixture.name,
              controller,
              ...options,
              onValueChange: (_value, details) => {
                if (cancel) {
                  details.cancel()
                }
              },
            },
            onEmit: (event) => {
              if (event._tag === "ValueChange") {
                const [value, details] = event.args
                return FixtureMessage.Acted({
                  action: `${value}:${details.reason}`,
                })
              }
              if (event._tag === "ValueCommit") {
                const [value, details] = event.args
                return FixtureMessage.Committed({
                  value: `${value}:${details.reason}`,
                })
              }
              return undefined
            },
            view: (picker) =>
              picker
                .root(h.div)
                .attr("aria-label", colorPickerFixture.label)
                .children(
                  picker
                    .area(h.div)
                    .children(
                      options.space === "oklch"
                        ? picker.areaCanvas(h.canvas)
                        : null,
                      picker.areaThumb(h.div)
                    ),
                  ...sliders.map((slider) =>
                    picker
                      .slider(h.div.key(slider.channel), slider)
                      .children(picker.sliderThumb(h.div, slider))
                  ),
                  picker
                    .input(h.input)
                    .attr("aria-label", colorPickerFixture.inputLabel),
                  picker.channelInput(h.input, { channel: "alpha" }),
                  picker.swatch(h.div),
                  picker.eyeDropper(h.button).children("Pick from screen"),
                  picker
                    .swatches(h.div)
                    .attr("aria-label", "Presets")
                    .children(
                      ...colorPickerFixture.swatches.map((swatch) =>
                        picker.swatchItem(h.button.key(swatch), {
                          value: swatch,
                        })
                      )
                    ),
                  picker.hiddenInput(h.input)
                ),
          }),
          h.button.attr("type", "button").children("After"),
          h.button.attr("type", "submit").children("Save"),
          h.button.attr("type", "reset").children("Reset"),
          h.button
            .attr("type", "button")
            .on("click", () => {
              controller.setValue("rebeccapurple")
              return undefined
            })
            .children("Use purple"),
          h.output
            .attrs({ role: "status", "aria-label": "Last action" })
            .children(model.action),
          h.output.attr("aria-label", "Committed").children(model.committed),
          h.output.attr("aria-label", "Submitted").children(model.submitted)
        ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
