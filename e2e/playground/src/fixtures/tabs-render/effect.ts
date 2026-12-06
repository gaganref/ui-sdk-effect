import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Tabs } from "@gaganref/ui-sdk-effect/tabs"
import { Schema } from "effect"
import { tabsOptions } from "tests/fixtures/page.ts"
import { mountEffect } from "../../effect/mount"

const FixtureModel = Schema.Struct({
  action: Schema.String,
  reason: Schema.String,
})

const FixtureMessage = UiSchema.TaggedEnum({
  Changed: { value: Schema.String, reason: Schema.String },
})

const values = ["overview", "activity", "watched", "plain"]

// Parts rendered as other elements, and from their state.
function fixture() {
  const { activation } = tabsOptions()
  return Html.component({
    name: "Fixture",
    model: FixtureModel,
    message: FixtureMessage,
  }).make({
    init: () => ({ action: "", reason: "" }),
    update: ($, message) =>
      FixtureMessage.match(message, {
        Changed: ({ value, reason }) => $.evolve({ action: value, reason }),
      }),
    view: (h, model) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Tabs(h, {
          props: { defaultValue: "overview", activation },
          onEmit: (event) =>
            event._tag === "ValueChange"
              ? FixtureMessage.Changed({
                  value: event.args[0] ?? "",
                  reason: event.args[1].reason,
                })
              : undefined,
          view: (tabs) => {
            const watched = tabs.stateOf("tab", { value: "watched" })
            const plain = tabs.stateOf("tab", { value: "plain" })
            return tabs
              .root(h.div)
              .class("tabs")
              .children(
                tabs
                  .list(h.div)
                  .class("tablist")
                  .attr("aria-label", "Project")
                  .children(
                    tabs
                      .tab(h.a.key("overview"), { value: "overview" })
                      .class("tab")
                      .attr("href", "#overview")
                      .children("Overview"),
                    tabs
                      .tab(h.a.key("activity"), { value: "activity" })
                      .class("tab")
                      .attr("href", "#activity")
                      .children("Activity"),
                    tabs
                      .tab(h.button.key("watched"), { value: "watched" })
                      .class("tab")
                      .children(
                        "Watched",
                        watched.selected
                          ? h.span.attr("aria-hidden", "true").children(" •")
                          : null
                      ),
                    tabs
                      .tab(h.button.key("plain"), { value: "plain" })
                      .class(
                        `tab ${plain.selected ? "is-selected" : "is-unselected"}`
                      )
                      .children("Plain")
                  ),
                ...values
                  .filter((value) => tabs.present("panel", { value }))
                  .map((value) =>
                    tabs
                      .panel(h.div.key(value), { value })
                      .class("panel")
                      .children(`The ${value} panel.`)
                  )
              )
          },
        }),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(model.action),
        h.output
          .attrs({ role: "status", "aria-label": "Reason" })
          .children(model.reason)
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
