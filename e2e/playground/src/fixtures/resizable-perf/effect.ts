import { Html } from "effect/ui/html"
import type { PartsOf } from "@gaganref/ui-sdk-effect/primitive"
import { Resizable } from "@gaganref/ui-sdk-effect/resizable"
import { Schema } from "effect"
import { countRender, perfItems, perfSize } from "tests/fixtures/perf.ts"
import { mountEffect } from "../../effect/mount"

// N panels for the counts specs: the first two take a quarter each, and every
// other panel, the second included, shows its size. Each panel and handle is
// built lazily, again only when what it read of its part changed.
type GroupParts = PartsOf<typeof Resizable>

const panelView = (
  h: Html.H<never>,
  group: GroupParts,
  value: string,
  label: string,
  index: number
) => {
  const props = { id: value, defaultSize: index < 2 ? 25 : undefined }
  const watched = index % 2 === 1
  countRender(watched ? "watched" : "plain")
  const element = group
    .panel(h.div.key(value), props)
    .class("resizable-panel")
    .children(label)
  return watched
    ? element.attr(
        "data-size",
        String(Math.round(group.stateOf("panel", props).size))
      )
    : element
}

const handleView = (
  h: Html.H<never>,
  group: GroupParts,
  key: string,
  index: number
) => {
  countRender("handle")
  return (
    group
      // Handles take an id of their own, as the other adapters make one for
      // each part.
      .handle(h.div.key(key), { id: h.id("handle", index) })
      .class("resizable-perf-handle")
      .attr("aria-label", `Handle ${index}`)
  )
}

function fixture() {
  const panels = perfItems(perfSize())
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
        Resizable(h, {
          view: (group) =>
            group
              .root(h.div)
              .class("resizable-perf")
              .children(
                ...panels.flatMap((panel, index) => [
                  index > 0
                    ? group.lazy(h, handleView, `handle-${index}`, index)
                    : null,
                  group.lazy(h, panelView, panel.value, panel.label, index),
                ])
              ),
        }),
        h.button("After")
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
