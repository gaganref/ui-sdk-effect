import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Field } from "@gaganref/ui-sdk-effect/field"
import { NumberInput } from "@gaganref/ui-sdk-effect/number-input"
import { Schema } from "effect"
import {
  numberInputFixture as f,
  numberInputOptions,
} from "tests/fixtures/number-input.ts"
import { mountEffect } from "../../effect/mount"

const FixtureModel = Schema.Struct({
  action: Schema.String,
  commits: Schema.Array(Schema.String),
  submitted: Schema.String,
  quantity: Schema.NullOr(Schema.Number),
})

const FixtureMessage = UiSchema.TaggedEnum({
  Changed: { name: Schema.String, value: Schema.NullOr(Schema.Number) },
  Committed: { name: Schema.String, value: Schema.NullOr(Schema.Number) },
  Submitted: { value: Schema.String },
})

const currency = { style: "currency" as const, currency: f.amount.currency }

// A field's number input: its changes and commits, under its name.
const report =
  (name: string) =>
  (event: { readonly _tag: string; readonly args: ReadonlyArray<unknown> }) =>
    event._tag === "ValueChange"
      ? FixtureMessage.Changed({ name, value: event.args[0] as number | null })
      : event._tag === "ValueCommit"
        ? FixtureMessage.Committed({
            name,
            value: event.args[0] as number | null,
          })
        : undefined

function fixture() {
  const options = numberInputOptions()
  const shared = {
    wheel: options.wheel,
    disabled: options.disabled,
    readOnly: options.readOnly,
    locale: options.locale,
  }
  // Cancels a change when the URL asks. A canceled change emits nothing.
  const cancelFor =
    (name: string) =>
    (_value: number | null, details: { cancel: () => void }) => {
      if (options.cancel === name) {
        details.cancel()
      }
    }
  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({
      action: "",
      commits: [],
      submitted: "",
      quantity: options.quantity,
    }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Changed: ({ name, value }) =>
          $.evolve({
            action: `${name}:${String(value)}`,
            ...(name === f.quantity.name ? { quantity: value } : {}),
          }),
        Committed: ({ name, value }) =>
          $.evolve({
            commits: [...$.model.commits, `${name}:${String(value)}`],
          }),
        Submitted: ({ value }) => $.evolve({ submitted: value }),
      }),
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        h.form
          .class("form")
          .attr("aria-label", f.formLabel)
          .on("submit", ({ entries }) =>
            FixtureMessage.Submitted({
              value: new URLSearchParams(
                entries as Array<[string, string]>
              ).toString(),
            })
          )
          .children(
            // The field finds the number input's text input itself, since no
            // part ties it to the field. The number input takes the name,
            // which the field would otherwise write on that text input too.
            Field(h, {
              key: "field-1",
              view: (field) =>
                field.root(h.div).children(
                  field.label(h.label).children(f.quantity.label),
                  NumberInput(h, {
                    key: "number-input-1",
                    props: {
                      ...shared,
                      name: f.quantity.name,
                      min: f.quantity.min,
                      max: f.quantity.max,
                      required: options.required,
                      ...(options.controlled
                        ? { value: model.quantity }
                        : { defaultValue: options.quantity }),
                      onValueChange: cancelFor(f.quantity.name),
                    },
                    onEmit: report(f.quantity.name),
                    view: (input) =>
                      input.root(h.div).children(
                        input
                          .group(h.div)
                          .class("number-input-group")
                          .children(
                            input
                              .decrement(h.button)
                              .attr("aria-label", f.quantity.decrement)
                              .children("−"),
                            input
                              .control(h.input)
                              .class("number-input-control"),
                            input
                              .increment(h.button, {
                                disabled: options.disabledIncrement,
                              })
                              .attr("aria-label", f.quantity.increment)
                              .children("+")
                          ),
                        input.hiddenInput(h.input)
                      ),
                  }),
                  field.description(h.p).children(f.quantity.description)
                ),
            }),
            Field(h, {
              key: "field-2",
              view: (field) =>
                field.root(h.div).children(
                  field.label(h.label).children(f.amount.label),
                  NumberInput(h, {
                    key: "number-input-2",
                    props: {
                      ...shared,
                      name: f.amount.name,
                      defaultValue: f.amount.defaultValue,
                      min: options.amountMin,
                      step: f.amount.step,
                      format: currency,
                      onValueChange: cancelFor(f.amount.name),
                    },
                    onEmit: report(f.amount.name),
                    view: (input) =>
                      input
                        .root(h.div)
                        .children(
                          input
                            .scrubArea(h.span)
                            .class("number-input-scrub")
                            .children(f.amount.scrub),
                          input
                            .group(h.div)
                            .class("number-input-group")
                            .children(
                              input
                                .decrement(h.button)
                                .attr("aria-label", f.amount.decrement)
                                .children("−"),
                              input
                                .control(h.input)
                                .class("number-input-control"),
                              input
                                .increment(h.button)
                                .attr("aria-label", f.amount.increment)
                                .children("+")
                            ),
                          input.hiddenInput(h.input)
                        ),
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
