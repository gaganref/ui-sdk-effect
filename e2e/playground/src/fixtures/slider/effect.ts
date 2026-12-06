import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Field } from "@gaganref/ui-sdk-effect/field"
import { Slider } from "@gaganref/ui-sdk-effect/slider"
import { Schema } from "effect"
import { sliderFixture as f, sliderOptions } from "tests/fixtures/slider.ts"
import { mountEffect } from "../../effect/mount"

type H = Html.H<typeof FixtureMessage.Type>
type Parts = Parameters<NonNullable<Parameters<typeof Slider>[1]["view"]>>[0]

const SliderValue = Schema.Union([Schema.Number, Schema.Array(Schema.Number)])

const FixtureModel = Schema.Struct({
  action: Schema.String,
  commits: Schema.Array(Schema.String),
  submitted: Schema.String,
  volume: SliderValue,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Changed: { name: Schema.String, value: SliderValue },
  Committed: { name: Schema.String, value: SliderValue },
  Submitted: { query: Schema.String },
})

// A slider's value, its track with the given thumbs, and the hidden input the
// form submits, which every adapter renders after the slider's content.
function sliderParts(
  h: H,
  slider: Parts,
  thumbs: ReadonlyArray<string | undefined>
) {
  return slider.root(h.div).children(
    slider
      .value(h.output)
      .class("slider-value")
      .children(slider.stateOf("value").text),
    slider
      .control(h.div)
      .class("slider-control")
      .children(
        slider
          .track(h.div)
          .class("slider-track")
          .children(
            slider.indicator(h.div).class("slider-indicator"),
            ...thumbs.map((label, index) => {
              // Thumbs are told apart by their index.
              const thumb = { index, id: String(index) }
              return slider
                .thumb(h.div.key(String(index)), thumb)
                .class("slider-thumb")
                .children(
                  slider.thumbInput(h.input, thumb).attr("aria-label", label)
                )
            })
          )
      ),
    slider.input(h.input)
  )
}

// Everything read from the URL is read once per page or server render.
function fixture() {
  const options = sliderOptions()
  const shared = {
    orientation: options.orientation,
    disabled: options.disabled,
    largeStep: options.largeStep,
    locale: options.locale,
  }
  // Cancels a change when the URL asks.
  const report =
    (name: string) =>
    (_value: number | number[], details: { cancel: () => void }) => {
      if (options.cancel === name) {
        details.cancel()
      }
    }
  // A change that went through, and a commit, as fixture messages.
  const emitted =
    (name: string) =>
    (event: {
      readonly _tag: string
      readonly args: readonly [number | number[], ...unknown[]]
    }) =>
      event._tag === "ValueChange"
        ? FixtureMessage.Changed({ name, value: event.args[0] })
        : event._tag === "ValueCommit"
          ? FixtureMessage.Committed({ name, value: event.args[0] })
          : undefined

  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({
      action: "",
      commits: [],
      submitted: "",
      volume: options.volume,
    }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Changed: ({ name, value }) =>
          $.evolve({
            action: `${name}:${String(value)}`,
            ...(name === f.volume.name && { volume: value }),
          }),
        Committed: ({ name, value }) =>
          $.evolve({
            commits: [...$.model.commits, `${name}:${String(value)}`],
          }),
        Submitted: ({ query }) => $.evolve({ submitted: query }),
      }),
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        h.form
          .class("form")
          .attr("aria-label", f.formLabel)
          .on("submit", ({ entries }) =>
            FixtureMessage.Submitted({
              query: new URLSearchParams(
                entries.map(([name, value]) => [name, value])
              ).toString(),
            })
          )
          .children(
            Field(h, {
              key: "volume",
              view: (field) =>
                field.root(h.div).children(
                  field.label(h.label).children(f.volume.label),
                  Slider(h, {
                    props: {
                      ...shared,
                      name: f.volume.name,
                      format: options.volumeFormat,
                      ...(options.controlled
                        ? { value: model.volume as number | number[] }
                        : { defaultValue: options.volume }),
                      onValueChange: report(f.volume.name),
                    },
                    onEmit: emitted(f.volume.name),
                    view: (slider) => sliderParts(h, slider, [undefined]),
                  }),
                  field.description(h.p).children(f.volume.description)
                ),
            }),
            Field(h, {
              key: "price",
              view: (field) =>
                field.root(h.div).children(
                  field.label(h.label).children(f.price.label),
                  Slider(h, {
                    props: {
                      ...shared,
                      name: f.price.name,
                      defaultValue: options.price,
                      minStepsBetweenThumbs: options.minSteps,
                      format: options.format,
                      onValueChange: report(f.price.name),
                    },
                    onEmit: emitted(f.price.name),
                    view: (slider) => sliderParts(h, slider, f.price.thumbs),
                  })
                ),
            }),
            h.div
              .class("row")
              .children(
                h.button.attr("type", "submit").children("Save"),
                h.button.attr("type", "reset").children("Reset")
              )
          ),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.action),
        h.output
          .attrs({ role: "status", "aria-label": "Committed" })
          .children(model.commits.join(" ")),
        h.output
          .attrs({ role: "status", "aria-label": "Submitted" })
          .children(model.submitted)
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
