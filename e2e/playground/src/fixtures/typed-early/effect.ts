import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Input } from "@gaganref/ui-sdk-effect/input"
import { Schema } from "effect"
import { mountEffect } from "../../effect/mount"

// Four inputs whose text the model owns, and what the model heard of each.
const names = ["one", "two", "three", "four"] as const

const FixtureMessage = UiSchema.TaggedEnum({
  Typed: { name: Schema.String, value: Schema.String },
})

function fixture() {
  return Html.component({
    name: "Fixture",
    model: Schema.Record(Schema.String, Schema.String),
    message: FixtureMessage,
  }).make({
    init: () => ({}),
    update: ($, { name, value }) => ({ ...$.model, [name]: value }),
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        h.output.attr("id", "model").children(JSON.stringify(model)),
        ...names.map((name) =>
          Input(h, {
            key: name,
            props: { value: model[name] ?? "" },
            onEmit: (event) =>
              FixtureMessage.Typed({ name, value: event.args[0] }),
            view: (input) =>
              input.root(h.input).attr("aria-label", name).attr("name", name),
          })
        )
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
