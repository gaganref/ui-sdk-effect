import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Menu } from "@gaganref/ui-sdk-effect/menu"
import { contents } from "@gaganref/ui-sdk-effect/primitive"
import { Schema } from "effect"
import { mountEffect } from "../../effect/mount"

const FixtureMessage = UiSchema.TaggedEnum({
  Opened: { open: Schema.Boolean },
})

// A controlled menu whose content the app renders only while it's open, with
// an entrance animation that fills forwards.
function fixture() {
  return Html.component({
    name: "Fixture",
    model: Schema.Boolean,
    message: FixtureMessage,
  }).make({
    init: () => false,
    update: (_$, message) =>
      FixtureMessage.match(message, { Opened: ({ open }) => open }),
    view: (h, open) =>
      h.div.class("fixture").children(
        h.button("Before"),
        Menu(h, {
          props: { open },
          onEmit: (event) =>
            event._tag === "OpenChange"
              ? FixtureMessage.Opened({ open: event.args[0] })
              : undefined,
          view: (menu) =>
            contents(h).children(
              menu.trigger(h.button).children("Actions"),
              open && menu.present("content")
                ? menu
                    .content(h.div)
                    .class("popup fill-in")
                    .children(
                      menu
                        .item(h.div.key("rename"), { value: "rename" })
                        .class("item")
                        .children("Rename"),
                      menu
                        .item(h.div.key("delete"), { value: "delete" })
                        .class("item")
                        .children("Delete")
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
