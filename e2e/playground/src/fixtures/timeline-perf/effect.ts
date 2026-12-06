import { Html } from "effect/ui/html"
import { Timeline } from "@gaganref/ui-sdk-effect/timeline"
import { Schema } from "effect"
import { mountWhenAsked, perfItems, perfSize } from "tests/fixtures/perf.ts"
import { mountEffect } from "../../effect/mount"

// A timeline with many events, each with every part, for the counts specs.
// Parts inside an item take its value, which the other adapters read from the
// item around them, so each item is given the one its data has.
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
        Timeline(h, {
          view: (timeline) =>
            timeline
              .root(h.div)
              .attr("aria-label", "Activity")
              .children(
                ...items.map((entry) => {
                  const item = { value: entry.value }
                  return timeline
                    .item(h.div.key(entry.value), item)
                    .children(
                      timeline.marker(h.div, item),
                      timeline.connector(h.div, item),
                      timeline.title(h.div, item).children(entry.label),
                      timeline
                        .time(h.time, item)
                        .attr("datetime", "2026-11-10")
                        .children("Nov 10"),
                      timeline
                        .description(h.div, item)
                        .children("Something happened.")
                    )
                })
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
