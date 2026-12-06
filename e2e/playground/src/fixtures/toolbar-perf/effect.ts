import { Html } from "effect/ui/html"
import { Toolbar } from "@gaganref/ui-sdk-effect/toolbar"
import { Schema } from "effect"
import { mountWhenAsked, perfItems, perfSize } from "tests/fixtures/perf.ts"
import { mountEffect } from "../../effect/mount"

// A toolbar with many buttons for the counts specs.
function fixture() {
  const items = perfItems(perfSize())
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
        Toolbar(h, {
          view: (toolbar) =>
            toolbar
              .root(h.div)
              .class("toolbar")
              .attr("aria-label", "Formatting")
              .style({ flexWrap: "wrap" })
              .children(
                ...items.map((item) =>
                  toolbar
                    .button(h.button.key(item.value), {
                      id: h.id("toolbar-item", item.value),
                    })
                    .children(item.label)
                )
              ),
        }),
        h.button("After")
      ),
  })
}

function mount(root: HTMLElement) {
  let mounted: Promise<void> | undefined
  mountWhenAsked(root, (target) => {
    mounted = mountEffect(fixture(), target)
  })
  return mounted
}

export { fixture, mount }
