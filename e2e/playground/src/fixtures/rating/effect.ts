import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { ratingItemValues, type RatingOptions } from "@ui-sdk/core/rating"
import { createRatingController, Rating } from "@gaganref/ui-sdk-effect/rating"
import { Schema } from "effect"
import { ratingOptions } from "tests/fixtures/page.ts"
import { ratingFixture } from "tests/fixtures/rating.ts"
import { mountEffect } from "../../effect/mount"

const { quality, value, average } = ratingFixture

const FixtureModel = Schema.Struct({
  action: Schema.String,
  submitted: Schema.String,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Rated: { action: Schema.String },
  Submitted: { entries: Schema.String },
})
type FixtureMessage = typeof FixtureMessage.Type

type H = Html.H<FixtureMessage>

// A rating's stars, each with a radio and an input per score it picks, as
// React's `Rating` renders its items. `star` adds the item's icon.
function rating(
  h: H,
  key: string,
  options: RatingOptions,
  attrs: Readonly<Record<string, string | undefined>>,
  star?: (fill: string) => ReturnType<H["span"]["attr"]>,
  onEmit?: (event: {
    readonly _tag: string
    readonly args: ReadonlyArray<unknown>
  }) => FixtureMessage | undefined
) {
  const max = options.max ?? 5
  const step = options.step ?? 1
  return Rating(h, {
    key,
    props: options,
    onEmit,
    view: (r) =>
      r
        .root(h.div)
        .attrs(attrs)
        .children(
          ...Array.from({ length: max }, (_, at) => {
            const index = at + 1
            return r.item(h.span.key(String(index)), { index }).children(
              star ? star(String(r.stateOf("item", { index }).fill)) : null,
              ...ratingItemValues(index, step).flatMap((score) => [
                r.radio(h.button.key(`radio-${score}`), {
                  value: String(score),
                }),
                r.input(h.input.key(`input-${score}`), {
                  value: String(score),
                }),
              ])
            )
          })
        ),
  })
}

// Everything read from the URL, and the controller, is made once per page or
// server render.
function fixture() {
  const controller = createRatingController()
  const { cancel, disabled } = ratingOptions()

  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({ action: "", submitted: "" }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Rated: ({ action }) => $.evolve({ action }),
        Submitted: ({ entries }) => $.evolve({ submitted: entries }),
      }),
    view: (h, model) =>
      h.form
        .class("fixture")
        .on("submit", ({ entries }) =>
          FixtureMessage.Submitted({
            entries: entries.map(([key, entry]) => `${key}=${entry}`).join("&"),
          })
        )
        .children(
          h.button.attr("type", "button").children("Before"),
          rating(
            h,
            "quality",
            {
              name: quality.name,
              defaultValue: quality.defaultValue,
              disabled,
              controller,
              onValueChange: (score, details) => {
                if (score === cancel) {
                  details.cancel()
                }
              },
            },
            { "aria-label": quality.label },
            (fill) => h.span.class("star").children(fill),
            (event) =>
              event._tag === "ValueChange"
                ? FixtureMessage.Rated({
                    action: `${String(event.args[0])}:${(event.args[1] as { reason: string }).reason}`,
                  })
                : undefined
          ),
          h.button.attr("type", "button").children("After"),
          rating(
            h,
            "value",
            { name: value.name, step: value.step, deselectable: true },
            { "aria-label": value.label }
          ),
          rating(
            h,
            "average",
            {
              value: average.value,
              getValueLabel: average.getValueLabel,
              readOnly: true,
            },
            {}
          ),
          h.button.attr("type", "submit").children("Save"),
          h.button.attr("type", "reset").children("Reset"),
          h.button
            .attr("type", "button")
            .on("click", () => {
              controller.setValue(5)
              return undefined
            })
            .children("Rate five"),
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
