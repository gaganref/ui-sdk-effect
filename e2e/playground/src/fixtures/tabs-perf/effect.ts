import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Tabs } from "@gaganref/ui-sdk-effect/tabs"
import { Schema } from "effect"
import { perfItems, perfSize } from "tests/fixtures/perf.ts"
import { mountEffect } from "../../effect/mount"

const FixtureMessage = UiSchema.TaggedEnum({
  Changed: { value: Schema.String },
})

// Many tabs for the counts specs. `?controlled` keeps the value in this
// component, which renders again on every change, like an app that shows the
// selected tab elsewhere.
function fixture() {
  const items = perfItems(perfSize())
  const controlled = new URLSearchParams(location.search).has("controlled")
  return Html.component({
    name: "Fixture",
    model: Schema.String,
    message: FixtureMessage,
  }).make({
    init: () => items[0].value,
    update: (_$, message) =>
      FixtureMessage.match(message, { Changed: ({ value }) => value }),
    view: (h, value) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Tabs(h, {
          props: controlled ? { value } : { defaultValue: items[0].value },
          onEmit: (event) =>
            controlled && event._tag === "ValueChange"
              ? FixtureMessage.Changed({
                  value: event.args[0] ?? items[0].value,
                })
              : undefined,
          view: (tabs) =>
            tabs
              .root(h.div)
              .class("tabs")
              .children(
                tabs
                  .list(h.div)
                  .class("tablist")
                  .attr("aria-label", "Pages")
                  .style({ flexWrap: "wrap" })
                  .children(
                    ...items.map((item) =>
                      tabs
                        .tab(h.button.key(item.value), { value: item.value })
                        .class("tab")
                        .children(item.label)
                    )
                  ),
                ...items
                  .filter((item) =>
                    tabs.present("panel", { value: item.value })
                  )
                  .map((item) =>
                    tabs
                      .panel(h.div.key(item.value), { value: item.value })
                      .class("panel")
                      .children(`${item.label} content.`)
                  )
              ),
        }),
        controlled ? h.p.children(`Showing ${value}`) : null,
        h.button("After")
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
