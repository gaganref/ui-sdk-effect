import { Html } from "effect/ui/html"
import { Accordion } from "@gaganref/ui-sdk-effect/accordion"
import { Schema } from "effect"
import { mountWhenAsked, perfSize } from "tests/fixtures/perf.ts"
import { mountEffect } from "../../effect/mount"

// An accordion of N items, like a long FAQ.
// Every item starts closed. With ?found, closed panels stay in the page for
// find in page.
function fixture() {
  const items = Array.from({ length: perfSize(200) }, (_, index) => index)
  const found = new URLSearchParams(location.search).has("found")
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
          Accordion(h, {
            props: { hiddenUntilFound: found },
            view: (acc) =>
              acc
                .root(h.div)
                .class("accordion")
                .children(
                  ...items.map((index) => {
                    const value = { value: `item-${index}` }
                    return acc
                      .item(h.div.key(value.value), value)
                      .class("accordion-item")
                      .children(
                        acc
                          .header(h.h3, value)
                          .class("accordion-header")
                          .children(
                            acc
                              .trigger(h.button, value)
                              .class("accordion-trigger")
                              .children(`Question ${index + 1}`)
                          ),
                        acc.present("panel", value)
                          ? acc
                              .panel(h.div, value)
                              .class("accordion-panel")
                              .children(`Answer ${index + 1}`)
                          : null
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
