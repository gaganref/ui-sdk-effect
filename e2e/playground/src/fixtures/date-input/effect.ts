import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { createDateInputController, DateInput } from "@gaganref/ui-sdk-effect/date-input"
import { Field } from "@gaganref/ui-sdk-effect/field"
import { TimeInput } from "@gaganref/ui-sdk-effect/time-input"
import { Schema } from "effect"
import {
  dateInputAction,
  dateInputFixture as f,
  dateInputOptions,
} from "tests/fixtures/date-input.ts"
import { mountEffect } from "../../effect/mount"

const FixtureModel = Schema.Struct({
  action: Schema.String,
  submitted: Schema.String,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Changed: { action: Schema.String },
  Submitted: { submitted: Schema.String },
})

type Msg = typeof FixtureMessage.Type
type SegmentedParts = Parameters<
  NonNullable<Parameters<typeof DateInput>[1]["view"]>
>[0]

// The segments the locale orders, an input for each one typed in and a span
// for the text between, then the hidden input the value submits with.
function segments(h: Html.H<Msg>, input: SegmentedParts) {
  return input
    .root(h.div)
    .class("date-input")
    .children(
      ...input.stateOf("root").segments.map((segment) =>
        segment.editable
          ? input.segment(h.input.key(segment.key), {
              segment,
              id: segment.key,
            })
          : input
              .segment(h.span.key(segment.key), { segment, id: segment.key })
              .children(segment.text)
      ),
      input.hiddenInput(h.input)
    )
}

// A field finds its control inside its root, since no part ties the input to
// it, and doesn't hand it its name through context, so each input takes the
// name as an option.
function fixture() {
  const controller = createDateInputController()
  const { date, time, cancel, ...shared } = dateInputOptions()

  // Runs before the change, so it can cancel the one the URL names.
  function onDateChange(value: string | null, details: { cancel: () => void }) {
    if (cancel && value === cancel) {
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
      h.div.class("fixture").children(
        h.button("Before"),
        h.form
          .attr("aria-label", f.form.label)
          .on("submit", ({ entries }) =>
            FixtureMessage.Submitted({ submitted: JSON.stringify(entries) })
          )
          .children(
            Field(h, {
              key: "field-1",
              view: (field) =>
                field
                  .root(h.div)
                  .class("field")
                  .children(
                    field.label(h.label).children(f.date.label),
                    DateInput(h, {
                      key: "date-input-1",
                      props: {
                        ...date,
                        ...shared,
                        name: f.date.name,
                        controller,
                        onValueChange: onDateChange,
                      },
                      onEmit: (event) =>
                        event._tag === "ValueChange"
                          ? FixtureMessage.Changed({
                              action: dateInputAction.change(
                                "date",
                                event.args[0],
                                event.args[1].reason
                              ),
                            })
                          : undefined,
                      view: (input) => segments(h, input),
                    }),
                    field.present("error")
                      ? field
                          .error(h.div)
                          .class("field-error")
                          .children(field.stateOf("error").message)
                      : null
                  ),
            }),
            Field(h, {
              key: "field-2",
              view: (field) =>
                field
                  .root(h.div)
                  .class("field")
                  .children(
                    field.label(h.label).children(f.time.label),
                    TimeInput(h, {
                      key: "time-input-1",
                      props: { ...time, ...shared, name: f.time.name },
                      onEmit: (event) =>
                        event._tag === "ValueChange"
                          ? FixtureMessage.Changed({
                              action: dateInputAction.change(
                                "time",
                                event.args[0],
                                event.args[1].reason
                              ),
                            })
                          : undefined,
                      // Time Input's slots and state are Date Input's.
                      view: (input) =>
                        segments(h, input as unknown as SegmentedParts),
                    })
                  ),
            }),
            h.button.attr("type", "submit").children(f.form.submit),
            h.button.attr("type", "reset").children(f.form.reset)
          ),
        h.button
          .on("click", () => {
            controller.setValue(f.filled)
            return undefined
          })
          .children("Set date"),
        h.button
          .on("click", () => {
            controller.clear()
            return undefined
          })
          .children("Clear date"),
        h.button("After"),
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
