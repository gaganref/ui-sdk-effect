import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import {
  Collapsible,
  createCollapsibleController,
} from "@gaganref/ui-sdk-effect/collapsible"
import { Schema } from "effect"
import { collapsibleFixture } from "tests/fixtures/collapsible.ts"
import { collapsibleOptions } from "tests/fixtures/page.ts"
import { mountEffect } from "../../effect/mount"

const FixtureModel = Schema.Struct({
  action: Schema.String,
  reason: Schema.String,
  source: Schema.String,
  complete: Schema.String,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Changed: {
    action: Schema.String,
    reason: Schema.String,
    source: Schema.String,
  },
  Completed: { complete: Schema.String },
})

function fixture() {
  const controller = createCollapsibleController()
  const { cancel, keepMounted, hiddenUntilFound, ...options } =
    collapsibleOptions()
  const panel = { keepMounted, hiddenUntilFound }

  // Runs before the change, so it can cancel the one the URL names.
  function onOpenChange(open: boolean, details: { cancel: () => void }) {
    if (cancel === (open ? "open" : "close")) {
      details.cancel()
    }
  }

  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({ action: "", reason: "", source: "", complete: "" }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Changed: ({ action, reason, source }) =>
          $.evolve({ action, reason, source }),
        Completed: ({ complete }) => $.evolve({ complete }),
      }),
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Collapsible(h, {
          props: { ...options, controller, onOpenChange },
          onEmit: (event) => {
            switch (event._tag) {
              case "OpenChange": {
                const [open, details] = event.args
                return FixtureMessage.Changed({
                  action: open ? "open" : "closed",
                  reason: details.reason,
                  source: details.source,
                })
              }
              case "OpenChangeComplete":
                return FixtureMessage.Completed({
                  complete: event.args[0] ? "open" : "closed",
                })
              default:
                return undefined
            }
          },
          view: (collapsible) =>
            collapsible
              .root(h.div)
              .class("collapsible")
              .children(
                collapsible
                  .trigger(h.button)
                  .class("collapsible-trigger")
                  .children(collapsibleFixture.trigger),
                collapsible.present("panel", panel)
                  ? collapsible
                      .panel(h.div, panel)
                      .class("collapsible-panel")
                      .children(
                        h.p(collapsibleFixture.content),
                        h.label(`${collapsibleFixture.field} `, h.input),
                        h.button
                          .on("click", () => {
                            void controller.close()
                            return undefined
                          })
                          .children(collapsibleFixture.close)
                      )
                  : null
              ),
        }),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.action),
        h.output.attr("aria-label", "Last reason").children(model.reason),
        h.output.attr("aria-label", "Last source").children(model.source),
        h.output.attr("aria-label", "Last completed").children(model.complete),
        h.button
          .on("click", () => {
            void controller.toggle()
            return undefined
          })
          .children(collapsibleFixture.controller)
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
