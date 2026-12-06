import { Html } from "effect/ui/html"
import { Popover } from "@gaganref/ui-sdk-effect/popover"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Schema } from "effect"
import { perfItems, perfModal, perfSize } from "tests/fixtures/perf.ts"
import { mountEffect } from "../../effect/mount"

// Many popovers on one page, like a row action in every row of a table, for
// the counts specs. Only the first one is opened. ?modal opens them modal.
function fixture() {
  const items = perfItems(perfSize())
  const modal = perfModal()
  return Html.component({
    name: "Fixture",
    model: Schema.Null,
    message: Schema.Never,
  }).make({
    init: () => null,
    update: ($) => $.model,
    view: (h) =>
      h.div
        .class("fixture")
        .style({ flexWrap: "wrap" })
        .children(
          h.button("Before"),
          ...items.map((item) =>
            Popover(h, {
              key: item.value,
              props: { modal },
              view: (popover) => {
                const panel = popover
                  .content(h.div)
                  .class("popup")
                  .attr("aria-label", item.label)
                  .children(
                    `${item.label} details.`,
                    popover.close(h.button).children("Close")
                  )
                return contents(h).children(
                  popover.trigger(h.button).children(item.label),
                  popover.present("content")
                    ? popover.present("viewport")
                      ? popover.viewport(h.div).children(panel)
                      : panel
                    : null
                )
              },
            })
          ),
          h.button("After")
        ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
