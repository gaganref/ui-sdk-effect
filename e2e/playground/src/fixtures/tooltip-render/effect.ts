import { Html } from "effect/ui/html"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Tooltip } from "@gaganref/ui-sdk-effect/tooltip"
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
      h.div.class("fixture tooltip-page").children(
        h.button("Before"),
        Tooltip(h, {
          key: "tooltip-1",
          props: { delay: 100 },
          view: (tip) =>
            contents(h).children(
              tip.trigger(h.a).attr("href", "#docs").children("Docs"),
              tip.present("content")
                ? tip.content(h.div).class("tooltip").children("Read the docs")
                : null
            ),
        }),
        Tooltip(h, {
          key: "tooltip-2",
          props: { delay: 100 },
          view: (tip) => {
            const open = tip.stateOf("trigger").open
            return contents(h).children(
              tip
                .trigger(h.button)
                .class(open ? "is-open" : "is-closed")
                .children(
                  "Status ",
                  h.span.attr("aria-hidden", "true").children(open ? "●" : "○")
                ),
              tip.present("content")
                ? tip
                    .content(h.div)
                    .class(
                      tip.stateOf("content").open
                        ? "tooltip is-open"
                        : "tooltip"
                    )
                    .children("All systems normal")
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
