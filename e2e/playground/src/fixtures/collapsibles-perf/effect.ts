import { Html } from "effect/ui/html"
import { Collapsible } from "@gaganref/ui-sdk-effect/collapsible"
import { Schema } from "effect"
import { mountWhenAsked, perfSize } from "tests/fixtures/perf.ts"
import { mountEffect } from "../../effect/mount"

// N closed collapsibles, like the folders of a long tree. With ?found, closed
// panels stay in the page for find in page.
function fixture() {
  const items = Array.from({ length: perfSize(200) }, (_, index) => index)
  const panel = {
    hiddenUntilFound: new URLSearchParams(location.search).has("found"),
  }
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
        .style({ flexDirection: "column", alignItems: "start" })
        .children(
          h.button("Before"),
          ...items.map((index) =>
            Collapsible(h, {
              key: String(index),
              view: (collapsible) =>
                collapsible
                  .root(h.div)
                  .class("collapsible-row")
                  .children(
                    collapsible
                      .trigger(h.button)
                      .class("collapsible-trigger")
                      .children(`Folder ${index + 1}`),
                    collapsible.present("panel", panel)
                      ? collapsible
                          .panel(h.div, panel)
                          .class("collapsible-panel")
                          .children(`Files ${index + 1}`)
                      : null
                  ),
            })
          ),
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
