import { Html } from "effect/ui/html"
import { HoverCard } from "@gaganref/ui-sdk-effect/hover-card"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Schema } from "effect"
import { mountEffect } from "../../effect/mount"

// Parts rendered as other elements, and from their state.
function fixture() {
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
        HoverCard(h, {
          props: { delay: 100, closeDelay: 100 },
          view: (card) => {
            const { open } = card.stateOf("trigger")
            return contents(h).children(
              card
                .trigger(h.a)
                .attr("href", "#repo")
                .class(open ? "is-open" : "is-closed")
                .children(
                  "ui-sdk ",
                  h.span.attr("aria-hidden", "true").children(open ? "▲" : "▼")
                ),
              card.present("content")
                ? card
                    .content(h.section)
                    .attr("aria-label", "Repository")
                    .class("hover-card")
                    .children("A headless UI kit.")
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
