import { Html } from "effect/ui/html"
import { Drawer } from "@gaganref/ui-sdk-effect/drawer"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Schema } from "effect"
import { drawerOptions } from "tests/fixtures/drawer.ts"
import { perfItems, perfSize } from "tests/fixtures/perf.ts"
import { mountEffect } from "../../effect/mount"

// A drawer whose content has many lines, for the counts specs. ?driver picks its driver.
function fixture() {
  const items = perfItems(perfSize())
  const options = drawerOptions()
  return Html.component({
    name: "Fixture",
    model: Schema.Null,
    message: Schema.Never,
  }).make({
    init: () => null,
    update: ($) => $.model,
    view: (h) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Drawer(h, {
          props: options,
          view: (drawer) => {
            const panel = drawer
              .content(h.div)
              .class("drawer")
              .children(
                drawer.title(h.h2).class("title").children("Drawer"),
                ...items.map((item) =>
                  h.p.key(item.value).children(item.label)
                ),
                drawer.close(h.button).children("Close")
              )
            return contents(h).children(
              drawer.trigger(h.button).children("Open"),
              drawer.present("backdrop")
                ? drawer.backdrop(h.div).class("drawer-backdrop")
                : null,
              drawer.present("content")
                ? drawer.present("viewport")
                  ? drawer.viewport(h.div).children(panel)
                  : panel
                : null
            )
          },
        }),
        h.button("After")
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
