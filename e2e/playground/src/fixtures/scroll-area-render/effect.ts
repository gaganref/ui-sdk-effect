import { Html } from "effect/ui/html"
import { ScrollArea } from "@gaganref/ui-sdk-effect/scroll-area"
import { Schema } from "effect"
import { mountEffect } from "../../effect/mount"

const notes = Array.from({ length: 40 }, (_, index) => `Note ${index + 1}`)

// The root rendered as a section, whose content follows its state. The scroll
// area's view counts its runs, which only an edge flipping should cause.
function fixture() {
  const renders = ((
    window as unknown as { renders: { root: number } }
  ).renders = { root: 0 })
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
        ScrollArea(h, {
          view: (area) => {
            renders.root++
            const props = { id: "vertical", orientation: "vertical" } as const
            return area
              .root(h.section)
              .class("scroll-area")
              .children(
                h.p
                  .class("render-status")
                  .children(area.stateOf("root").atEnd ? "At end" : "Reading"),
                area
                  .viewport(h.article)
                  .class("scroll-area-viewport")
                  .attrs({ role: "region", "aria-label": "Notes" })
                  .children(
                    ...notes.map((note) =>
                      h.p.key(note).class("scroll-area-item").children(note)
                    )
                  ),
                area
                  .scrollbar(h.div, props)
                  .class("scroll-area-scrollbar")
                  .children(area.thumb(h.div, props).class("scroll-area-thumb"))
              )
          },
        }),
        h.button("After"),
        h.output.attrs({ role: "status", "aria-label": "Last action" })
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
