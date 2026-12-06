import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { DatePicker } from "@gaganref/ui-sdk-effect/date-picker"
import { Field } from "@gaganref/ui-sdk-effect/field"
import { Schema } from "effect"
import {
  datePickerFieldFixture as f,
  datePickerFieldOptions,
  datePickerFixture,
} from "tests/fixtures/date-picker.ts"
import { mountEffect } from "../../effect/mount"
import {
  calendar,
  calendarIcon,
  hiddenInputs,
  popup,
} from "../date-picker/effect"

const FixtureModel = Schema.Struct({
  submitted: Schema.String,
  shown: Schema.Boolean,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Submitted: { submitted: Schema.String },
  Removed: {},
})

// No context hands the field's name and `disabled` to the date picker here,
// so it takes them as options, and the field finds its input inside its root.
// Its hidden input submits under that name, as in the other adapters.
function fixture() {
  const { required, disabled } = datePickerFieldOptions()
  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({ submitted: "", shown: true }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Submitted: ({ submitted }) => $.evolve({ submitted }),
        Removed: () => $.evolve({ shown: false }),
      }),
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        h.form
          .on("submit", ({ entries }) =>
            FixtureMessage.Submitted({ submitted: JSON.stringify(entries) })
          )
          .children(
            Field(h, {
              props: { disabled },
              view: (field) =>
                field
                  .root(h.div)
                  .class("field")
                  .children(
                    field.label(h.label).children(f.label),
                    model.shown
                      ? DatePicker(h, {
                          props: {
                            today: datePickerFixture.today,
                            name: datePickerFixture.name,
                            disabled,
                            required,
                          },
                          view: (picker) =>
                            picker
                              .root(h.div)
                              .class("date-picker")
                              .children(
                                picker.input(h.input.key("start"), {
                                  id: "start",
                                }),
                                picker
                                  .trigger(h.button)
                                  .children(calendarIcon(h)),
                                picker
                                  .hint(h.span)
                                  .class("date-picker-hint")
                                  .children(picker.stateOf("hint").placeholder),
                                popup(
                                  h,
                                  picker,
                                  picker
                                    .content(h.div)
                                    .class("date-picker-content")
                                    .children(...calendar(h, picker))
                                ),
                                ...hiddenInputs(h, picker, {
                                  start: datePickerFixture.name,
                                })
                              ),
                        })
                      : null,
                    field.description(h.p).children(f.description),
                    field.present("error")
                      ? field
                          .error(h.div)
                          .class("field-error")
                          .children(field.stateOf("error").message)
                      : null
                  ),
            }),
            h.button.attr("type", "submit").children("Submit"),
            h.button
              .attr("type", "button")
              .on("click", () => FixtureMessage.Removed())
              .children("Remove date picker")
          ),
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
