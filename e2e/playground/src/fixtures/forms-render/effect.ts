import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Checkbox } from "@gaganref/ui-sdk-effect/checkbox"
import { Field } from "@gaganref/ui-sdk-effect/field"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { RadioGroup } from "@gaganref/ui-sdk-effect/radio"
import { Switch } from "@gaganref/ui-sdk-effect/switch"
import { Schema } from "effect"
import { mountEffect } from "../../effect/mount"

const FixtureModel = Schema.Struct({
  action: Schema.String,
  nickname: Schema.String,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Acted: { action: Schema.String },
  Typed: { nickname: Schema.String },
})

// Parts rendered as other elements and from their state. Every checkbox
// renders its hidden input right after it, as in the other adapters.
function fixture() {
  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({ action: "", nickname: "" }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Acted: ({ action }) => $.evolve({ action }),
        Typed: ({ nickname }) => $.evolve({ nickname }),
      }),
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        h.form
          .class("form")
          .attr("aria-label", "Rendering")
          .on("submit", () => undefined)
          .children(
            Checkbox(h, {
              key: "checkbox-1",
              onEmit: (event) =>
                event._tag === "CheckedChange"
                  ? FixtureMessage.Acted({ action: `span:${event.args[0]}` })
                  : undefined,
              view: (box) =>
                h.label.children(
                  box
                    .root(h.span)
                    .class("checkbox")
                    .children(
                      box.present("indicator")
                        ? box.indicator(h.span).class("checkbox-indicator")
                        : null
                    ),
                  box.input(h.input),
                  "Rendered as a span"
                ),
            }),
            Checkbox(h, {
              key: "checkbox-2",
              view: (box) =>
                contents(h).children(
                  box
                    .root(h.button)
                    .attr("aria-label", "Render function")
                    .children(box.stateOf("root").checked ? "On" : "Off"),
                  box.input(h.input)
                ),
            }),
            Checkbox(h, {
              key: "checkbox-3",
              view: (box) =>
                contents(h).children(
                  box
                    .root(h.button)
                    .attr("aria-label", "Class from state")
                    .class(
                      `checkbox ${box.stateOf("root").checked ? "is-checked" : "is-unchecked"}`
                    ),
                  box.input(h.input)
                ),
            }),
            Switch(h, {
              key: "switch-1",
              props: { defaultChecked: true },
              view: (control) =>
                h.label.children(
                  control
                    .root(h.button)
                    .class("switch")
                    .children(
                      control
                        .thumb(h.span)
                        .children(control.stateOf("thumb").checked ? "I" : "O")
                    ),
                  control.input(h.input),
                  "Labelled thumb"
                ),
            }),
            RadioGroup(h, {
              key: "radio-group-1",
              props: { defaultValue: "small" },
              onEmit: (event) =>
                event._tag === "ValueChange"
                  ? FixtureMessage.Acted({ action: `size:${event.args[0]}` })
                  : undefined,
              view: (radios) =>
                radios
                  .group(h.div)
                  .attr("aria-label", "Size")
                  .children(
                    ...["small", "large"].map((value) =>
                      h.label
                        .key(value)
                        .children(
                          radios.root(h.span, { value }).class("radio"),
                          radios.input(h.input, { value }),
                          value === "small" ? "Small" : "Large"
                        )
                    )
                  ),
            }),
            Field(h, {
              key: "field-1",
              view: (field) =>
                field.root(h.div).children(
                  field.label(h.label).children("Nickname"),
                  field
                    .control(h.input)
                    .value(model.nickname)
                    .on("input", ({ value }) =>
                      FixtureMessage.Typed({ nickname: value })
                    )
                ),
            })
          ),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.action)
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
