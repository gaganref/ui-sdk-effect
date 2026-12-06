import { Html } from "effect/ui/html"
import { Dialog } from "@gaganref/ui-sdk-effect/dialog"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Schema } from "effect"
import { perfItems, perfSize } from "tests/fixtures/perf.ts"
import { mountEffect } from "../../effect/mount"

// Many dialogs on one page, like a delete confirmation in every row of a
// table, for the counts specs. Only the first one is opened.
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
      h.div
        .class("fixture")
        .style({ flexWrap: "wrap" })
        .children(
          h.button("Before"),
          ...items.map((item) =>
            Dialog(h, {
              key: item.value,
              view: (dialog) => {
                const panel = dialog
                  .content(h.div)
                  .class("dialog")
                  .children(
                    dialog
                      .title(h.h2)
                      .class("title")
                      .children(`Delete ${item.label}?`),
                    dialog
                      .description(h.p)
                      .class("description")
                      .children("This can't be undone."),
                    h.div
                      .class("actions")
                      .children(
                        dialog.close(h.button).children("Cancel"),
                        h.button("Delete")
                      )
                  )
                return contents(h).children(
                  dialog.trigger(h.button).children(`Delete ${item.label}`),
                  dialog.present("backdrop")
                    ? dialog.backdrop(h.div).class("dialog-backdrop")
                    : null,
                  dialog.present("content")
                    ? dialog.present("viewport")
                      ? dialog.viewport(h.div).children(panel)
                      : panel
                    : null
                )
              },
            })
          ),
          h.button("After")
        ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
