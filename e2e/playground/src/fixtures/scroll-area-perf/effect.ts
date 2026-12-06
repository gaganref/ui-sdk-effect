import { Html } from "effect/ui/html"
import { ScrollArea } from "@gaganref/ui-sdk-effect/scroll-area"
import { Schema } from "effect"
import {
  countRender,
  mountWhenAsked,
  perfItems,
  perfSize,
} from "tests/fixtures/perf.ts"
import { mountEffect } from "../../effect/mount"

// N items in a scroll area with its scrollbar always shown, for the counts
// specs. The content, the thumb and every item count their renders, each time
// the scroll area's view runs.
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
      h.div.class("fixture scroll-fixture").children(
        h.button("Before"),
        ScrollArea(h, {
          props: { type: "always" },
          view: (area) => {
            countRender("content")
            countRender("thumb")
            const props = { id: "vertical", orientation: "vertical" } as const
            return area
              .root(h.div)
              .class("scroll-area")
              .children(
                area
                  .viewport(h.div)
                  .class("scroll-area-viewport")
                  .attrs({ role: "region", "aria-label": "Items" })
                  .children(
                    area.content(h.div).children(
                      ...items.map((item) => {
                        countRender("item")
                        return h.p
                          .key(item.value)
                          .class("scroll-area-item")
                          .children(item.label)
                      })
                    )
                  ),
                area
                  .scrollbar(h.div, props)
                  .class("scroll-area-scrollbar")
                  .children(area.thumb(h.div, props).class("scroll-area-thumb"))
              )
          },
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
