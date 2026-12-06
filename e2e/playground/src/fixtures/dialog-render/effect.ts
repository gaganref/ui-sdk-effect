import { Html } from "effect/ui/html"
import { Dialog } from "@gaganref/ui-sdk-effect/dialog"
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
        Dialog(h, {
          view: (dialog) => {
            const open = dialog.stateOf("trigger").open
            const panel = dialog
              .content(h.div)
              .class(
                `dialog ${dialog.stateOf("content").open ? "is-open" : "is-closed"}`
              )
              .children(
                dialog.title(h.h3).children("Shipping"),
                dialog.description(h.div).children("Arrives in two days."),
                dialog.close(h.a).attr("href", "#done").children("Done")
              )
            return contents(h).children(
              dialog
                .trigger(h.button)
                .class(open ? "is-open" : "is-closed")
                .children(
                  "Shipping ",
                  h.span.attr("aria-hidden", "true").children(open ? "▲" : "▼")
                ),
              dialog.present("backdrop")
                ? dialog.backdrop(h.section).class("dialog-backdrop")
                : null,
              dialog.present("content")
                ? dialog.present("viewport")
                  ? dialog.viewport(h.div).children(panel)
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
