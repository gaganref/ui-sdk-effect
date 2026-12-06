import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Field, FieldSet } from "@gaganref/ui-sdk-effect/field"
import { Input, InputGroup } from "@gaganref/ui-sdk-effect/input"
import { Textarea } from "@gaganref/ui-sdk-effect/textarea"
import { Schema } from "effect"
import { mountEffect } from "../../effect/mount"

const FixtureMessage = UiSchema.TaggedEnum({
  Rendered: {},
})

// Parts rendered as other elements, and from their state.
function fixture() {
  return Html.component({
    name: "Fixture",
    model: Schema.Number,
    message: FixtureMessage,
  }).make({
    init: () => 0,
    update: ($, message) =>
      FixtureMessage.match(message, { Rendered: () => $.model + 1 }),
    view: (h, renders) =>
      h.div.class("fixture").children(
        h.button("Before"),
        FieldSet(h, {
          key: "field-set-1",
          view: (set) =>
            set
              .set(h.fieldset)
              .class("form")
              .children(
                set.legend(h.div).children("Legend as a div"),
                Field(h, {
                  key: "field-1",
                  view: (field) =>
                    field.root(h.div).children(
                      field.label(h.label).children("Render function"),
                      Input(h, {
                        key: "input-1",
                        view: (input) =>
                          input
                            .root(field.control(h.input))
                            .class("input")
                            .attr(
                              "data-state",
                              input.stateOf("root").filled ? "filled" : "empty"
                            ),
                      })
                    ),
                }),
                Field(h, {
                  key: "field-2",
                  view: (field) =>
                    field.root(h.div).children(
                      field.label(h.label).children("Class from state"),
                      Textarea(h, {
                        key: "textarea-1",
                        props: { autoResize: true },
                        view: (textarea) =>
                          textarea
                            .root(field.control(h.textarea))
                            .class(
                              `textarea ${textarea.stateOf("root").filled ? "is-filled" : "is-empty"}`
                            ),
                      })
                    ),
                }),
                InputGroup(h, {
                  key: "input-group-1",
                  view: (group) =>
                    group
                      .group(h.div)
                      .class("input-group")
                      .children(
                        Input(h, {
                          key: "input-2",
                          view: (input) =>
                            input
                              .root(h.input)
                              .class("input")
                              .attr("aria-label", "Search"),
                        }),
                        group.present("clear")
                          ? group
                              .clear(h.span)
                              .attrs({
                                role: "button",
                                tabindex: "0",
                                "aria-label": "Clear search",
                              })
                              .children("×")
                          : null
                      ),
                })
              ),
        }),
        h.button
          .attr("type", "button")
          .on("click", () => FixtureMessage.Rendered())
          .children(`Render again (${renders})`),
        h.button("After")
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
