import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { createTabsController, Tabs } from "@gaganref/ui-sdk-effect/tabs"
import { Schema } from "effect"
import { indicatorOptions, tabsOptions } from "tests/fixtures/page.ts"
import { tabsFixture } from "tests/fixtures/tabs.ts"
import { mountEffect } from "../../effect/mount"

const FixtureMessage = UiSchema.TaggedEnum({
  ChangedTabs: { value: Schema.NullOr(Schema.String) },
})

// Everything read from the URL, and the controller, belong to one render.
function fixture() {
  const controller = createTabsController()
  const { cancel, keepMounted, ...options } = tabsOptions()

  // The tab a change selects, or null when it's canceled.
  function onValueChange(
    value: string | null,
    details: { cancel: () => void }
  ) {
    if (value === cancel) {
      details.cancel()
    }
  }

  return Html.component({
    name: "Fixture",
    model: Schema.String,
    message: FixtureMessage,
  }).make({
    init: () => "",
    update: ($, message) =>
      FixtureMessage.match(message, {
        ChangedTabs: ({ value }) => value ?? "",
      }),
    view: (h, action) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Tabs(h, {
          props: { ...options, controller, onValueChange },
          onEmit: {
            ValueChange: ({ args }) =>
              FixtureMessage.ChangedTabs({ value: args[0] }),
          },
          view: (tabs) =>
            tabs
              .root(h.div)
              .class("tabs")
              .children(
                tabs
                  .list(h.div)
                  .class("tablist")
                  .attr("aria-label", tabsFixture.label)
                  .children(
                    ...tabsFixture.tabs.map((tab) =>
                      tabs
                        .tab(h.button.key(tab.value), {
                          value: tab.value,
                          disabled: tab.disabled,
                        })
                        .class("tab")
                        .children(tab.label)
                    ),
                    tabs
                      .indicator(h.span, indicatorOptions())
                      .class("indicator")
                  ),
                ...tabsFixture.tabs
                  .filter((tab) =>
                    tabs.present("panel", { value: tab.value, keepMounted })
                  )
                  .map((tab) =>
                    tabs
                      .panel(h.div.key(tab.value), {
                        value: tab.value,
                        keepMounted,
                      })
                      .class("panel")
                      .children(
                        tab.content,
                        tab.field
                          ? h.label(
                              `${tab.field} `,
                              h.input.attr("type", "password")
                            )
                          : null
                      )
                  )
              ),
        }),
        h.button("After"),
        h.output
          .attrs({ role: "status", "aria-label": "Last action" })
          .children(action),
        h.button
          .on("click", () => {
            controller.select("notifications")
            return undefined
          })
          .children("Show notifications")
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
