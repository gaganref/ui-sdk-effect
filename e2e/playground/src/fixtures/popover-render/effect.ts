import { Html } from "effect/ui/html"
import { Popover } from "@gaganref/ui-sdk-effect/popover"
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
        Popover(h, {
          view: (popover) => {
            const open = popover.stateOf("trigger").open
            const panel = popover
              .content(h.div)
              .class("popup")
              .children(
                popover.title(h.h3).children("Shipping"),
                popover.close(h.a).attr("href", "#done").children("Done")
              )
            return contents(h).children(
              popover
                .trigger(h.button)
                .class(open ? "is-open" : "is-closed")
                .children(
                  "Details ",
                  h.span.attr("aria-hidden", "true").children(open ? "▲" : "▼")
                ),
              popover.present("content")
                ? popover.present("viewport")
                  ? popover.viewport(h.div).children(panel)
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
