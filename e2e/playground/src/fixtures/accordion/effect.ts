import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Accordion, createAccordionController } from "@gaganref/ui-sdk-effect/accordion"
import { Schema } from "effect"
import { accordionFixture, describeValue } from "tests/fixtures/accordion.ts"
import { accordionOptions } from "tests/fixtures/page.ts"
import { mountEffect } from "../../effect/mount"

const FixtureModel = Schema.Struct({
  action: Schema.String,
  complete: Schema.String,
  warrantyEnabled: Schema.Boolean,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Changed: { value: Schema.Array(Schema.String) },
  ToggledWarranty: {},
  Completed: { value: Schema.String, open: Schema.Boolean },
})

function fixture() {
  const controller = createAccordionController()
  const { cancel, ...options } = accordionOptions()

  // Runs before the change, so it can cancel opening the item the URL names.
  function onValueChange(value: string[], details: { cancel: () => void }) {
    if (
      cancel &&
      value.includes(cancel) &&
      !controller.getValue().includes(cancel)
    ) {
      details.cancel()
    }
  }

  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({ action: "", complete: "", warrantyEnabled: false }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Changed: ({ value }) => $.evolve({ action: describeValue(value) }),
        ToggledWarranty: () =>
          $.evolve({ warrantyEnabled: !$.model.warrantyEnabled }),
        Completed: ({ value, open }) =>
          $.evolve({ complete: `${value} ${open ? "open" : "closed"}` }),
      }),
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Accordion(h, {
          props: { ...options, controller, onValueChange },
          onEmit: (event) =>
            event._tag === "ValueChange"
              ? FixtureMessage.Changed({ value: event.args[0] })
              : event._tag === "ItemOpenChangeComplete"
                ? FixtureMessage.Completed({
                    value: event.value ?? "",
                    open: event.args[0],
                  })
                : undefined,
          view: (acc) =>
            acc
              .root(h.div)
              .class("accordion")
              .children(
                ...accordionFixture.items.map((item) => {
                  const value = { value: item.value }
                  return acc
                    .item(h.div.key(item.value), {
                      value: item.value,
                      disabled: !!item.disabled && !model.warrantyEnabled,
                    })
                    .class("accordion-item")
                    .children(
                      acc
                        .header(h.h3, value)
                        .class("accordion-header")
                        .children(
                          acc
                            .trigger(h.button, value)
                            .class("accordion-trigger")
                            .children(item.label)
                        ),
                      acc.present("panel", value)
                        ? acc
                            .panel(h.div, value)
                            .class("accordion-panel")
                            .children(
                              item.content,
                              item.field
                                ? h.label(` ${item.field} `, h.input)
                                : null,
                              item.close
                                ? h.button
                                    .on("click", () => {
                                      controller.close(item.value)
                                      return undefined
                                    })
                                    .children(item.close)
                                : null
                            )
                        : null
                    )
                })
              ),
        }),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.action),
        h.output.attr("aria-label", "Last completed").children(model.complete),
        h.button
          .on("click", () => {
            controller.open("support")
            return undefined
          })
          .children("Show support"),
        h.button
          .on("click", () => FixtureMessage.ToggledWarranty())
          .children("Toggle warranty")
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
