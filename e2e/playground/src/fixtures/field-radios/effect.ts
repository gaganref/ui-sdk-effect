import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Field } from "@gaganref/ui-sdk-effect/field"
import { RadioGroup } from "@gaganref/ui-sdk-effect/radio"
import { Schema } from "effect"
import {
  fieldRadiosFixture as f,
  fieldRadiosOptions,
} from "tests/fixtures/field.ts"
import { mountEffect } from "../../effect/mount"

const FixtureMessage = UiSchema.TaggedEnum({
  ToggledFirst: {},
})

// The group is its field's control and each radio its row's, so the server
// markup names them. The radio takes its field's `disabled` as a prop, which
// the other adapters' radios read from their field's context.
function fixture() {
  const { disabledField } = fieldRadiosOptions()
  return Html.component({
    name: "Fixture",
    model: Schema.Boolean,
    message: FixtureMessage,
  }).make({
    init: () => false,
    update: ($, message) =>
      FixtureMessage.match(message, {
        ToggledFirst: () => !$.model,
      }),
    view: (h, firstDisabled) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Field(h, {
          view: (field) =>
            field.root(h.div).children(
              field.label(h.label).children(f.label),
              RadioGroup(h, {
                props: { name: f.name },
                view: (group) =>
                  field
                    .control(group.group(h.div))
                    .class("form")
                    .children(
                      ...f.sizes.map((size, index) => {
                        const fieldDisabled = index === 0 && disabledField
                        const disabled =
                          (index === 0 && firstDisabled) || fieldDisabled
                        const { value } = size
                        return Field(h, {
                          key: value,
                          props: { disabled: fieldDisabled },
                          view: (row) =>
                            row
                              .root(h.div)
                              .class("row")
                              .children(
                                row
                                  .control(
                                    group.root(h.button, { value, disabled })
                                  )
                                  .class("radio")
                                  .children(
                                    group.present("indicator", { value })
                                      ? group
                                          .indicator(h.span, { value })
                                          .class("radio-indicator")
                                      : null
                                  ),
                                group.input(h.input, { value, disabled }),
                                row.label(h.label).children(size.label)
                              ),
                        })
                      })
                    ),
              })
            ),
        }),
        h.button("After"),
        h.button
          .on("click", () => FixtureMessage.ToggledFirst())
          .children(f.disableFirst)
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
