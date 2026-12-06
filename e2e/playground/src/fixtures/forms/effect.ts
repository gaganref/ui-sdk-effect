import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Checkbox, CheckboxGroup } from "@gaganref/ui-sdk-effect/checkbox"
import { Field } from "@gaganref/ui-sdk-effect/field"
import { RadioGroup } from "@gaganref/ui-sdk-effect/radio"
import { Switch } from "@gaganref/ui-sdk-effect/switch"
import { Schema } from "effect"
import { formsFixture as f, formsOptions } from "tests/fixtures/forms.ts"
import { mountEffect } from "../../effect/mount"

const Checked = Schema.Union([Schema.Boolean, Schema.Literal("indeterminate")])

const FixtureModel = Schema.Struct({
  action: Schema.String,
  source: Schema.String,
  submitted: Schema.String,
  terms: Checked,
  shipping: Schema.Boolean,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Reported: { action: Schema.String, source: Schema.String },
  TermsChanged: { checked: Checked, source: Schema.String },
  Submitted: { value: Schema.String },
  ToggledShipping: {},
})
type FixtureMessage = typeof FixtureMessage.Type
type H = Html.H<FixtureMessage>

// Records a change, as the other adapters' `report` does. A canceled change
// emits nothing, so it never reaches the outputs.
const reported = (name: string, value: unknown, source: string) =>
  FixtureMessage.Reported({ action: `${name}:${String(value)}`, source })

function fixture() {
  const options = formsOptions()
  const all = f.toppings.items.map((item) => item.value)
  // Cancels a change when the URL asks.
  const cancelFor =
    (name: string) => (_value: unknown, details: { cancel: () => void }) => {
      if (options.cancel === name) {
        details.cancel()
      }
    }

  // A checkbox inside a <label> with its text. The other adapters render the
  // hidden input right after the checkbox.
  const labelled = (
    h: H,
    text: string,
    key: string,
    props: Parameters<typeof Checkbox>[1]["props"]
  ) =>
    Checkbox(h, {
      key,
      props,
      view: (checkbox) =>
        h.label.children(
          checkbox
            .root(h.button)
            .class("checkbox")
            .children(
              checkbox.present("indicator")
                ? checkbox.indicator(h.span).class("checkbox-indicator")
                : null
            ),
          checkbox.input(h.input),
          text
        ),
    })

  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({
      action: "",
      source: "",
      submitted: "",
      terms: false,
      shipping: false,
    }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Reported: ({ action, source }) => $.evolve({ action, source }),
        TermsChanged: ({ checked, source }) =>
          $.evolve({
            action: `${f.terms.name}:${String(checked)}`,
            source,
            terms: checked,
          }),
        Submitted: ({ value }) => $.evolve({ submitted: value }),
        ToggledShipping: () => $.evolve({ shipping: !$.model.shipping }),
      }),
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        h.form
          .class("form")
          .attrs({ id: f.formId, "aria-label": f.formLabel })
          .on("submit", ({ entries }) =>
            FixtureMessage.Submitted({
              value: new URLSearchParams(
                entries.map(([key, value]) => [key, String(value)])
              ).toString(),
            })
          )
          .children(
            // A Field without a control part finds its control inside its
            // root: here the checkbox.
            Field(h, {
              key: "field-1",
              view: (field) =>
                field.root(h.div).children(
                  Checkbox(h, {
                    key: "checkbox-2",
                    props: {
                      name: f.terms.name,
                      value: f.terms.value,
                      required: true,
                      readOnly: options.readOnly,
                      ...(options.controlled && { checked: model.terms }),
                      onCheckedChange: cancelFor(f.terms.name),
                    },
                    onEmit: (event) => {
                      if (event._tag !== "CheckedChange") {
                        return undefined
                      }
                      const [checked, { source }] = event.args
                      return FixtureMessage.TermsChanged({ checked, source })
                    },
                    view: (checkbox) =>
                      h.div.class("row").children(
                        checkbox
                          .root(h.button)
                          .class("checkbox")
                          .children(
                            checkbox.present("indicator")
                              ? checkbox
                                  .indicator(h.span)
                                  .class("checkbox-indicator")
                              : null
                          ),
                        checkbox.input(h.input),
                        field.label(h.label).children(f.terms.label)
                      ),
                  }),
                  field.description(h.p).children(f.terms.description),
                  field.present("error", {
                    value: "terms-error",
                    match: "valueMissing",
                  })
                    ? field
                        .error(h.div, {
                          value: "terms-error",
                          match: "valueMissing",
                        })
                        .class("field-error")
                        .children(f.terms.error)
                    : null
                ),
            }),

            CheckboxGroup(h, {
              key: "checkbox-group-1",
              props: {
                name: f.toppings.name,
                defaultValue: f.toppings.defaultValue,
                allValues: all,
                required: options.toppingsRequired,
                onValueChange: cancelFor(f.toppings.name),
              },
              onEmit: (event) => {
                if (event._tag !== "ValueChange") {
                  return undefined
                }
                const [value, { source }] = event.args
                return reported(f.toppings.name, value.join(","), source)
              },
              // The group's hidden input follows the group, inside the
              // fieldset.
              view: (group) =>
                h.fieldset.children(
                  h.legend
                    .attr("id", f.toppings.legendId)
                    .children(f.toppings.legend),
                  group
                    .group(h.div)
                    .class("form")
                    .attr("aria-labelledby", f.toppings.legendId)
                    .children(
                      // Checkboxes find their group through context in the
                      // other adapters.
                      labelled(h, f.toppings.parent, "parent", {
                        group: () => group.api,
                        parent: true,
                      }),
                      ...f.toppings.items.map((item) =>
                        labelled(h, item.label, item.value, {
                          group: () => group.api,
                          value: item.value,
                        })
                      )
                    ),
                  group.groupInput(h.input)
                ),
            }),

            ...f.switches.map((item) =>
              Switch(h, {
                key: item.name,
                props: {
                  name: item.name,
                  defaultChecked: item.defaultChecked,
                  onCheckedChange: cancelFor(item.name),
                },
                onEmit: (event) => {
                  if (event._tag !== "CheckedChange") {
                    return undefined
                  }
                  const [checked, { source }] = event.args
                  return reported(item.name, checked, source)
                },
                view: (control) =>
                  h.label.children(
                    control
                      .root(h.button)
                      .class("switch")
                      .children(control.thumb(h.span).class("switch-thumb")),
                    control.input(h.input),
                    item.label
                  ),
              })
            ),

            Field(h, {
              key: "field-2",
              view: (field) =>
                field.root(h.div).children(
                  field.label(h.label).children(f.plan.label),
                  RadioGroup(h, {
                    key: "radio-group-1",
                    props: {
                      name: f.plan.name,
                      required: true,
                      defaultValue: options.plan,
                      readOnly: options.readOnly,
                      disabled: options.disabled,
                      loop: options.loop,
                      onValueChange: cancelFor(f.plan.name),
                    },
                    onEmit: (event) => {
                      if (event._tag !== "ValueChange") {
                        return undefined
                      }
                      const [value, { source }] = event.args
                      return reported(f.plan.name, value, source)
                    },
                    view: (radios) =>
                      radios
                        .group(h.div)
                        .class("form")
                        .children(
                          ...f.plan.items.map((item) => {
                            const props = {
                              value: item.value,
                              disabled: item.disabled,
                            }
                            return h.label.key(item.value).children(
                              radios
                                .root(h.button, props)
                                .class("radio")
                                .children(
                                  radios.present("indicator", props)
                                    ? radios
                                        .indicator(h.span, props)
                                        .class("radio-indicator")
                                    : null
                                ),
                              radios.input(h.input, props),
                              item.label
                            )
                          })
                        ),
                  }),
                  field.description(h.p).children(f.plan.description),
                  error(h, field, "plan-error")
                ),
            }),

            Field(h, {
              key: "field-3",
              props: { invalid: options.invalid },
              view: (field) =>
                field.root(h.div).children(
                  field.label(h.label).children(f.email.label),
                  field.control(h.input).attrs({
                    type: "email",
                    name: f.email.name,
                    required: "",
                  }),
                  field.description(h.p).children(f.email.description),
                  error(h, field, "email-error")
                ),
            }),

            options.nickname
              ? Field(h, {
                  key: "nickname",
                  view: (field) =>
                    field
                      .root(h.div)
                      .children(
                        field.label(h.label).children(f.nickname.label),
                        field
                          .control(h.input)
                          .attrs({ name: f.nickname.name, required: "" })
                      ),
                })
              : null,

            h.fieldset.disabled(model.shipping).children(
              h.legend(f.shipping.legend),
              labelled(h, f.shipping.label, "shipping", {
                name: f.shipping.name,
              })
            ),

            h.div
              .class("row")
              .children(
                h.button.attr("type", "submit").children("Save"),
                h.button.attr("type", "reset").children("Reset")
              )
          ),
        labelled(h, f.newsletter.label, "newsletter", {
          form: f.formId,
          name: f.newsletter.name,
          value: f.newsletter.value,
        }),
        h.button
          .attr("type", "button")
          .on("click", () => FixtureMessage.ToggledShipping())
          .children("Toggle shipping"),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.action),
        h.output.attr("aria-label", "Last source").children(model.source),
        h.output
          .attrs({ role: "status", "aria-label": "Submitted" })
          .children(model.submitted)
      ),
  })
}

type FieldParts = Parameters<
  NonNullable<Parameters<typeof Field>[1]["view"]>
>[0]

// A field's error while it shows, with the browser's own message.
function error(h: H, field: FieldParts, value: string) {
  return field.present("error", { value })
    ? field
        .error(h.div, { value })
        .class("field-error")
        .children(field.stateOf("error", { value }).message)
    : null
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
