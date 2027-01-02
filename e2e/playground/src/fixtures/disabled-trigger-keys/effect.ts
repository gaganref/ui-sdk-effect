import { Html } from "effect/ui/html"
import { Button } from "@gaganref/ui-sdk-effect/button"
import { Dialog } from "@gaganref/ui-sdk-effect/dialog"
import { Schema } from "effect"
import { mountEffect } from "../../effect/mount"

// A Button whose element is also a Dialog's trigger. `?element=link` draws it
// as a link, else a button. `?disabled=button` disables the Button,
// `?disabled=trigger` the Dialog's trigger, and neither leaves both enabled.
function fixture() {
  const search = new URLSearchParams(location.search)
  const link = search.get("element") === "link"
  const disabled = search.get("disabled")

  return Html.component({
    name: "Fixture",
    model: Schema.Null,
    message: Schema.Never,
  }).make({
    init: () => null,
    update: ($) => $.model,
    view: (h) =>
      h.div.class("fixture").children(
        h.button.attr("type", "button").children("Before"),
        Dialog(h, {
          view: (dialog) =>
            h.div.children(
              Button(h, {
                props: {
                  disabled: disabled === "button",
                  focusableWhenDisabled: true,
                },
                view: (button) =>
                  button
                    .root(
                      dialog.trigger(link ? h.a.attr("href", "#open") : h.button, {
                        disabled: disabled === "trigger",
                        focusableWhenDisabled: true,
                      })
                    )
                    .children("Open"),
              }),
              dialog.present("content")
                ? dialog
                    .content(h.div)
                    .children(
                      dialog.title(h.h2).children("Details"),
                      dialog.close(h.button).children("Close")
                    )
                : null
            ),
        })
      ),
  })
}

function mount(root: HTMLElement) {
  return mountEffect(fixture(), root)
}

export { fixture, mount }
